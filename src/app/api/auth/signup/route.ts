import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, createSession, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, companyName, companySlug, selectedModules } = body;

    if (!name || !email || !password || !companyName) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const slug =
      (companySlug || companyName).toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") ||
      `org-${Date.now()}`;
    const slugTaken = await db.tenant.findUnique({ where: { slug } });
    const finalSlug = slugTaken ? `${slug}-${Math.floor(Math.random() * 9999)}` : slug;

    // Parse selected modules (from module selection page → localStorage → signup body)
    const modules = Array.isArray(selectedModules) && selectedModules.length > 0
      ? selectedModules
      : ["Messaging"]; // Default: free messaging module only

    // Save selected modules in tenant.settingsJson
    const tenantSettings = JSON.stringify({ enabledModules: modules });

    const tenant = await db.tenant.create({
      data: {
        name: companyName,
        slug: finalSlug,
        plan: "starter",
        status: "trial",
        seats: 5,
        settingsJson: tenantSettings,
      },
    });

    const [firstName, ...rest] = name.trim().split(" ");
    const lastName = rest.join(" ") || "";
    const user = await db.user.create({
      data: {
        tenantId: tenant.id,
        email,
        passwordHash: hashPassword(password),
        name: name.trim(),
        firstName,
        lastName,
        role: "owner",
        jobTitle: "Founder",
        status: "active",
      },
    });

    const { token, expiresAt } = await createSession(
      user.id,
      req.headers.get("user-agent") || undefined,
      req.headers.get("x-forwarded-for") || undefined
    );

    const res = NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: tenant.id,
        tenantName: tenant.name,
        tenantSlug: tenant.slug,
      },
      enabledModules: modules,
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
    console.error("[signup] error", e);
    return NextResponse.json(
      { error: e?.message || "Sign up failed" },
      { status: 500 }
    );
  }
}
