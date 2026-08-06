import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";

/* ═══════════════════════════════════════════════════════════════
   Tenant Requests API — cpanel admin

   GET    /api/cpanel/tenant-requests
          → { success, data: { requests, stats } }
   POST   /api/cpanel/tenant-requests
          body: { action, tenantId, reason? }
          actions: "approve" | "reject" | "confirm-delete" | "restore"
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "tenant_delete_requests";
const CACHE_KEY = "cpanel:tenant-requests";
const CACHE_TTL = 5_000;
const GRACE_PERIOD_DAYS = 15;

interface DeleteRequest {
  id: string;
  tenantId: string;
  tenantName: string;
  slug: string;
  adminEmail: string;
  plan: string;
  reason: string;
  status: "pending" | "approved" | "rejected" | "completed";
  requestedAt: string;
  resolvedAt?: string | null;
  gracePeriodDays: number;
}

async function readRequests(): Promise<DeleteRequest[]> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });
  if (!setting || !setting.settingValue) return [];
  try {
    const parsed = JSON.parse(setting.settingValue);
    return Array.isArray(parsed) ? (parsed as DeleteRequest[]) : [];
  } catch {
    return [];
  }
}

async function writeRequests(list: DeleteRequest[]): Promise<void> {
  await db.cPanelSetting.upsert({
    where: { settingKey: SETTING_KEY },
    update: { settingValue: JSON.stringify(list) },
    create: {
      settingKey: SETTING_KEY,
      settingValue: JSON.stringify(list),
      settingType: "system",
    },
  });
  appCache.delete(CACHE_KEY);
}

/* ── Build a request entry from a suspended tenant ──────── */
async function buildRequestsFromTenants(): Promise<DeleteRequest[]> {
  const stored = await readRequests();

  // Find currently-suspended tenants
  const suspended = await db.tenant.findMany({
    where: { status: "suspended" },
    select: { id: true, name: true, slug: true, plan: true, createdAt: true },
  });

  const out: DeleteRequest[] = [];

  // 1. Carry over stored requests (preserve metadata)
  for (const r of stored) {
    const stillSuspended = suspended.find((t) => t.id === r.tenantId);
    if (stillSuspended) {
      out.push({
        ...r,
        tenantName: stillSuspended.name,
        slug: stillSuspended.slug,
        plan: stillSuspended.plan,
      });
    } else if (r.status === "pending") {
      // Tenant was restored/deleted externally — mark completed
      out.push({ ...r, status: "completed", resolvedAt: new Date().toISOString() });
    } else {
      out.push(r);
    }
  }

  // 2. Add new suspended tenants that aren't tracked yet
  for (const t of suspended) {
    if (!out.find((r) => r.tenantId === t.id)) {
      out.push({
        id: `req-${t.id}`,
        tenantId: t.id,
        tenantName: t.name,
        slug: t.slug,
        adminEmail: `admin@${t.slug}.com`,
        plan: t.plan,
        reason: "Tenant suspended automatically — pending admin review.",
        status: "pending",
        requestedAt: t.createdAt.toISOString(),
        gracePeriodDays: GRACE_PERIOD_DAYS,
      });
    }
  }

  // Persist sync
  await writeRequests(out);
  return out;
}

/* ── GET: list all requests with stats ──────────────────── */
export async function GET() {
  try {
    const cached = appCache.get<any>(CACHE_KEY);
    if (cached) return NextResponse.json(cached);

    const requests = await buildRequestsFromTenants();
    const now = Date.now();

    const enriched = requests.map((r) => {
      const requestedAt = new Date(r.requestedAt).getTime();
      const deadlineMs = requestedAt + (r.gracePeriodDays || GRACE_PERIOD_DAYS) * 86_400_000;
      const remainingMs = deadlineMs - now;
      const remainingDays = Math.max(0, Math.floor(remainingMs / 86_400_000));
      const remainingHours = Math.max(0, Math.floor((remainingMs % 86_400_000) / 3_600_000));
      const totalMs = (r.gracePeriodDays || GRACE_PERIOD_DAYS) * 86_400_000;
      const elapsedMs = now - requestedAt;
      const progressPercent = Math.min(100, Math.max(0, (elapsedMs / totalMs) * 100));
      const expired = remainingMs <= 0;

      return {
        ...r,
        deadline: new Date(deadlineMs).toISOString(),
        remainingDays,
        remainingHours,
        progressPercent,
        expired,
      };
    });

    const stats = {
      total: enriched.length,
      pending: enriched.filter((r) => r.status === "pending").length,
      resolved: enriched.filter((r) => r.status !== "pending").length,
      expired: enriched.filter((r) => r.expired && r.status === "pending").length,
    };

    const payload = {
      success: true,
      data: {
        requests: enriched,
        stats,
        gracePeriodDays: GRACE_PERIOD_DAYS,
      },
    };

    appCache.set(CACHE_KEY, payload, CACHE_TTL);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[TenantRequests GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── POST: perform an action on a request ───────────────── */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, tenantId } = body as { action: string; tenantId: string };

    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: "tenantId is required" },
        { status: 400 }
      );
    }

    const validActions = ["approve", "reject", "confirm-delete", "restore"];
    if (!validActions.includes(action)) {
      return NextResponse.json(
        { success: false, error: `action must be one of: ${validActions.join(", ")}` },
        { status: 400 }
      );
    }

    const requests = await readRequests();
    const idx = requests.findIndex((r) => r.tenantId === tenantId);
    const nowIso = new Date().toISOString();

    if (action === "approve" || action === "restore") {
      // Restore tenant to active
      await db.tenant.update({
        where: { id: tenantId },
        data: { status: "active" },
      });
      if (idx >= 0) {
        requests[idx] = {
          ...requests[idx],
          status: "approved",
          resolvedAt: nowIso,
          reason: body.reason || requests[idx].reason,
        };
      }
    } else if (action === "reject") {
      // Keep tenant suspended
      if (idx >= 0) {
        requests[idx] = {
          ...requests[idx],
          status: "rejected",
          resolvedAt: nowIso,
          reason: body.reason || requests[idx].reason,
        };
      }
    } else if (action === "confirm-delete") {
      // Actually delete the tenant
      await db.tenant.delete({ where: { id: tenantId } }).catch(() => {
        /* tenant may already be gone */
      });
      // Remove the request entry
      if (idx >= 0) {
        requests.splice(idx, 1);
      }
    }

    await writeRequests(requests);
    appCache.invalidatePattern("cpanel:tenants:.*");

    return NextResponse.json({
      success: true,
      data: { action, tenantId },
    });
  } catch (error) {
    console.error("[TenantRequests POST] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
