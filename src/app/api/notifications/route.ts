import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET() {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ items: [] });

  const items = await db.notification.findMany({
    where: {
      tenantId: user.tenantId,
      OR: [{ userId: user.id }, { userId: null }],
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ items });
}

export async function PATCH(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { id, read } = body;
  if (id === "all") {
    await db.notification.updateMany({
      where: { tenantId: user.tenantId, OR: [{ userId: user.id }, { userId: null }] },
      data: { read: !!read },
    });
    return NextResponse.json({ ok: true });
  }
  await db.notification.update({
    where: { id },
    data: { read: !!read },
  });
  return NextResponse.json({ ok: true });
}
