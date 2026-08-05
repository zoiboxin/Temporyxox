import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";

/* ═══════════════════════════════════════════════════════════════
   Page Customization API — customize the public-facing landing/company
   page content. Stored as a single JSON document in CPanelSetting.

   GET  /api/cpanel/branding/pages    Fetch page customization
   PUT  /api/cpanel/branding/pages    Update page customization
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "branding_page_customization";
const CACHE_KEY = "cpanel:page-customization";

interface PageCustomization {
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  heroBadge: string;
  heroStyle: "gradient" | "mesh" | "solid" | "image";
  heroPrimaryColor: string;
  aboutTagline: string;
  aboutDescription: string;
  statNumbers: { label: string; value: string }[];
  features: { icon: string; title: string; description: string }[];
  socialLinks: { twitter: string; linkedin: string; github: string; youtube: string; instagram: string };
  footerTagline: string;
  footerCopyright: string;
  announcementBar: string;
  announcementBarEnabled: boolean;
}

const DEFAULTS: PageCustomization = {
  heroHeadline: "The Operating System for Modern Business",
  heroSubheadline:
    "OryxOS unifies HR, CRM, ERP, Projects, and Finance into one intelligent platform — built for teams that move fast.",
  heroCtaPrimary: "Start Free",
  heroCtaSecondary: "Watch Demo",
  heroBadge: "Now with AI Automation",
  heroStyle: "mesh",
  heroPrimaryColor: "#0078D4",
  aboutTagline: "One platform. Every business workflow.",
  aboutDescription:
    "From hiring your first employee to closing enterprise deals, OryxOS grows with you. Replace 12 disconnected tools with a single source of truth.",
  statNumbers: [
    { label: "Active Teams", value: "12,000+" },
    { label: "Workflows Automated", value: "4.2M" },
    { label: "Uptime", value: "99.99%" },
    { label: "Countries", value: "80+" },
  ],
  features: [
    { icon: "Users", title: "Human Resources", description: "Employee records, payroll, leave, attendance, and performance reviews." },
    { icon: "Target", title: "CRM & Sales", description: "Pipeline, leads, deals, and customer 360 with AI scoring." },
    { icon: "Boxes", title: "ERP & Inventory", description: "Products, suppliers, orders, and real-time stock across warehouses." },
    { icon: "KanbanSquare", title: "Project Management", description: "Tasks, milestones, time tracking, and Gantt charts for every team." },
  ],
  socialLinks: {
    twitter: "https://twitter.com/oryxos",
    linkedin: "https://linkedin.com/company/oryxos",
    github: "https://github.com/oryxos",
    youtube: "",
    instagram: "",
  },
  footerTagline: "Built for teams that refuse to settle for fragmented software.",
  footerCopyright: "OryxOS. All rights reserved.",
  announcementBar: "🎉 OryxOS 3.0 is here — now with native AI automations across every module.",
  announcementBarEnabled: true,
};

async function readCustomization(): Promise<PageCustomization> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });
  if (!setting || !setting.settingValue) return { ...DEFAULTS };
  try {
    const parsed = JSON.parse(setting.settingValue);
    // Deep-merge with defaults so new fields appear automatically
    return {
      ...DEFAULTS,
      ...parsed,
      statNumbers: Array.isArray(parsed.statNumbers) ? parsed.statNumbers : DEFAULTS.statNumbers,
      features: Array.isArray(parsed.features) ? parsed.features : DEFAULTS.features,
      socialLinks: { ...DEFAULTS.socialLinks, ...(parsed.socialLinks || {}) },
    };
  } catch {
    return { ...DEFAULTS };
  }
}

async function writeCustomization(data: PageCustomization): Promise<void> {
  await db.cPanelSetting.upsert({
    where: { settingKey: SETTING_KEY },
    update: { settingValue: JSON.stringify(data) },
    create: {
      settingKey: SETTING_KEY,
      settingValue: JSON.stringify(data),
      settingType: "branding",
    },
  });
  appCache.delete(CACHE_KEY);
}

/* ── GET ─────────────────────────────────────────────────── */
export async function GET() {
  try {
    const cached = appCache.get<PageCustomization>(CACHE_KEY);
    if (cached) {
      return NextResponse.json({ success: true, data: cached });
    }
    const data = await readCustomization();
    appCache.set(CACHE_KEY, data, 15_000);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("[PageCustomization GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── PUT ─────────────────────────────────────────────────── */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const current = await readCustomization();

    const updated: PageCustomization = {
      ...current,
      ...body,
      statNumbers: Array.isArray(body.statNumbers) ? body.statNumbers : current.statNumbers,
      features: Array.isArray(body.features) ? body.features : current.features,
      socialLinks: { ...current.socialLinks, ...(body.socialLinks || {}) },
    };

    await writeCustomization(updated);

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("[PageCustomization PUT] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
