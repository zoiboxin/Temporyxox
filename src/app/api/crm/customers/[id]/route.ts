import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";

export async function GET(req: NextRequest) {
  const id = new URL(req.url).pathname.split("/").pop()!;
  return proxyRequest("crm", `/api/customers/${id}`, req);
}
export async function PATCH(req: NextRequest) {
  const id = new URL(req.url).pathname.split("/").pop()!;
  return proxyRequest("crm", `/api/customers/${id}`, req, { method: "PATCH" });
}
export async function DELETE(req: NextRequest) {
  const id = new URL(req.url).pathname.split("/").pop()!;
  return proxyRequest("crm", `/api/customers/${id}`, req, { method: "DELETE" });
}
