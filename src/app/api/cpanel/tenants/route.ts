import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";

/* ═══════════════════════════════════════════════════════════════
   Tenants CRUD API — cpanel admin

   GET    /api/cpanel/tenants?page=1&limit=10&search=&status=
          → { success, data: { tenants, pagination, stats } }
   POST   /api/cpanel/tenants              Create tenant
   PATCH  /api/cpanel/tenants?id=X         Update status/plan/seats
   DELETE /api/cpanel/tenants?id=X         Delete tenant
   ═══════════════════════════════════════════════════════════════ */

// Plan pricing — USD per month (also used for revenue stats)
export const PLAN_PRICING: Record<string, number> = {
  starter: 49,
  growth: 199,
  enterprise: 599,
  trial: 0,
};

const CACHE_KEY = "cpanel:tenants:list";
const CACHE_TTL = 10_000; // 10s

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ── Parse tenant settingsJson (custom domain info) ──────── */
function parseDomainInfo(settingsJson: string | null) {
  if (!settingsJson) return null;
  try {
    const parsed = JSON.parse(settingsJson);
    return {
      customDomain: (parsed.customDomain as string) || null,
      domainStatus: (parsed.domainStatus as string) || null,
      domainRequestedAt: (parsed.domainRequestedAt as string) || null,
      domainApprovedAt: (parsed.domainApprovedAt as string) || null,
      domainFee: typeof parsed.domainFee === "number" ? parsed.domainFee : null,
    };
  } catch {
    return null;
  }
}

