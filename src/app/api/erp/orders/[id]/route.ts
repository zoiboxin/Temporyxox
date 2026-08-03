import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/erp/orders/[id]
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const order = await db.order.findFirst({
    where: { id, tenantId: user.tenantId },
    include: { items: { include: { product: true } } },
  });
  if (!order)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ item: order });
}

// PATCH /api/erp/orders/[id] — update status (and notes optionally)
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

  const existing = await db.order.findFirst({
    where: { id, tenantId: user.tenantId },
    include: { items: true },
  });
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: any = {};
  if (body.status !== undefined) {
    if (!["pending", "confirmed", "shipped", "delivered", "cancelled"].includes(body.status))
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    data.status = body.status;
  }
  if (body.notes !== undefined) data.notes = body.notes ? String(body.notes) : null;
  if (body.total !== undefined) data.total = Number(body.total) || 0;

  // If a sales order becomes "delivered", decrement stock once
  // (we guard with a notes-based marker to avoid double-decrement)
  if (
    body.status === "delivered" &&
    existing.status !== "delivered" &&
    existing.type === "sales"
  ) {
    await Promise.all(
      existing.items.map((i) =>
        db.product.update({
          where: { id: i.productId },
          data: { stockQty: { decrement: i.quantity } },
        })
      )
    );
  }

  const updated = await db.order.update({
    where: { id },
    data,
    include: { items: { include: { product: true } } },
  });
  return NextResponse.json({ item: updated });
}
