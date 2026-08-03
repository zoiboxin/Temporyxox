import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/projects?status=...
export async function GET(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const status = url.searchParams.get("status")?.trim() || "";

  const where: any = { tenantId: user.tenantId };
  if (status) where.status = status;

  const projects = await db.project.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }],
    include: {
      _count: { select: { tasks: true, milestones: true } },
    },
  });

  // Annotate with task progress
  const enriched = await Promise.all(
    projects.map(async (p) => {
      const tasks = await db.task.findMany({
        where: { projectId: p.id },
        select: { status: true },
      });
      const done = tasks.filter((t) => t.status === "done").length;
      const completionRate = tasks.length
        ? Math.round((done / tasks.length) * 100)
        : 0;
      return {
        ...p,
        taskCount: tasks.length,
        doneCount: done,
        milestoneCount: p._count.milestones,
        completionRate,
        _count: undefined,
      };
    })
  );

  return NextResponse.json({ items: enriched });
}

// POST /api/projects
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
  if (!name)
    return NextResponse.json({ error: "Project name required" }, { status: 400 });

  // Auto-generate key from name if not provided (e.g. "Mobile App" -> "MOB")
  let key = (body.key || "").toString().trim().toUpperCase();
  if (!key) {
    const words = name.split(/\s+/).filter(Boolean);
    if (words.length === 1) key = words[0].slice(0, 3).toUpperCase();
    else key = words.slice(0, 3).map((w) => w[0]).join("").toUpperCase();
    if (!key) key = "PRJ";
  }
  // Ensure uniqueness per tenant
  const existing = await db.project.findFirst({
    where: { tenantId: user.tenantId, key },
  });
  if (existing) {
    const suffix = Math.floor(Math.random() * 90 + 10);
    key = `${key.slice(0, 3)}${suffix}`;
  }

  const project = await db.project.create({
    data: {
      tenantId: user.tenantId,
      name,
      key,
      description: body.description?.toString() || null,
      status: ["planning", "active", "on-hold", "completed", "archived"].includes(body.status)
        ? body.status
        : "planning",
      priority: ["low", "medium", "high", "critical"].includes(body.priority)
        ? body.priority
        : "medium",
      startDate: body.startDate ? new Date(body.startDate) : null,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      progress: Math.max(0, Math.min(100, Number(body.progress) || 0)),
      budget: body.budget !== undefined ? Number(body.budget) : null,
      color: body.color?.toString() || "#5C2D91",
    },
  });

  return NextResponse.json({ item: project }, { status: 201 });
}
