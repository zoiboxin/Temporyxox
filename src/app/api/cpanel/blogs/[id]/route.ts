import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";
import type { BlogPost } from "../route";

/* ═══════════════════════════════════════════════════════════════
   Single-blog API — admin update / delete by id

   PUT    /api/cpanel/blogs/[id]   Update blog
   DELETE /api/cpanel/blogs/[id]   Delete blog
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "blogs";
const CACHE_KEY = "cpanel:blogs";

async function readBlogs(): Promise<BlogPost[]> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });
  if (!setting || !setting.settingValue) return [];
  try {
    const parsed = JSON.parse(setting.settingValue);
    return Array.isArray(parsed) ? (parsed as BlogPost[]) : [];
  } catch {
    return [];
  }
}

async function writeBlogs(blogs: BlogPost[]): Promise<void> {
  await db.cPanelSetting.upsert({
    where: { settingKey: SETTING_KEY },
    update: { settingValue: JSON.stringify(blogs) },
    create: {
      settingKey: SETTING_KEY,
      settingValue: JSON.stringify(blogs),
      settingType: "system",
    },
  });
  appCache.delete(CACHE_KEY);
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ── GET by id — convenience endpoint ─────────────────────── */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const blogs = await readBlogs();
    const blog = blogs.find((b) => b.id === id);
    if (!blog) {
      return NextResponse.json(
        { success: false, error: "Blog not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: blog });
  } catch (error) {
    console.error("[Blog GET by id] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── PUT: update blog by id ───────────────────────────────── */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const blogs = await readBlogs();
    const index = blogs.findIndex((b) => b.id === id);
    if (index === -1) {
      return NextResponse.json(
        { success: false, error: "Blog not found" },
        { status: 404 }
      );
    }
    const existing = blogs[index];
    blogs[index] = {
      ...existing,
      title: body.title !== undefined ? String(body.title) : existing.title,
      slug:
        body.slug !== undefined ? slugify(String(body.slug)) : existing.slug,
      excerpt:
        body.excerpt !== undefined ? String(body.excerpt) : existing.excerpt,
      content:
        body.content !== undefined ? String(body.content) : existing.content,
      category:
        body.category !== undefined ? String(body.category) : existing.category,
      tags: Array.isArray(body.tags)
        ? body.tags.map(String)
        : typeof body.tags === "string"
        ? body.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
        : existing.tags,
      readTime:
        typeof body.readTime === "number"
          ? body.readTime
          : body.readTime !== undefined
          ? parseInt(body.readTime, 10) || existing.readTime
          : existing.readTime,
      imageUrl:
        body.imageUrl !== undefined ? String(body.imageUrl) : existing.imageUrl,
      authorName:
        body.authorName !== undefined
          ? String(body.authorName)
          : existing.authorName,
      authorRole:
        body.authorRole !== undefined
          ? String(body.authorRole)
          : existing.authorRole,
      isFeatured:
        body.isFeatured !== undefined ? Boolean(body.isFeatured) : existing.isFeatured,
      isPopular:
        body.isPopular !== undefined ? Boolean(body.isPopular) : existing.isPopular,
      layoutSlot: (["hero", "full", "half", "quarter"].includes(body.layoutSlot)
        ? body.layoutSlot
        : existing.layoutSlot) as BlogPost["layoutSlot"],
      status:
        body.status !== undefined
          ? body.status === "draft"
            ? "draft"
            : "published"
          : existing.status,
      views:
        typeof body.views === "number" ? body.views : existing.views,
      likes:
        typeof body.likes === "number" ? body.likes : existing.likes,
      updatedAt: new Date().toISOString(),
    };
    await writeBlogs(blogs);
    return NextResponse.json({ success: true, data: blogs[index] });
  } catch (error) {
    console.error("[Blog PUT by id] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── DELETE: remove blog by id ────────────────────────────── */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const blogs = await readBlogs();
    const next = blogs.filter((b) => b.id !== id);
    if (next.length === blogs.length) {
      return NextResponse.json(
        { success: false, error: "Blog not found" },
        { status: 404 }
      );
    }
    await writeBlogs(next);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Blog DELETE by id] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
