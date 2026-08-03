import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/projects/tasks?projectId=X&status=Y
export async function GET(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const projectId = url.searchParams.get("projectId")?.trim() || "";
  const status = url.searchParams.get("status")?.trim() || "";
  const assigneeId = url.searchParams.get("assigneeId")?.trim() || "";

  const where: any = { project: { tenantId: user.tenantId } };
  if (projectId) where.projectId = projectId;
  if (status) where.status = status;
  if (assigneeId) where.assigneeId = assigneeId;

  const tasks = await db.task.findMany({
    where,
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    include: {
      assignee: { select: { id: true, name: true, avatarUrl: true } },
      creator: { select: { id: true, name: true } },
      project: { select: { id: true, name: true, key: true, color: true } },
    },
  });

  return NextResponse.json({ items: tasks });
}

// POST /api/projects/tasks
// Body: { projectId, title, description?, status?, priority?, type?, assigneeId?, dueDate?, estimate?, labelsJson? }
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

  const projectId = (body.projectId || "").toString().trim();
  const title = (body.title || "").toString().trim();
  if (!projectId)
    return NextResponse.json({ error: "projectId required" }, { status: 400 });
  if (!title)
    return NextResponse.json({ error: "Task title required" }, { status: 400 });

  // Ensure project belongs to tenant
  const project = await db.project.findFirst({
    where: { id: projectId, tenantId: user.tenantId },
  });
  if (!project)
    return NextResponse.json({ error: "Project not found" }, { status: 404 });

  // Compute next order within target status
  const status = ["todo", "in-progress", "review", "done", "blocked"].includes(body.status)
    ? body.status
    : "todo";
  const countInStatus = await db.task.count({
    where: { projectId, status },
  });

  const task = await db.task.create({
    data: {
      projectId,
      title,
      description: body.description?.toString() || null,
      status,
      priority: ["low", "medium", "high", "urgent"].includes(body.priority)
        ? body.priority
        : "medium",
      type: ["task", "bug", "story", "epic"].includes(body.type)
        ? body.type
        : "task",
      assigneeId: body.assigneeId?.toString() || null,
      creatorId: user.id,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      estimate: body.estimate !== undefined ? Number(body.estimate) : null,
      spent: 0,
      order: countInStatus, // append at end
      labelsJson: body.labelsJson?.toString() || null,
    },
    include: {
      assignee: { select: { id: true, name: true, avatarUrl: true } },
      creator: { select: { id: true, name: true } },
      project: { select: { id: true, name: true, key: true, color: true } },
    },
  });

  return NextResponse.json({ item: task }, { status: 201 });
}

// PATCH /api/projects/tasks
// Body: { id, status?, order?, title?, description?, priority?, type?, assigneeId?, dueDate? }
export async function PATCH(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = (body.id || "").toString().trim();
  if (!id)
    return NextResponse.json({ error: "Task id required" }, { status: 400 });

  // Tenant scope via project relation
  const existing = await db.task.findFirst({
    where: { id, project: { tenantId: user.tenantId } },
  });
  if (!existing)
    return NextResponse.json({ error: "Task not found" }, { status: 404 });

  const data: any = {};
  if (body.status !== undefined) {
    if (["todo", "in-progress", "review", "done", "blocked"].includes(body.status))
      data.status = body.status;
  }
  if (body.order !== undefined) data.order = Number(body.order) || 0;
  if (body.title !== undefined) data.title = String(body.title);
  if (body.description !== undefined)
    data.description = body.description ? String(body.description) : null;
  if (body.priority !== undefined) {
    if (["low", "medium", "high", "urgent"].includes(body.priority))
      data.priority = body.priority;
  }
  if (body.type !== undefined) {
    if (["task", "bug", "story", "epic"].includes(body.type))
      data.type = body.type;
  }
  if (body.assigneeId !== undefined)
    data.assigneeId = body.assigneeId ? String(body.assigneeId) : null;
  if (body.dueDate !== undefined)
    data.dueDate = body.dueDate ? new Date(body.dueDate) : null;
  if (body.estimate !== undefined)
    data.estimate = body.estimate === null ? null : Number(body.estimate);
  if (body.spent !== undefined) data.spent = Number(body.spent) || 0;
  if (body.labelsJson !== undefined) data.labelsJson = body.labelsJson;

  const updated = await db.task.update({
    where: { id },
    data,
    include: {
      assignee: { select: { id: true, name: true, avatarUrl: true } },
      creator: { select: { id: true, name: true } },
      project: { select: { id: true, name: true, key: true, color: true } },
    },
  });

  // Recompute project progress when status changes
  if (body.status !== undefined) {
    const allTasks = await db.task.findMany({
      where: { projectId: existing.projectId },
      select: { status: true },
    });
    const done = allTasks.filter((t) => t.status === "done").length;
    const progress = allTasks.length
      ? Math.round((done / allTasks.length) * 100)
      : 0;
    await db.project.update({
      where: { id: existing.projectId },
      data: { progress },
    });
  }

  return NextResponse.json({ item: updated });
}
