import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword, createSession, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const user = await db.user.findUnique({
      where: { email },
      include: { tenant: true },
    });
    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }
    if (!verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }
    if (user.status !== "active") {
      return NextResponse.json(
        { error: "Account is not active. Contact your administrator." },
        { status: 403 }
      );
    }

    await db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const { token, expiresAt } = await createSession(
      user.id,
      req.headers.get("user-agent") || undefined,
      req.headers.get("x-forwarded-for") || undefined
    );

    // Parse tenant's selected modules from settingsJson
    let enabledModules: string[] = [];
    try {
      if (user.tenant?.settingsJson) {
        const settings = JSON.parse(user.tenant.settingsJson);
        enabledModules = settings.enabledModules || [];
      }
    } catch { /* non-fatal */ }

    // If no modules saved, default to all (backward compat for existing tenants)
    if (enabledModules.length === 0) {
      enabledModules = ["CRM", "HRM", "Inventory", "Project Management", "Finance", "Expenses", "Documents", "Forms", "Assets", "Tasks", "Analytics", "Messaging", "Sticky Notes", "Security Center", "Calendar", "QuickDrop", "Contacts", "Sales", "Procurement", "Vendor Management"];
    }

    // Fetch user preferences (synced across devices)
    let userPreferences = {};
    try {
      const pref = await db.userPreference.findUnique({ where: { userId: user.id } });
      if (pref?.prefsJson) {
        userPreferences = JSON.parse(pref.prefsJson);
      }
    } catch { /* non-fatal */ }

    const res = NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        jobTitle: user.jobTitle,
        avatarUrl: user.avatarUrl,
        tenantId: user.tenantId,
        tenantName: user.tenant?.name,
        tenantSlug: user.tenant?.slug,
      },
      enabledModules,
      userPreferences,
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: expiresAt,
    });
    return res;
  } catch (e: any) {
    console.error("[signin] error", e);
    return NextResponse.json(
      { error: e?.message || "Sign in failed" },
      { status: 500 }
    );
  }
}
