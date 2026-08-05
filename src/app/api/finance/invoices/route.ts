import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const type = searchParams.get("type");
  const items = await db.invoice.findMany({
    where: {
      tenantId: user.tenantId,
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
    },
    orderBy: { issueDate: "desc" },
  });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const count = await db.invoice.count({ where: { tenantId: user.tenantId } });
  const invoiceNo = body.invoiceNo || `${body.type === "purchase" ? "PUR" : "INV"}-2025-${String(count + 1).padStart(3, "0")}`;
  const items = body.items || [];
  const subtotal = items.reduce((s: number, it: any) => s + (it.qty * it.price || 0), 0) || body.subtotal || 0;
  const taxAmount = subtotal * (body.taxRate || 0) / 100;
  const total = subtotal + taxAmount - (body.discount || 0);
  const inv = await db.invoice.create({
    data: {
      tenantId: user.tenantId,
      invoiceNo,
      customerId: body.customerId || null,
      supplierId: body.supplierId || null,
      type: body.type || "sales",
      status: body.status || "draft",
      issueDate: body.issueDate ? new Date(body.issueDate) : new Date(),
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      subtotal,
      taxRate: body.taxRate || 0,
      taxAmount,
      discount: body.discount || 0,
      total,
      paidAmount: body.paidAmount || 0,
      currency: body.currency || "USD",
      notes: body.notes || null,
      itemsJson: JSON.stringify(items),
    },
  });
  return NextResponse.json({ item: inv }, { status: 201 });
}
