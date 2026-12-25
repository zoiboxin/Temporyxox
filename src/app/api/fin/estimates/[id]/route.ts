import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";

const estId = (req: NextRequest) => {
  // /api/fin/estimates/{id} → strip the "/convert" suffix when present
  const seg = new URL(req.url).pathname.split("/").filter(Boolean).pop()!;
  return seg === "convert" ? undefined : seg;
};
export async function GET(req: NextRequest) { const id = estId(req)!; return proxyRequest("finance", `/api/estimates/${id}`, req); }
export async function PATCH(req: NextRequest) { const id = estId(req)!; return proxyRequest("finance", `/api/estimates/${id}`, req, { method: "PATCH" }); }
export async function DELETE(req: NextRequest) { const id = estId(req)!; return proxyRequest("finance", `/api/estimates/${id}`, req, { method: "DELETE" }); }
