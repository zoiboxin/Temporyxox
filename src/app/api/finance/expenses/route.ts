import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const status = searchParams.get("status");
  const items = await db.expense.findMany({
    where: {
      tenantId: user.tenantId,
      ...(category ? { category } : {}),
      ...(status ? { status } : {}),
    },
    orderBy: { date: "desc" },
  });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const item = await db.expense.create({
    data: {
      tenantId: user.tenantId,
      category: body.category,
      description: body.description,
      amount: body.amount,
      currency: body.currency || "USD",
      date: body.date ? new Date(body.date) : new Date(),
      vendor: body.vendor || null,
      status: body.status || "pending",
      submittedBy: user.id,
    },
  });
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { id, status } = body;
  const item = await db.expense.update({
    where: { id },
    data: { status },
  });
  return NextResponse.json({ item });
}
