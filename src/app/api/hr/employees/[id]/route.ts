import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/hr/employees/[id]
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const employee = await db.employee.findFirst({
      where: { id, tenantId: user.tenantId },
      include: {
        department: true,
        attendance: { orderBy: { date: "desc" }, take: 30 },
        leaveRequests: { orderBy: { createdAt: "desc" }, take: 10 },
        payroll: { orderBy: { createdAt: "desc" }, take: 12 },
      },
    });

    if (!employee)
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });

    return NextResponse.json({ item: employee });
  } catch (err: any) {
    console.error("[HR/employee GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch employee" },
      { status: 500 }
    );
  }
}

// PATCH /api/hr/employees/[id]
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

    const existing = await db.employee.findFirst({
      where: { id, tenantId: user.tenantId },
    });
    if (!existing)
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });

    const {
      firstName,
      lastName,
      email,
      phone,
      departmentId,
      position,
      employmentType,
      status,
      hireDate,
      salary,
      location,
      avatarUrl,
    } = body || {};

    const updated = await db.employee.update({
      where: { id },
      data: {
        ...(firstName !== undefined ? { firstName } : {}),
        ...(lastName !== undefined ? { lastName } : {}),
        ...(email !== undefined ? { email } : {}),
        ...(phone !== undefined ? { phone: phone || null } : {}),
        ...(departmentId !== undefined ? { departmentId: departmentId || null } : {}),
        ...(position !== undefined ? { position: position || null } : {}),
        ...(employmentType !== undefined ? { employmentType } : {}),
        ...(status !== undefined ? { status } : {}),
        ...(hireDate !== undefined ? { hireDate: hireDate ? new Date(hireDate) : null } : {}),
        ...(salary !== undefined ? { salary: salary ? Number(salary) : null } : {}),
        ...(location !== undefined ? { location: location || null } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl: avatarUrl || null } : {}),
      },
      include: { department: true },
    });

    return NextResponse.json({ item: updated });
  } catch (err: any) {
    console.error("[HR/employee PATCH]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update employee" },
      { status: 500 }
    );
  }
}

// DELETE /api/hr/employees/[id]
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const existing = await db.employee.findFirst({
      where: { id, tenantId: user.tenantId },
    });
    if (!existing)
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });

    await db.employee.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[HR/employee DELETE]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to delete employee" },
      { status: 500 }
    );
  }
}
