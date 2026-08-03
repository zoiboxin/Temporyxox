import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/collaboration/channels
// Returns all channels for the current tenant, with last message + counts.
export async function GET() {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const channels = await db.channel.findMany({
    where: { tenantId: user.tenantId },
    orderBy: [{ name: "asc" }],
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          content: true,
          createdAt: true,
          userId: true,
          type: true,
          user: { select: { id: true, name: true, avatarUrl: true } },
        },
      },
      _count: { select: { messages: true } },
    },
  });

  // Count distinct authors as a proxy for "members" since there is no
  // explicit ChannelMember model in the schema.
  const channelsWithMeta = await Promise.all(
    channels.map(async (c) => {
      const distinctAuthors = await db.message.findMany({
        where: { channelId: c.id, userId: { not: null } },
        distinct: ["userId"],
        select: { userId: true },
      });
      return {
        id: c.id,
        name: c.name,
        type: c.type,
        description: c.description,
        topic: c.topic,
        createdAt: c.createdAt,
        lastMessage: c.messages[0] || null,
        messageCount: c._count.messages,
        memberCount: distinctAuthors.length,
      };
    })
  );

  return NextResponse.json({ items: channelsWithMeta });
}

// POST /api/collaboration/channels
// Body: { name, type?, description?, topic? }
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

  const name = (body.name || "").toString().trim().toLowerCase().replace(/\s+/g, "-");
  if (!name)
    return NextResponse.json({ error: "Channel name is required" }, { status: 400 });

  const type = ["public", "private", "direct"].includes(body.type)
    ? body.type
    : "public";

  // uniqueness per tenant
  const existing = await db.channel.findFirst({
    where: { tenantId: user.tenantId, name },
  });
  if (existing)
    return NextResponse.json(
      { error: `Channel #${name} already exists` },
      { status: 409 }
    );

  const channel = await db.channel.create({
    data: {
      tenantId: user.tenantId,
      name,
      type,
      description: body.description?.toString() || null,
      topic: body.topic?.toString() || null,
    },
  });

  // System message announcing the channel creation
  await db.message.create({
    data: {
      channelId: channel.id,
      userId: user.id,
      content: `#${name} was created by ${user.name}`,
      type: "system",
    },
  });

  return NextResponse.json({ item: channel }, { status: 201 });
}
