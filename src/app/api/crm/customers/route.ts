import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/crm/customers — list with search
export async function GET(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";
    const status = searchParams.get("status") || "";

    const items = await db.customer.findMany({
      where: {
        tenantId: user.tenantId,
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { email: { contains: q } },
                { company: { contains: q } },
                { phone: { contains: q } },
              ],
            }
          : {}),
        ...(status ? { status } : {}),
      },
      orderBy: [{ createdAt: "desc" }],
    });

    const totalValue = items.reduce((s, c) => s + (c.value || 0), 0);
    return NextResponse.json({ items, totalValue });
  } catch (err: any) {
    console.error("[CRM/customers GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch customers" },
      { status: 500 }
    );
  }
}

// POST /api/crm/customers — create
export async function POST(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { name, email, phone, company, position, address, status, value, source, ownerId, tags } =
      body || {};

    if (!name)
      return NextResponse.json({ error: "Customer name required" }, { status: 400 });

    const customer = await db.customer.create({
      data: {
        tenantId: user.tenantId,
        name,
        email: email || null,
        phone: phone || null,
        company: company || null,
        position: position || null,
        address: address || null,
        status: status || "lead",
        value: value ? Number(value) : 0,
        source: source || null,
        ownerId: ownerId || user.id,
        tagsJson: tags ? JSON.stringify(tags) : null,
      },
    });

    return NextResponse.json({ item: customer }, { status: 201 });
  } catch (err: any) {
    console.error("[CRM/customers POST]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create customer" },
      { status: 500 }
    );
  }
}
