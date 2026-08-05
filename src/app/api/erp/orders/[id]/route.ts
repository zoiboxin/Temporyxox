import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";
export async function GET(req: NextRequest) { const id = new URL(req.url).pathname.split("/").pop()!; return proxyRequest("erp", `/api/orders/${id}`, req); }
export async function PATCH(req: NextRequest) { const id = new URL(req.url).pathname.split("/").pop()!; return proxyRequest("erp", `/api/orders/${id}`, req, { method: "PATCH" }); }
