import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

const STAGES = [
  "prospecting",
  "qualification",
  "proposal",
  "negotiation",
  "closed-won",
  "closed-lost",
] as const;

// GET /api/crm/deals — list grouped by stage
export async function GET(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const grouped = searchParams.get("grouped") === "true";

    const items = await db.deal.findMany({
      where: { tenantId: user.tenantId },
      include: {
        customer: {
          select: { id: true, name: true, company: true },
        },
      },
      orderBy: [{ createdAt: "desc" }],
    });

    if (grouped) {
      const groups: Record<string, any[]> = {};
      STAGES.forEach((s) => (groups[s] = []));
      items.forEach((d) => {
        if (groups[d.stage]) groups[d.stage].push(d);
        else groups[d.stage] = [d];
      });
      const totalValue = items.reduce((s, d) => s + d.value, 0);
      const wonValue = items
        .filter((d) => d.stage === "closed-won")
        .reduce((s, d) => s + d.value, 0);
      return NextResponse.json({ groups, items, totalValue, wonValue });
    }

    return NextResponse.json({ items });
  } catch (err: any) {
    console.error("[CRM/deals GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch deals" },
      { status: 500 }
    );
  }
}

// POST /api/crm/deals — create
export async function POST(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { title, customerId, value, stage, probability, expectedClose, ownerId } =
      body || {};

    if (!title)
      return NextResponse.json({ error: "Deal title required" }, { status: 400 });

    const deal = await db.deal.create({
      data: {
        tenantId: user.tenantId,
        title,
        customerId: customerId || null,
        value: value ? Number(value) : 0,
        stage: stage || "prospecting",
        probability: probability ? Number(probability) : 20,
        expectedClose: expectedClose ? new Date(expectedClose) : null,
        ownerId: ownerId || user.id,
      },
      include: { customer: { select: { id: true, name: true, company: true } } },
    });

    return NextResponse.json({ item: deal }, { status: 201 });
  } catch (err: any) {
    console.error("[CRM/deals POST]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create deal" },
      { status: 500 }
    );
  }
}

// PATCH /api/crm/deals — update stage / fields
export async function PATCH(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { id, stage, value, probability, expectedClose, ownerId, title, customerId } =
      body || {};

    if (!id)
      return NextResponse.json({ error: "Deal id required" }, { status: 400 });

    const existing = await db.deal.findFirst({
      where: { id, tenantId: user.tenantId },
    });
    if (!existing)
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });

    const updated = await db.deal.update({
      where: { id },
      data: {
        ...(stage !== undefined ? { stage } : {}),
        ...(value !== undefined ? { value: Number(value) } : {}),
        ...(probability !== undefined ? { probability: Number(probability) } : {}),
        ...(expectedClose !== undefined
          ? { expectedClose: expectedClose ? new Date(expectedClose) : null }
          : {}),
        ...(ownerId !== undefined ? { ownerId: ownerId || null } : {}),
        ...(title !== undefined ? { title } : {}),
        ...(customerId !== undefined ? { customerId: customerId || null } : {}),
      },
      include: { customer: { select: { id: true, name: true, company: true } } },
    });

    return NextResponse.json({ item: updated });
  } catch (err: any) {
    console.error("[CRM/deals PATCH]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update deal" },
      { status: 500 }
    );
  }
}
