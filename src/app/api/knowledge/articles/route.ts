import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category");

  const items = await db.knowledgeArticle.findMany({
    where: {
      tenantId: user.tenantId,
      status: "published",
      ...(category ? { category } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { excerpt: { contains: q } },
              { content: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const slug = body.title.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  const item = await db.knowledgeArticle.create({
    data: {
      tenantId: user.tenantId,
      title: body.title,
      slug,
      content: body.content || "",
      excerpt: body.excerpt || null,
      category: body.category || "general",
      tagsJson: body.tags ? JSON.stringify(body.tags) : null,
      authorId: user.id,
      status: body.status || "published",
    },
  });
  return NextResponse.json({ item }, { status: 201 });
}
