import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";
import { randomUUID } from "crypto";

/* ═══════════════════════════════════════════════════════════════
   Blog CRUD API — cpanel admin

   GET    /api/cpanel/blogs               List all blogs (+stats)
   POST   /api/cpanel/blogs               Create blog
   PUT    /api/cpanel/blogs?id=X          Update blog by id (alternative)
   DELETE /api/cpanel/blogs?id=X          Delete blog by id (alternative)

   Storage: JSON array in single CPanelSetting row (key = "blogs")
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "blogs";
const CACHE_KEY = "cpanel:blogs";
const CACHE_TTL = 15_000; // 15s

export interface BlogPost {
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
  layoutSlot: "hero" | "full" | "half" | "quarter";
  status: "draft" | "published";
  views: number;
  likes: number;
  date: string;
  createdAt: string;
  updatedAt: string;
}

/* ── Default seed blogs (8) — 6 published, 2 draft ────────── */
function buildSeedBlogs(): BlogPost[] {
  const now = new Date();
  const iso = now.toISOString();
  const daysAgo = (d: number) =>
    new Date(now.getTime() - d * 86_400_000).toISOString();

  return [
    {
      id: randomUUID(),
      slug: "crm-transforms-sales-pipeline",
      title: "How CRM Transforms Your Sales Pipeline in 2025",
      excerpt:
        "Modern CRM is no longer just a contact database. Discover how OryxOS CRM unifies leads, deals and analytics so your revenue team can forecast with confidence.",
      content:
        '<h2>Why CRM Still Matters</h2><p>Customer Relationship Management has evolved dramatically in the last five years. What used to be a glorified address book is now the operational backbone of every revenue team. The OryxOS CRM module was built from the ground up to bring that operational discipline to mid-market companies without the enterprise price tag.</p><h3>Unified Lead-to-Cash</h3><p>By stitching leads, deals, contacts, and customer activity into a single timeline, sales managers stop asking "where is this deal?" and start asking "what does this deal need to close?" That shift in question is the difference between a reactive and a proactive pipeline.</p><blockquote>"A CRM is only as useful as the data it captures. The OryxOS CRM reduces manual entry by 60% through automation and inline activity logging."</blockquote><h3>Forecasting Built on Reality</h3><p>Every deal stage carries an explicit probability, every activity is timestamped, and every close date is visible on a single dashboard. Forecast accuracy improves within the first quarter of deployment.</p><p>The pipeline view adapts to your process — add or rename stages, configure required fields per stage, and trigger automations when deals move. Combined with the AI Assistant, reps get nudged on next-best-actions without ever leaving the pipeline view.</p>',
      category: "CRM",
      tags: ["CRM", "Sales", "Pipeline", "Forecasting"],
      readTime: 7,
      imageUrl: "/blog/crm.png",
      authorName: "Priya Raman",
      authorRole: "Revenue Operations Lead",
      isFeatured: true,
      isPopular: true,
      layoutSlot: "hero",
      status: "published",
      views: 1842,
      likes: 312,
      date: daysAgo(3),
      createdAt: daysAgo(3),
      updatedAt: iso,
    },
    {
      id: randomUUID(),
      slug: "hrm-people-first-onboarding",
      title: "People-First HRM: Onboarding That Actually Works",
      excerpt:
        "The first 30 days shape employee retention. Here's how OryxOS HRM automates onboarding tasks, document collection, and buddy assignments so new hires feel welcome from day one.",
      content:
        '<h2>The First 30 Days Matter Most</h2><p>Research from the SHRM Foundation shows that structured onboarding improves new-hire retention by 50% and time-to-productivity by 60%. Yet most HR teams still chase signatures and provisioning tickets manually. The OryxOS HRM module replaces that chaos with a single checklist-driven workflow.</p><h3>Automated Provisioning</h3><p>The day a candidate signs the offer, OryxOS triggers a provisioning workflow: equipment requests, account creation, calendar setup, buddy assignment, and welcome email — all without manual handoffs.</p><blockquote>"Onboarding is the only HR process where every missed step costs you a year of employee goodwill. Automate ruthlessly."</blockquote><h3>Compliance Without Friction</h3><p>Document collection is built into the employee profile. Missing paperwork surfaces as a red badge on the manager dashboard, and policy acknowledgements are timestamped for audit.</p><p>Buddy programs, mentor matching, and 30/60/90-day check-ins are pre-built templates that HR teams can clone and customize — no engineering required.</p>',
      category: "HRM",
      tags: ["HR", "Onboarding", "People", "Automation"],
      readTime: 6,
      imageUrl: "/blog/hrm.png",
      authorName: "Sofia Hernández",
      authorRole: "People Operations",
      isFeatured: true,
      isPopular: true,
      layoutSlot: "full",
      status: "published",
      views: 1247,
      likes: 218,
      date: daysAgo(7),
      createdAt: daysAgo(7),
      updatedAt: iso,
    },
    {
      id: randomUUID(),
      slug: "erp-inventory-just-in-time",
      title: "From Stockouts to Just-in-Time: ERP Inventory Mastery",
      excerpt:
        "Inventory traps working capital. This guide walks through the four levers — forecasting, supplier lead times, safety stock, and reorder cadence — that move you from reactive to demand-driven.",
      content:
        '<h2>The Working Capital Trap</h2><p>For most product companies, inventory is the single largest source of trapped working capital. The path from stockouts to just-in-time is well-trodden but rarely executed well. OryxOS ERP gives you the four levers in one module.</p><h3>Forecasting Accuracy</h3><p>Historical sales velocity, seasonality, and lead-time variance feed a probabilistic forecast that beats spreadsheet gut-feel by 30-40% in our benchmarks. Forecasts refresh nightly so reorder triggers reflect current demand, not last quarter\'s plan.</p><blockquote>"Inventory mastery is not about holding less — it is about holding the right amount at the right time."</blockquote><h3>Supplier Lead Time Discipline</h3><p>Every supplier carries a measured lead-time distribution, not a single number. When a supplier slips, OryxOS automatically raises safety stock for the affected SKUs and notifies the procurement team.</p><p>Reorder cadence is configurable per category — high-velocity SKUs reorder daily, slow movers monthly — so your purchasing team focuses on what matters.</p>',
      category: "ERP",
      tags: ["ERP", "Inventory", "Supply Chain", "Forecasting"],
      readTime: 9,
      imageUrl: "/blog/inventory.png",
      authorName: "Marcus Tan",
      authorRole: "Supply Chain Lead",
      isFeatured: false,
      isPopular: true,
      layoutSlot: "half",
      status: "published",
      views: 963,
      likes: 144,
      date: daysAgo(12),
      createdAt: daysAgo(12),
      updatedAt: iso,
    },
    {
      id: randomUUID(),
      slug: "projects-deliver-on-time",
      title: "Deliver Every Project On-Time: The OryxOS Playbook",
      excerpt:
        "Project delays are rarely about the work — they are about visibility. Learn how OryxOS Projects brings tasks, milestones, and risks into one timeline so nothing slips through the cracks.",
      content:
        '<h2>Why Projects Slip</h2><p>Most project delays are not caused by underestimated effort — they are caused by invisible dependencies. When task A blocks task B, but only the assignee of B knows, the project slips by weeks. OryxOS Projects makes dependencies first-class citizens.</p><h3>Milestone-Driven Planning</h3><p>Break work into milestones with explicit owners and dates. Each milestone rolls up progress from its child tasks so the project timeline is always live, not a stale Gantt chart.</p><blockquote>"A milestone without an owner is a wish. A task without a dependency is a guess."</blockquote><h3>Risk Registers, Not Just Tasks</h3><p>Every project ships with a risk register: probability, impact, mitigation owner. Risks surface on the dashboard the moment they are raised — no more waiting for the weekly status meeting to learn something is wrong.</p><p>Time tracking is inline — start a timer on any task, log against estimate, and the project burndown chart updates in real time.</p>',
      category: "Projects",
      tags: ["Projects", "Delivery", "Planning", "Risk"],
      readTime: 8,
      imageUrl: "/blog/projects.png",
      authorName: "Daniel Okonkwo",
      authorRole: "Delivery Lead",
      isFeatured: true,
      isPopular: false,
      layoutSlot: "half",
      status: "published",
      views: 871,
      likes: 102,
      date: daysAgo(18),
      createdAt: daysAgo(18),
      updatedAt: iso,
    },
    {
      id: randomUUID(),
      slug: "finance-close-in-five-days",
      title: "Month-End Close in Five Days: A Finance Playbook",
      excerpt:
        "The five-day close is achievable for any mid-market team. Here's the workflow — invoices, expenses, reconciliations, and reporting — that gets you there with OryxOS Finance.",
      content:
        '<h2>The Five-Day Close Is Not Magic</h2><p>The fastest finance teams close the books in five days, not because they work harder, but because they have eliminated the recurring causes of late closes: missing invoices, unreconciled expenses, and manual journal entries.</p><h3>Invoice Automation</h3><p>OryxOS Finance auto-generates sales invoices from approved orders and matches purchase invoices to POs. Exceptions surface on day one, not day ten.</p><blockquote>"The close is not a sprint at month-end. It is a steady drumbeat throughout the month that makes the last five days routine."</blockquote><h3>Expense Pre-Approval</h3><p>Expenses entered via mobile are routed for approval before they hit the GL. No more chasing receipts after the fact, and no more surprise variances during close.</p><p>Reconciliations run against bank feeds nightly. By day three, every transaction is matched or flagged. Day four is for journal entries, day five is for sign-off.</p>',
      category: "Finance",
      tags: ["Finance", "Close", "Accounting", "Automation"],
      readTime: 10,
      imageUrl: "/blog/finance.png",
      authorName: "Mara Lindqvist",
      authorRole: "Controller",
      isFeatured: false,
      isPopular: true,
      layoutSlot: "quarter",
      status: "published",
      views: 654,
      likes: 89,
      date: daysAgo(25),
      createdAt: daysAgo(25),
      updatedAt: iso,
    },
    {
      id: randomUUID(),
      slug: "procurement-supplier-strategy",
      title: "Procurement as Strategy: Beyond Purchase Orders",
      excerpt:
        "Procurement is no longer a back-office function. Discover how OryxOS Procurement turns supplier management into a strategic advantage with ratings, lead-time tracking, and RFQ workflows.",
      content:
        '<h2>Procurement Moves Upstairs</h2><p>For two decades procurement was treated as a back-office cost center. That changed when supply chain volatility made supplier strategy a board-level conversation. OryxOS Procurement gives mid-market teams the same toolkit enterprises use.</p><h3>Supplier Scorecards</h3><p>Every supplier carries a live scorecard: on-time delivery rate, quality defect rate, lead-time variance, and price stability. Scorecards refresh from PO receipts — no manual data entry.</p><blockquote>"A supplier you cannot measure is a supplier you cannot improve."</blockquote><h3>RFQ Workflows</h3><p>Issue a Request for Quote to a panel of suppliers, collect side-by-side bids, and award — all within the procurement module. Audit trail captures every email and document.</p><p>Contract metadata — renewal dates, price escalation clauses, SLA terms — lives next to the supplier record so renewals never sneak up on you.</p>',
      category: "Procurement",
      tags: ["Procurement", "Suppliers", "Strategy", "RFQ"],
      readTime: 7,
      imageUrl: "/blog/procurement.png",
      authorName: "Ahmed Hassan",
      authorRole: "Procurement Manager",
      isFeatured: false,
      isPopular: false,
      layoutSlot: "quarter",
      status: "published",
      views: 421,
      likes: 56,
      date: daysAgo(33),
      createdAt: daysAgo(33),
      updatedAt: iso,
    },
    {
      id: randomUUID(),
      slug: "assets-lifecycle-management-draft",
      title: "Asset Lifecycle Management: From Acquisition to Disposal",
      excerpt:
        "Draft: A practical framework for tracking physical and digital assets across their full lifecycle. Coming soon — preview of the OryxOS Assets module.",
      content:
        '<h2>Draft — Coming Soon</h2><p>This article is a work in progress. When published it will cover the full asset lifecycle: acquisition, assignment, depreciation, maintenance, and disposal.</p><h3>Planned Sections</h3><p>The published version will include depreciation schedules, maintenance calendars, asset hierarchies, and disposal workflows with audit trails.</p><blockquote>"Assets are not just things you own. They are obligations you must maintain."</blockquote><p>Stay tuned for the full guide.</p>',
      category: "Assets",
      tags: ["Assets", "Lifecycle", "Draft"],
      readTime: 5,
      imageUrl: "/blog/assets.png",
      authorName: "OryxOS Editorial",
      authorRole: "Editorial Team",
      isFeatured: false,
      isPopular: false,
      layoutSlot: "quarter",
      status: "draft",
      views: 0,
      likes: 0,
      date: daysAgo(2),
      createdAt: daysAgo(2),
      updatedAt: iso,
    },
    {
      id: randomUUID(),
      slug: "ai-assistant-architecture-draft",
      title: "Inside the OryxOS AI Assistant: Architecture & Safety",
      excerpt:
        "Draft: A deep dive into how we built a multi-tenant AI assistant that respects tenant boundaries, audits every action, and ships in under 200ms p95.",
      content:
        '<h2>Draft — Coming Soon</h2><p>This article is a work in progress. When published it will document the architecture, prompts, and guardrails behind the OryxOS AI Assistant.</p><h3>Planned Sections</h3><p>Topics include tenant isolation, prompt safety, audit trails, latency budgeting, and the fallback chain for graceful degradation.</p><blockquote>"An AI assistant in a multi-tenant platform is only as good as the boundaries it refuses to cross."</blockquote><p>Stay tuned for the full deep dive.</p>',
      category: "Engineering",
      tags: ["AI", "Engineering", "Architecture", "Draft"],
      readTime: 11,
      imageUrl: "/blog/analytics.png",
      authorName: "Daniel Okonkwo",
      authorRole: "Staff Engineer",
      isFeatured: false,
      isPopular: false,
      layoutSlot: "quarter",
      status: "draft",
      views: 0,
      likes: 0,
      date: daysAgo(1),
      createdAt: daysAgo(1),
      updatedAt: iso,
    },
  ];
}

