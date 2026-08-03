import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/hr/employees — list with search + department filter
export async function GET(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";
    const departmentId = searchParams.get("departmentId") || "";
    const status = searchParams.get("status") || "";

    const employees = await db.employee.findMany({
      where: {
        tenantId: user.tenantId,
        ...(q
          ? {
              OR: [
                { firstName: { contains: q } },
                { lastName: { contains: q } },
                { email: { contains: q } },
                { employeeNo: { contains: q } },
                { position: { contains: q } },
              ],
            }
          : {}),
        ...(departmentId ? { departmentId } : {}),
        ...(status ? { status } : {}),
      },
      include: { department: true },
      orderBy: [{ createdAt: "desc" }],
    });

    return NextResponse.json({ items: employees });
  } catch (err: any) {
    console.error("[HR/employees GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch employees" },
      { status: 500 }
    );
  }
}

// POST /api/hr/employees — create
export async function POST(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const {
      firstName,
      lastName,
      email,
      phone,
      employeeNo,
      departmentId,
      position,
      employmentType,
      status,
      hireDate,
      salary,
      location,
    } = body || {};

    if (!firstName || !lastName || !email) {
      return NextResponse.json(
        { error: "First name, last name and email are required" },
        { status: 400 }
      );
    }

    // Auto-generate employeeNo if not provided
    let empNo = employeeNo;
    if (!empNo) {
      const count = await db.employee.count({
        where: { tenantId: user.tenantId },
      });
      empNo = `EMP-${String(count + 1).padStart(4, "0")}`;
    }

    const employee = await db.employee.create({
      data: {
        tenantId: user.tenantId,
        employeeNo: empNo,
        firstName,
        lastName,
        email,
        phone: phone || null,
        departmentId: departmentId || null,
        position: position || null,
        employmentType: employmentType || "full-time",
        status: status || "active",
        hireDate: hireDate ? new Date(hireDate) : null,
        salary: salary ? Number(salary) : null,
        location: location || null,
      },
      include: { department: true },
    });

    return NextResponse.json({ item: employee }, { status: 201 });
  } catch (err: any) {
    console.error("[HR/employees POST]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create employee" },
      { status: 500 }
    );
  }
}
