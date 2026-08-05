import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";
export async function GET(req: NextRequest) { return proxyRequest("assets", "/api/assets", req); }
export async function POST(req: NextRequest) { return proxyRequest("assets", "/api/assets", req); }
