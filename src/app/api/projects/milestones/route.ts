import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/projects/milestones?projectId=X
export async function GET(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const projectId = url.searchParams.get("projectId")?.trim() || "";

  const where: any = { project: { tenantId: user.tenantId } };
  if (projectId) where.projectId = projectId;

  const milestones = await db.milestone.findMany({
    where,
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
    include: {
      project: { select: { id: true, name: true, key: true, color: true } },
    },
  });

  return NextResponse.json({ items: milestones });
}

// POST /api/projects/milestones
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
    return NextResponse.json({ error: "Milestone title required" }, { status: 400 });

  const project = await db.project.findFirst({
    where: { id: projectId, tenantId: user.tenantId },
  });
  if (!project)
    return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const milestone = await db.milestone.create({
    data: {
      projectId,
      title,
      description: body.description?.toString() || null,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      status: body.status === "closed" ? "closed" : "open",
    },
    include: {
      project: { select: { id: true, name: true, key: true, color: true } },
    },
  });

  return NextResponse.json({ item: milestone }, { status: 201 });
}

// PATCH /api/projects/milestones
// Body: { id, title?, description?, dueDate?, status? }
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
    return NextResponse.json({ error: "id required" }, { status: 400 });

  const existing = await db.milestone.findFirst({
    where: { id, project: { tenantId: user.tenantId } },
  });
  if (!existing)
    return NextResponse.json({ error: "Milestone not found" }, { status: 404 });

  const data: any = {};
  if (body.title !== undefined) data.title = String(body.title);
  if (body.description !== undefined)
    data.description = body.description ? String(body.description) : null;
  if (body.dueDate !== undefined)
    data.dueDate = body.dueDate ? new Date(body.dueDate) : null;
  if (body.status !== undefined)
    data.status = body.status === "closed" ? "closed" : "open";

  const updated = await db.milestone.update({
    where: { id },
    data,
    include: {
      project: { select: { id: true, name: true, key: true, color: true } },
    },
  });

  return NextResponse.json({ item: updated });
}
