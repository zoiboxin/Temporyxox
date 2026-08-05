import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyRequest("procurement", `/api/suppliers/${id}`, req);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyRequest("procurement", `/api/suppliers/${id}`, req);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyRequest("procurement", `/api/suppliers/${id}`, req);
}
