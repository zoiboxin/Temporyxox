import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/erp/products/[id]
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const product = await db.product.findFirst({
    where: { id, tenantId: user.tenantId },
  });
  if (!product)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ item: product });
}

// PATCH /api/erp/products/[id]
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const existing = await db.product.findFirst({
    where: { id, tenantId: user.tenantId },
  });
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: any = {};
  if (body.name !== undefined) data.name = String(body.name);
  if (body.sku !== undefined) data.sku = String(body.sku);
  if (body.description !== undefined)
    data.description = body.description ? String(body.description) : null;
  if (body.category !== undefined)
    data.category = body.category ? String(body.category) : null;
  if (body.price !== undefined) data.price = Number(body.price) || 0;
  if (body.cost !== undefined) data.cost = Number(body.cost) || 0;
  if (body.unit !== undefined) data.unit = String(body.unit);
  if (body.stockQty !== undefined)
    data.stockQty = Number(body.stockQty) || 0;
  if (body.reorderLevel !== undefined)
    data.reorderLevel = Number(body.reorderLevel) || 0;
  if (body.status !== undefined)
    data.status = body.status === "discontinued" ? "discontinued" : "active";

  const updated = await db.product.update({ where: { id }, data });
  return NextResponse.json({ item: updated });
}

// DELETE /api/erp/products/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await db.product.findFirst({
    where: { id, tenantId: user.tenantId },
  });
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.product.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
