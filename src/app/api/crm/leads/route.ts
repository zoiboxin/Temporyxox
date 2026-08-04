import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";

export async function GET(req: NextRequest) { return proxyRequest("crm", "/api/leads", req); }
export async function POST(req: NextRequest) { return proxyRequest("crm", "/api/leads", req); }
export async function PATCH(req: NextRequest) { return proxyRequest("crm", "/api/leads", req, { method: "PATCH" }); }
