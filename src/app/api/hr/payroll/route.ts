import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/hr/payroll — list payroll records
export async function GET(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") || "";
    const status = searchParams.get("status") || "";

    const items = await db.payroll.findMany({
      where: {
        tenantId: user.tenantId,
        ...(period ? { period } : {}),
        ...(status ? { status } : {}),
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
      orderBy: [{ period: "desc" }, { createdAt: "desc" }],
    });

    const totalNetPay = items.reduce((s, p) => s + p.netPay, 0);
    const totalBonus = items.reduce((s, p) => s + p.bonus, 0);
    const totalDeductions = items.reduce((s, p) => s + p.deductions, 0);

    return NextResponse.json({
      items,
      totals: { totalNetPay, totalBonus, totalDeductions, count: items.length },
    });
  } catch (err: any) {
    console.error("[HR/payroll GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch payroll" },
      { status: 500 }
    );
  }
}
