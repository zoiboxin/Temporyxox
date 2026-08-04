import { NextResponse } from "next/server";

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  date: string;
  readTime: number;
  excerpt: string;
  content: string;
  authorName: string;
  authorRole?: string;
  isFeatured?: boolean;
  tags: string[];
  coverGradient?: string;
}

const blogPosts: BlogPost[] = [
  {
    id: "1",
    slug: "ai-transforming-business",
    title: "How AI is Transforming Business Operations in 2025",
    category: "AI & Automation",
    date: "2025-01-15",
    readTime: 8,
    excerpt:
      "Explore how AI is reshaping business management — from predictive analytics to autonomous workflows — and what it means for the modern enterprise.",
    content:
      "<p>Artificial intelligence has moved from hype to practical business value. In 2025, organizations are deploying AI across HR, finance, sales and operations to compress cycle times and unlock insights that were previously invisible.</p><p>This article walks through five high-impact AI use cases, the data foundations required to make them work, and a pragmatic adoption roadmap for mid-market teams.</p>",
    authorName: "ORYXOS Team",
    authorRole: "Editorial",
    isFeatured: true,
    tags: ["AI", "Automation", "Operations"],
    coverGradient: "from-[#0078D4] to-[#5C2D91]",
  },
  {
    id: "2",
    slug: "unified-ops-playbook",
    title: "The Unified Operations Playbook for High-Growth Teams",
    category: "Operations",
    date: "2025-01-08",
    readTime: 6,
    excerpt:
      "Why stitching together ten different SaaS apps is killing your growth, and how a unified operating system gets teams back to shipping.",
    content:
      "<p>Most growing companies run on a patchwork of point tools — one for HR, one for CRM, another for projects. Each generates siloed data, duplicated workflows and integration debt.</p><p>The unified operations playbook shows how to consolidate around a single source of truth without sacrificing specialist depth.</p>",
    authorName: "Mara Lindqvist",
    authorRole: "Head of Operations",
    tags: ["Operations", "Strategy"],
    coverGradient: "from-[#107C10] to-[#0078D4]",
  },
  {
    id: "3",
    slug: "building-ai-assistant",
    title: "Inside the OryxOS AI Assistant: Architecture & Safety",
    category: "Engineering",
    date: "2024-12-19",
    readTime: 11,
    excerpt:
      "A deep dive into how we built a multi-tenant AI assistant that respects tenant boundaries, audits every action, and ships in under 200ms p95.",
    content:
      "<p>Building an AI assistant for a multi-tenant platform is harder than it looks. You need tenant isolation, prompt safety, audit trails and sub-second latency.</p><p>We share the architecture, the prompts, and the guardrails we use in production today.</p>",
    authorName: "Daniel Okonkwo",
    authorRole: "Staff Engineer",
    tags: ["Engineering", "AI", "Architecture"],
    coverGradient: "from-[#5C2D91] to-[#D83B01]",
  },
  {
    id: "4",
    slug: "crm-pipeline-optimization",
    title: "5 CRM Pipeline Mistakes Costing You Revenue",
    category: "Sales & CRM",
    date: "2024-12-11",
    readTime: 5,
    excerpt:
      "From stale stages to missing close dates — the five pipeline hygiene mistakes every revenue leader should fix this quarter.",
    content:
      "<p>A clean CRM pipeline is the difference between forecast accuracy and quarterly surprises. Yet most teams carry the same five mistakes for years.</p><p>Here's how to spot them, fix them, and keep them from coming back.</p>",
    authorName: "Priya Raman",
    authorRole: "Revenue Operations",
    tags: ["CRM", "Sales", "Pipeline"],
    coverGradient: "from-[#0078D4] to-[#005A9E]",
  },
  {
    id: "5",
    slug: "remote-first-hr",
    title: "Designing HR for a Remote-First Workforce",
    category: "People & HR",
    date: "2024-11-28",
    readTime: 7,
    excerpt:
      "How remote-first companies are rethinking onboarding, performance reviews, and culture — without the office.",
    content:
      "<p>Remote-first isn't just remote-friendly with better video calls. It's a fundamentally different operating model for people teams.</p><p>We cover async onboarding, written culture, and how to run performance reviews that don't depend on hallway conversations.</p>",
    authorName: "Sofia Hernández",
    authorRole: "People Operations",
    tags: ["HR", "Remote", "Culture"],
    coverGradient: "from-[#6264A7] to-[#0078D4]",
  },
  {
    id: "6",
    slug: "erp-inventory-mastery",
    title: "Inventory Mastery: From Stockouts to Just-in-Time",
    category: "ERP & Supply",
    date: "2024-11-14",
    readTime: 9,
    excerpt:
      "A practical framework for moving from reactive inventory management to a demand-driven, just-in-time supply chain.",
    content:
      "<p>Inventory is the single largest source of trapped working capital for most product companies. The path from stockouts to JIT is well-trodden but rarely executed well.</p><p>This guide walks through the four levers — forecasting accuracy, supplier lead times, safety stock policy, and reorder cadence.</p>",
    authorName: "Marcus Tan",
    authorRole: "Supply Chain Lead",
    tags: ["ERP", "Inventory", "Supply Chain"],
    coverGradient: "from-[#D83B01] to-[#0078D4]",
  },
];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  const limit = searchParams.get("limit");
  const category = searchParams.get("category");
  const featured = searchParams.get("featured");

  let posts = blogPosts;
  if (slug) posts = blogPosts.filter((p) => p.slug === slug);
  if (category && category !== "All")
    posts = posts.filter(
      (p) => p.category.toLowerCase() === category.toLowerCase()
    );
  if (featured === "true") posts = posts.filter((p) => p.isFeatured);
  if (limit) posts = posts.slice(0, parseInt(limit, 10));

  return NextResponse.json({ success: true, data: posts });
}
