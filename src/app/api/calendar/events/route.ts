import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const items = await db.calendarEvent.findMany({
    where: {
      tenantId: user.tenantId,
      ...(from || to
        ? {
            start: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    },
    orderBy: { start: "asc" },
  });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const item = await db.calendarEvent.create({
    data: {
      tenantId: user.tenantId,
      title: body.title,
      description: body.description || null,
      type: body.type || "meeting",
      start: new Date(body.start),
      end: body.end ? new Date(body.end) : null,
      allDay: body.allDay || false,
      location: body.location || null,
      organizerId: user.id,
      color: body.color || "#0078D4",
      attendeesJson: body.attendees ? JSON.stringify(body.attendees) : null,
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
  if (rest.title !== undefined) data.title = rest.title;
  if (rest.description !== undefined) data.description = rest.description;
  if (rest.start !== undefined) data.start = new Date(rest.start);
  if (rest.end !== undefined) data.end = rest.end ? new Date(rest.end) : null;
  if (rest.location !== undefined) data.location = rest.location;
  if (rest.color !== undefined) data.color = rest.color;
  if (rest.type !== undefined) data.type = rest.type;
  const item = await db.calendarEvent.update({ where: { id }, data });
  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await db.calendarEvent.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
