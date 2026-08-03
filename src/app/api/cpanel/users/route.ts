import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "owner" && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() || "";
  const role = url.searchParams.get("role")?.trim() || "";
  const status = url.searchParams.get("status")?.trim() || "";

  const where: any = {};
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { email: { contains: q } },
    ];
  }
  if (role) where.role = role;
  if (status) where.status = status;

  const users = await db.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { tenant: true },
    take: 500,
  });

  const items = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    jobTitle: u.jobTitle,
    status: u.status,
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
    tenantId: u.tenantId,
    tenantName: u.tenant?.name,
    tenantSlug: u.tenant?.slug,
    plan: u.tenant?.plan,
  }));

  return NextResponse.json({ items, total: items.length });
}
