import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/api-gateway";
export async function GET(req: NextRequest) { return proxyRequest("projects", "/api/comments", req); }
export async function POST(req: NextRequest) { return proxyRequest("projects", "/api/comments", req); }
export async function DELETE(req: NextRequest) { return proxyRequest("projects", "/api/comments", req, { method: "DELETE" }); }
