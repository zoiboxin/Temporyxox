import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

const STAGES = ["new", "contacted", "qualified", "proposal", "negotiation"] as const;

// GET /api/crm/leads — list (optionally grouped by stage)
export async function GET(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const grouped = searchParams.get("grouped") === "true";
    const q = searchParams.get("q") || "";

    const items = await db.lead.findMany({
      where: {
        tenantId: user.tenantId,
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { email: { contains: q } },
                { company: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }],
    });

    if (grouped) {
      const groups: Record<string, any[]> = {};
      STAGES.forEach((s) => (groups[s] = []));
      items.forEach((l) => {
        if (groups[l.stage]) groups[l.stage].push(l);
        else groups[l.stage] = [l];
      });
      return NextResponse.json({ groups, items });
    }

    return NextResponse.json({ items });
  } catch (err: any) {
    console.error("[CRM/leads GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch leads" },
      { status: 500 }
    );
  }
}

// POST /api/crm/leads — create
export async function POST(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { name, email, phone, company, source, stage, score, value, ownerId, notes } =
      body || {};

    if (!name)
      return NextResponse.json({ error: "Lead name required" }, { status: 400 });

    const lead = await db.lead.create({
      data: {
        tenantId: user.tenantId,
        name,
        email: email || null,
        phone: phone || null,
        company: company || null,
        source: source || null,
        stage: stage || "new",
        score: score ? Number(score) : 0,
        value: value ? Number(value) : 0,
        ownerId: ownerId || user.id,
        notes: notes || null,
      },
    });

    return NextResponse.json({ item: lead }, { status: 201 });
  } catch (err: any) {
    console.error("[CRM/leads POST]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create lead" },
      { status: 500 }
    );
  }
}

// PATCH /api/crm/leads — update stage / fields
export async function PATCH(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { id, stage, score, value, ownerId, notes } = body || {};

    if (!id)
      return NextResponse.json({ error: "Lead id required" }, { status: 400 });

    const existing = await db.lead.findFirst({
      where: { id, tenantId: user.tenantId },
    });
    if (!existing)
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });

    const updated = await db.lead.update({
      where: { id },
      data: {
        ...(stage !== undefined ? { stage } : {}),
        ...(score !== undefined ? { score: Number(score) } : {}),
        ...(value !== undefined ? { value: value ? Number(value) : 0 } : {}),
        ...(ownerId !== undefined ? { ownerId: ownerId || null } : {}),
        ...(notes !== undefined ? { notes: notes || null } : {}),
      },
    });

    return NextResponse.json({ item: updated });
  } catch (err: any) {
    console.error("[CRM/leads PATCH]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update lead" },
      { status: 500 }
    );
  }
}
