import { NextRequest } from "next/server";
import { proxyRequestWithSession } from "@/lib/api-gateway";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyRequestWithSession("assets", `/api/assets/${id}/lifecycle`, req);
}
