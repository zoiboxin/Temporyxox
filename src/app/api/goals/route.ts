import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const type = searchParams.get("type");

  const items = await db.goal.findMany({
    where: {
      tenantId: user.tenantId,
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
    },
    include: { children: true },
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  // Auto-calculate progress from currentValue/targetValue if both provided
  let progress = body.progress || 0;
  if (body.targetValue && body.currentValue !== undefined) {
    progress = Math.min(Math.round((body.currentValue / body.targetValue) * 100), 100);
  }

  const item = await db.goal.create({
    data: {
      tenantId: user.tenantId,
      title: body.title,
      description: body.description || null,
      type: body.type || "objective",
      ownerId: user.id,
      parentId: body.parentId || null,
      priority: body.priority || "medium",
      progress,
      targetValue: body.targetValue || null,
      currentValue: body.currentValue || 0,
      unit: body.unit || null,
      startDate: body.startDate ? new Date(body.startDate) : new Date(),
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
    },
  });
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { id, ...rest } = body;

  let progress = rest.progress;
  if (rest.targetValue !== undefined && rest.currentValue !== undefined && rest.targetValue) {
    progress = Math.min(Math.round((rest.currentValue / rest.targetValue) * 100), 100);
  }

  const data: any = {};
  if (rest.title !== undefined) data.title = rest.title;
  if (rest.description !== undefined) data.description = rest.description;
  if (rest.status !== undefined) {
    data.status = rest.status;
    if (rest.status === "completed") data.completedAt = new Date();
  }
  if (rest.priority !== undefined) data.priority = rest.priority;
  if (progress !== undefined) data.progress = progress;
  if (rest.currentValue !== undefined) data.currentValue = rest.currentValue;
  if (rest.targetValue !== undefined) data.targetValue = rest.targetValue;
  if (rest.dueDate !== undefined) data.dueDate = rest.dueDate ? new Date(rest.dueDate) : null;

  const item = await db.goal.update({ where: { id }, data });
  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await db.goal.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
