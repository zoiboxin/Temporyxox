import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";

/* ═══════════════════════════════════════════════════════════════
   Leadership Team Member API — update / delete a single member

   PUT    /api/cpanel/branding/leadership/[id]   Update member
   DELETE /api/cpanel/branding/leadership/[id]   Delete member
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "branding_leadership_team";
const CACHE_KEY = "cpanel:leadership-team";

async function readMembers(): Promise<Record<string, unknown>[]> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });
  if (!setting || !setting.settingValue) return [];
  try {
    const parsed = JSON.parse(setting.settingValue);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeMembers(members: Record<string, unknown>[]): Promise<void> {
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

/* ── PUT: Update a member ────────────────────────────────── */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const members = await readMembers();
    const index = members.findIndex((m) => m.id === id);
    if (index === -1) {
      return NextResponse.json(
        { success: false, error: "Member not found" },
        { status: 404 }
      );
    }

    // Merge allowed fields
    const existing = members[index];
    members[index] = {
      ...existing,
      name: body.name !== undefined ? String(body.name) : existing.name,
      position:
        body.position !== undefined ? String(body.position) : existing.position,
      positionTag:
        body.positionTag !== undefined
          ? String(body.positionTag)
          : existing.positionTag,
      description:
        body.description !== undefined
          ? String(body.description)
          : existing.description,
      hashtags: Array.isArray(body.hashtags) ? body.hashtags : existing.hashtags,
      image: body.image !== undefined ? String(body.image) : existing.image,
      sortOrder:
        typeof body.sortOrder === "number"
          ? body.sortOrder
          : existing.sortOrder,
      updatedAt: new Date().toISOString(),
    };

    await writeMembers(members);

    return NextResponse.json({ success: true, data: members[index] });
  } catch (error) {
    console.error("[Leadership PUT] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── DELETE: Remove a member ─────────────────────────────── */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const members = await readMembers();
    const newMembers = members.filter((m) => m.id !== id);

    if (newMembers.length === members.length) {
      return NextResponse.json(
        { success: false, error: "Member not found" },
        { status: 404 }
      );
    }

    await writeMembers(newMembers);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Leadership DELETE] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
