import { NextRequest } from "next/server";
import { proxyRequestWithSession } from "@/lib/api-gateway";

const pass = (req: NextRequest, id: string) => proxyRequestWithSession("assets", `/api/departments/${id}`, req);

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return pass(req, (await params).id); }
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return pass(req, (await params).id); }
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return pass(req, (await params).id); }
