import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";

/* ═══════════════════════════════════════════════════════════════
   CPanel Settings API — System key-value store

   GET  /api/cpanel/settings              Get all system settings
   GET  /api/cpanel/settings?key=X        Get a specific setting
   PUT  /api/cpanel/settings              Bulk upsert system settings
                                        body: { settings: { key: value, ... } }
   ═══════════════════════════════════════════════════════════════ */

const CACHE_KEY = "cpanel:system-settings";
const CACHE_TTL = 15_000; // 15s

/* ── GET: Fetch settings ─────────────────────────────────── */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get("key");

    if (key) {
      const setting = await db.cPanelSetting.findUnique({
        where: { settingKey: key },
      });
      return NextResponse.json({
        key,
        value: setting?.settingValue ?? "",
      });
    }

    // Try cache first
    const cached = appCache.get<Record<string, string>>(CACHE_KEY);
    if (cached) {
      return NextResponse.json({ success: true, settings: cached });
    }

    const settings = await db.cPanelSetting.findMany();
    const settingsMap: Record<string, string> = {};
    for (const s of settings) {
      settingsMap[s.settingKey] = s.settingValue;
    }

    appCache.set(CACHE_KEY, settingsMap, CACHE_TTL);
    return NextResponse.json({ success: true, settings: settingsMap });
  } catch (error) {
    console.error("[Settings GET] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── PUT: Bulk upsert system settings ────────────────────── */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { settings } = body as {
      settings: Record<string, string>;
    };

    if (!settings || typeof settings !== "object") {
      return NextResponse.json(
        { error: "Settings object is required" },
        { status: 400 }
      );
    }

    const operations = Object.entries(settings).map(([key, value]) =>
      db.cPanelSetting.upsert({
        where: { settingKey: key },
        create: {
          settingKey: key,
          settingValue: String(value),
          settingType: "system",
        },
        update: { settingValue: String(value) },
      })
    );

    await db.$transaction(operations);

    // Invalidate cache
    appCache.delete(CACHE_KEY);

    return NextResponse.json({
      success: true,
      count: operations.length,
      scope: "system",
    });
  } catch (error) {
    console.error("[Settings PUT] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── POST: Upsert a single setting ───────────────────────── */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { key, value } = body as { key: string; value: unknown };

    if (!key || typeof key !== "string") {
      return NextResponse.json(
        { error: "Setting key is required" },
        { status: 400 }
      );
    }
    if (typeof value === "undefined") {
      return NextResponse.json(
        { error: "Setting value is required" },
        { status: 400 }
      );
    }

    const setting = await db.cPanelSetting.upsert({
      where: { settingKey: key },
      create: {
        settingKey: key,
        settingValue: String(value),
        settingType: "system",
      },
      update: { settingValue: String(value) },
    });

    appCache.delete(CACHE_KEY);

    return NextResponse.json({ success: true, setting });
  } catch (error) {
    console.error("[Settings POST] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
