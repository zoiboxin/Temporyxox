import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";

export async function GET(req: NextRequest) { return proxyRequest("hr", "/api/departments", req); }
export async function POST(req: NextRequest) { return proxyRequest("hr", "/api/departments", req); }
