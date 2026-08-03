import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

// GET /api/hr/attendance — list recent attendance (last 30 days)
export async function GET(req: Request) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const days = parseInt(searchParams.get("days") || "30");
    const status = searchParams.get("status") || "";

    const since = new Date();
    since.setDate(since.getDate() - days);

    const records = await db.attendance.findMany({
      where: {
        tenantId: user.tenantId,
        date: { gte: since },
        ...(status ? { status } : {}),
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNo: true,
            department: { select: { id: true, name: true, color: true } },
          },
        },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 200,
    });

    return NextResponse.json({ items: records });
  } catch (err: any) {
    console.error("[HR/attendance GET]", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch attendance" },
      { status: 500 }
    );
  }
}
