import { NextResponse } from "next/server";
import { checkAllServices } from "@/lib/api-gateway";
import { db } from "@/lib/db";

export async function GET() {
  // Get recent audit logs + activity from DB
  const logs = await db.auditLog.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({
    items: logs.map(l => ({
      id: l.id,
      action: l.action,
      resource: l.resource,
      resourceId: l.resourceId,
      ip: l.ip,
      userName: (l.user as any)?.name || "System",
      createdAt: l.createdAt,
    })),
  });
}
