import { NextResponse } from "next/server";
import { getSessionFromCookie } from "@/lib/auth";

// Platform microservices health map — static for demo (all green)
const SERVICES = [
  { id: "gateway", name: "API Gateway", port: 3000, color: "#0078D4" },
  { id: "auth", name: "Auth Service", port: 3000, color: "#107C10" },
  { id: "hr", name: "HR Module", port: 3000, color: "#107C10" },
  { id: "crm", name: "CRM Module", port: 3000, color: "#0078D4" },
  { id: "erp", name: "ERP Module", port: 3000, color: "#D83B01" },
  { id: "projects", name: "Projects Module", port: 3000, color: "#5C2D91" },
  { id: "notification", name: "Notification Service", port: 3001, color: "#FFB900" },
  { id: "messaging", name: "Messaging Service", port: 3003, color: "#6264A7" },
  { id: "ai", name: "AI Assistant", port: 3000, color: "#0078D4" },
];

function jitter(min: number, max: number) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

export async function GET() {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "owner" && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const services = SERVICES.map((s) => ({
    ...s,
    status: "operational",
    latencyMs: jitter(8, 64),
    uptimePct: jitter(99.85, 100),
    lastCheck: new Date().toISOString(),
  }));

  const operational = services.filter(
    (s) => s.status === "operational"
  ).length;

  // Notification service live ping
  let notifServiceStatus = "operational";
  try {
    const r = await fetch(
      "http://localhost:3001/health?t=" + Date.now()
    ).catch(() => null);
    if (!r || !r.ok) notifServiceStatus = "degraded";
  } catch {
    notifServiceStatus = "degraded";
  }
  const notifIdx = services.findIndex((s) => s.id === "notification");
  if (notifIdx >= 0) {
    services[notifIdx].status = notifServiceStatus;
  }

  return NextResponse.json({
    overallStatus:
      notifServiceStatus === "operational" ? "operational" : "degraded",
    operational,
    total: services.length,
    services,
    checkedAt: new Date().toISOString(),
  });
}
