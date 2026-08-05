import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const items = await db.workflow.findMany({
    where: {
      tenantId: user.tenantId,
      ...(status ? { status } : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  const item = await db.workflow.create({
    data: {
      tenantId: user.tenantId,
      name: body.name,
      description: body.description || null,
      trigger: body.trigger,
      triggerModule: body.triggerModule,
      actionsJson: JSON.stringify(body.actions || []),
      status: body.status || "active",
      createdBy: user.id,
    },
  });
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { id, ...rest } = body;

  const data: any = {};
  if (rest.name !== undefined) data.name = rest.name;
  if (rest.description !== undefined) data.description = rest.description;
  if (rest.status !== undefined) data.status = rest.status;
  if (rest.trigger !== undefined) data.trigger = rest.trigger;
  if (rest.triggerModule !== undefined) data.triggerModule = rest.triggerModule;
  if (rest.actions !== undefined) data.actionsJson = JSON.stringify(rest.actions);
  if (rest.runsCount !== undefined) data.runsCount = rest.runsCount;
  if (rest.lastRunAt !== undefined) data.lastRunAt = rest.lastRunAt ? new Date(rest.lastRunAt) : null;

  const item = await db.workflow.update({ where: { id }, data });
  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await db.workflow.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
