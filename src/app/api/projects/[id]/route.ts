import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/projects/[id]
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const project = await db.project.findFirst({
    where: { id, tenantId: user.tenantId },
    include: {
      tasks: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        include: {
          assignee: { select: { id: true, name: true, avatarUrl: true } },
          creator: { select: { id: true, name: true } },
        },
      },
      milestones: { orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }] },
    },
  });
  if (!project)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ item: project });
}

// PATCH /api/projects/[id]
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

  const existing = await db.project.findFirst({
    where: { id, tenantId: user.tenantId },
  });
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: any = {};
  if (body.name !== undefined) data.name = String(body.name);
  if (body.description !== undefined)
    data.description = body.description ? String(body.description) : null;
  if (body.status !== undefined) {
    if (["planning", "active", "on-hold", "completed", "archived"].includes(body.status))
      data.status = body.status;
  }
  if (body.priority !== undefined) {
    if (["low", "medium", "high", "critical"].includes(body.priority))
      data.priority = body.priority;
  }
  if (body.startDate !== undefined)
    data.startDate = body.startDate ? new Date(body.startDate) : null;
  if (body.dueDate !== undefined)
    data.dueDate = body.dueDate ? new Date(body.dueDate) : null;
  if (body.progress !== undefined)
    data.progress = Math.max(0, Math.min(100, Number(body.progress) || 0));
  if (body.budget !== undefined)
    data.budget = body.budget === null ? null : Number(body.budget);
  if (body.color !== undefined) data.color = String(body.color);

  const updated = await db.project.update({ where: { id }, data });
  return NextResponse.json({ item: updated });
}

// DELETE /api/projects/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await db.project.findFirst({
    where: { id, tenantId: user.tenantId },
  });
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.project.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
