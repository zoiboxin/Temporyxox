import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";

/* ═══════════════════════════════════════════════════════════════
   Notifications Summary API — /api/cpanel/notifications/summary

   Aggregates pending counts from various sources so the
   AdminLayout bell can show a single red badge + categorised
   dropdown.

   GET /api/cpanel/notifications/summary
       → { success, data: { categories: [...], total } }
   ═══════════════════════════════════════════════════════════════ */

const CACHE_KEY = "cpanel:notifications:summary";
const CACHE_TTL = 30_000; // 30s

interface Category {
  key: string;
  label: string;
  count: number;
  icon: string; // lucide icon name
  link: string;
}

async function readSetting<T>(key: string, fallback: T): Promise<T> {
  const s = await db.cPanelSetting.findUnique({
    where: { settingKey: key },
  });
  if (!s || !s.settingValue) return fallback;
  try {
    return JSON.parse(s.settingValue) as T;
  } catch {
    return fallback;
  }
}

export async function GET() {
  try {
    const cached = appCache.get<any>(CACHE_KEY);
    if (cached) return NextResponse.json(cached);

    // ── Tenants: trial OR created in last 24h ──────────────
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const tenants = await db.tenant.findMany({
      select: {
        id: true,
        status: true,
        createdAt: true,
        settingsJson: true,
      },
    });
    const newTenantsCount = tenants.filter(
      (t) =>
        t.status === "trial" ||
        new Date(t.createdAt).getTime() >= oneDayAgo.getTime()
    ).length;

    // ── Domain requests: tenants with domainStatus === 'pending' ──
    const domainPendingCount = tenants.filter((t) => {
      if (!t.settingsJson) return false;
      try {
        const p = JSON.parse(t.settingsJson as string);
        return p.domainStatus === "pending";
      } catch {
        return false;
      }
    }).length;

    // ── Career applications pending ────────────────────────
    const careerApps = await readSetting<any[]>("career_applications", []);
    const careersPending = careerApps.filter(
      (a) => a?.status === "pending"
    ).length;

    // ── Issue reports open (from CPanelSetting reported_issues) ──
    const reportedIssues = await readSetting<any[]>("reported_issues", []);
    const issuesOpen = reportedIssues.filter(
      (i) => i?.status === "open" || i?.status === "in-progress"
    ).length;

    // ── Investor requests pending ─────────────────────────
    const investorReqs = await readSetting<any[]>("investor_requests", []);
    const investorsPending = investorReqs.filter(
      (i) => i?.status === "pending" || i?.status === "submitted"
    ).length;

    // ── Partner requests pending ──────────────────────────
    const partnerReqs = await readSetting<any[]>("partner_requests", []);
    const partnersPending = partnerReqs.filter(
      (p) => p?.status === "pending" || p?.status === "submitted"
    ).length;

    // ── Reviews pending moderation ────────────────────────
    const reviews = await readSetting<any[]>("public_reviews", []);
    const reviewsPending = reviews.filter(
      (r) => r?.status === "pending" || r?.isApproved === false
    ).length;

    const categories: Category[] = [
      {
        key: "tenants",
        label: "Tenants",
        count: newTenantsCount,
        icon: "Building2",
        link: "/cpanel_app/tenants",
      },
      {
        key: "investors",
        label: "Investor Requests",
        count: investorsPending,
        icon: "Target",
        link: "/cpanel_app/investors/requests",
      },
      {
        key: "partners",
        label: "Partner Requests",
        count: partnersPending,
        icon: "Handshake",
        link: "/cpanel_app/partners/manage",
      },
      {
        key: "careers",
        label: "Career Applications",
        count: careersPending,
        icon: "Briefcase",
        link: "/cpanel_app/careers/review",
      },
      {
        key: "reviews",
        label: "Pending Reviews",
        count: reviewsPending,
        icon: "Star",
        link: "/cpanel_app/reviews/manage",
      },
      {
        key: "issues",
        label: "Open Issues",
        count: issuesOpen,
        icon: "Bug",
        link: "/cpanel_app/issues",
      },
      {
        key: "domains",
        label: "Domain Requests",
        count: domainPendingCount,
        icon: "Globe",
        link: "/cpanel_app/tenants/domains",
      },
    ];

    const total = categories.reduce((s, c) => s + c.count, 0);

    const payload = {
      success: true,
      data: {
        categories,
        total,
      },
    };

    appCache.set(CACHE_KEY, payload, CACHE_TTL);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[Notifications Summary GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
