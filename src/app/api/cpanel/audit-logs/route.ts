import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "owner" && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() || "";
  const action = url.searchParams.get("action")?.trim() || "";
  const limit = Math.min(Number(url.searchParams.get("limit") || "100"), 500);

  const where: any = {};
  if (q) {
    where.OR = [
      { action: { contains: q } },
      { resource: { contains: q } },
    ];
  }
  if (action) where.action = { contains: action };

  const logs = await db.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { user: true, tenant: true },
    take: limit,
  });

  const items = logs.map((l) => {
    let detail: any = null;
    try {
      detail = l.detailJson ? JSON.parse(l.detailJson) : null;
    } catch {
      detail = l.detailJson;
    }
    return {
      id: l.id,
      action: l.action,
      resource: l.resource,
      resourceId: l.resourceId,
      detail,
      ip: l.ip,
      createdAt: l.createdAt,
      tenantId: l.tenantId,
      tenantName: l.tenant?.name,
      userId: l.userId,
      userName: l.user?.name,
      userEmail: l.user?.email,
    };
  });

  return NextResponse.json({ items, total: items.length });
}
