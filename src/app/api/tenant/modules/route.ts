import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";
import { MODULES } from "@/lib/modules";

// ── GET /api/tenant/modules ───────────────────────────────────────────────
// Returns the tenant's enabled modules + the full module catalog.
// - If authenticated and `settingsJson.enabledModules` is set → return it.
// - If authenticated but `enabledModules` is missing → return ALL module ids
//   as enabled (backward-compatible default: everything on).
// - If not authenticated → 401.
export async function GET() {
  const { user } = await getSessionFromCookie();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let enabledModules: string[] | null = null;

  if (user.tenant?.settingsJson) {
    try {
      const parsed = JSON.parse(user.tenant.settingsJson) as Record<
        string,
        unknown
      >;
      const arr = parsed.enabledModules;
      if (Array.isArray(arr) && arr.every((x) => typeof x === "string")) {
        enabledModules = arr as string[];
      }
    } catch {
      // Malformed settingsJson — fall through to "all enabled" default.
      enabledModules = null;
    }
  }

  if (!enabledModules) {
    enabledModules = MODULES.map((m) => m.id);
  }

  const allModules = MODULES.map((m) => ({
    id: m.id,
    label: m.label,
    shortLabel: m.shortLabel,
    description: m.description,
    icon: m.icon,
    color: m.color,
    colorVar: m.colorVar,
  }));

  return NextResponse.json({ enabledModules, allModules });
}

// ── PUT /api/tenant/modules ───────────────────────────────────────────────
// Updates the tenant's enabled modules. Owner/admin only.
// Body: { enabledModules: string[] }
export async function PUT(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "owner" && user.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden: owner or admin role required" },
      { status: 403 }
    );
  }

  let body: { enabledModules?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const { enabledModules: raw } = body;
  if (!Array.isArray(raw) || !raw.every((x) => typeof x === "string")) {
    return NextResponse.json(
      { error: "enabledModules must be an array of strings" },
      { status: 400 }
    );
  }

  // Sanitize: keep only known module ids. Always include core modules
  // (overview, settings) — they cannot be disabled.
  const knownIds = new Set(MODULES.map((m) => m.id));
  const CORE = new Set(["overview", "settings"]);
  const sanitized = new Set<string>(CORE);
  for (const id of raw) {
    if (knownIds.has(id)) sanitized.add(id);
  }
  const enabledModules = MODULES.map((m) => m.id).filter((id) =>
    sanitized.has(id)
  );

  // Merge into existing settingsJson (preserve other keys).
  let existing: Record<string, unknown> = {};
  if (user.tenant?.settingsJson) {
    try {
      const parsed = JSON.parse(user.tenant.settingsJson);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        existing = parsed as Record<string, unknown>;
      }
    } catch {
      existing = {};
    }
  }
  existing.enabledModules = enabledModules;

  await db.tenant.update({
    where: { id: user.tenantId },
    data: { settingsJson: JSON.stringify(existing) },
  });

  return NextResponse.json({ success: true, enabledModules });
}
