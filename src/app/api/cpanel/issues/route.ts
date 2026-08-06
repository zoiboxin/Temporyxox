import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";
import { getSessionFromCookie } from "@/lib/auth";
import { randomUUID } from "crypto";

/* ═══════════════════════════════════════════════════════════════
   Issues API — Users report issues from the dashboard dock.
   Issues are stored as a JSON array in CPanelSetting and are
   visible to admins in cpanel_app → Issue Tracker.

   GET  /api/cpanel/issues          List all issues (cpanel admin)
   POST /api/cpanel/issues          Report a new issue (any authed user)
   ═══════════════════════════════════════════════════════════════ */

const SETTING_KEY = "reported_issues";
const CACHE_KEY = "cpanel:reported-issues";

interface Issue {
  id: string;
  title: string;
  description: string;
  priority: "critical" | "high" | "medium" | "low";
  status: "open" | "in-progress" | "resolved" | "closed";
  module: string;
  reporterName: string;
  reporterEmail: string;
  reporterTenantId: string;
  reporterTenantName: string;
  attachmentName?: string;
  createdAt: string;
}

const MODULE_OPTIONS = [
  "General", "Auth", "Dashboard", "HR", "CRM", "ERP", "Projects",
  "Finance", "Inventory", "Assets", "Procurement", "Tasks", "Documents",
  "Contacts", "Visitors", "Forms", "Sales", "Calendar", "Reports",
  "Settings", "Notifications", "UI/UX", "Performance", "Other",
];

async function readIssues(): Promise<Issue[]> {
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

async function writeIssues(issues: Issue[]): Promise<void> {
  await db.cPanelSetting.upsert({
    where: { settingKey: SETTING_KEY },
    update: { settingValue: JSON.stringify(issues) },
    create: {
      settingKey: SETTING_KEY,
      settingValue: JSON.stringify(issues),
      settingType: "system",
    },
  });
  appCache.delete(CACHE_KEY);
}

/* ── GET: List all issues (for cpanel admin) ────────────── */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");

    const cached = appCache.get<Issue[]>(CACHE_KEY);
    let issues: Issue[];
    if (cached) {
      issues = cached;
    } else {
      issues = await readIssues();
      appCache.set(CACHE_KEY, issues, 15_000);
    }

    let filtered = issues;
    if (status && status !== "all") {
      filtered = filtered.filter((i) => i.status === status);
    }
    if (priority && priority !== "all") {
      filtered = filtered.filter((i) => i.priority === priority);
    }

    // Sort by createdAt desc
    filtered.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({ success: true, data: filtered });
  } catch (error) {
    console.error("[Issues GET] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── POST: Report a new issue ───────────────────────────── */
export async function POST(request: NextRequest) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { title, description, priority, module: mod, attachmentName } = body;

    if (!title || !title.trim()) {
      return NextResponse.json(
        { success: false, error: "Title is required" },
        { status: 400 }
      );
    }
    if (!description || !description.trim()) {
      return NextResponse.json(
        { success: false, error: "Description is required" },
        { status: 400 }
      );
    }

    const validPriority = ["critical", "high", "medium", "low"].includes(
      priority
    )
      ? priority
      : "medium";
    const validModule = MODULE_OPTIONS.includes(mod) ? mod : "General";

    const newIssue: Issue = {
      id: `ISS-${Date.now().toString(36).toUpperCase()}`,
      title: String(title).trim().slice(0, 200),
      description: String(description).trim().slice(0, 5000),
      priority: validPriority as Issue["priority"],
      status: "open",
      module: validModule,
      reporterName: user.name || "Unknown",
      reporterEmail: user.email || "",
      reporterTenantId: user.tenantId || "",
      reporterTenantName: (user as any).tenantName || "",
      attachmentName: attachmentName ? String(attachmentName) : undefined,
      createdAt: new Date().toISOString(),
    };

    const issues = await readIssues();
    issues.push(newIssue);
    await writeIssues(issues);

    return NextResponse.json({ success: true, data: newIssue });
  } catch (error) {
    console.error("[Issues POST] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ── PATCH: Update issue status (cpanel admin) ──────────── */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status } = body;

    if (!id || !status) {
      return NextResponse.json(
        { success: false, error: "id and status are required" },
        { status: 400 }
      );
    }

    const validStatus = ["open", "in-progress", "resolved", "closed"].includes(
      status
    );
    if (!validStatus) {
      return NextResponse.json(
        { success: false, error: "Invalid status" },
        { status: 400 }
      );
    }

    const issues = await readIssues();
    const index = issues.findIndex((i) => i.id === id);
    if (index === -1) {
      return NextResponse.json(
        { success: false, error: "Issue not found" },
        { status: 404 }
      );
    }

    issues[index].status = status;
    await writeIssues(issues);

    return NextResponse.json({ success: true, data: issues[index] });
  } catch (error) {
    console.error("[Issues PATCH] Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
