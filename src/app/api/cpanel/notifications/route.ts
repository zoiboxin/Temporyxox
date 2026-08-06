import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";

/* ═══════════════════════════════════════════════════════════════
   CPanel System Notifications API

   Admin broadcasts system-wide notifications to all tenants.
   Stored as a JSON array in CPanelSetting (key: system_notifications).

   GET  /api/cpanel/notifications          List all broadcast notifications
   POST /api/cpanel/notifications          Create a broadcast notification
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "system_notifications";
const CACHE_KEY = "cpanel:system-notifications";

export interface SystemNotification {
  id: string;
  type: "info" | "success" | "warning" | "error" | "maintenance" | "update";
  title: string;
  message: string;
  actionLabel?: string;
  actionUrl?: string;
  targetType: "all" | "plan";
  targetPlan?: string;
  createdAt: string;
  expiresAt?: string;
  dismissedBy?: string[];
}

const SEED_NOTIFICATIONS: SystemNotification[] = [
  {
    id: "sys-001",
    type: "info",
    title: "Welcome to OryxOS",
    message:
      "Your workspace is ready. Explore the HR, CRM, and Projects modules to get started. Check the onboarding wizard for a quick tour.",
    actionLabel: "View Dashboard",
    actionUrl: "/",
    targetType: "all",
    createdAt: new Date(Date.now() - 3600_000).toISOString(),
  },
  {
    id: "sys-002",
    type: "update",
    title: "New: AI Automation Module",
    message:
      "Automate repetitive workflows with the new AI Automation module. Now available on Growth and Scale plans.",
    actionLabel: "Try it now",
    actionUrl: "/?module=automation",
    targetType: "all",
    createdAt: new Date(Date.now() - 7200_000).toISOString(),
  },
  {
    id: "sys-003",
    type: "maintenance",
    title: "Scheduled Maintenance",
    message:
      "The platform will undergo scheduled maintenance this Sunday from 2:00 AM to 4:00 AM (UTC). Expect brief downtime.",
    targetType: "all",
    createdAt: new Date(Date.now() - 86400_000).toISOString(),
  },
];

async function readNotifications(): Promise<SystemNotification[]> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: SETTING_KEY },
  });
  if (!setting || !setting.settingValue) {
    // Seed on first access
    await db.cPanelSetting.upsert({
      where: { settingKey: SETTING_KEY },
      update: {},
      create: {
        settingKey: SETTING_KEY,
        settingValue: JSON.stringify(SEED_NOTIFICATIONS),
        settingType: "system",
      },
    });
    return [...SEED_NOTIFICATIONS];
  }
  try {
    const parsed = JSON.parse(setting.settingValue);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeNotifications(notifs: SystemNotification[]): Promise<void> {
  await db.cPanelSetting.upsert({
    where: { settingKey: SETTING_KEY },
    update: { settingValue: JSON.stringify(notifs) },
    create: {
      settingKey: SETTING_KEY,
      settingValue: JSON.stringify(notifs),
      settingType: "system",
    },
  });
  appCache.delete(CACHE_KEY);
}

/* ── GET: List all broadcast notifications ──────────────── */
export async function GET() {
  try {
    const cached = appCache.get<SystemNotification[]>(CACHE_KEY);
    if (cached) {
      return NextResponse.json({ success: true, data: cached });
    }
    const data = await readNotifications();
    data.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    appCache.set(CACHE_KEY, data, 15_000);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("[CPanel Notifications GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── POST: Create a broadcast notification ──────────────── */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      type,
      title,
      message,
      actionLabel,
      actionUrl,
      targetType,
      targetPlan,
      expiresAt,
    } = body;

    if (!title || !message) {
      return NextResponse.json(
        { success: false, error: "Title and message are required" },
        { status: 400 }
      );
    }

    const notifs = await readNotifications();
    const newNotif: SystemNotification = {
      id: `sys-${Date.now()}`,
      type: type || "info",
      title: String(title),
      message: String(message),
      actionLabel: actionLabel ? String(actionLabel) : undefined,
      actionUrl: actionUrl ? String(actionUrl) : undefined,
      targetType: targetType || "all",
      targetPlan: targetPlan ? String(targetPlan) : undefined,
      createdAt: new Date().toISOString(),
      expiresAt: expiresAt ? String(expiresAt) : undefined,
      dismissedBy: [],
    };

    notifs.push(newNotif);
    await writeNotifications(notifs);

    return NextResponse.json({ success: true, data: newNotif });
  } catch (error) {
    console.error("[CPanel Notifications POST] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── DELETE: Remove a broadcast notification ────────────── */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { success: false, error: "id query param is required" },
        { status: 400 }
      );
    }
    const notifs = await readNotifications();
    const filtered = notifs.filter((n) => n.id !== id);
    if (filtered.length === notifs.length) {
      return NextResponse.json(
        { success: false, error: "Notification not found" },
        { status: 404 }
      );
    }
    await writeNotifications(filtered);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[CPanel Notifications DELETE] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