/* ── GET: list tenants with search / filter / pagination ── */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "10", 10)));
    const search = (searchParams.get("search") || "").trim();
    const status = (searchParams.get("status") || "all").toLowerCase();

    const cacheKey = `${CACHE_KEY}:${page}:${limit}:${search}:${status}`;
    const cached = appCache.get<any>(cacheKey);
    if (cached) return NextResponse.json(cached);

    // Build where clause
    const where: any = {};
    if (status !== "all" && ["active", "trial", "suspended"].includes(status)) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { slug: { contains: search } },
        { industry: { contains: search } },
        { country: { contains: search } },
      ];
    }

    const [tenants, total] = await Promise.all([
      db.tenant.findMany({
        where,
        include: {
          _count: { select: { users: true, employees: true, customers: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.tenant.count({ where }),
    ]);

    // Stats across ALL tenants (ignoring filters)
    const allTenants = await db.tenant.findMany({
      select: { plan: true, status: true, seats: true },
    });

    let revenue = 0;
    for (const t of allTenants) {
      if (t.status === "active") {
        revenue += PLAN_PRICING[t.plan] ?? 0;
      }
    }

    const stats = {
      total: allTenants.length,
      active: allTenants.filter((t) => t.status === "active").length,
      trial: allTenants.filter((t) => t.status === "trial").length,
      suspended: allTenants.filter((t) => t.status === "suspended").length,
      revenue,
    };

    const totalPages = Math.max(1, Math.ceil(total / limit));

    const payload = {
      success: true,
      data: {
        tenants: tenants.map((t) => {
          const domain = parseDomainInfo(t.settingsJson as string | null);
          return {
            id: t.id,
            name: t.name,
            slug: t.slug,
            plan: t.plan,
            status: t.status,
            industry: t.industry,
            country: t.country,
            seats: t.seats,
            timezone: t.timezone,
            userCount: (t as any)._count?.users || 0,
            employeeCount: (t as any)._count?.employees || 0,
            customerCount: (t as any)._count?.customers || 0,
            customDomain: domain?.customDomain ?? null,
            domainStatus: domain?.domainStatus ?? null,
            domainRequestedAt: domain?.domainRequestedAt ?? null,
            domainApprovedAt: domain?.domainApprovedAt ?? null,
            domainFee: domain?.domainFee ?? null,
            createdAt: t.createdAt,
            updatedAt: t.updatedAt,
          };
        }),
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
        stats,
      },
    };

    appCache.set(cacheKey, payload, CACHE_TTL);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[Tenants GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── POST: create new tenant ─────────────────────────────── */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json(
        { success: false, error: "Name is required" },
        { status: 400 }
      );
    }

    let slug = body.slug ? slugify(String(body.slug)) : slugify(name);
    if (!slug) slug = `tenant-${Date.now()}`;

    // Ensure unique slug
    const existing = await db.tenant.findUnique({ where: { slug } });
    if (existing) {
      let n = 1;
      let candidate = `${slug}-${n}`;
      while (await db.tenant.findUnique({ where: { slug: candidate } })) {
        n++;
        candidate = `${slug}-${n}`;
      }
      slug = candidate;
    }

    const plan = ["starter", "growth", "enterprise", "trial"].includes(body.plan)
      ? body.plan
      : "starter";
    const status = body.status === "trial" ? "trial" : "trial"; // new tenants always start as trial
    const seats =
      typeof body.seats === "number" && body.seats > 0
        ? body.seats
        : parseInt(body.seats, 10) || 10;

    const tenant = await db.tenant.create({
      data: {
        name,
        slug,
        plan,
        status,
        seats,
        industry: body.industry ? String(body.industry) : null,
        country: body.country ? String(body.country) : null,
        timezone: "UTC",
        settingsJson: null,
      },
    });

    appCache.invalidatePattern("cpanel:tenants:.*");
    return NextResponse.json({ success: true, data: tenant });
  } catch (error) {
    console.error("[Tenants POST] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── PATCH: update tenant (status / plan / seats / domain) ─ */
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Tenant id is required (?id=)" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const data: any = {};

    if (body.status && ["active", "trial", "suspended"].includes(body.status)) {
      data.status = body.status;
    }
    if (body.plan && ["starter", "growth", "enterprise", "trial"].includes(body.plan)) {
      data.plan = body.plan;
    }
    if (typeof body.seats === "number" && body.seats > 0) {
      data.seats = body.seats;
    }
    if (typeof body.seats === "string") {
      const s = parseInt(body.seats, 10);
      if (s > 0) data.seats = s;
    }
    if (body.industry !== undefined) data.industry = String(body.industry) || null;
    if (body.country !== undefined) data.country = String(body.country) || null;

    // Domain status update (approve / reject)
    if (body.domainStatus && ["approved", "rejected", "pending"].includes(body.domainStatus)) {
      const existing = await db.tenant.findUnique({ where: { id } });
      if (existing) {
        const current = existing.settingsJson
          ? JSON.parse(existing.settingsJson)
          : {};
        const updatedSettings = {
          ...current,
          domainStatus: body.domainStatus,
          domainApprovedAt:
            body.domainStatus === "approved"
              ? new Date().toISOString()
              : current.domainApprovedAt ?? null,
        };
        data.settingsJson = JSON.stringify(updatedSettings);
      }
    }

    const updated = await db.tenant.update({ where: { id }, data });
    appCache.invalidatePattern("cpanel:tenants:.*");
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("[Tenants PATCH] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── DELETE: remove tenant (also clears related delete request) ─ */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Tenant id is required (?id=)" },
        { status: 400 }
      );
    }

    await db.tenant.delete({ where: { id } });

    // Remove from delete requests list if present
    const reqSetting = await db.cPanelSetting.findUnique({
      where: { settingKey: "tenant_delete_requests" },
    });
    if (reqSetting?.settingValue) {
      try {
        const list = JSON.parse(reqSetting.settingValue) as any[];
        const next = list.filter((r) => r.tenantId !== id);
        await db.cPanelSetting.update({
          where: { settingKey: "tenant_delete_requests" },
          data: { settingValue: JSON.stringify(next) },
        });
      } catch {
        /* ignore parse errors */
      }
    }

    appCache.invalidatePattern("cpanel:tenants:.*");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Tenants DELETE] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
