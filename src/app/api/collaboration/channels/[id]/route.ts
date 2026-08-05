import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/collaboration/channels/[id] — channel detail with member count
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const channel = await db.channel.findFirst({
    where: { id, tenantId: user.tenantId },
    include: {
      _count: { select: { messages: true } },
    },
  });
  if (!channel)
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });

  // Distinct authors of messages in this channel (proxy for "members")
  const distinctAuthors = await db.message.findMany({
    where: { channelId: channel.id, userId: { not: null } },
    distinct: ["userId"],
    select: {
      userId: true,
      user: {
        select: {
          id: true,
          name: true,
          firstName: true,
          lastName: true,
          avatarUrl: true,
          jobTitle: true,
        },
      },
    },
  });

  const members = distinctAuthors
    .map((d) => d.user)
    .filter(Boolean)
    .filter(
      (u, idx, self) => self.findIndex((x) => x.id === u!.id) === idx
    ) as NonNullable<typeof distinctAuthors[number]["user"]>[];

  // Pinned messages — approximated by the most recent system messages
  const pinned = await db.message.findMany({
    where: { channelId: channel.id, type: "system" },
    orderBy: { createdAt: "desc" },
    take: 3,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
        },
      },
    },
  });

  return NextResponse.json({
    item: {
      id: channel.id,
      name: channel.name,
      type: channel.type,
      description: channel.description,
      topic: channel.topic,
      createdAt: channel.createdAt,
      messageCount: channel._count.messages,
      memberCount: members.length,
      members: members.map((m) => ({
        id: m.id,
        name: m.name,
        firstName: m.firstName,
        lastName: m.lastName,
        avatarUrl: m.avatarUrl,
        jobTitle: m.jobTitle,
      })),
      pinned,
    },
  });
}

// PATCH /api/collaboration/channels/[id] — update channel meta
export async function PATCH(
  req: NextRequest,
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

  const channel = await db.channel.findFirst({
    where: { id, tenantId: user.tenantId },
  });
  if (!channel)
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });

  const data: any = {};
  if (typeof body.topic === "string") data.topic = body.topic.trim() || null;
  if (typeof body.description === "string")
    data.description = body.description.trim() || null;
  if (typeof body.name === "string" && body.name.trim()) {
    const newName = body.name.trim().toLowerCase().replace(/\s+/g, "-");
    const dupe = await db.channel.findFirst({
      where: {
        tenantId: user.tenantId,
        name: newName,
        NOT: { id: channel.id },
      },
    });
    if (dupe)
      return NextResponse.json(
        { error: `Channel #${newName} already exists` },
        { status: 409 }
      );
    data.name = newName;
  }

  const updated = await db.channel.update({
    where: { id: channel.id },
    data,
  });

  return NextResponse.json({ item: updated });
}
