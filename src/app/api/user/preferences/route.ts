import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

/* ═══════════════════════════════════════════════════════════════
   User Preferences API — Syncs user settings across devices

   GET  /api/user/preferences   → { preferences: {...} }
   PUT  /api/user/preferences   → body: { preferences: {...} }
                                  → { success, preferences }

   Preferences stored as JSON blob in UserPreference table.
   When a user logs in from any device, these preferences are loaded
   to restore their workspace exactly as they left it:
     - QuickDrop position, docked state, collapsed state
     - Sticky notes positions, docked note IDs, minimized states
     - Theme, accent color, density
     - Sidebar state, active module, active sub-tabs
     - Notification preferences
   ═══════════════════════════════════════════════════════════════ */

// ── GET: Fetch current user preferences ─────────────────────
export async function GET() {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const pref = await db.userPreference.findUnique({
      where: { userId: user.id },
    });

    let preferences = {};
    if (pref?.prefsJson) {
      try {
        preferences = JSON.parse(pref.prefsJson);
      } catch {
        preferences = {};
      }
    }

    return NextResponse.json({ preferences, updatedAt: pref?.updatedAt || null });
  } catch (err: any) {
    console.error("[user/preferences GET]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ── PUT: Save user preferences ──────────────────────────────
export async function PUT(req: NextRequest) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { preferences } = body as { preferences?: Record<string, any> };

    if (!preferences || typeof preferences !== "object") {
      return NextResponse.json({ error: "preferences object is required" }, { status: 400 });
    }

    // Upsert: create if doesn't exist, update if it does
    const pref = await db.userPreference.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        prefsJson: JSON.stringify(preferences),
      },
      update: {
        prefsJson: JSON.stringify(preferences),
      },
    });

    return NextResponse.json({
      success: true,
      preferences,
      updatedAt: pref.updatedAt,
    });
  } catch (err: any) {
    console.error("[user/preferences PUT]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ── PATCH: Merge partial preferences (useful for incremental updates) ──
export async function PATCH(req: NextRequest) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { preferences: patch } = body as { preferences?: Record<string, any> };

    if (!patch || typeof patch !== "object") {
      return NextResponse.json({ error: "preferences object is required" }, { status: 400 });
    }

    // Fetch existing, merge, save
    const existing = await db.userPreference.findUnique({
      where: { userId: user.id },
    });

    let current = {};
    if (existing?.prefsJson) {
      try {
        current = JSON.parse(existing.prefsJson);
      } catch {
        current = {};
      }
    }

    const merged = { ...current, ...patch };

    const pref = await db.userPreference.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        prefsJson: JSON.stringify(merged),
      },
      update: {
        prefsJson: JSON.stringify(merged),
      },
    });

    return NextResponse.json({
      success: true,
      preferences: merged,
      updatedAt: pref.updatedAt,
    });
  } catch (err: any) {
    console.error("[user/preferences PATCH]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
