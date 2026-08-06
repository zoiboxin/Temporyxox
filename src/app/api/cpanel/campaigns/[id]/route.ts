import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";
import type {
  Campaign,
  CampaignStatus,
  CampaignType,
  CampaignLocation,
} from "../route";

/* ═══════════════════════════════════════════════════════════════
   CPanel Campaigns [id] API

   PUT    /api/cpanel/campaigns/:id    Update a campaign
   DELETE /api/cpanel/campaigns/:id    Delete a campaign
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "campaigns";
const CACHE_KEY = "cpanel:campaigns";
const PUBLIC_CACHE_KEY = "cpanel:campaigns:public";

async function readCampaigns(): Promise<Campaign[]> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });
  if (!setting || !setting.settingValue) return [];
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

const VALID_TYPES: CampaignType[] = ["image", "video"];
const VALID_STATUSES: CampaignStatus[] = ["draft", "active", "scheduled"];
const VALID_LOCATIONS: CampaignLocation[] = [
  "signin_page",
  "signup_page",
  "admin_signin_page",
];

/* ── PUT: Update a campaign ───────────────────────────────── */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const campaigns = await readCampaigns();
    const idx = campaigns.findIndex((c) => c.id === id);
    if (idx === -1) {
      return NextResponse.json(
        { success: false, error: "Campaign not found" },
        { status: 404 }
      );
    }

    const current = campaigns[idx];
    const updated: Campaign = {
      ...current,
      name:
        typeof body.name === "string" ? String(body.name).slice(0, 200) : current.name,
      companyName:
        typeof body.companyName === "string"
          ? String(body.companyName).slice(0, 200)
          : current.companyName,
      tagline:
        typeof body.tagline === "string"
          ? String(body.tagline).slice(0, 600)
          : current.tagline,
      campaignType: VALID_TYPES.includes(body.campaignType)
        ? body.campaignType
        : current.campaignType,
      imageUrl:
        typeof body.imageUrl === "string"
          ? String(body.imageUrl).slice(0, 2000)
          : current.imageUrl,
      videoUrl:
        typeof body.videoUrl === "string"
          ? String(body.videoUrl).slice(0, 2000)
          : current.videoUrl,
      link:
        typeof body.link === "string"
          ? String(body.link).slice(0, 2000)
          : current.link,
      status: VALID_STATUSES.includes(body.status)
        ? body.status
        : current.status,
      startDate:
        typeof body.startDate === "string" ? body.startDate : current.startDate,
      endDate:
        typeof body.endDate === "string" ? body.endDate : current.endDate,
      isSponsored:
        typeof body.isSponsored === "boolean"
          ? body.isSponsored
          : current.isSponsored,
      locations: Array.isArray(body.locations)
        ? (body.locations.filter((l: string) =>
            VALID_LOCATIONS.includes(l as CampaignLocation)
          ) as CampaignLocation[])
        : current.locations,
      updatedAt: new Date().toISOString(),
    };

    campaigns[idx] = updated;
    await writeCampaigns(campaigns);

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("[Campaigns PUT] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── DELETE: Remove a campaign ────────────────────────────── */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const campaigns = await readCampaigns();
    const idx = campaigns.findIndex((c) => c.id === id);
    if (idx === -1) {
      return NextResponse.json(
        { success: false, error: "Campaign not found" },
        { status: 404 }
      );
    }
    campaigns.splice(idx, 1);
    await writeCampaigns(campaigns);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Campaigns DELETE] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
