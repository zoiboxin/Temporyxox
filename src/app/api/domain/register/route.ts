import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

/* ═══════════════════════════════════════════════════════════════
   POST /api/domain/register
   Body: { domain: "acme-corp" }
   - Validates domain (lowercase + hyphens, 3–30 chars)
   - Checks uniqueness (no other tenant has the same customDomain
     with status "approved" or "pending")
   - Reads the fee from CPanelSetting key `domain_registration_fee`
     (default "1.00")
   - Creates / updates the tenant's customDomain, domainStatus =
     "pending", domainRequestedAt = now()
   - Returns { success, domain, status: "pending", fee }
   ═══════════════════════════════════════════════════════════════ */

const DOMAIN_REGEX = /^[a-z][a-z-]*[a-z]$|^[a-z]$/;

function validateDomain(domain: string): string | null {
  const trimmed = domain.trim().toLowerCase();
  if (trimmed.length < 3) return "Domain must be at least 3 characters";
  if (trimmed.length > 30) return "Domain must be at most 30 characters";
  if (!/^[a-z0-9-]+$/.test(trimmed))
    return "Only lowercase letters and hyphens are allowed";
  if (!DOMAIN_REGEX.test(trimmed))
    return "Domain must start and end with a letter";
  if (trimmed.includes("--")) return "Consecutive hyphens are not allowed";
  return null;
}

async function getDomainFee(): Promise<string> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: "domain_registration_fee" },
  });
  return setting?.settingValue ?? "1.00";
}

export async function POST(req: NextRequest) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    if (user.role !== "owner" && user.role !== "admin") {
      return NextResponse.json(
        { error: "Only workspace owners or admins can register a custom domain" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { domain } = body as { domain?: string };
    if (!domain || typeof domain !== "string") {
      return NextResponse.json(
        { error: "Domain is required" },
        { status: 400 }
      );
    }

    const normalized = domain.trim().toLowerCase();
    const validationError = validateDomain(normalized);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    // Uniqueness check across all other tenants with status approved/pending
    const clash = await db.tenant.findFirst({
      where: {
        customDomain: normalized,
        domainStatus: { in: ["approved", "pending"] },
        NOT: { id: user.tenantId },
      },
      select: { id: true, name: true },
    });
    if (clash) {
      return NextResponse.json(
        { error: "This domain is already taken or under review by another workspace" },
        { status: 409 }
      );
    }

    const fee = await getDomainFee();

    await db.tenant.update({
      where: { id: user.tenantId },
      data: {
        customDomain: normalized,
        domainStatus: "pending",
        domainRequestedAt: new Date(),
        domainApprovedAt: null,
      },
    });

    return NextResponse.json({
      success: true,
      domain: normalized,
      status: "pending",
      fee,
    });
  } catch (e: any) {
    console.error("[domain/register] error", e);
    return NextResponse.json(
      { error: e?.message || "Failed to register domain" },
      { status: 500 }
    );
  }
}
