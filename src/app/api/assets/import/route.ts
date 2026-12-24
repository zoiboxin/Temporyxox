import { NextRequest } from "next/server";
import { proxyRequestWithSession } from "@/lib/api-gateway";

export async function POST(req: NextRequest) { return proxyRequestWithSession("assets", "/api/import", req); }
