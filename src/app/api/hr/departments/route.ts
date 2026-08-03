import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/hr/departments — list with employee counts
export async function GET() {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const departments = await db.department.findMany({
      where: { tenantId: user.tenantId },
      include: {
        _count: { select: { employees: true } },
      },
      orderBy: [{ name: "asc" }],
    });

    return NextResponse.json({ items: departments });
  } catch (err: any) {
    console.error("[HR/departments GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch departments" },
      { status: 500 }
    );
  }
}

// POST /api/hr/departments — create
export async function POST(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { name, description, color } = body || {};
    if (!name)
      return NextResponse.json({ error: "Department name required" }, { status: 400 });

    const dept = await db.department.create({
      data: {
        tenantId: user.tenantId,
        name,
        description: description || null,
        color: color || "#0078D4",
      },
      include: { _count: { select: { employees: true } } },
    });

    return NextResponse.json({ item: dept }, { status: 201 });
  } catch (err: any) {
    console.error("[HR/departments POST]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create department" },
      { status: 500 }
    );
  }
}
