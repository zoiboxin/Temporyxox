import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

/* ═══════════════════════════════════════════════════════════════
   GET /api/domain/check?domain=xxx
   - Public-ish availability check (requires auth to prevent scraping)
   - Returns { available: boolean, message: string }
   - Available if no other tenant has this domain with status
     approved/pending
   ═══════════════════════════════════════════════════════════════ */

const DOMAIN_REGEX = /^[a-z][a-z-]*[a-z]$/;

export async function GET(req: NextRequest) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const raw = (searchParams.get("domain") || "").trim().toLowerCase();

    if (!raw) {
      return NextResponse.json(
        { available: false, message: "Enter a domain name" },
        { status: 200 }
      );
    }

    if (raw.length < 3) {
      return NextResponse.json(
        { available: false, message: "Too short — minimum 3 characters" },
        { status: 200 }
      );
    }
    if (raw.length > 30) {
      return NextResponse.json(
        { available: false, message: "Too long — maximum 30 characters" },
        { status: 200 }
      );
    }
    if (!/^[a-z0-9-]+$/.test(raw)) {
      return NextResponse.json(
        { available: false, message: "Only lowercase letters and hyphens" },
        { status: 200 }
      );
    }
    if (!DOMAIN_REGEX.test(raw)) {
      return NextResponse.json(
        { available: false, message: "Must start and end with a letter" },
        { status: 200 }
      );
    }
    if (raw.includes("--")) {
      return NextResponse.json(
        { available: false, message: "Consecutive hyphens not allowed" },
        { status: 200 }
      );
    }

    // Reserved words
    const RESERVED = [
      "www", "api", "admin", "cpanel", "app", "mail", "ftp", "smtp",
      "oryxos", "oryx", "support", "help", "blog", "docs", "login",
      "signin", "signup", "register", "company", "static", "assets",
    ];
    if (RESERVED.includes(raw)) {
      return NextResponse.json(
        { available: false, message: "Reserved word — please choose another" },
        { status: 200 }
      );
    }

    const clash = await db.tenant.findFirst({
      where: {
        customDomain: raw,
        domainStatus: { in: ["approved", "pending"] },
        NOT: { id: user.tenantId },
      },
      select: { id: true },
    });

    if (clash) {
      return NextResponse.json(
        { available: false, message: "Already taken" },
        { status: 200 }
      );
    }

    return NextResponse.json(
      { available: true, message: "Available!" },
      { status: 200 }
    );
  } catch (e: any) {
    console.error("[domain/check] error", e);
    return NextResponse.json(
      { error: e?.message || "Failed to check domain" },
      { status: 500 }
    );
  }
}
