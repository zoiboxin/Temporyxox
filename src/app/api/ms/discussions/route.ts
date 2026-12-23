import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";
export async function GET(req: NextRequest) { return proxyRequest("projects", "/api/discussions", req); }
export async function POST(req: NextRequest) { return proxyRequest("projects", "/api/discussions", req); }
export async function PATCH(req: NextRequest) { return proxyRequest("projects", "/api/discussions", req, { method: "PATCH" }); }
export async function DELETE(req: NextRequest) { return proxyRequest("projects", "/api/discussions", req, { method: "DELETE" }); }
