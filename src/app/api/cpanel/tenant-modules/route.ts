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

/* ── PUT: Update selected modules ────────────────────────────
   Supports two safe forms:
   1. { add: "Sales" }        → merges one module into the existing set
   2. { remove: "Sales" }     → removes one module from the existing set
   3. { selectedModules: [...] } → full replacement (legacy, used by sign-up
      module selection). Add/remove are preferred: they merge server-side so
      a stale client can never wipe modules the user already has active. */
export async function PUT(request: NextRequest) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const { selectedModules, add, remove } = body as {
      selectedModules?: string[];
      add?: string;
      remove?: string;
    };

    const isValidModuleName = (m: unknown): m is string =>
      typeof m === "string" && VALID_MODULE_NAMES.includes(m);

    const tenant = await db.tenant.findUnique({ where: { id: user.tenantId } });
    if (!tenant) {
      return NextResponse.json({ success: false, error: "Tenant not found" }, { status: 404 });
    }

    // Read the authoritative list from the DB — never trust client state alone
    let currentModules: string[] = [];
    let existingSettings: any = {};
    try {
      existingSettings = tenant.settingsJson ? JSON.parse(tenant.settingsJson) : {};
      currentModules = existingSettings.enabledModules || [];
    } catch { /* non-fatal */ }
    const currentSet = new Set(currentModules);
    PERMANENT_MODULES.forEach((m) => currentSet.add(m));

    let newModules: string[];

    if (add !== undefined || remove !== undefined) {
      // ── Additive / subtractive mode (safe merge) ──
      if (add !== undefined) {
        if (!isValidModuleName(add)) {
          return NextResponse.json({ success: false, error: `Invalid module: ${add}` }, { status: 400 });
        }
        currentSet.add(add);
      }
      if (remove !== undefined) {
        if (!isValidModuleName(remove)) {
          return NextResponse.json({ success: false, error: `Invalid module: ${remove}` }, { status: 400 });
        }
        if (PERMANENT_MODULES.includes(remove)) {
          return NextResponse.json({ success: false, error: `${remove} is a permanent module and cannot be removed` }, { status: 400 });
        }
        currentSet.delete(remove);
      }
      newModules = [...currentSet].filter((m) => VALID_MODULE_NAMES.includes(m));
    } else if (Array.isArray(selectedModules)) {
      // ── Legacy full-replacement mode ──
      const invalid = selectedModules.filter((m) => !isValidModuleName(m));
      if (invalid.length > 0) {
        return NextResponse.json({ success: false, error: `Invalid modules: ${invalid.join(", ")}` }, { status: 400 });
      }
      const newSet = new Set(selectedModules);
      PERMANENT_MODULES.forEach((m) => newSet.add(m));
      newModules = [...newSet].filter((m) => VALID_MODULE_NAMES.includes(m));
    } else {
      return NextResponse.json(
        { success: false, error: "Provide add, remove, or selectedModules" },
        { status: 400 }
      );
    }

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
