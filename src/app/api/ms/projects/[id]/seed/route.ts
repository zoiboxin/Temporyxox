import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";

// POST /api/ms/projects/:id/seed — bulk template seeding
// (milestones + tasks) proxied to the projects microservice (port 3013)
export async function POST(req: NextRequest) {
  const parts = new URL(req.url).pathname.split("/").filter(Boolean);
  const idx = parts.indexOf("projects");
  const id = parts[idx + 1] || "";
  return proxyRequest("projects", `/api/projects/${id}/seed`, req, { method: "POST" });
}
