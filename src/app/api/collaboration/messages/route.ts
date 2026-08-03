import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/collaboration/messages?channelId=...&cursor=...&limit=...
export async function GET(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const channelId = searchParams.get("channelId");
  if (!channelId)
    return NextResponse.json(
      { error: "channelId query param is required" },
      { status: 400 }
    );

  // Make sure channel belongs to tenant
  const channel = await db.channel.findFirst({
    where: { id: channelId, tenantId: user.tenantId },
  });
  if (!channel)
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });

  const limit = Math.min(
    Number(searchParams.get("limit") || "50"),
    100
  );
  const cursor = searchParams.get("cursor");

  const items = await db.message.findMany({
    where: { channelId },
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    ...(cursor
      ? { cursor: { id: cursor }, skip: 1 }
      : {}),
    include: {
      user: {
        select: {
          id: true,
          name: true,
          firstName: true,
          lastName: true,
          avatarUrl: true,
        },
      },
    },
  });

  let nextCursor: string | null = null;
  if (items.length > limit) {
    const next = items.pop()!;
    nextCursor = next.id;
  }

  // reverse to chronological (oldest first) for UI
  const ordered = items.reverse();

  return NextResponse.json({
    items: ordered,
    nextCursor,
    channel: {
      id: channel.id,
      name: channel.name,
      topic: channel.topic,
      type: channel.type,
      description: channel.description,
    },
  });
}

// POST /api/collaboration/messages
// Body: { channelId, content, type? }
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

  const channelId = (body.channelId || "").toString();
  const content = (body.content || "").toString().trim();
  if (!channelId || !content)
    return NextResponse.json(
      { error: "channelId and content are required" },
      { status: 400 }
    );

  // Make sure channel belongs to tenant
  const channel = await db.channel.findFirst({
    where: { id: channelId, tenantId: user.tenantId },
  });
  if (!channel)
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });

  const type = ["text", "system", "file"].includes(body.type)
    ? body.type
    : "text";

  const message = await db.message.create({
    data: {
      channelId,
      userId: user.id,
      content,
      type,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          firstName: true,
          lastName: true,
          avatarUrl: true,
        },
      },
    },
  });

  return NextResponse.json({ item: message }, { status: 201 });
}
