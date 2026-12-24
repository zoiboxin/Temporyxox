/**
 * OryxOS Assets Microservice — Port 3015 (v2)
 * Production-grade asset management backend.
 *
 * Architecture: independent SQLite database (assets.db). The Next.js frontend
 * calls this through the gateway: /api/assets/* → proxyRequest("assets", ...)
 * which resolves the session and forwards x-tenant-id / x-user-role / x-user-name.
 *
 * Polyglot Contract:
 *   GET    /health
 *   GET    /api/assets?q=&status=&category=&location=&condition=&includeArchived=&limit=&offset=&sort=&order=
 *   POST   /api/assets                        (admin, manager)
 *   GET    /api/assets/:id                    (all roles; includes events + bookValue)
 *   PUT    /api/assets/:id                    (admin, manager; field-level audit)
 *   DELETE /api/assets/:id                    (admin only)
 *   POST   /api/assets/:id/lifecycle          { action: checkout|checkin|transfer|reserve|repair-start|repair-done|retire|dispose, ... }
 *   GET    /api/assets/:id/events             full lifecycle history for one asset
 *   GET    /api/events?assetId=&limit=        lifecycle events (tenant-wide)
 *   GET    /api/audit?entityId=&limit=        audit log — who changed what, when
 *   POST   /api/import                        { rows, commit? } validate + duplicate detection
 *   GET    /api/export?format=csv&...         CSV export (respects filters)
 *   GET/POST        /api/categories, /api/categories/:id
 *   GET/POST        /api/locations,  /api/locations/:id
 *   GET/POST        /api/suppliers,  /api/suppliers/:id
 *   GET/POST        /api/departments,/api/departments/:id
 *   GET/POST/PUT/DEL /api/maintenance, /api/maintenance/:id   (work orders)
 *   GET    /api/dashboard                     totals, breakdowns, reminders, activity
 *
 * Roles (enforced server-side):
 *   owner, admin        → full control incl. delete
 *   manager             → create/update/lifecycle/import, no delete
 *   member              → checkout/checkin/transfer/reserve/repair only
 *   viewer              → read-only (auditor)
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";
import { copyFileSync, existsSync } from "fs";

const PORT = 3015;
const DB_PATH = "assets.db";

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

// ═══════════════════════════════════════════════════════════════
// Schema v1 (base tables — idempotent)
// ═══════════════════════════════════════════════════════════════

db.exec(`
  CREATE TABLE IF NOT EXISTS asset_categories (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#107C10',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS asset_locations (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    code TEXT,
    address TEXT,
    type TEXT DEFAULT 'office',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS assets (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    tag TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT,
    serial TEXT,
    manufacturer TEXT,
    model TEXT,
    assignedTo TEXT,
    location TEXT,
    status TEXT DEFAULT 'in-use',
    condition TEXT DEFAULT 'good',
    purchaseDate TEXT,
    purchaseValue REAL DEFAULT 0,
    currentValue REAL DEFAULT 0,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS asset_maintenance (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    assetId TEXT NOT NULL,
    type TEXT DEFAULT 'preventive',
    description TEXT,
    scheduledDate TEXT,
    completedDate TEXT,
    cost REAL DEFAULT 0,
    performedBy TEXT,
    status TEXT DEFAULT 'scheduled',
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (assetId) REFERENCES assets(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_assets_tenant ON assets(tenantId);
  CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status);
  CREATE INDEX IF NOT EXISTS idx_assets_category ON assets(category);
  CREATE INDEX IF NOT EXISTS idx_assets_location ON assets(location);
  CREATE INDEX IF NOT EXISTS idx_maintenance_asset ON asset_maintenance(assetId);
  CREATE INDEX IF NOT EXISTS idx_categories_tenant ON asset_categories(tenantId);
  CREATE INDEX IF NOT EXISTS idx_locations_tenant ON asset_locations(tenantId);
`);

// ═══════════════════════════════════════════════════════════════
// Migration v1 → v2 (reversible: DB is backed up before start)
// ═══════════════════════════════════════════════════════════════

function columnExists(table: string, column: string): boolean {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as any[];
  return cols.some((c) => c.name === column);
}

function addColumn(table: string, column: string, ddl: string) {
  if (!columnExists(table, column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
    console.log(`[assets-service] migrated: ${table}.${column} added`);
  }
}

addColumn("assets", "supplier", "TEXT");
addColumn("assets", "warrantyEnd", "TEXT");
addColumn("assets", "department", "TEXT");
addColumn("assets", "archived", "INTEGER DEFAULT 0");
addColumn("assets", "depreciationMethod", "TEXT DEFAULT 'straight-line'");
addColumn("assets", "usefulLifeYears", "INTEGER DEFAULT 5");
addColumn("assets", "salvageValue", "REAL DEFAULT 0");
addColumn("assets", "disposedAt", "TEXT");
addColumn("assets", "disposedTo", "TEXT");
addColumn("assets", "disposalValue", "REAL");
addColumn("assets", "photoUrl", "TEXT");
addColumn("assets", "attachments", "TEXT");
addColumn("assets", "expectedReturn", "TEXT");

// Canonical status enum: in-use | in-storage | under-repair | retired | lost
db.exec(`UPDATE assets SET status = 'under-repair' WHERE status = 'maintenance'`);

db.exec(`
  CREATE TABLE IF NOT EXISTS asset_events (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    assetId TEXT NOT NULL,
    assetTag TEXT,
    type TEXT NOT NULL,
    fromValue TEXT,
    toValue TEXT,
    actor TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_events_asset ON asset_events(assetId);
  CREATE INDEX IF NOT EXISTS idx_events_tenant ON asset_events(tenantId);

  CREATE TABLE IF NOT EXISTS asset_audit (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    entity TEXT NOT NULL,
    entityId TEXT NOT NULL,
    entityTag TEXT,
    action TEXT NOT NULL,
    actor TEXT,
    role TEXT,
    changes TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_audit_entity ON asset_audit(entityId);
  CREATE INDEX IF NOT EXISTS idx_audit_tenant ON asset_audit(tenantId);

  CREATE TABLE IF NOT EXISTS asset_suppliers (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    contactName TEXT,
    email TEXT,
    phone TEXT,
    website TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_suppliers_tenant ON asset_suppliers(tenantId);

  CREATE TABLE IF NOT EXISTS asset_departments (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    code TEXT,
    manager TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_departments_tenant ON asset_departments(tenantId);
`);

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Cookie",
    "Access-Control-Allow-Credentials": "true",
  };
}

function json(data: any, status = 200) {
  return { status, headers: { "Content-Type": "application/json", ...corsHeaders() }, body: JSON.stringify(data) };
}

function sendResponse(res: any, payload: ReturnType<typeof json>) {
  res.writeHead(payload.status, payload.headers);
  res.end(payload.body);
}

function getId(prefix = "ast") {
  return `${prefix}_` + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

function parseBody(req: any): Promise<any> {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk: any) => (body += chunk));
    req.on("end", () => {
      try { resolve(JSON.parse(body)); } catch { resolve({}); }
    });
  });
}

function getTenantId(req: any): string {
  return req.headers["x-tenant-id"] || req.headers["x-oryxos-tenant"] || "default-tenant";
}

function getActor(req: any): { actor: string; role: string } {
  return {
    actor: req.headers["x-user-name"] || "system",
    role: req.headers["x-user-role"] || "viewer",
  };
}

// ── Server-enforced permissions ────────────────────────────────
// owner/admin → Admin · manager → Asset Manager · member → Staff · viewer → Auditor
const FULL_ROLES = ["owner", "admin", "manager"];
const DELETE_ROLES = ["owner", "admin"];
const STAFF_LIFECYCLE_ROLES = ["owner", "admin", "manager", "member"];

type Perm = "read" | "write" | "delete" | "lifecycle" | "dispose";

function hasPerm(role: string, perm: Perm): boolean {
  switch (perm) {
    case "read": return true;
    case "write": return FULL_ROLES.includes(role);
    case "delete": return DELETE_ROLES.includes(role);
    case "lifecycle": return STAFF_LIFECYCLE_ROLES.includes(role);
    case "dispose": return FULL_ROLES.includes(role);
  }
}

function requirePerm(role: string, perm: Perm): ReturnType<typeof json> | null {
  if (hasPerm(role, perm)) return null;
  return json({ error: `Forbidden — your role (${role}) does not allow this action` }, 403);
}

// ── Lifecycle event + audit logging ────────────────────────────
function logEvent(tenantId: string, assetId: string, assetTag: string, type: string, fromValue: string | null, toValue: string | null, actor: string, notes?: string | null) {
  db.prepare("INSERT INTO asset_events (id, tenantId, assetId, assetTag, type, fromValue, toValue, actor, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(getId("evt"), tenantId, assetId, assetTag, type, fromValue, toValue, actor, notes || null);
}

function logAudit(tenantId: string, entity: string, entityId: string, entityTag: string, action: string, actor: string, role: string, changes?: any) {
  db.prepare("INSERT INTO asset_audit (id, tenantId, entity, entityId, entityTag, action, actor, role, changes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(getId("aud"), tenantId, entity, entityId, entityTag, action, actor, role, changes ? JSON.stringify(changes) : null);
}

// ── Depreciation engine ────────────────────────────────────────
// straight-line: (cost − salvage) / usefulLife, linear over years elapsed
// double-declining: book = cost × (1 − 2/life)^years, floored at salvage
function computeBookValue(a: any): { bookValue: number; method: string; yearsElapsed: number; annualDepreciation: number } {
  const cost = Number(a.purchaseValue) || 0;
  const salvage = Number(a.salvageValue) || 0;
  const life = Number(a.usefulLifeYears) || 5;
  const method = a.depreciationMethod === "declining-balance" ? "declining-balance" : "straight-line";
  const years = a.purchaseDate ? Math.max(0, (Date.now() - new Date(a.purchaseDate).getTime()) / (365.25 * 24 * 3600 * 1000)) : 0;

  let bookValue = cost;
  if (cost <= 0) {
    bookValue = Number(a.currentValue) || 0;
  } else if (method === "straight-line") {
    const annual = (cost - salvage) / life;
    bookValue = Math.max(salvage, cost - annual * years);
  } else {
    const rate = Math.min(1, 2 / life);
    bookValue = Math.max(salvage, cost * Math.pow(1 - rate, years));
  }

  return {
    bookValue: Math.round(bookValue * 100) / 100,
    method,
    yearsElapsed: Math.round(years * 100) / 100,
    annualDepreciation: method === "straight-line" && cost > 0 ? Math.round(((cost - salvage) / life) * 100) / 100 : 0,
  };
}

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function daysFromNow(days: number): string {
  return daysAgo(-days);
}

// ═══════════════════════════════════════════════════════════════
// Seed data (only when the DB is completely empty)
// ═══════════════════════════════════════════════════════════════

function seed() {
  const count = db.prepare("SELECT COUNT(*) as c FROM assets").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";

  const categories = [
    { name: "IT Equipment", desc: "Laptops, desktops, monitors, servers", color: "#0078D4" },
    { name: "Office Furniture", desc: "Desks, chairs, cabinets", color: "#107C10" },
    { name: "Vehicles", desc: "Company fleet", color: "#D83B01" },
    { name: "Audio/Visual", desc: "Projectors, conference gear", color: "#5C2D91" },
    { name: "Mobile Devices", desc: "Phones and tablets", color: "#6264A7" },
    { name: "Machinery", desc: "Production and warehouse machinery", color: "#FFB900" },
  ];
  const catInsert = db.prepare("INSERT INTO asset_categories (id, tenantId, name, description, color) VALUES (?, ?, ?, ?, ?)");
  const catIds: string[] = [];
  categories.forEach((c) => { const id = getId("cat"); catIds.push(id); catInsert.run(id, tid, c.name, c.desc, c.color); });

  const locations = [
    { name: "HQ — Doha", code: "HQ-DOH", address: "West Bay, Doha, Qatar", type: "office" },
    { name: "Dubai Branch", code: "BR-DXB", address: "DIFC, Dubai, UAE", type: "office" },
    { name: "Riyadh Hub", code: "BR-RUH", address: "King Fahd Rd, Riyadh, KSA", type: "office" },
    { name: "Warehouse — Doha", code: "WH-DOH", address: "Industrial Area, Doha, Qatar", type: "warehouse" },
  ];
  const locInsert = db.prepare("INSERT INTO asset_locations (id, tenantId, name, code, address, type) VALUES (?, ?, ?, ?, ?, ?)");
  const locIds: string[] = [];
  locations.forEach((l) => { const id = getId("loc"); locIds.push(id); locInsert.run(id, tid, l.name, l.code, l.address, l.type); });

  const suppliers = [
    { name: "Apple Inc.", contact: "Sales Team", email: "sales@apple.com", phone: "+971 4 555 0100", website: "apple.com" },
    { name: "Gulf IT Distribution", contact: "Mohammed Aziz", email: "orders@gulfit.qa", phone: "+974 4444 2211", website: "gulfit.qa" },
    { name: "Al-Futtaim Automotive", contact: "Service Desk", email: "fleet@alfuttaim.ae", phone: "+971 4 222 8800", website: "alfuttaim.com" },
    { name: "Office Plus Furniture", contact: "Rana Haddad", email: "hello@officeplus.qa", phone: "+974 4412 9988", website: "officeplus.qa" },
  ];
  const supInsert = db.prepare("INSERT INTO asset_suppliers (id, tenantId, name, contactName, email, phone, website) VALUES (?, ?, ?, ?, ?, ?, ?)");
  const supIds: string[] = [];
  suppliers.forEach((s) => { const id = getId("sup"); supIds.push(id); supInsert.run(id, tid, s.name, s.contact, s.email, s.phone, s.website); });

  const departments = [
    { name: "Information Technology", code: "IT", manager: "Sarah Al-Mansoori" },
    { name: "Human Resources", code: "HR", manager: "Layla Noor" },
    { name: "Operations", code: "OPS", manager: "Omar Khalid" },
    { name: "Finance", code: "FIN", manager: "Fatima Zahra" },
    { name: "Facilities", code: "FAC", manager: "Bilal Nasser" },
  ];
  const depInsert = db.prepare("INSERT INTO asset_departments (id, tenantId, name, code, manager) VALUES (?, ?, ?, ?, ?)");
  const depIds: string[] = [];
  departments.forEach((d) => { const id = getId("dep"); depIds.push(id); depInsert.run(id, tid, d.name, d.code, d.manager); });

  const assets = [
    { tag: "AST-0001", name: "MacBook Pro 16\"", category: catIds[0], serial: "C02XK0J8MD6T", mfr: "Apple", model: "MK183 2023", assignedTo: "Sarah Al-Mansoori", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(420), pv: 2800, dep: "straight-line", life: 4, sal: 300, supplier: supIds[0], dept: depIds[0], warranty: daysFromNow(400) },
    { tag: "AST-0002", name: "Dell XPS 15", category: catIds[0], serial: "DXPS15-77891", mfr: "Dell", model: "XPS 15 9530", assignedTo: "Ahmed Hassan", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(360), pv: 2100, dep: "straight-line", life: 4, sal: 200, supplier: supIds[1], dept: depIds[0], warranty: daysFromNow(80) },
    { tag: "AST-0003", name: "Ergonomic Office Chair", category: catIds[1], serial: "HER-MILL-2", mfr: "Herman Miller", model: "Aeron Remastered", assignedTo: "Layla Noor", location: locIds[0], status: "in-use", cond: "excellent", date: daysAgo(500), pv: 1400, dep: "straight-line", life: 10, sal: 100, supplier: supIds[3], dept: depIds[1], warranty: daysFromNow(700) },
    { tag: "AST-0004", name: "Toyota Camry 2024", category: catIds[2], serial: "JT2BG28KX0254781", mfr: "Toyota", model: "Camry SE 2024", assignedTo: "Omar Khalid", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(180), pv: 28000, dep: "declining-balance", life: 8, sal: 4000, supplier: supIds[2], dept: depIds[2], warranty: daysFromNow(500) },
    { tag: "AST-0005", name: "Logitech MX Master 3S", category: catIds[0], serial: "LGMX-44821", mfr: "Logitech", model: "MX Master 3S", assignedTo: "Fatima Zahra", location: locIds[0], status: "in-use", cond: "new", date: daysAgo(30), pv: 110, dep: "straight-line", life: 3, sal: 10, supplier: supIds[1], dept: depIds[3], warranty: daysFromNow(700) },
    { tag: "AST-0006", name: "LG UltraFine 32\" 4K", category: catIds[0], serial: "LG32UN88-1142", mfr: "LG", model: "32UN880", assignedTo: "Yusuf Rahman", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(290), pv: 680, dep: "straight-line", life: 5, sal: 50, supplier: supIds[1], dept: depIds[0], warranty: daysFromNow(140) },
    { tag: "AST-0007", name: "Standing Desk — Electric", category: catIds[1], serial: "VAR-ELEC-882", mfr: "Vari", model: "Electric Standing Desk", assignedTo: "Maryam Saleh", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(220), pv: 720, dep: "straight-line", life: 8, sal: 40, supplier: supIds[3], dept: depIds[1], warranty: null },
    { tag: "AST-0008", name: "iPhone 15 Pro", category: catIds[4], serial: "F2LXC3J8MN7", mfr: "Apple", model: "iPhone 15 Pro 256GB", assignedTo: "Khalid Ibrahim", location: locIds[1], status: "in-use", cond: "excellent", date: daysAgo(120), pv: 1100, dep: "straight-line", life: 3, sal: 120, supplier: supIds[0], dept: depIds[2], warranty: daysFromNow(600) },
    { tag: "AST-0009", name: "iPad Pro 12.9\" M2", category: catIds[4], serial: "DMPXLABC9921", mfr: "Apple", model: "iPad Pro M2 256GB", assignedTo: "Aisha Tariq", location: locIds[2], status: "in-use", cond: "good", date: daysAgo(200), pv: 1300, dep: "straight-line", life: 4, sal: 150, supplier: supIds[0], dept: depIds[0], warranty: daysFromNow(430) },
    { tag: "AST-0010", name: "Epson PowerLite L735", category: catIds[3], serial: "EPS-L735-5487", mfr: "Epson", model: "PowerLite L735", assignedTo: null, location: locIds[0], status: "in-storage", cond: "good", date: daysAgo(450), pv: 1900, dep: "straight-line", life: 6, sal: 100, supplier: supIds[1], dept: depIds[0], warranty: null },
    { tag: "AST-0011", name: "Polycom Studio Video Bar", category: catIds[3], serial: "POL-STU-2211", mfr: "Polycom", model: "Poly Studio", assignedTo: null, location: locIds[1], status: "in-use", cond: "fair", date: daysAgo(800), pv: 900, dep: "straight-line", life: 5, sal: 50, supplier: supIds[1], dept: depIds[0], warranty: null },
    { tag: "AST-0012", name: "Filing Cabinet 4-Drawer", category: catIds[1], serial: "FC4D-0091", mfr: "Steelcase", model: "4-Drawer Lateral", assignedTo: null, location: locIds[3], status: "in-storage", cond: "good", date: daysAgo(700), pv: 540, dep: "straight-line", life: 12, sal: 30, supplier: supIds[3], dept: depIds[4], warranty: null },
    { tag: "AST-0013", name: "Nissan Patrol 2023", category: catIds[2], serial: "JN1CAS2F3P0098765", mfr: "Nissan", model: "Patrol LE 2023", assignedTo: null, location: locIds[3], status: "under-repair", cond: "fair", date: daysAgo(540), pv: 54000, dep: "declining-balance", life: 8, sal: 7000, supplier: supIds[2], dept: depIds[2], warranty: daysFromNow(280) },
    { tag: "AST-0014", name: "Apple Studio Display", category: catIds[0], serial: "ASD-MNDV3-118", mfr: "Apple", model: "Studio Display 27\"", assignedTo: "Bilal Nasser", location: locIds[0], status: "in-use", cond: "new", date: daysAgo(20), pv: 1600, dep: "straight-line", life: 5, sal: 150, supplier: supIds[0], dept: depIds[0], warranty: daysFromNow(710) },
    { tag: "AST-0015", name: "Cisco Webex DX80", category: catIds[3], serial: "CSC-DX80-4488", mfr: "Cisco", model: "DX80", assignedTo: null, location: locIds[2], status: "retired", cond: "poor", date: daysAgo(1500), pv: 2400, dep: "straight-line", life: 5, sal: 100, supplier: supIds[1], dept: depIds[0], warranty: null },
    { tag: "AST-0016", name: "HP LaserJet Enterprise M612", category: catIds[0], serial: "HPM612-33217", mfr: "HP", model: "LaserJet M612dn", assignedTo: "Facilities Team", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(310), pv: 1450, dep: "straight-line", life: 6, sal: 100, supplier: supIds[1], dept: depIds[4], warranty: daysFromNow(55) },
    { tag: "AST-0017", name: "Forklift Toyota 8FGU25", category: catIds[5], serial: "FL-8FGU-2521", mfr: "Toyota", model: "8FGU25", assignedTo: "Warehouse Team", location: locIds[3], status: "under-repair", cond: "fair", date: daysAgo(900), pv: 28000, dep: "declining-balance", life: 10, sal: 3000, supplier: supIds[2], dept: depIds[2], warranty: null },
    { tag: "AST-0018", name: "Samsung Galaxy Tab S9", category: catIds[4], serial: "SMX916-77219", mfr: "Samsung", model: "Galaxy Tab S9 Ultra", assignedTo: null, location: locIds[0], status: "in-storage", cond: "new", date: daysAgo(45), pv: 1200, dep: "straight-line", life: 3, sal: 150, supplier: supIds[1], dept: depIds[0], warranty: daysFromNow(650) },
    { tag: "AST-0019", name: "Conference Room AV Kit", category: catIds[3], serial: "AVKIT-BRDXB-01", mfr: "Logitech", model: "Rally Bar Mini", assignedTo: "Dubai Office", location: locIds[1], status: "in-use", cond: "excellent", date: daysAgo(150), pv: 2400, dep: "straight-line", life: 5, sal: 200, supplier: supIds[1], dept: depIds[0], warranty: daysFromNow(560) },
    { tag: "AST-0020", name: "Safety Storage Cabinets", category: catIds[5], serial: "WHSC-DOH-04", mfr: "Vestra", model: "Safety Cab 90gal", assignedTo: null, location: locIds[3], status: "lost", cond: "unknown", date: daysAgo(1200), pv: 900, dep: "straight-line", life: 15, sal: 0, supplier: supIds[2], dept: depIds[2], warranty: null },
  ];

  const astInsert = db.prepare(`INSERT INTO assets (id, tenantId, tag, name, category, serial, manufacturer, model, assignedTo, location, status, condition, purchaseDate, purchaseValue, currentValue, notes, supplier, warrantyEnd, department, depreciationMethod, usefulLifeYears, salvageValue) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const assetIds: string[] = [];
  assets.forEach((a) => {
    const id = getId();
    assetIds.push(id);
    astInsert.run(id, tid, a.tag, a.name, a.category, a.serial, a.mfr, a.model, a.assignedTo, a.location, a.status, a.cond, a.date, a.pv, 0, null, a.supplier, a.warranty, a.dept, a.dep, a.life, a.sal);
    logEvent(tid, id, a.tag, "create", null, `Registered (${a.status})`, "system", "Seeded during initial setup");
  });

  const maintenance = [
    { asset: assetIds[12], type: "corrective", desc: "Brake pad replacement", sched: daysAgo(10), done: daysAgo(8), cost: 280, by: "AutoPro Service Center", status: "completed" },
    { asset: assetIds[10], type: "preventive", desc: "Lamp replacement", sched: daysAgo(60), done: daysAgo(58), cost: 120, by: "AV Solutions", status: "completed" },
    { asset: assetIds[0], type: "preventive", desc: "Battery health check", sched: daysAgo(45), done: daysAgo(43), cost: 0, by: "IT Support", status: "completed" },
    { asset: assetIds[12], type: "preventive", desc: "Oil change & inspection", sched: daysAgo(5), done: null, cost: 180, by: "AutoPro Service Center", status: "scheduled" },
    { asset: assetIds[6], type: "corrective", desc: "Motor replacement", sched: daysAgo(15), done: daysAgo(12), cost: 220, by: "Facilities", status: "completed" },
    { asset: assetIds[3], type: "preventive", desc: "30K service", sched: daysAgo(2), done: null, cost: 350, by: "Toyota Service", status: "scheduled" },
    { asset: assetIds[16], type: "corrective", desc: "Hydraulic leak repair", sched: daysAgo(3), done: null, cost: 450, by: "Toyota Material Handling", status: "scheduled" },
    { asset: assetIds[1], type: "preventive", desc: "Firmware & security updates", sched: daysFromNow(12), done: null, cost: 0, by: "IT Support", status: "scheduled" },
    { asset: assetIds[2], type: "preventive", desc: "Gas lift inspection", sched: daysFromNow(30), done: null, cost: 60, by: "Office Plus", status: "scheduled" },
  ];
  const maintInsert = db.prepare(`INSERT INTO asset_maintenance (id, tenantId, assetId, type, description, scheduledDate, completedDate, cost, performedBy, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  maintenance.forEach((m) => maintInsert.run(getId("mnt"), tid, m.asset, m.type, m.desc, m.sched, m.done, m.cost, m.by, m.status));

  // A few lifecycle events to show history
  logEvent(tid, assetIds[3], "AST-0004", "checkout", null, "Assigned to Omar Khalid", "system", "Seeded during initial setup");
  logEvent(tid, assetIds[8], "AST-0009", "transfer", "HQ — Doha", "Riyadh Hub", "system", "Relocated with Aisha Tariq");

  console.log(`[assets-service] Seeded ${categories.length} categories, ${locations.length} locations, ${suppliers.length} suppliers, ${departments.length} departments, ${assets.length} assets, ${maintenance.length} maintenance records`);
}

seed();

// ═══════════════════════════════════════════════════════════════
// Shared query builders
// ═══════════════════════════════════════════════════════════════

const ASSET_SELECT = `SELECT a.*, c.name as categoryName, c.color as categoryColor, l.name as locationName, l.code as locationCode,
  s.name as supplierName, d.name as departmentName
  FROM assets a
  LEFT JOIN asset_categories c ON a.category = c.id
  LEFT JOIN asset_locations l ON a.location = l.id
  LEFT JOIN asset_suppliers s ON a.supplier = s.id
  LEFT JOIN asset_departments d ON a.department = d.id`;

function buildAssetFilters(url: URL): { where: string; params: any[] } {
  const q = url.searchParams.get("q") || "";
  const status = url.searchParams.get("status");
  const category = url.searchParams.get("category");
  const location = url.searchParams.get("location");
  const condition = url.searchParams.get("condition");
  const department = url.searchParams.get("department");
  const supplier = url.searchParams.get("supplier");
  const includeArchived = url.searchParams.get("includeArchived") === "1";

  let where = " WHERE a.tenantId = ?";
  const params: any[] = [];
  // caller prepends tid — handled below

  if (q) { where += " AND (a.name LIKE ? OR a.tag LIKE ? OR a.serial LIKE ? OR a.manufacturer LIKE ? OR a.model LIKE ?)"; const p = `%${q}%`; params.push(p, p, p, p, p); }
  if (status && status !== "all") { where += " AND a.status = ?"; params.push(status); }
  if (category && category !== "all") { where += " AND a.category = ?"; params.push(category); }
  if (location && location !== "all") { where += " AND a.location = ?"; params.push(location); }
  if (condition && condition !== "all") { where += " AND a.condition = ?"; params.push(condition); }
  if (department && department !== "all") { where += " AND a.department = ?"; params.push(department); }
  if (supplier && supplier !== "all") { where += " AND a.supplier = ?"; params.push(supplier); }
  if (!includeArchived) { where += " AND (a.archived IS NULL OR a.archived = 0)"; }
  return { where, params };
}

function decorateAsset(a: any) {
  const dep = computeBookValue(a);
  return { ...a, bookValue: dep.bookValue, depreciationInfo: dep };
}

function csvEscape(v: any): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// ═══════════════════════════════════════════════════════════════
// API Routes
// ═══════════════════════════════════════════════════════════════

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "", `http://localhost:${PORT}`);
  const path = url.pathname;
  const method = req.method || "GET";
  const tid = getTenantId(req);
  const { actor, role } = getActor(req);

  if (method === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  if (path === "/health") {
    sendResponse(res, json({ status: "ok", service: "assets", version: 2, port: PORT, uptime: process.uptime() }));
    return;
  }

  try {
    // ── Assets: list ───────────────────────────────────────────
    if (path === "/api/assets" && method === "GET") {
      const { where, params } = buildAssetFilters(url);
      const sortMap: Record<string, string> = {
        name: "a.name", tag: "a.tag", status: "a.status", category: "a.category",
        location: "a.location", purchaseDate: "a.purchaseDate", purchaseValue: "a.purchaseValue",
        condition: "a.condition", createdAt: "a.createdAt",
      };
      const sort = sortMap[url.searchParams.get("sort") || "createdAt"] || "a.createdAt";
      const order = url.searchParams.get("order") === "asc" ? "ASC" : "DESC";
      const limit = Math.min(1000, Math.max(1, Number(url.searchParams.get("limit")) || 200));
      const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);

      const totalQuery = `SELECT COUNT(*) as c FROM assets a ${where.replace(" WHERE a.tenantId = ?", " WHERE a.tenantId = ?")}`;
      const total = (db.prepare(totalQuery).get(tid, ...params) as any).c;

      const items = db.prepare(`${ASSET_SELECT} ${where} ORDER BY ${sort} ${order} LIMIT ? OFFSET ?`).all(tid, ...params, limit, offset);
      sendResponse(res, json({ items: items.map(decorateAsset), total, limit, offset }));
      return;
    }

    // ── Assets: create ─────────────────────────────────────────
    if (path === "/api/assets" && method === "POST") {
      const denied = requirePerm(role, "write");
      if (denied) { sendResponse(res, denied); return; }
      const body = await parseBody(req);
      if (!body.name || !String(body.name).trim()) {
        sendResponse(res, json({ error: "Asset name is required" }, 400)); return;
      }
      // Unique tag generation
      let tag = body.tag && String(body.tag).trim();
      if (tag) {
        const dupe = db.prepare("SELECT id FROM assets WHERE tenantId = ? AND tag = ?").get(tid, tag);
        if (dupe) { sendResponse(res, json({ error: `Asset tag "${tag}" already exists` }, 409)); return; }
      } else {
        const n = (db.prepare("SELECT COUNT(*) as c FROM assets WHERE tenantId = ?").get(tid) as any).c;
        tag = `AST-${String(n + 1).padStart(4, "0")}`;
        while (db.prepare("SELECT id FROM assets WHERE tenantId = ? AND tag = ?").get(tid, tag)) {
          tag = `AST-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        }
      }
      const id = getId();
      db.prepare(`INSERT INTO assets (id, tenantId, tag, name, category, serial, manufacturer, model, assignedTo, location, status, condition, purchaseDate, purchaseValue, currentValue, notes, supplier, warrantyEnd, department, depreciationMethod, usefulLifeYears, salvageValue, photoUrl, attachments)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, tag, String(body.name).trim(), body.category || null, body.serial || null, body.manufacturer || null, body.model || null,
          body.assignedTo || null, body.location || null, body.status || "in-storage", body.condition || "good",
          body.purchaseDate || null, Number(body.purchaseValue) || 0, 0, body.notes || null,
          body.supplier || null, body.warrantyEnd || null, body.department || null,
          body.depreciationMethod || "straight-line", Number(body.usefulLifeYears) || 5, Number(body.salvageValue) || 0,
          body.photoUrl || null, body.attachments ? JSON.stringify(body.attachments) : null);
      const item = db.prepare("SELECT * FROM assets WHERE id = ?").get(id);
      logEvent(tid, id, tag, "create", null, `Registered (${item && (item as any).status})`, actor, "Asset created");
      logAudit(tid, "asset", id, tag, "create", actor, role, { name: body.name, tag });
      sendResponse(res, json({ item: decorateAsset(item) }, 201));
      return;
    }

    // ── Assets: CSV export (before :id match) ──────────────────
    if (path === "/api/assets/export" && method === "GET") {
      const { where, params } = buildAssetFilters(url);
      const rows = db.prepare(`${ASSET_SELECT} ${where} ORDER BY a.tag ASC`).all(tid, ...params) as any[];
      const headers = ["Tag", "Name", "Category", "Serial", "Manufacturer", "Model", "Status", "Condition", "Assigned To", "Location", "Department", "Supplier", "Purchase Date", "Purchase Value", "Book Value", "Warranty End", "Notes"];
      const lines = [headers.join(",")];
      for (const a of rows) {
        const d = computeBookValue(a);
        lines.push([
          a.tag, a.name, a.categoryName || "", a.serial || "", a.manufacturer || "", a.model || "",
          a.status, a.condition || "", a.assignedTo || "", a.locationName || "", a.departmentName || "",
          a.supplierName || "", a.purchaseDate || "", a.purchaseValue ?? 0, d.bookValue, a.warrantyEnd || "", a.notes || "",
        ].map(csvEscape).join(","));
      }
      res.writeHead(200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="assets-export-${new Date().toISOString().slice(0, 10)}.csv"`,
        ...corsHeaders(),
      });
      res.end(lines.join("\n"));
      return;
    }

    // ── Import (validate / commit) ─────────────────────────────
    if (path === "/api/import" && method === "POST") {
      const denied = requirePerm(role, "write");
      if (denied) { sendResponse(res, denied); return; }
      const body = await parseBody(req);
      const rows: any[] = Array.isArray(body.rows) ? body.rows : [];
      const commit = !!body.commit;
      if (rows.length === 0) { sendResponse(res, json({ error: "No rows provided" }, 400)); return; }
      if (rows.length > 5000) { sendResponse(res, json({ error: "Maximum 5000 rows per import" }, 400)); return; }

      const VALID_STATUSES = ["in-use", "in-storage", "under-repair", "retired", "lost"];
      const VALID_CONDITIONS = ["new", "excellent", "good", "fair", "poor", "unknown"];
      const cats = db.prepare("SELECT id, name FROM asset_categories WHERE tenantId = ?").all(tid) as any[];
      const locs = db.prepare("SELECT id, name FROM asset_locations WHERE tenantId = ?").all(tid) as any[];
      // Resolve by name OR by id — makes validate→commit round-trips idempotent
      // (validate converts names to ids; a re-validated row must still pass)
      const resolveRef = (value: string, table: any[]): string | undefined => {
        const v = String(value).trim().toLowerCase();
        const byName = table.find((t) => t.name.toLowerCase() === v);
        if (byName) return byName.id;
        const byId = table.find((t) => t.id.toLowerCase() === v);
        return byId ? byId.id : undefined;
      };

      const existingTags = new Set((db.prepare("SELECT tag FROM assets WHERE tenantId = ?").all(tid) as any[]).map((r) => r.tag.toLowerCase()));
      const existingSerials = new Set((db.prepare("SELECT serial FROM assets WHERE tenantId = ? AND serial IS NOT NULL").all(tid) as any[]).map((r) => r.serial!.toLowerCase()));

      const seenTags = new Set<string>();
      const seenSerials = new Set<string>();
      const valid: any[] = [];
      const errors: { row: number; field?: string; message: string }[] = [];
      const duplicates: { row: number; field: string; value: string }[] = [];

      rows.forEach((r, i) => {
        const rowNum = i + 1;
        let ok = true;
        const out: any = {};

        const name = String(r.name || "").trim();
        if (!name) { errors.push({ row: rowNum, field: "name", message: "Name is required" }); ok = false; }
        else out.name = name;

        let tag = String(r.tag || "").trim();
        if (tag) {
          const lower = tag.toLowerCase();
          if (existingTags.has(lower) || seenTags.has(lower)) {
            duplicates.push({ row: rowNum, field: "tag", value: tag }); ok = false;
          } else seenTags.add(lower);
          out.tag = tag;
        } else {
          const n = (db.prepare("SELECT COUNT(*) as c FROM assets WHERE tenantId = ?").get(tid) as any).c + i + 1;
          tag = `AST-${String(n).padStart(4, "0")}`;
          while (existingTags.has(tag.toLowerCase()) || seenTags.has(tag.toLowerCase())) tag = `AST-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
          seenTags.add(tag.toLowerCase());
          out.tag = tag;
        }

        const serial = String(r.serial || "").trim();
        if (serial) {
          const lower = serial.toLowerCase();
          if (existingSerials.has(lower) || seenSerials.has(lower)) {
            duplicates.push({ row: rowNum, field: "serial", value: serial }); ok = false;
          } else { seenSerials.add(lower); out.serial = serial; }
        }

        const status = String(r.status || "in-storage").trim().toLowerCase().replace(/\s+/g, "-");
        if (!VALID_STATUSES.includes(status)) { errors.push({ row: rowNum, field: "status", message: `Invalid status "${r.status}" (expected: ${VALID_STATUSES.join(", ")})` }); ok = false; }
        else out.status = status;

        const cond = String(r.condition || "good").trim().toLowerCase();
        if (!VALID_CONDITIONS.includes(cond)) { errors.push({ row: rowNum, field: "condition", message: `Invalid condition "${r.condition}"` }); ok = false; }
        else out.condition = cond;

        const pv = Number(r.purchaseValue);
        if (r.purchaseValue !== undefined && r.purchaseValue !== "" && (isNaN(pv) || pv < 0)) {
          errors.push({ row: rowNum, field: "purchaseValue", message: `Purchase value "${r.purchaseValue}" is not a valid number` }); ok = false;
        } else out.purchaseValue = isNaN(pv) ? 0 : pv;

        if (r.purchaseDate) {
          const d = new Date(r.purchaseDate);
          if (isNaN(d.getTime())) { errors.push({ row: rowNum, field: "purchaseDate", message: `Invalid date "${r.purchaseDate}"` }); ok = false; }
          else out.purchaseDate = d.toISOString().slice(0, 10);
        }

        if (r.category) {
          const cid = resolveRef(r.category, cats);
          if (!cid) { errors.push({ row: rowNum, field: "category", message: `Unknown category "${r.category}" (must match an existing category)` }); ok = false; }
          else out.category = cid;
        }
        if (r.location) {
          const lid = resolveRef(r.location, locs);
          if (!lid) { errors.push({ row: rowNum, field: "location", message: `Unknown location "${r.location}" (must match an existing location)` }); ok = false; }
          else out.location = lid;
        }

        out.manufacturer = r.manufacturer ? String(r.manufacturer).trim() : null;
        out.model = r.model ? String(r.model).trim() : null;
        out.assignedTo = r.assignedTo ? String(r.assignedTo).trim() : null;
        out.notes = r.notes ? String(r.notes).trim() : null;

        if (ok) valid.push(out);
      });

      if (!commit) {
        sendResponse(res, json({
          mode: "validate",
          summary: { total: rows.length, valid: valid.length, errors: errors.length, duplicates: duplicates.length },
          valid, errors, duplicates,
        }));
        return;
      }

      // Commit — insert all valid rows
      const ins = db.prepare(`INSERT INTO assets (id, tenantId, tag, name, category, serial, manufacturer, model, assignedTo, location, status, condition, purchaseDate, purchaseValue, currentValue, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      let inserted = 0;
      const tx = db.transaction(() => {
        for (const v of valid) {
          const id = getId();
          ins.run(id, tid, v.tag, v.name, v.category || null, v.serial || null, v.manufacturer, v.model, v.assignedTo, v.location || null, v.status, v.condition, v.purchaseDate || null, v.purchaseValue || 0, 0, v.notes);
          logEvent(tid, id, v.tag, "import", null, `Imported (${v.status})`, actor, "Bulk import");
          inserted++;
        }
      });
      tx();
      logAudit(tid, "asset", "bulk", `import (${inserted} assets)`, "bulk-import", actor, role, { inserted, skipped: rows.length - valid.length });
      sendResponse(res, json({ mode: "commit", summary: { total: rows.length, inserted, skipped: rows.length - inserted, errors: errors.length, duplicates: duplicates.length } }));
      return;
    }

    // ── Assets: single item / update / delete ──────────────────
    const assetMatch = path.match(/^\/api\/assets\/([^\/]+)$/);
    if (assetMatch) {
      const id = assetMatch[1];

      if (method === "GET") {
        const item = db.prepare(`${ASSET_SELECT} WHERE a.id = ? AND a.tenantId = ?`).get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        const maintenance = db.prepare("SELECT * FROM asset_maintenance WHERE assetId = ? ORDER BY scheduledDate DESC").all(id);
        const events = db.prepare("SELECT * FROM asset_events WHERE assetId = ? ORDER BY createdAt DESC, rowid DESC LIMIT 100").all(id);
        sendResponse(res, json({ item: decorateAsset(item), maintenance, events }));
        return;
      }

      if (method === "PUT") {
        const denied = requirePerm(role, "write");
        if (denied) { sendResponse(res, denied); return; }
        const body = await parseBody(req);
        const existing = db.prepare("SELECT * FROM assets WHERE id = ? AND tenantId = ?").get(id, tid) as any;
        if (!existing) { sendResponse(res, json({ error: "Not found" }, 404)); return; }

        const fields = ["tag", "name", "category", "serial", "manufacturer", "model", "assignedTo", "location", "status", "condition", "purchaseDate", "purchaseValue", "notes", "supplier", "warrantyEnd", "department", "depreciationMethod", "usefulLifeYears", "salvageValue", "photoUrl", "attachments", "archived"];
        const updates: string[] = [];
        const values: any[] = [];
        const changes: Record<string, { from: any; to: any }> = {};

        for (const f of fields) {
          if (body[f] !== undefined) {
            let v = f === "archived" ? (body[f] ? 1 : 0) : f === "purchaseValue" || f === "salvageValue" ? Number(body[f]) || 0 : f === "usefulLifeYears" ? Number(body[f]) || 5 : body[f];
            if (f === "attachments" && v && typeof v === "object") v = JSON.stringify(v);
            const before = f === "archived" ? (existing[f] ? 1 : 0) : existing[f];
            if (before !== v) changes[f] = { from: before, to: v };
            updates.push(`${f} = ?`);
            values.push(v);
          }
        }
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        if (changes["tag"]) {
          const dupe = db.prepare("SELECT id FROM assets WHERE tenantId = ? AND tag = ? AND id != ?").get(tid, body.tag, id);
          if (dupe) { sendResponse(res, json({ error: `Asset tag "${body.tag}" already exists` }, 409)); return; }
        }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE assets SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM assets WHERE id = ?").get(id);
        logEvent(tid, id, existing.tag, "update", null, Object.keys(changes).join(", ") || "edited", actor, "Asset details updated");
        logAudit(tid, "asset", id, existing.tag, "update", actor, role, changes);
        sendResponse(res, json({ item: decorateAsset(item) }));
        return;
      }

      if (method === "DELETE") {
        const denied = requirePerm(role, "delete");
        if (denied) { sendResponse(res, denied); return; }
        const existing = db.prepare("SELECT * FROM assets WHERE id = ? AND tenantId = ?").get(id, tid) as any;
        if (!existing) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        db.prepare("DELETE FROM assets WHERE id = ? AND tenantId = ?").run(id, tid);
        logAudit(tid, "asset", id, existing.tag, "delete", actor, role, { name: existing.name });
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Lifecycle actions ──────────────────────────────────────
    const lifeMatch = path.match(/^\/api\/assets\/([^\/]+)\/lifecycle$/);
    if (lifeMatch && method === "POST") {
      const body = await parseBody(req);
      const action = String(body.action || "");
      const needsDispose = action === "retire" || action === "dispose";
      const denied = requirePerm(role, needsDispose ? "dispose" : "lifecycle");
      if (denied) { sendResponse(res, denied); return; }

      const asset = db.prepare("SELECT * FROM assets WHERE id = ? AND tenantId = ?").get(lifeMatch[1], tid) as any;
      if (!asset) { sendResponse(res, json({ error: "Not found" }, 404)); return; }

      const now = new Date().toISOString().slice(0, 19).replace("T", " ");
      const set = (sql: string, ...vals: any[]) => db.prepare(`UPDATE assets SET ${sql}, updatedAt = datetime('now') WHERE id = ? AND tenantId = ?`).run(...vals, asset.id, tid);

      switch (action) {
        case "checkout": {
          if (asset.status === "retired") { sendResponse(res, json({ error: "Cannot check out a retired asset" }, 400)); return; }
          const assignTo = String(body.assignTo || "").trim();
          if (!assignTo) { sendResponse(res, json({ error: "assignTo is required for checkout" }, 400)); return; }
          set("status = ?, assignedTo = ?, expectedReturn = ?", "in-use", assignTo, body.expectedReturn || null);
          logEvent(tid, asset.id, asset.tag, "checkout", asset.assignedTo || "unassigned", `${assignTo}${body.expectedReturn ? ` (due ${body.expectedReturn})` : ""}`, actor, body.notes);
          break;
        }
        case "checkin": {
          if (!asset.assignedTo && asset.status !== "in-use") { sendResponse(res, json({ error: "Asset is not checked out" }, 400)); return; }
          set("status = ?, assignedTo = NULL, expectedReturn = NULL", asset.status === "under-repair" ? "under-repair" : "in-storage");
          logEvent(tid, asset.id, asset.tag, "checkin", asset.assignedTo || "unknown", "Checked in", actor, body.notes);
          break;
        }
        case "transfer": {
          if (!body.location && body.assignedTo === undefined) { sendResponse(res, json({ error: "Provide location and/or assignedTo" }, 400)); return; }
          const fromLoc = asset.location ? (db.prepare("SELECT name FROM asset_locations WHERE id = ?").get(asset.location) as any)?.name : null;
          const toLoc = body.location ? (db.prepare("SELECT name FROM asset_locations WHERE id = ?").get(body.location) as any)?.name : fromLoc;
          const fields: string[] = [];
          const vals: any[] = [];
          if (body.location !== undefined) { fields.push("location = ?"); vals.push(body.location || null); }
          if (body.assignedTo !== undefined) { fields.push("assignedTo = ?"); vals.push(body.assignedTo || null); }
          set(fields.join(", "), ...vals);
          logEvent(tid, asset.id, asset.tag, "transfer", `${fromLoc || "unassigned"} → ${asset.assignedTo || "unassigned"}`, `${toLoc || "unassigned"} → ${body.assignedTo !== undefined ? body.assignedTo || "unassigned" : asset.assignedTo || "unassigned"}`, actor, body.notes);
          logAudit(tid, "asset", asset.id, asset.tag, "transfer", actor, role, { location: { from: asset.location, to: body.location }, assignedTo: { from: asset.assignedTo, to: body.assignedTo } });
          sendResponse(res, json({ ok: true }));
          return;
        }
        case "reserve": {
          const assignTo = String(body.assignTo || "").trim();
          if (!assignTo) { sendResponse(res, json({ error: "assignTo is required for reservation" }, 400)); return; }
          logEvent(tid, asset.id, asset.tag, "reserve", null, `${assignTo}${body.reservedFrom ? ` from ${body.reservedFrom}` : ""}${body.reservedTo ? ` to ${body.reservedTo}` : ""}`, actor, body.notes);
          break;
        }
        case "repair-start": {
          set("status = ?", "under-repair");
          logEvent(tid, asset.id, asset.tag, "repair-start", asset.status, "under-repair", actor, body.notes || "Sent for repair");
          break;
        }
        case "repair-done": {
          set("status = ?", "in-use");
          logEvent(tid, asset.id, asset.tag, "repair-done", "under-repair", "in-use", actor, body.notes || "Repair completed");
          break;
        }
        case "retire": {
          set("status = ?, assignedTo = NULL, expectedReturn = NULL", "retired");
          logEvent(tid, asset.id, asset.tag, "retire", asset.status, "retired", actor, body.notes || "Asset retired");
          logAudit(tid, "asset", asset.id, asset.tag, "retire", actor, role, { from: asset.status });
          sendResponse(res, json({ ok: true }));
          return;
        }
        case "dispose": {
          const disposalValue = Number(body.disposalValue) || 0;
          const dep = computeBookValue(asset);
          const gainLoss = Math.round((disposalValue - dep.bookValue) * 100) / 100;
          set("status = ?, assignedTo = NULL, expectedReturn = NULL, disposedAt = datetime('now'), disposedTo = ?, disposalValue = ?", "retired", body.disposedTo || null, disposalValue);
          logEvent(tid, asset.id, asset.tag, "dispose", `book value $${dep.bookValue}`, `sold for $${disposalValue} (${gainLoss >= 0 ? "gain" : "loss"} $${Math.abs(gainLoss)})`, actor, body.notes);
          logAudit(tid, "asset", asset.id, asset.tag, "dispose", actor, role, { bookValue: dep.bookValue, disposalValue, gainLoss });
          sendResponse(res, json({ ok: true, bookValue: dep.bookValue, disposalValue, gainLoss }));
          return;
        }
        default:
          sendResponse(res, json({ error: `Unknown action "${action}" (expected: checkout, checkin, transfer, reserve, repair-start, repair-done, retire, dispose)` }, 400));
          return;
      }

      const updated = db.prepare("SELECT * FROM assets WHERE id = ?").get(asset.id);
      sendResponse(res, json({ ok: true, item: decorateAsset(updated) }));
      return;
    }

    // ── Events ─────────────────────────────────────────────────
    const evMatch = path.match(/^\/api\/assets\/([^\/]+)\/events$/);
    if (evMatch && method === "GET") {
      const items = db.prepare("SELECT * FROM asset_events WHERE assetId = ? AND tenantId = ? ORDER BY createdAt DESC, rowid DESC LIMIT 200").all(evMatch[1], tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/events" && method === "GET") {
      const assetId = url.searchParams.get("assetId");
      const limit = Math.min(500, Number(url.searchParams.get("limit")) || 50);
      let query = "SELECT * FROM asset_events WHERE tenantId = ?";
      const params: any[] = [tid];
      if (assetId) { query += " AND assetId = ?"; params.push(assetId); }
      query += " ORDER BY createdAt DESC, rowid DESC LIMIT ?";
      params.push(limit);
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }

    // ── Audit log ──────────────────────────────────────────────
    if (path === "/api/audit" && method === "GET") {
      const entityId = url.searchParams.get("entityId");
      const limit = Math.min(500, Number(url.searchParams.get("limit")) || 100);
      let query = "SELECT * FROM asset_audit WHERE tenantId = ?";
      const params: any[] = [tid];
      if (entityId) { query += " AND entityId = ?"; params.push(entityId); }
      query += " ORDER BY createdAt DESC, rowid DESC LIMIT ?";
      params.push(limit);
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }

    // ── Categories ─────────────────────────────────────────────
    if (path === "/api/categories" && method === "GET") {
      const items = db.prepare("SELECT c.*, (SELECT COUNT(*) FROM assets a WHERE a.category = c.id AND (a.archived IS NULL OR a.archived = 0)) as assetCount FROM asset_categories c WHERE c.tenantId = ? ORDER BY c.name").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/categories" && method === "POST") {
      const denied = requirePerm(role, "write");
      if (denied) { sendResponse(res, denied); return; }
      const body = await parseBody(req);
      if (!body.name) { sendResponse(res, json({ error: "Name is required" }, 400)); return; }
      const id = getId("cat");
      db.prepare("INSERT INTO asset_categories (id, tenantId, name, description, color) VALUES (?, ?, ?, ?, ?)").run(id, tid, body.name, body.description || null, body.color || "#107C10");
      const item = db.prepare("SELECT * FROM asset_categories WHERE id = ?").get(id);
      logAudit(tid, "category", id, body.name, "create", actor, role);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const catMatch = path.match(/^\/api\/categories\/([^\/]+)$/);
    if (catMatch) {
      const id = catMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM asset_categories WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const denied = requirePerm(role, "write");
        if (denied) { sendResponse(res, denied); return; }
        const body = await parseBody(req);
        const { updates, values } = buildUpdate("asset_categories", ["name", "description", "color"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE asset_categories SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM asset_categories WHERE id = ?").get(id);
        logAudit(tid, "category", id, String((item as any)?.name || id), "update", actor, role);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        const denied = requirePerm(role, "delete");
        if (denied) { sendResponse(res, denied); return; }
        const inUse = (db.prepare("SELECT COUNT(*) as c FROM assets WHERE category = ?").get(id) as any).c;
        if (inUse > 0) { sendResponse(res, json({ error: `Cannot delete — ${inUse} asset(s) use this category` }, 409)); return; }
        db.prepare("DELETE FROM asset_categories WHERE id = ? AND tenantId = ?").run(id, tid);
        logAudit(tid, "category", id, "", "delete", actor, role);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Locations ──────────────────────────────────────────────
    if (path === "/api/locations" && method === "GET") {
      const items = db.prepare("SELECT l.*, (SELECT COUNT(*) FROM assets a WHERE a.location = l.id AND (a.archived IS NULL OR a.archived = 0)) as assetCount FROM asset_locations l WHERE l.tenantId = ? ORDER BY l.name").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/locations" && method === "POST") {
      const denied = requirePerm(role, "write");
      if (denied) { sendResponse(res, denied); return; }
      const body = await parseBody(req);
      if (!body.name) { sendResponse(res, json({ error: "Name is required" }, 400)); return; }
      const id = getId("loc");
      db.prepare("INSERT INTO asset_locations (id, tenantId, name, code, address, type) VALUES (?, ?, ?, ?, ?, ?)").run(id, tid, body.name, body.code || null, body.address || null, body.type || "office");
      const item = db.prepare("SELECT * FROM asset_locations WHERE id = ?").get(id);
      logAudit(tid, "location", id, body.name, "create", actor, role);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const locMatch = path.match(/^\/api\/locations\/([^\/]+)$/);
    if (locMatch) {
      const id = locMatch[1];
      if (method === "PUT") {
        const denied = requirePerm(role, "write");
        if (denied) { sendResponse(res, denied); return; }
        const body = await parseBody(req);
        const { updates, values } = buildUpdate("asset_locations", ["name", "code", "address", "type"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE asset_locations SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM asset_locations WHERE id = ?").get(id);
        logAudit(tid, "location", id, String((item as any)?.name || id), "update", actor, role);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        const denied = requirePerm(role, "delete");
        if (denied) { sendResponse(res, denied); return; }
        const inUse = (db.prepare("SELECT COUNT(*) as c FROM assets WHERE location = ?").get(id) as any).c;
        if (inUse > 0) { sendResponse(res, json({ error: `Cannot delete — ${inUse} asset(s) are at this location` }, 409)); return; }
        db.prepare("DELETE FROM asset_locations WHERE id = ? AND tenantId = ?").run(id, tid);
        logAudit(tid, "location", id, "", "delete", actor, role);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Suppliers ──────────────────────────────────────────────
    if (path === "/api/suppliers" && method === "GET") {
      const items = db.prepare("SELECT s.*, (SELECT COUNT(*) FROM assets a WHERE a.supplier = s.id) as assetCount FROM asset_suppliers s WHERE s.tenantId = ? ORDER BY s.name").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/suppliers" && method === "POST") {
      const denied = requirePerm(role, "write");
      if (denied) { sendResponse(res, denied); return; }
      const body = await parseBody(req);
      if (!body.name) { sendResponse(res, json({ error: "Name is required" }, 400)); return; }
      const id = getId("sup");
      db.prepare("INSERT INTO asset_suppliers (id, tenantId, name, contactName, email, phone, website, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .run(id, tid, body.name, body.contactName || null, body.email || null, body.phone || null, body.website || null, body.notes || null);
      const item = db.prepare("SELECT * FROM asset_suppliers WHERE id = ?").get(id);
      logAudit(tid, "supplier", id, body.name, "create", actor, role);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const supMatch = path.match(/^\/api\/suppliers\/([^\/]+)$/);
    if (supMatch) {
      const id = supMatch[1];
      if (method === "PUT") {
        const denied = requirePerm(role, "write");
        if (denied) { sendResponse(res, denied); return; }
        const body = await parseBody(req);
        const { updates, values } = buildUpdate("asset_suppliers", ["name", "contactName", "email", "phone", "website", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE asset_suppliers SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        sendResponse(res, json({ item: db.prepare("SELECT * FROM asset_suppliers WHERE id = ?").get(id) }));
        return;
      }
      if (method === "DELETE") {
        const denied = requirePerm(role, "delete");
        if (denied) { sendResponse(res, denied); return; }
        db.prepare("DELETE FROM asset_suppliers WHERE id = ? AND tenantId = ?").run(id, tid);
        logAudit(tid, "supplier", id, "", "delete", actor, role);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Departments ────────────────────────────────────────────
    if (path === "/api/departments" && method === "GET") {
      const items = db.prepare("SELECT d.*, (SELECT COUNT(*) FROM assets a WHERE a.department = d.id) as assetCount FROM asset_departments d WHERE d.tenantId = ? ORDER BY d.name").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/departments" && method === "POST") {
      const denied = requirePerm(role, "write");
      if (denied) { sendResponse(res, denied); return; }
      const body = await parseBody(req);
      if (!body.name) { sendResponse(res, json({ error: "Name is required" }, 400)); return; }
      const id = getId("dep");
      db.prepare("INSERT INTO asset_departments (id, tenantId, name, code, manager) VALUES (?, ?, ?, ?, ?)").run(id, tid, body.name, body.code || null, body.manager || null);
      const item = db.prepare("SELECT * FROM asset_departments WHERE id = ?").get(id);
      logAudit(tid, "department", id, body.name, "create", actor, role);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const depMatch = path.match(/^\/api\/departments\/([^\/]+)$/);
    if (depMatch) {
      const id = depMatch[1];
      if (method === "PUT") {
        const denied = requirePerm(role, "write");
        if (denied) { sendResponse(res, denied); return; }
        const body = await parseBody(req);
        const { updates, values } = buildUpdate("asset_departments", ["name", "code", "manager"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE asset_departments SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        sendResponse(res, json({ item: db.prepare("SELECT * FROM asset_departments WHERE id = ?").get(id) }));
        return;
      }
      if (method === "DELETE") {
        const denied = requirePerm(role, "delete");
        if (denied) { sendResponse(res, denied); return; }
        db.prepare("DELETE FROM asset_departments WHERE id = ? AND tenantId = ?").run(id, tid);
        logAudit(tid, "department", id, "", "delete", actor, role);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Maintenance (work orders) ──────────────────────────────
    if (path === "/api/maintenance" && method === "GET") {
      const assetId = url.searchParams.get("assetId");
      const status = url.searchParams.get("status");
      let query = "SELECT m.*, a.tag as assetTag, a.name as assetName FROM asset_maintenance m LEFT JOIN assets a ON m.assetId = a.id WHERE m.tenantId = ?";
      const params: any[] = [tid];
      if (assetId) { query += " AND m.assetId = ?"; params.push(assetId); }
      if (status && status !== "all") { query += " AND m.status = ?"; params.push(status); }
      query += " ORDER BY m.scheduledDate DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/maintenance" && method === "POST") {
      const denied = requirePerm(role, "write");
      if (denied) { sendResponse(res, denied); return; }
      const body = await parseBody(req);
      if (!body.assetId) { sendResponse(res, json({ error: "assetId is required" }, 400)); return; }
      const asset = db.prepare("SELECT * FROM assets WHERE id = ? AND tenantId = ?").get(body.assetId, tid) as any;
      if (!asset) { sendResponse(res, json({ error: "Asset not found" }, 404)); return; }
      const id = getId("mnt");
      db.prepare(`INSERT INTO asset_maintenance (id, tenantId, assetId, type, description, scheduledDate, completedDate, cost, performedBy, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.assetId, body.type || "preventive", body.description || null, body.scheduledDate || null, body.completedDate || null, Number(body.cost) || 0, body.performedBy || null, body.status || "scheduled", body.notes || null);
      const item = db.prepare("SELECT * FROM asset_maintenance WHERE id = ?").get(id);
      logAudit(tid, "maintenance", id, asset.tag, "create", actor, role, { description: body.description });
      sendResponse(res, json({ item }, 201));
      return;
    }
    const maintMatch = path.match(/^\/api\/maintenance\/([^\/]+)$/);
    if (maintMatch) {
      const id = maintMatch[1];
      if (method === "PUT") {
        const denied = requirePerm(role, "write");
        if (denied) { sendResponse(res, denied); return; }
        const body = await parseBody(req);
        const { updates, values } = buildUpdate("asset_maintenance", ["assetId", "type", "description", "scheduledDate", "completedDate", "cost", "performedBy", "status", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        // Work-order completion: when status flips to completed, stamp completedDate
        if (body.status === "completed") {
          const existing = db.prepare("SELECT * FROM asset_maintenance WHERE id = ? AND tenantId = ?").get(id, tid) as any;
          if (existing && !existing.completedDate && body.completedDate === undefined) {
            updates.push("completedDate = ?");
            values.push(new Date().toISOString().slice(0, 10));
          }
        }
        values.push(id, tid);
        db.prepare(`UPDATE asset_maintenance SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM asset_maintenance WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        const denied = requirePerm(role, "delete");
        if (denied) { sendResponse(res, denied); return; }
        db.prepare("DELETE FROM asset_maintenance WHERE id = ? AND tenantId = ?").run(id, tid);
        logAudit(tid, "maintenance", id, "", "delete", actor, role);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Dashboard ──────────────────────────────────────────────
    if (path === "/api/dashboard" && method === "GET") {
      const notArchived = "AND (archived IS NULL OR archived = 0)";
      const totalAssets = (db.prepare(`SELECT COUNT(*) as c FROM assets WHERE tenantId = ? ${notArchived}`).get(tid) as any).c;
      const byStatus = db.prepare(`SELECT status as name, COUNT(*) as count FROM assets WHERE tenantId = ? ${notArchived} GROUP BY status`).all(tid);
      const byCategory = db.prepare(`SELECT c.name, c.color, COUNT(a.id) as count FROM asset_categories c LEFT JOIN assets a ON a.category = c.id AND a.tenantId = ? AND (a.archived IS NULL OR a.archived = 0) WHERE c.tenantId = ? GROUP BY c.id ORDER BY count DESC`).all(tid, tid);
      const byLocation = db.prepare(`SELECT l.name, l.code, COUNT(a.id) as count FROM asset_locations l LEFT JOIN assets a ON a.location = l.id AND a.tenantId = ? AND (a.archived IS NULL OR a.archived = 0) WHERE l.tenantId = ? GROUP BY l.id ORDER BY count DESC`).all(tid, tid);
      const byCondition = db.prepare(`SELECT condition as name, COUNT(*) as count FROM assets WHERE tenantId = ? ${notArchived} GROUP BY condition`).all(tid);
      const byDepartment = db.prepare(`SELECT d.name, COUNT(a.id) as count FROM asset_departments d LEFT JOIN assets a ON a.department = d.id AND a.tenantId = ? AND (a.archived IS NULL OR a.archived = 0) WHERE d.tenantId = ? GROUP BY d.id ORDER BY count DESC`).all(tid, tid);

      // Book value across all non-archived assets
      const allAssets = db.prepare(`SELECT purchaseValue, currentValue, purchaseDate, salvageValue, usefulLifeYears, depreciationMethod, status FROM assets WHERE tenantId = ? ${notArchived}`).all(tid) as any[];
      let purchaseTotal = 0;
      let bookTotal = 0;
      for (const a of allAssets) {
        purchaseTotal += Number(a.purchaseValue) || 0;
        bookTotal += computeBookValue(a).bookValue;
      }

      const upcomingMaintenance = db.prepare(`SELECT m.*, a.tag as assetTag, a.name as assetName FROM asset_maintenance m LEFT JOIN assets a ON m.assetId = a.id WHERE m.tenantId = ? AND m.status = 'scheduled' ORDER BY m.scheduledDate ASC LIMIT 8`).all(tid);
      const warrantyExpiring = db.prepare(`SELECT id, tag, name, warrantyEnd FROM assets WHERE tenantId = ? ${notArchived} AND warrantyEnd IS NOT NULL AND warrantyEnd != '' AND date(warrantyEnd) <= date('now', '+90 days') AND date(warrantyEnd) >= date('now', '-30 days') ORDER BY warrantyEnd ASC LIMIT 8`).all(tid);
      const recentEvents = db.prepare(`SELECT * FROM asset_events WHERE tenantId = ? ORDER BY createdAt DESC, rowid DESC LIMIT 12`).all(tid);
      const overdueMaintenance = (db.prepare(`SELECT COUNT(*) as c FROM asset_maintenance WHERE tenantId = ? AND status = 'scheduled' AND scheduledDate < date('now')`).get(tid) as any).c;
      const checkedOut = (db.prepare(`SELECT COUNT(*) as c FROM assets WHERE tenantId = ? ${notArchived} AND status = 'in-use' AND assignedTo IS NOT NULL`).get(tid) as any).c;

      sendResponse(res, json({
        totalAssets,
        totalPurchaseValue: Math.round(purchaseTotal * 100) / 100,
        totalBookValue: Math.round(bookTotal * 100) / 100,
        totalDepreciation: Math.round((purchaseTotal - bookTotal) * 100) / 100,
        checkedOut,
        pendingMaintenance: upcomingMaintenance.length,
        overdueMaintenance,
        byStatus, byCategory, byLocation, byCondition, byDepartment,
        upcomingMaintenance, warrantyExpiring, recentEvents,
      }));
      return;
    }

    sendResponse(res, json({ error: "Not found", path }, 404));
  } catch (err: any) {
    console.error("[assets-service] Error:", err);
    sendResponse(res, json({ error: err.message }, 500));
  }
});

// ── generic partial update builder (shared by master-data routes) ──
function buildUpdate(table: string, fields: string[], body: any) {
  const updates: string[] = [];
  const values: any[] = [];
  fields.forEach((f) => {
    if (body[f] !== undefined) {
      updates.push(`${f} = ?`);
      values.push(body[f]);
    }
  });
  return { updates, values };
}

server.listen(PORT, () => {
  console.log(`[assets-service] v2 running on port ${PORT}`);
  console.log(`[assets-service] Database: ${DB_PATH}${existsSync(DB_PATH + ".backup-20261224-074603") ? " (backup present)" : ""}`);
});

process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
