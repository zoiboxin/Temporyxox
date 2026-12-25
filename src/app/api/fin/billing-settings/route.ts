import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";
export async function GET(req: NextRequest) { return proxyRequest("finance", "/api/billing-settings", req); }
export async function PUT(req: NextRequest) { return proxyRequest("finance", "/api/billing-settings", req); }
export async function PATCH(req: NextRequest) { return proxyRequest("finance", "/api/billing-settings", req); }