/* ── Storage helpers ──────────────────────────────────────── */
async function readBlogs(): Promise<BlogPost[]> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });

  if (!setting || !setting.settingValue) {
    // First-time seed so the table isn't empty
    const seed = buildSeedBlogs();
    await db.cPanelSetting.upsert({
      where: { settingKey: SETTING_KEY },
      update: {},
      create: {
        settingKey: SETTING_KEY,
        settingValue: JSON.stringify(seed),
        settingType: "system",
      },
    });
    return seed;
  }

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

function buildStats(blogs: BlogPost[]) {
  return {
    total: blogs.length,
    published: blogs.filter((b) => b.status === "published").length,
    draft: blogs.filter((b) => b.status === "draft").length,
    featured: blogs.filter((b) => b.isFeatured).length,
    totalViews: blogs.reduce((s, b) => s + (b.views || 0), 0),
    totalLikes: blogs.reduce((s, b) => s + (b.likes || 0), 0),
  };
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ── GET: list all blogs + stats ──────────────────────────── */
export async function GET() {
  try {
    const cached = appCache.get<{ blogs: BlogPost[]; stats: ReturnType<typeof buildStats> }>(
      CACHE_KEY
    );
    if (cached) {
      return NextResponse.json({ success: true, data: cached.blogs, stats: cached.stats });
    }
    const blogs = await readBlogs();
    // Sort: featured first, then by date desc
    blogs.sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
    const stats = buildStats(blogs);
    appCache.set(CACHE_KEY, { blogs, stats }, CACHE_TTL);
    return NextResponse.json({ success: true, data: blogs, stats });
  } catch (error) {
    console.error("[Blogs GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── POST: create blog ───────────────────────────────────── */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.title || typeof body.title !== "string") {
      return NextResponse.json(
        { success: false, error: "Title is required" },
        { status: 400 }
      );
    }

    const blogs = await readBlogs();

    const now = new Date().toISOString();
    const slug = body.slug ? slugify(String(body.slug)) : slugify(String(body.title));

    // Ensure unique slug
    let finalSlug = slug;
    let n = 1;
    while (blogs.some((b) => b.slug === finalSlug)) {
      finalSlug = `${slug}-${n++}`;
    }

    const newBlog: BlogPost = {
      id: randomUUID(),
      slug: finalSlug,
      title: String(body.title),
      excerpt: body.excerpt ? String(body.excerpt) : "",
      content: body.content ? String(body.content) : "",
      category: body.category ? String(body.category) : "General",
      tags: Array.isArray(body.tags)
        ? body.tags.map(String)
        : typeof body.tags === "string" && body.tags.trim()
        ? body.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
        : [],
      readTime:
        typeof body.readTime === "number"
          ? body.readTime
          : parseInt(body.readTime, 10) || 5,
      imageUrl: body.imageUrl ? String(body.imageUrl) : "/blog/analytics.png",
      authorName: body.authorName ? String(body.authorName) : "OryxOS Editorial",
      authorRole: body.authorRole ? String(body.authorRole) : "Editorial Team",
      isFeatured: Boolean(body.isFeatured),
      isPopular: Boolean(body.isPopular),
      layoutSlot: (["hero", "full", "half", "quarter"].includes(body.layoutSlot)
        ? body.layoutSlot
        : "full") as BlogPost["layoutSlot"],
      status: body.status === "draft" ? "draft" : "published",
      views: 0,
      likes: 0,
      date: body.date ? String(body.date) : now,
      createdAt: now,
      updatedAt: now,
    };

    blogs.unshift(newBlog);
    await writeBlogs(blogs);

    return NextResponse.json({ success: true, data: newBlog });
  } catch (error) {
    console.error("[Blogs POST] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── PUT: update by id (via ?id=) — alternative entry point ── */
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Blog id is required (?id=)" },
        { status: 400 }
      );
    }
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
        body.slug !== undefined
          ? slugify(String(body.slug))
          : existing.slug,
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
      updatedAt: new Date().toISOString(),
    };
    await writeBlogs(blogs);
    return NextResponse.json({ success: true, data: blogs[index] });
  } catch (error) {
    console.error("[Blogs PUT] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── DELETE: by id (via ?id=) — alternative entry point ───── */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Blog id is required (?id=)" },
        { status: 400 }
      );
    }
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
    console.error("[Blogs DELETE] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
