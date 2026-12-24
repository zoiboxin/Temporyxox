import { NextRequest } from "next/server";
import { proxyRequestWithSession } from "@/lib/api-gateway";
export async function GET(req: NextRequest) { return proxyRequestWithSession("assets", "/api/departments", req); }
export async function POST(req: NextRequest) { return proxyRequestWithSession("assets", "/api/departments", req); }
