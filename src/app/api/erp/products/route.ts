import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/erp/products?search=...&category=...
export async function GET(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const search = url.searchParams.get("search")?.trim() || "";
  const category = url.searchParams.get("category")?.trim() || "";
  const status = url.searchParams.get("status")?.trim() || "";

  const where: any = { tenantId: user.tenantId };
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { sku: { contains: search } },
      { description: { contains: search } },
    ];
  }
  if (category) where.category = category;
  if (status) where.status = status;

  const products = await db.product.findMany({
    where,
    orderBy: [{ name: "asc" }],
    take: 200,
  });

  return NextResponse.json({ items: products });
}

// POST /api/erp/products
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
  const sku = (body.sku || "").toString().trim();
  if (!name) return NextResponse.json({ error: "Name required" }, { status: 400 });
  if (!sku) return NextResponse.json({ error: "SKU required" }, { status: 400 });

  // uniqueness per tenant
  const dup = await db.product.findFirst({
    where: { tenantId: user.tenantId, sku },
  });
  if (dup)
    return NextResponse.json(
      { error: `SKU ${sku} already exists` },
      { status: 409 }
    );

  const product = await db.product.create({
    data: {
      tenantId: user.tenantId,
      sku,
      name,
      description: body.description?.toString() || null,
      category: body.category?.toString() || null,
      price: Number(body.price) || 0,
      cost: Number(body.cost) || 0,
      unit: body.unit?.toString() || "pcs",
      stockQty: Number(body.stockQty) || 0,
      reorderLevel: Number(body.reorderLevel) || 0,
      status: body.status === "discontinued" ? "discontinued" : "active",
    },
  });

  return NextResponse.json({ item: product }, { status: 201 });
}
