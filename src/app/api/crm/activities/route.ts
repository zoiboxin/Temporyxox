import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/crm/activities — list activities
export async function GET(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "";
    const status = searchParams.get("status") || "";
    const customerId = searchParams.get("customerId") || "";

    const items = await db.activity.findMany({
      where: {
        tenantId: user.tenantId,
        ...(type ? { type } : {}),
        ...(status ? { status } : {}),
        ...(customerId ? { customerId } : {}),
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        customer: { select: { id: true, name: true, company: true } },
      },
      orderBy: [{ createdAt: "desc" }],
      take: 200,
    });

    return NextResponse.json({ items });
  } catch (err: any) {
    console.error("[CRM/activities GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch activities" },
      { status: 500 }
    );
  }
}

// POST /api/crm/activities — create activity
export async function POST(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { type, title, description, status, dueDate, customerId } = body || {};

    if (!type || !title)
      return NextResponse.json(
        { error: "Activity type and title required" },
        { status: 400 }
      );

    const activity = await db.activity.create({
      data: {
        tenantId: user.tenantId,
        userId: user.id,
        type,
        title,
        description: description || null,
        status: status || "planned",
        dueDate: dueDate ? new Date(dueDate) : null,
        customerId: customerId || null,
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        customer: { select: { id: true, name: true, company: true } },
      },
    });

    return NextResponse.json({ item: activity }, { status: 201 });
  } catch (err: any) {
    console.error("[CRM/activities POST]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create activity" },
      { status: 500 }
    );
  }
}
