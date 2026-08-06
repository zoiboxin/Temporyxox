import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";
import { randomUUID } from "crypto";

/* ═══════════════════════════════════════════════════════════════
   CPanel Campaigns API

   Marketing campaigns shown on auth pages (signin / signup) and the
   cpanel admin signin page. Stored as a JSON array in CPanelSetting
   (key: `campaigns`).

   GET  /api/cpanel/campaigns                       List all (admin)
   GET  /api/cpanel/campaigns?public=true            Public active list
   GET  /api/cpanel/campaigns?public=true&location=X Public list filtered
   POST /api/cpanel/campaigns                        Create campaign (admin)
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "campaigns";
const CACHE_KEY = "cpanel:campaigns";
const PUBLIC_CACHE_KEY = "cpanel:campaigns:public";
const CACHE_TTL = 15_000; // 15s

export type CampaignStatus = "draft" | "active" | "scheduled";
export type CampaignType = "image" | "video";
export type CampaignLocation = "signin_page" | "signup_page" | "admin_signin_page";

export interface Campaign {
  id: string;
  name: string;
  companyName: string;
  tagline: string;
  campaignType: CampaignType;
  imageUrl: string;
  videoUrl: string;
  link: string;
  status: CampaignStatus;
  startDate: string; // ISO date string (yyyy-mm-dd) or ""
  endDate: string;
  isSponsored: boolean;
  locations: CampaignLocation[];
  createdAt: string;
  updatedAt: string;
}

/* ── Seed campaigns (used the first time the setting is read) ── */
const nowIso = new Date().toISOString();
const today = new Date();
const inDays = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

const SEED_CAMPAIGNS: Campaign[] = [
  {
    id: randomUUID(),
    name: "Spring Launch 2025",
    companyName: "OryxOS",
    tagline: "Run your entire business on one intelligent workspace.",
    campaignType: "image",
    imageUrl:
      "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1200&q=80",
    videoUrl: "",
    link: "/signup",
    status: "active",
    startDate: inDays(-30),
    endDate: inDays(60),
    isSponsored: false,
    locations: ["signin_page", "signup_page", "admin_signin_page"],
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: randomUUID(),
    name: "AI Copilot — Now Generally Available",
    companyName: "OryxOS AI",
    tagline:
      "Automate workflows across HR, CRM, ERP and Projects with one copilot.",
    campaignType: "image",
    imageUrl:
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80",
    videoUrl: "",
    link: "/signup",
    status: "active",
    startDate: inDays(-10),
    endDate: inDays(45),
    isSponsored: false,
    locations: ["signin_page", "signup_page"],
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: randomUUID(),
    name: "Acme Cloud — Powering OryxOS Infrastructure",
    companyName: "Acme Cloud",
    tagline:
      "Enterprise-grade infrastructure trusted by 10,000+ teams worldwide.",
    campaignType: "image",
    imageUrl:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
    videoUrl: "",
    link: "https://acme.example.com",
    status: "active",
    startDate: inDays(-5),
    endDate: inDays(90),
    isSponsored: true,
    locations: ["signin_page", "signup_page", "admin_signin_page"],
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

/* ── Helpers ─────────────────────────────────────────────── */
async function readCampaigns(): Promise<Campaign[]> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });

  if (!setting || !setting.settingValue) {
    // First-time seed so the table isn't empty
    await db.cPanelSetting.upsert({
      where: { settingKey: SETTING_KEY },
      update: {},
      create: {
        settingKey: SETTING_KEY,
        settingValue: JSON.stringify(SEED_CAMPAIGNS),
        settingType: "system",
      },
    });
    return [...SEED_CAMPAIGNS];
  }

  try {
    const parsed = JSON.parse(setting.settingValue);
    return Array.isArray(parsed) ? (parsed as Campaign[]) : [];
  } catch {
    return [];
  }
}

