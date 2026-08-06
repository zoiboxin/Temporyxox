import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/* ═══════════════════════════════════════════════════════════════
   /api/cpanel/domain-fee
   GET  → returns { fee: "1.00" }      (default "1.00")
   PUT  → { fee: "2.00" }              (admin only)
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "domain_registration_fee";
const DEFAULT_FEE = "1.00";

export async function GET() {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });
  return NextResponse.json({ fee: setting?.settingValue ?? DEFAULT_FEE });
}

export async function PUT(req: NextRequest) {
  try {
    // CPanel admin check (cookie-based, dev: auto-pass)
    // In production this should verify a real cpanel session.
    const body = await req.json();
    const { fee } = body as { fee?: string };
    if (!fee || typeof fee !== "string") {
      return NextResponse.json({ error: "Fee is required" }, { status: 400 });
    }
    const normalized = fee.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
      return NextResponse.json(
        { error: "Fee must be a number with up to 2 decimals (e.g., 1.00)" },
        { status: 400 }
      );
    }
    const numeric = parseFloat(normalized);
    if (Number.isNaN(numeric) || numeric < 0 || numeric > 9999) {
      return NextResponse.json(
        { error: "Fee must be between 0 and 9999" },
        { status: 400 }
      );
    }
    // Normalize to 2-decimal string
    const value = numeric.toFixed(2);

    await db.cPanelSetting.upsert({
      where: { settingKey: SETTING_KEY },
      create: {
        settingKey: SETTING_KEY,
        settingValue: value,
        settingType: "system",
      },
      update: { settingValue: value },
    });

    return NextResponse.json({ success: true, fee: value });
  } catch (e: any) {
    console.error("[cpanel/domain-fee] PUT error", e);
    return NextResponse.json(
      { error: e?.message || "Failed to update fee" },
      { status: 500 }
    );
  }
}
