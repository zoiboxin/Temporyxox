import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET() {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [employees, departments, users] = await Promise.all([
    db.employee.findMany({
      where: { tenantId: user.tenantId },
      include: { department: true, user: true },
      orderBy: [{ firstName: "asc" }],
    }),
    db.department.findMany({
      where: { tenantId: user.tenantId },
      include: { _count: { select: { employees: true } } },
      orderBy: { name: "asc" },
    }),
    db.user.findMany({
      where: { tenantId: user.tenantId },
      select: { id: true, name: true, email: true, role: true, jobTitle: true, avatarUrl: true, phone: true },
    }),
  ]);

  return NextResponse.json({
    employees: employees.map((e) => ({
      id: e.id,
      firstName: e.firstName,
      lastName: e.lastName,
      fullName: `${e.firstName} ${e.lastName}`,
      email: e.email,
      phone: e.phone,
      position: e.position,
      department: e.department?.name || "Unassigned",
      departmentColor: e.department?.color || "#605E5C",
      departmentId: e.departmentId,
      employmentType: e.employmentType,
      status: e.status,
      hireDate: e.hireDate,
      location: e.location,
      avatarUrl: e.avatarUrl,
      userId: e.userId,
      hasAccount: !!e.userId,
    })),
    departments: departments.map((d) => ({
      id: d.id,
      name: d.name,
      color: d.color,
      description: d.description,
      employeeCount: d._count.employees,
      head: employees.find((e) => e.departmentId === d.id && e.position?.toLowerCase().includes("lead") || e.position?.toLowerCase().includes("manager") || e.position?.toLowerCase().includes("head")),
    })),
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      jobTitle: u.jobTitle,
      avatarUrl: u.avatarUrl,
      phone: u.phone,
    })),
  });
}
