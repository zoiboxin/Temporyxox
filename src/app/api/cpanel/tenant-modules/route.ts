import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

/* ═══════════════════════════════════════════════════════════════
   Tenant Modules API — manage which modules a tenant has activated

   GET  /api/cpanel/tenant-modules   → { success, selectedModules, monthlyCost }
   PUT  /api/cpanel/tenant-modules   → body: { selectedModules: string[] }
                                      → { success, selectedModules, monthlyCost }

   Modules are stored in tenant.settingsJson.enabledModules (JSON).
   "Messaging" is always included (permanent free module).
   ═══════════════════════════════════════════════════════════════ */

const MODULE_CATALOG: Record<string, number> = {
  CRM: 12, Sales: 10, HRM: 15, Inventory: 12, Procurement: 10,
  Projects: 12, "Project Management": 12, Billing: 10, Expenses: 8,
  Finance: 15, Documents: 8, Forms: 8, Assets: 10, Tasks: 8,
  Analytics: 12, Messaging: 0, "Sticky Notes": 0, "Security Center": 0,
  Visitors: 8, Calendar: 0, QuickDrop: 0, "Vendor Management": 10,
  Contacts: 0, "Pathology Lab": 25,
};

const VALID_MODULE_NAMES = Object.keys(MODULE_CATALOG);
const PERMANENT_MODULES = ["Messaging"];

function calculateMonthlyCost(modules: string[]): number {
  return modules.reduce((sum, name) => sum + (MODULE_CATALOG[name] ?? 0), 0);
}

/* ── GET: Fetch current tenant modules ─────────────────────── */
export async function GET() {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
    }

    const tenant = await db.tenant.findUnique({ where: { id: user.tenantId } });
    if (!tenant) {
      return NextResponse.json({ success: false, error: "Tenant not found" }, { status: 404 });
    }

    let selectedModules: string[] = [];
    try {
      if (tenant.settingsJson) {
        const settings = JSON.parse(tenant.settingsJson);
        selectedModules = settings.enabledModules || [];
      }
    } catch { /* non-fatal */ }

    // Always include permanent modules
    const fullSet = new Set(selectedModules);
    PERMANENT_MODULES.forEach((m) => fullSet.add(m));
    selectedModules = [...fullSet].filter((m) => VALID_MODULE_NAMES.includes(m));

    return NextResponse.json({
      success: true,
      selectedModules,
      monthlyCost: calculateMonthlyCost(selectedModules),
    });
  } catch (err: any) {
    console.error("[tenant-modules GET]", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

/* ── PUT: Update selected modules ──────────────────────────── */
export async function PUT(request: NextRequest) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const { selectedModules } = body as { selectedModules?: string[] };

    if (!Array.isArray(selectedModules)) {
      return NextResponse.json({ success: false, error: "selectedModules must be an array" }, { status: 400 });
    }

    const invalid = selectedModules.filter((m) => typeof m !== "string" || !VALID_MODULE_NAMES.includes(m));
    if (invalid.length > 0) {
      return NextResponse.json({ success: false, error: `Invalid modules: ${invalid.join(", ")}` }, { status: 400 });
    }

    // Always include permanent modules
    const newSet = new Set(selectedModules);
    PERMANENT_MODULES.forEach((m) => newSet.add(m));
    const newModules = [...newSet];

    // Update tenant.settingsJson
    const tenant = await db.tenant.findUnique({ where: { id: user.tenantId } });
    if (!tenant) {
      return NextResponse.json({ success: false, error: "Tenant not found" }, { status: 404 });
    }

    let existingSettings: any = {};
    try {
      existingSettings = tenant.settingsJson ? JSON.parse(tenant.settingsJson) : {};
    } catch { /* non-fatal */ }

    existingSettings.enabledModules = newModules;

    await db.tenant.update({
      where: { id: user.tenantId },
      data: { settingsJson: JSON.stringify(existingSettings) },
    });

    return NextResponse.json({
      success: true,
      selectedModules: newModules,
      monthlyCost: calculateMonthlyCost(newModules),
    });
  } catch (err: any) {
    console.error("[tenant-modules PUT]", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
