import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";

function id(req: NextRequest) { return new URL(req.url).pathname.split("/").pop()!; }
export async function PATCH(req: NextRequest) { return proxyRequest("sales", `/api/subscriptions/${id(req)}`, req); }
export async function DELETE(req: NextRequest) { return proxyRequest("sales", `/api/subscriptions/${id(req)}`, req); }
