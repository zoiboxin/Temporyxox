import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const tenants = await db.tenant.findMany({
    include: {
      _count: { select: { users: true, employees: true, customers: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    items: tenants.map(t => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      plan: t.plan,
      status: t.status,
      industry: t.industry,
      country: t.country,
      seats: t.seats,
      userCount: (t as any)._count?.users || 0,
      employeeCount: (t as any)._count?.employees || 0,
      customerCount: (t as any)._count?.customers || 0,
      createdAt: t.createdAt,
    })),
    stats: {
      total: tenants.length,
      active: tenants.filter(t => t.status === "active").length,
      trial: tenants.filter(t => t.status === "trial").length,
      suspended: tenants.filter(t => t.status === "suspended").length,
    },
  });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const { id, status } = body;
  const updated = await db.tenant.update({
    where: { id },
    data: { status },
  });
  return NextResponse.json({ item: updated });
}
