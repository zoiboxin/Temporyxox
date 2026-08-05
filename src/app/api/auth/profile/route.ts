import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/auth/profile — current user profile + tenant
export async function GET() {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profile = await db.user.findUnique({
      where: { id: user.id },
      include: { tenant: true },
    });
    if (!profile)
      return NextResponse.json({ error: "User not found" }, { status: 404 });

    return NextResponse.json({
      item: {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        firstName: profile.firstName,
        lastName: profile.lastName,
        avatarUrl: profile.avatarUrl,
        role: profile.role,
        jobTitle: profile.jobTitle,
        phone: profile.phone,
        status: profile.status,
        lastLoginAt: profile.lastLoginAt,
        createdAt: profile.createdAt,
        tenant: profile.tenant
          ? {
              id: profile.tenant.id,
              name: profile.tenant.name,
              slug: profile.tenant.slug,
              plan: profile.tenant.plan,
              status: profile.tenant.status,
              industry: profile.tenant.industry,
              country: profile.tenant.country,
              timezone: profile.tenant.timezone,
              seats: profile.tenant.seats,
              settingsJson: profile.tenant.settingsJson,
            }
          : null,
      },
    });
  } catch (err: any) {
    console.error("[auth/profile GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch profile" },
      { status: 500 }
    );
  }
}

// PATCH /api/auth/profile — update name, jobTitle, phone, avatarUrl
export async function PATCH(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { name, firstName, lastName, jobTitle, phone, avatarUrl } = body || {};

    const updated = await db.user.update({
      where: { id: user.id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(firstName !== undefined ? { firstName: firstName || null } : {}),
        ...(lastName !== undefined ? { lastName: lastName || null } : {}),
        ...(jobTitle !== undefined ? { jobTitle: jobTitle || null } : {}),
        ...(phone !== undefined ? { phone: phone || null } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl: avatarUrl || null } : {}),
      },
    });

    return NextResponse.json({
      item: {
        id: updated.id,
        email: updated.email,
        name: updated.name,
        firstName: updated.firstName,
        lastName: updated.lastName,
        avatarUrl: updated.avatarUrl,
        role: updated.role,
        jobTitle: updated.jobTitle,
        phone: updated.phone,
      },
    });
  } catch (err: any) {
    console.error("[auth/profile PATCH]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update profile" },
      { status: 500 }
    );
  }
}
