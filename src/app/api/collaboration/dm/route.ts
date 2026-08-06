import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

/* ═══════════════════════════════════════════════════════════════
   Direct Messages API — Create or fetch a DM channel between users

   POST /api/collaboration/dm
   Body: { recipientUserId: string }
   → Creates a DM channel (type="direct") if one doesn't exist,
     or returns the existing one. Channel name = "dm:userA_userB"

   GET /api/collaboration/dm
   → Returns all DM channels for the current user
   ═══════════════════════════════════════════════════════════════ */

// ── GET: List all DM channels for current user ───────────────
export async function GET() {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // DM channels have type="direct" and name starting with "dm:"
    // and containing the user's id
    const dmChannels = await db.channel.findMany({
      where: {
        tenantId: user.tenantId,
        type: "direct",
        name: { contains: user.id },
      },
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            content: true,
            createdAt: true,
            userId: true,
            user: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
        _count: { select: { messages: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    // Enrich with recipient info
    const enriched = await Promise.all(
      dmChannels.map(async (ch) => {
        // Extract recipient ID from channel name "dm:userA_userB"
        const ids = ch.name.replace("dm:", "").split("_");
        const recipientId = ids.find((id) => id !== user.id);
        let recipient = null;
        if (recipientId) {
          recipient = await db.user.findUnique({
            where: { id: recipientId },
            select: { id: true, name: true, email: true, avatarUrl: true, jobTitle: true, status: true },
          });
        }
        return {
          id: ch.id,
          name: ch.name,
          type: ch.type,
          recipient,
          lastMessage: ch.messages[0] || null,
          messageCount: ch._count.messages,
          createdAt: ch.createdAt,
        };
      }),
    );

    return NextResponse.json({ items: enriched });
  } catch (err: any) {
    console.error("[dm GET]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ── POST: Create or get DM channel with a specific user ──────
export async function POST(req: NextRequest) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { recipientUserId } = body as { recipientUserId?: string };

    if (!recipientUserId) {
      return NextResponse.json({ error: "recipientUserId is required" }, { status: 400 });
    }

    if (recipientUserId === user.id) {
      return NextResponse.json({ error: "Cannot DM yourself" }, { status: 400 });
    }

    // Verify recipient exists in same tenant
    const recipient = await db.user.findFirst({
      where: { id: recipientUserId, tenantId: user.tenantId },
      select: { id: true, name: true, email: true, avatarUrl: true, jobTitle: true, status: true },
    });

    if (!recipient) {
      return NextResponse.json({ error: "Recipient not found" }, { status: 404 });
    }

    // DM channel name format: "dm:<userA_id>_<userB_id>" (sorted for consistency)
    const dmName = `dm:${[user.id, recipientUserId].sort().join("_")}`;

    // Check if DM channel already exists
    const existing = await db.channel.findFirst({
      where: { tenantId: user.tenantId, name: dmName, type: "direct" },
    });

    if (existing) {
      return NextResponse.json({
        item: existing,
        recipient,
        message: "DM channel already exists",
      });
    }

    // Create new DM channel
    const channel = await db.channel.create({
      data: {
        tenantId: user.tenantId,
        name: dmName,
        type: "direct",
      },
    });

    return NextResponse.json({
      item: channel,
      recipient,
      message: "DM channel created",
    }, { status: 201 });
  } catch (err: any) {
    console.error("[dm POST]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