async function writeCampaigns(items: Campaign[]): Promise<void> {
  await db.cPanelSetting.upsert({
    where: { settingKey: SETTING_KEY },
    update: { settingValue: JSON.stringify(items) },
    create: {
      settingKey: SETTING_KEY,
      settingValue: JSON.stringify(items),
      settingType: "system",
    },
  });
  appCache.delete(CACHE_KEY);
  appCache.delete(PUBLIC_CACHE_KEY);
}

/** Returns true if a campaign is currently within its active date range. */
function isLive(c: Campaign): boolean {
  if (c.status !== "active") return false;
  const now = Date.now();
  if (c.startDate) {
    const start = new Date(c.startDate).getTime();
    if (Number.isNaN(start) || now < start) return false;
  }
  if (c.endDate) {
    const end = new Date(c.endDate).getTime();
    // Treat endDate as end-of-day
    const endOfDay = end + 24 * 60 * 60 * 1000 - 1;
    if (Number.isNaN(endOfDay) || now > endOfDay) return false;
  }
  return true;
}

/* ── GET: List campaigns ──────────────────────────────────── */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const isPublic = searchParams.get("public") === "true";
    const location = searchParams.get("location") as CampaignLocation | null;

    if (isPublic) {
      // Cache the full public list (location filter applied in-memory)
      let cached = appCache.get<Campaign[]>(PUBLIC_CACHE_KEY);
      if (!cached) {
        const all = await readCampaigns();
        cached = all.filter(isLive);
        appCache.set(PUBLIC_CACHE_KEY, cached, CACHE_TTL);
      }
      const filtered = location
        ? cached.filter(
            (c) => Array.isArray(c.locations) && c.locations.includes(location)
          )
        : cached;
      return NextResponse.json({ success: true, data: filtered });
    }

    // Admin view — return all campaigns
    const cachedAll = appCache.get<Campaign[]>(CACHE_KEY);
    if (cachedAll) {
      return NextResponse.json({ success: true, data: cachedAll });
    }
    const all = await readCampaigns();
    all.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    appCache.set(CACHE_KEY, all, CACHE_TTL);
    return NextResponse.json({ success: true, data: all });
  } catch (error) {
    console.error("[Campaigns GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── POST: Create a campaign (admin) ──────────────────────── */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.name || typeof body.name !== "string") {
      return NextResponse.json(
        { success: false, error: "Campaign name is required" },
        { status: 400 }
      );
    }
    if (!body.companyName || typeof body.companyName !== "string") {
      return NextResponse.json(
        { success: false, error: "Company name is required" },
        { status: 400 }
      );
    }

    const campaigns = await readCampaigns();

    const validTypes: CampaignType[] = ["image", "video"];
    const validStatuses: CampaignStatus[] = ["draft", "active", "scheduled"];
    const validLocations: CampaignLocation[] = [
      "signin_page",
      "signup_page",
      "admin_signin_page",
    ];

    const newCampaign: Campaign = {
      id: randomUUID(),
      name: String(body.name).slice(0, 200),
      companyName: String(body.companyName).slice(0, 200),
      tagline: body.tagline ? String(body.tagline).slice(0, 600) : "",
      campaignType: validTypes.includes(body.campaignType)
        ? body.campaignType
        : "image",
      imageUrl: body.imageUrl ? String(body.imageUrl).slice(0, 2000) : "",
      videoUrl: body.videoUrl ? String(body.videoUrl).slice(0, 2000) : "",
      link: body.link ? String(body.link).slice(0, 2000) : "",
      status: validStatuses.includes(body.status) ? body.status : "draft",
      startDate: typeof body.startDate === "string" ? body.startDate : "",
      endDate: typeof body.endDate === "string" ? body.endDate : "",
      isSponsored: Boolean(body.isSponsored),
      locations: Array.isArray(body.locations)
        ? (body.locations.filter((l: string) =>
            validLocations.includes(l as CampaignLocation)
          ) as CampaignLocation[])
        : [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    campaigns.push(newCampaign);
    await writeCampaigns(campaigns);

    return NextResponse.json({ success: true, data: newCampaign });
  } catch (error) {
    console.error("[Campaigns POST] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
