import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/crm/customers/[id]
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const customer = await db.customer.findFirst({
      where: { id, tenantId: user.tenantId },
      include: {
        deals: true,
        activities: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });

    if (!customer)
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });

    return NextResponse.json({ item: customer });
  } catch (err: any) {
    console.error("[CRM/customer GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch customer" },
      { status: 500 }
    );
  }
}

// PATCH /api/crm/customers/[id]
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();

    const existing = await db.customer.findFirst({
      where: { id, tenantId: user.tenantId },
    });
    if (!existing)
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });

    const {
      name,
      email,
      phone,
      company,
      position,
      address,
      status,
      value,
      source,
      ownerId,
      tags,
    } = body || {};

    const updated = await db.customer.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(email !== undefined ? { email: email || null } : {}),
        ...(phone !== undefined ? { phone: phone || null } : {}),
        ...(company !== undefined ? { company: company || null } : {}),
        ...(position !== undefined ? { position: position || null } : {}),
        ...(address !== undefined ? { address: address || null } : {}),
        ...(status !== undefined ? { status } : {}),
        ...(value !== undefined ? { value: value ? Number(value) : 0 } : {}),
        ...(source !== undefined ? { source: source || null } : {}),
        ...(ownerId !== undefined ? { ownerId: ownerId || null } : {}),
        ...(tags !== undefined ? { tagsJson: tags ? JSON.stringify(tags) : null } : {}),
      },
    });

    return NextResponse.json({ item: updated });
  } catch (err: any) {
    console.error("[CRM/customer PATCH]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update customer" },
      { status: 500 }
    );
  }
}

// DELETE /api/crm/customers/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const existing = await db.customer.findFirst({
      where: { id, tenantId: user.tenantId },
    });
    if (!existing)
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });

    await db.customer.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[CRM/customer DELETE]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to delete customer" },
      { status: 500 }
    );
  }
}
