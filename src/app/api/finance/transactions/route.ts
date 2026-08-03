import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const items = await db.transaction.findMany({
    where: {
      tenantId: user.tenantId,
      ...(type ? { type } : {}),
    },
    orderBy: { date: "desc" },
    take: 100,
  });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const item = await db.transaction.create({
    data: {
      tenantId: user.tenantId,
      type: body.type,
      category: body.category,
      description: body.description,
      amount: body.amount,
      currency: body.currency || "USD",
      date: body.date ? new Date(body.date) : new Date(),
      account: body.account || "main",
      reference: body.reference || null,
    },
  });
  return NextResponse.json({ item }, { status: 201 });
}
