import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/erp/suppliers
export async function GET() {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const suppliers = await db.supplier.findMany({
    where: { tenantId: user.tenantId },
    orderBy: [{ name: "asc" }],
  });

  return NextResponse.json({ items: suppliers });
}

// POST /api/erp/suppliers
export async function POST(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = (body.name || "").toString().trim();
  if (!name)
    return NextResponse.json({ error: "Name required" }, { status: 400 });

  const rating = Math.max(0, Math.min(5, Number(body.rating) || 0));

  const supplier = await db.supplier.create({
    data: {
      tenantId: user.tenantId,
      name,
      email: body.email?.toString() || null,
      phone: body.phone?.toString() || null,
      contactPerson: body.contactPerson?.toString() || null,
      address: body.address?.toString() || null,
      rating,
      status: body.status === "inactive" ? "inactive" : "active",
    },
  });

  return NextResponse.json({ item: supplier }, { status: 201 });
}
