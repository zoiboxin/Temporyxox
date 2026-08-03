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
  const status = url.searchParams.get("status")?.trim() || "";
  const plan = url.searchParams.get("plan")?.trim() || "";

  const where: any = {};
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { slug: { contains: q } },
    ];
  }
  if (status) where.status = status;
  if (plan) where.plan = plan;

  const tenants = await db.tenant.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { users: true },
      },
    },
  });

  const items = tenants.map((t) => ({
    id: t.id,
    name: t.name,
    slug: t.slug,
    plan: t.plan,
    status: t.status,
    industry: t.industry,
    country: t.country,
    timezone: t.timezone,
    seats: t.seats,
    userCount: t._count.users,
    createdAt: t.createdAt,
  }));

  return NextResponse.json({ items, total: items.length });
}

export async function PATCH(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "owner" && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { id, status } = body as { id: string; status: string };
  if (!id || !status)
    return NextResponse.json(
      { error: "id and status are required" },
      { status: 400 }
    );

  const updated = await db.tenant.update({
    where: { id },
    data: { status },
  });

  // Audit log
  await db.auditLog.create({
    data: {
      tenantId: user.tenantId,
      userId: user.id,
      action: `tenant.${status}`,
      resource: "tenant",
      resourceId: id,
      detailJson: JSON.stringify({ name: updated.name, status }),
      ip: req.headers.get("x-forwarded-for") || undefined,
    },
  });

  return NextResponse.json({ ok: true, item: updated });
}
