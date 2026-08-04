import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const items = await db.poll.findMany({
    where: {
      tenantId: user.tenantId,
      ...(status ? { status } : {}),
    },
    include: {
      options: {
        include: { _count: { select: { votes: true } } },
        orderBy: { order: "asc" },
      },
      _count: { select: { options: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Get total votes per poll
  const enriched = await Promise.all(
    items.map(async (p) => {
      const totalVotes = await db.pollVote.count({
        where: { option: { pollId: p.id } },
      });
      const userVote = await db.pollVote.findFirst({
        where: { option: { pollId: p.id }, userId: user.id },
      });
      return { ...p, totalVotes, userVoted: !!userVote, userVoteOptionId: userVote?.optionId || null };
    })
  );

  return NextResponse.json({ items: enriched });
}

export async function POST(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  const poll = await db.poll.create({
    data: {
      tenantId: user.tenantId,
      question: body.question,
      description: body.description || null,
      type: body.type || "poll",
      status: "active",
      anonymous: body.anonymous !== undefined ? body.anonymous : true,
      createdBy: user.id,
      closesAt: body.closesAt ? new Date(body.closesAt) : null,
      options: {
        create: (body.options || []).map((opt: any, i: number) => ({
          text: opt.text,
          color: opt.color || ["#107C10", "#0078D4", "#D83B01", "#5C2D91", "#FFB900"][i % 5],
          order: i,
        })),
      },
    },
    include: { options: true },
  });

  return NextResponse.json({ item: poll }, { status: 201 });
}

// Vote on a poll
export async function PATCH(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { optionId, pollId } = body;

  // Remove any existing vote by this user on this poll
  const existing = await db.pollVote.findFirst({
    where: { option: { pollId }, userId: user.id },
  });
  if (existing) {
    await db.pollVote.delete({ where: { id: existing.id } });
  }

  // Create new vote
  const vote = await db.pollVote.create({
    data: { optionId, userId: user.id },
  });

  return NextResponse.json({ ok: true, vote });
}
