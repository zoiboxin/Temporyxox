import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";

/* ═══════════════════════════════════════════════════════════════
   Public Blog API — read-only for marketing site

   GET /api/blogs                       List all published blogs
   GET /api/blogs?slug=my-post          Single blog by slug (increments views)
   GET /api/blogs?category=CRM          Filter by category
   GET /api/blogs?featured=true         Featured blogs only
   GET /api/blogs?popular=true          Popular blogs only
   GET /api/blogs?limit=5               Limit results

   Reads from CPanelSetting (key = "blogs") — same data as cpanel API.
   Only returns published blogs.
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "blogs";
const CACHE_KEY = "public:blogs";
const CACHE_TTL = 15_000; // 15s

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  readTime: number;
  imageUrl: string;
  authorName: string;
  authorRole?: string;
  isFeatured: boolean;
  isPopular: boolean;
  layoutSlot: string;
  status: "draft" | "published";
  views: number;
  likes: number;
  date: string;
  createdAt: string;
  updatedAt: string;
}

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

async function persistBlogs(blogs: BlogPost[]): Promise<void> {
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
  appCache.delete("cpanel:blogs");
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");
    const category = searchParams.get("category");
    const featured = searchParams.get("featured");
    const popular = searchParams.get("popular");
    const limit = searchParams.get("limit");

    // ── Single post by slug ───────────────────────────────────
    if (slug) {
      const blogs = await readBlogs();
      const blog = blogs.find(
        (b) => b.slug === slug && b.status === "published"
      );
      if (!blog) {
        return NextResponse.json(
          { success: false, error: "Blog not found" },
          { status: 404 }
        );
      }
      // Increment views (fire-and-forget, but await for consistency)
      try {
        const next = blogs.map((b) =>
          b.id === blog.id ? { ...b, views: (b.views || 0) + 1 } : b
        );
        await persistBlogs(next);
      } catch {
        /* ignore view-increment errors */
      }

      return NextResponse.json({
        success: true,
        data: { ...blog, views: (blog.views || 0) + 1 },
      });
    }

    // ── List endpoint ─────────────────────────────────────────
    const cached = appCache.get<BlogPost[]>(CACHE_KEY);
    let published: BlogPost[];
    if (cached) {
      published = cached;
    } else {
      const all = await readBlogs();
      published = all.filter((b) => b.status === "published");
      appCache.set(CACHE_KEY, published, CACHE_TTL);
    }

    let result = [...published];

    if (category && category !== "All") {
      result = result.filter(
        (b) => b.category.toLowerCase() === category.toLowerCase()
      );
    }
    if (featured === "true") {
      result = result.filter((b) => b.isFeatured);
    }
    if (popular === "true") {
      result = result.filter((b) => b.isPopular);
    }

    // Sort: featured first, then by date desc
    result.sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    if (limit) {
      const n = parseInt(limit, 10);
      if (!Number.isNaN(n) && n > 0) result = result.slice(0, n);
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("[Public Blogs GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
