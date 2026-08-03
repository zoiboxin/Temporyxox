import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/erp/orders?status=...&type=...
export async function GET(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const status = url.searchParams.get("status")?.trim() || "";
  const type = url.searchParams.get("type")?.trim() || "";

  const where: any = { tenantId: user.tenantId };
  if (status) where.status = status;
  if (type) where.type = type;

  const orders = await db.order.findMany({
    where,
    orderBy: [{ orderDate: "desc" }],
    take: 200,
    include: {
      items: { include: { product: true } },
    },
  });

  return NextResponse.json({ items: orders });
}

// POST /api/erp/orders
// Body: { orderNo?, type, customerId?, supplierId?, status?, currency?, notes?, orderDate?, items: [{ productId, quantity, unitPrice }] }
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

  const type = body.type === "purchase" ? "purchase" : "sales";
  const items: any[] = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0)
    return NextResponse.json({ error: "Order must have at least one item" }, { status: 400 });

  // Validate products belong to tenant
  const productIds = items.map((i) => i.productId).filter(Boolean);
  if (productIds.length !== items.length)
    return NextResponse.json({ error: "Missing productId in items" }, { status: 400 });

  const products = await db.product.findMany({
    where: { id: { in: productIds }, tenantId: user.tenantId },
  });
  if (products.length !== productIds.length)
    return NextResponse.json({ error: "One or more products not found" }, { status: 404 });

  // Compute totals
  const computedItems = items.map((i) => {
    const p = products.find((pp) => pp.id === i.productId)!;
    const qty = Number(i.quantity) || 1;
    const unitPrice = i.unitPrice !== undefined ? Number(i.unitPrice) : p.price;
    return {
      productId: i.productId,
      quantity: qty,
      unitPrice,
      total: qty * unitPrice,
    };
  });
  const total = computedItems.reduce((s, i) => s + i.total, 0);

  // Generate order number if not provided
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const random = Math.floor(1000 + Math.random() * 9000);
  const orderNo = (body.orderNo || `ORD-${type.toUpperCase()}-${dateStr}-${random}`).toString();

  const order = await db.order.create({
    data: {
      tenantId: user.tenantId,
      orderNo,
      type,
      customerId: body.customerId?.toString() || null,
      supplierId: body.supplierId?.toString() || null,
      status: ["pending", "confirmed", "shipped", "delivered", "cancelled"].includes(body.status)
        ? body.status
        : "pending",
      total,
      currency: body.currency?.toString() || "USD",
      orderDate: body.orderDate ? new Date(body.orderDate) : new Date(),
      notes: body.notes?.toString() || null,
      items: { create: computedItems },
    },
    include: { items: { include: { product: true } } },
  });

  // For purchase orders, increment stock on creation
  if (type === "purchase" && order.status !== "cancelled") {
    await Promise.all(
      computedItems.map((i) =>
        db.product.update({
          where: { id: i.productId },
          data: { stockQty: { increment: i.quantity } },
        })
      )
    );
  }

  return NextResponse.json({ item: order }, { status: 201 });
}
