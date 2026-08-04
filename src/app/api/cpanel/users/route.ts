import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const users = await db.user.findMany({
    include: { tenant: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    items: users.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      jobTitle: u.jobTitle,
      status: u.status,
      avatarUrl: u.avatarUrl,
      lastLoginAt: u.lastLoginAt,
      tenantName: (u.tenant as any)?.name || "—",
      tenantSlug: (u.tenant as any)?.slug || "—",
      createdAt: u.createdAt,
    })),
    stats: {
      total: users.length,
      active: users.filter(u => u.status === "active").length,
      admins: users.filter(u => u.role === "owner" || u.role === "admin").length,
    },
  });
}
