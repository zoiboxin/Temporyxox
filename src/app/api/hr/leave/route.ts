import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/hr/leave — list leave requests
export async function GET(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "";

    const items = await db.leaveRequest.findMany({
      where: {
        tenantId: user.tenantId,
        ...(status ? { status } : {}),
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNo: true,
            avatarUrl: true,
            department: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ items });
  } catch (err: any) {
    console.error("[HR/leave GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch leave requests" },
      { status: 500 }
    );
  }
}

// POST /api/hr/leave — create leave request
export async function POST(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { employeeId, type, startDate, endDate, days, reason } = body || {};
    if (!employeeId || !type || !startDate || !endDate) {
      return NextResponse.json(
        { error: "Employee, type, start and end dates are required" },
        { status: 400 }
      );
    }

    const emp = await db.employee.findFirst({
      where: { id: employeeId, tenantId: user.tenantId },
    });
    if (!emp)
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });

    let totalDays = days;
    if (!totalDays) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      totalDays = Math.max(
        1,
        Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
      );
    }

    const item = await db.leaveRequest.create({
      data: {
        tenantId: user.tenantId,
        employeeId,
        type,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        days: Number(totalDays),
        reason: reason || null,
        status: "pending",
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNo: true,
            department: { select: { id: true, name: true } },
          },
        },
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err: any) {
    console.error("[HR/leave POST]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create leave request" },
      { status: 500 }
    );
  }
}

// PATCH /api/hr/leave — approve / reject
export async function PATCH(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { id, status } = body || {};
    if (!id || !["approved", "rejected"].includes(status)) {
      return NextResponse.json(
        { error: "id and status (approved|rejected) required" },
        { status: 400 }
      );
    }

    const existing = await db.leaveRequest.findFirst({
      where: { id, tenantId: user.tenantId },
    });
    if (!existing)
      return NextResponse.json({ error: "Leave request not found" }, { status: 404 });

    const updated = await db.leaveRequest.update({
      where: { id },
      data: { status, approverId: user.id },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNo: true,
            department: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (status === "approved") {
      await db.employee.update({
        where: { id: existing.employeeId },
        data: { status: "on-leave" },
      });
    }

    return NextResponse.json({ item: updated });
  } catch (err: any) {
    console.error("[HR/leave PATCH]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update leave request" },
      { status: 500 }
    );
  }
}
