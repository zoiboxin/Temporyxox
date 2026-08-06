import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

/* ═══════════════════════════════════════════════════════════════
   GET /api/domain/status
   - Gets the authenticated user's tenant
   - Returns { domain, status, requestedAt, approvedAt, slug }
   - If status === "pending" and 24h have passed since
     domainRequestedAt, auto-approve:
       domainStatus = "approved",
       domainApprovedAt = now(),
       slug = customDomain
   - Returns the updated status
   ═══════════════════════════════════════════════════════════════ */

const AUTO_APPROVE_MS = 24 * 60 * 60 * 1000; // 24 hours

async function isAutoApprovalEnabled(): Promise<boolean> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: "domain_auto_approval" },
  });
  // Default ON unless explicitly set to "false"
  return setting?.settingValue !== "false";
}

export async function GET() {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const tenant = await db.tenant.findUnique({
      where: { id: user.tenantId },
      select: {
        id: true,
        slug: true,
        customDomain: true,
        domainStatus: true,
        domainRequestedAt: true,
        domainApprovedAt: true,
      },
    });

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }

    // Auto-approval check
    let status = tenant.domainStatus || "none";
    let approvedAt = tenant.domainApprovedAt;
    let slug = tenant.slug;

    if (
      status === "pending" &&
      tenant.domainRequestedAt &&
      tenant.customDomain
    ) {
      const elapsed = Date.now() - tenant.domainRequestedAt.getTime();
      if (elapsed >= AUTO_APPROVE_MS) {
        const auto = await isAutoApprovalEnabled();
        if (auto) {
          await db.tenant.update({
            where: { id: tenant.id },
            data: {
              domainStatus: "approved",
              domainApprovedAt: new Date(),
              slug: tenant.customDomain,
            },
          });
          status = "approved";
          approvedAt = new Date();
          slug = tenant.customDomain;
        }
      }
    }

    return NextResponse.json({
      domain: tenant.customDomain,
      status,
      requestedAt: tenant.domainRequestedAt,
      approvedAt,
      slug,
      autoApprovalDeadline:
        tenant.domainRequestedAt && status === "pending"
          ? new Date(tenant.domainRequestedAt.getTime() + AUTO_APPROVE_MS).toISOString()
          : null,
    });
  } catch (e: any) {
    console.error("[domain/status] error", e);
    return NextResponse.json(
      { error: e?.message || "Failed to fetch domain status" },
      { status: 500 }
    );
  }
}
