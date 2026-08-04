import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";
import { randomUUID } from "crypto";

/* ═══════════════════════════════════════════════════════════════
   Leadership Team API — CRUD over a JSON array stored in CPanelSetting

   GET  /api/cpanel/branding/leadership          List all members
   POST /api/cpanel/branding/leadership          Create a member
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "branding_leadership_team";
const CACHE_KEY = "cpanel:leadership-team";

/** Seed members used the very first time the setting is read (empty/missing). */
const SEED_MEMBERS = [
  {
    id: randomUUID(),
    name: "Sarah Al-Mansoori",
    position: "CEO & Founder",
    positionTag: "LEADERSHIP",
    description:
      "20+ years in enterprise software. Previously VP at Oracle, leading global cloud platform teams.",
    hashtags: ["Strategy", "Leadership", "SaaS"],
    image: "",
    sortOrder: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: randomUUID(),
    name: "Ahmed Hassan",
    position: "Chief Technology Officer",
    positionTag: "LEADERSHIP",
    description:
      "Ex-Google engineer. Expert in distributed systems, AI infrastructure, and developer platforms.",
    hashtags: ["Engineering", "AI", "Cloud"],
    image: "",
    sortOrder: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: randomUUID(),
    name: "Layla Noor",
    position: "VP of Design",
    positionTag: "LEADERSHIP",
    description:
      "Award-winning designer from Figma and Stripe. Champion of accessible, delightful product experiences.",
    hashtags: ["Design", "UX", "Brand"],
    image: "",
    sortOrder: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: randomUUID(),
    name: "Omar Khalid",
    position: "VP of Sales",
    positionTag: "LEADERSHIP",
    description:
      "Built sales teams at 3 unicorns. $500M+ in career revenue across enterprise SaaS.",
    hashtags: ["Sales", "Growth", "Enterprise"],
    image: "",
    sortOrder: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

async function getMembers(): Promise<Record<string, unknown>[]> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });

  if (!setting || !setting.settingValue) {
    // First-time seed so the table isn't empty
    const seedJson = JSON.stringify(SEED_MEMBERS);
    await db.cPanelSetting.upsert({
      where: { settingKey: SETTING_KEY },
      update: {},
      create: {
        settingKey: SETTING_KEY,
        settingValue: seedJson,
        settingType: "branding",
      },
    });
    return [...SEED_MEMBERS];
  }

  try {
    const parsed = JSON.parse(setting.settingValue);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveMembers(members: Record<string, unknown>[]): Promise<void> {
  await db.cPanelSetting.upsert({
    where: { settingKey: SETTING_KEY },
    update: { settingValue: JSON.stringify(members) },
    create: {
      settingKey: SETTING_KEY,
      settingValue: JSON.stringify(members),
      settingType: "branding",
    },
  });
  appCache.delete(CACHE_KEY);
}

/* ── GET: List all members (sorted by sortOrder) ─────────── */
export async function GET() {
  try {
    const cached = appCache.get<Record<string, unknown>[]>(CACHE_KEY);
    if (cached) {
      return NextResponse.json({ success: true, data: cached });
    }
    const members = await getMembers();
    members.sort((a, b) => {
      const ao = typeof a.sortOrder === "number" ? a.sortOrder : 0;
      const bo = typeof b.sortOrder === "number" ? b.sortOrder : 0;
      return ao - bo;
    });
    appCache.set(CACHE_KEY, members, 15_000);
    return NextResponse.json({ success: true, data: members });
  } catch (error) {
    console.error("[Leadership GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── POST: Create a member ───────────────────────────────── */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.name || !body.position) {
      return NextResponse.json(
        { success: false, error: "Name and position are required" },
        { status: 400 }
      );
    }

    const members = await getMembers();

    const newMember = {
      id: randomUUID(),
      name: String(body.name),
      position: String(body.position),
      positionTag: body.positionTag ? String(body.positionTag) : "",
      description: body.description ? String(body.description) : "",
      hashtags: Array.isArray(body.hashtags) ? body.hashtags : [],
      image: body.image ? String(body.image) : "",
      sortOrder:
        typeof body.sortOrder === "number"
          ? body.sortOrder
          : members.length,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    members.push(newMember);
    await saveMembers(members);

    return NextResponse.json({ success: true, data: newMember });
  } catch (error) {
    console.error("[Leadership POST] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
