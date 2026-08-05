/**
 * OryxOS Assets Microservice — Port 3015
 * Independent database for assets (assets, categories, locations, maintenance)
 *
 * Architecture: Each module microservice has its own SQLite database (assets.db)
 * The Next.js frontend calls this via: fetch('/api/assets/...?XTransformPort=3015')
 *
 * Polyglot Contract:
 *   GET    /health                       → { status, service, port, uptime }
 *   GET    /api/assets?q=&status=&category=&location=
 *   POST   /api/assets                   → create asset
 *   GET    /api/assets/:id               → single asset (with joins)
 *   PUT    /api/assets/:id               → partial update asset
 *   DELETE /api/assets/:id               → remove asset
 *   GET    /api/categories
 *   POST   /api/categories
 *   GET    /api/categories/:id
 *   PUT    /api/categories/:id
 *   DELETE /api/categories/:id
 *   GET    /api/locations
 *   POST   /api/locations
 *   GET    /api/locations/:id
 *   PUT    /api/locations/:id
 *   DELETE /api/locations/:id
 *   GET    /api/maintenance?assetId=
 *   POST   /api/maintenance
 *   GET    /api/maintenance/:id
 *   PUT    /api/maintenance/:id
 *   DELETE /api/maintenance/:id
 *   GET    /api/dashboard                → totals & breakdown
 *
 * Tenant isolation: all tables include `tenantId`; resolved from `x-tenant-id` header.
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3015;
const DB_PATH = "assets.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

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

function getId() {
  return "ast_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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
  const tenantId = req.headers["x-tenant-id"] || req.headers["x-oryxos-tenant"];
  return tenantId || "default-tenant";
}

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

// ═══════════════════════════════════════════════════════════════
// Seed data
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM assets").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";

  const categories = [
    { name: "IT Equipment", desc: "Laptops, desktops, monitors", color: "#0078D4" },
    { name: "Office Furniture", desc: "Desks, chairs, cabinets", color: "#107C10" },
    { name: "Vehicles", desc: "Company fleet", color: "#D83B01" },
    { name: "Audio/Visual", desc: "Projectors, conference gear", color: "#5C2D91" },
    { name: "Mobile Devices", desc: "Phones and tablets", color: "#6264A7" },
  ];
  const catInsert = db.prepare("INSERT INTO asset_categories (id, tenantId, name, description, color) VALUES (?, ?, ?, ?, ?)");
  const catIds: string[] = [];
  categories.forEach(c => { const id = getId(); catIds.push(id); catInsert.run(id, tid, c.name, c.desc, c.color); });

  const locations = [
    { name: "HQ — Doha", code: "HQ-DOH", address: "West Bay, Doha, Qatar", type: "office" },
    { name: "Dubai Branch", code: "BR-DXB", address: "DIFC, Dubai, UAE", type: "office" },
    { name: "Riyadh Hub", code: "BR-RUH", address: "King Fahd Rd, Riyadh, KSA", type: "office" },
    { name: "Warehouse — Doha", code: "WH-DOH", address: "Industrial Area, Doha, Qatar", type: "warehouse" },
  ];
  const locInsert = db.prepare("INSERT INTO asset_locations (id, tenantId, name, code, address, type) VALUES (?, ?, ?, ?, ?, ?)");
  const locIds: string[] = [];
  locations.forEach(l => { const id = getId(); locIds.push(id); locInsert.run(id, tid, l.name, l.code, l.address, l.type); });

  const assets = [
    { tag: "AST-0001", name: "MacBook Pro 16\"", category: catIds[0], serial: "C02XK0J8MD6T", mfr: "Apple", model: "MK183 2023", assignedTo: "Sarah Al-Mansoori", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(420), pv: 2800, cv: 1900 },
    { tag: "AST-0002", name: "Dell XPS 15", category: catIds[0], serial: "DXPS15-77891", mfr: "Dell", model: "XPS 15 9530", assignedTo: "Ahmed Hassan", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(360), pv: 2100, cv: 1400 },
    { tag: "AST-0003", name: "Ergonomic Office Chair", category: catIds[1], serial: "HER-MILL-2", mfr: "Herman Miller", model: "Aeron Remastered", assignedTo: "Layla Noor", location: locIds[0], status: "in-use", cond: "excellent", date: daysAgo(500), pv: 1400, cv: 1100 },
    { tag: "AST-0004", name: "Toyota Camry 2024", category: catIds[2], serial: "JT2BG28KX0254781", mfr: "Toyota", model: "Camry SE 2024", assignedTo: "Omar Khalid", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(180), pv: 28000, cv: 24000 },
    { tag: "AST-0005", name: "Logitech MX Master 3S", category: catIds[0], serial: "LGMX-44821", mfr: "Logitech", model: "MX Master 3S", assignedTo: "Fatima Zahra", location: locIds[0], status: "in-use", cond: "new", date: daysAgo(30), pv: 110, cv: 110 },
    { tag: "AST-0006", name: "LG UltraFine 32\" 4K", category: catIds[0], serial: "LG32UN88-1142", mfr: "LG", model: "32UN880", assignedTo: "Yusuf Rahman", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(290), pv: 680, cv: 480 },
    { tag: "AST-0007", name: "Standing Desk — Electric", category: catIds[1], serial: "VAR-ELEC-882", mfr: "Vari", model: "Electric Standing Desk", assignedTo: "Maryam Saleh", location: locIds[0], status: "in-use", cond: "good", date: daysAgo(220), pv: 720, cv: 540 },
    { tag: "AST-0008", name: "iPhone 15 Pro", category: catIds[4], serial: "F2LXC3J8MN7", mfr: "Apple", model: "iPhone 15 Pro 256GB", assignedTo: "Khalid Ibrahim", location: locIds[1], status: "in-use", cond: "excellent", date: daysAgo(120), pv: 1100, cv: 950 },
    { tag: "AST-0009", name: "iPad Pro 12.9\" M2", category: catIds[4], serial: "DMPXLABC9921", mfr: "Apple", model: "iPad Pro M2 256GB", assignedTo: "Aisha Tariq", location: locIds[2], status: "in-use", cond: "good", date: daysAgo(200), pv: 1300, cv: 980 },
    { tag: "AST-0010", name: "Epson PowerLite L735", category: catIds[3], serial: "EPS-L735-5487", mfr: "Epson", model: "PowerLite L735", assignedTo: null, location: locIds[0], status: "in-storage", cond: "good", date: daysAgo(450), pv: 1900, cv: 1200 },
    { tag: "AST-0011", name: "Polycom Studio Video Bar", category: catIds[3], serial: "POL-STU-2211", mfr: "Polycom", model: "Poly Studio", assignedTo: null, location: locIds[1], status: "in-use", cond: "fair", date: daysAgo(800), pv: 900, cv: 350 },
    { tag: "AST-0012", name: "Filing Cabinet 4-Drawer", category: catIds[1], serial: "FC4D-0091", mfr: "Steelcase", model: "4-Drawer Lateral", assignedTo: null, location: locIds[3], status: "in-storage", cond: "good", date: daysAgo(700), pv: 540, cv: 320 },
    { tag: "AST-0013", name: "Nissan Patrol 2023", category: catIds[2], serial: "JN1CAS2F3P0098765", mfr: "Nissan", model: "Patrol LE 2023", assignedTo: null, location: locIds[3], status: "maintenance", cond: "fair", date: daysAgo(540), pv: 54000, cv: 42000 },
    { tag: "AST-0014", name: "Apple Studio Display", category: catIds[0], serial: "ASD-MNDV3-118", mfr: "Apple", model: "Studio Display 27\"", assignedTo: "Bilal Nasser", location: locIds[0], status: "in-use", cond: "new", date: daysAgo(20), pv: 1600, cv: 1600 },
    { tag: "AST-0015", name: "Cisco Webex DX80", category: catIds[3], serial: "CSC-DX80-4488", mfr: "Cisco", model: "DX80", assignedTo: null, location: locIds[2], status: "retired", cond: "poor", date: daysAgo(1500), pv: 2400, cv: 200 },
  ];
  const astInsert = db.prepare(`INSERT INTO assets (id, tenantId, tag, name, category, serial, manufacturer, model, assignedTo, location, status, condition, purchaseDate, purchaseValue, currentValue, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const assetIds: string[] = [];
  assets.forEach(a => { const id = getId(); assetIds.push(id); astInsert.run(id, tid, a.tag, a.name, a.category, a.serial, a.mfr, a.model, a.assignedTo, a.location, a.status, a.cond, a.date, a.pv, a.cv, null); });

  const maintenance = [
    { asset: assetIds[12], type: "corrective", desc: "Brake pad replacement", sched: daysAgo(10), done: daysAgo(8), cost: 280, by: "AutoPro Service Center", status: "completed" },
    { asset: assetIds[10], type: "preventive", desc: "Lamp replacement", sched: daysAgo(60), done: daysAgo(58), cost: 120, by: "AV Solutions", status: "completed" },
    { asset: assetIds[0], type: "preventive", desc: "Battery health check", sched: daysAgo(45), done: daysAgo(43), cost: 0, by: "IT Support", status: "completed" },
    { asset: assetIds[12], type: "preventive", desc: "Oil change & inspection", sched: daysAgo(5), done: null, cost: 180, by: "AutoPro Service Center", status: "scheduled" },
    { asset: assetIds[6], type: "corrective", desc: "Motor replacement", sched: daysAgo(15), done: daysAgo(12), cost: 220, by: "Facilities", status: "completed" },
    { asset: assetIds[3], type: "preventive", desc: "30K service", sched: daysAgo(2), done: null, cost: 350, by: "Toyota Service", status: "scheduled" },
  ];
  const maintInsert = db.prepare(`INSERT INTO asset_maintenance (id, tenantId, assetId, type, description, scheduledDate, completedDate, cost, performedBy, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  maintenance.forEach(m => maintInsert.run(getId(), tid, m.asset, m.type, m.desc, m.sched, m.done, m.cost, m.by, m.status));

  console.log(`[assets-service] Seeded ${categories.length} categories, ${locations.length} locations, ${assets.length} assets, ${maintenance.length} maintenance records`);
}

seedIfEmpty();

// ═══════════════════════════════════════════════════════════════
// Generic CRUD factory for tables with same shape
// ═══════════════════════════════════════════════════════════════

function buildUpdateQuery(table: string, fields: string[], body: any) {
  const updates: string[] = [];
  const values: any[] = [];
  fields.forEach(f => {
    if (body[f] !== undefined) {
      updates.push(`${f} = ?`);
      values.push(body[f]);
    }
  });
  return { updates, values };
}

function sendResponse(res: any, payload: ReturnType<typeof json>) {
  res.writeHead(payload.status, payload.headers);
  res.end(payload.body);
}

// ═══════════════════════════════════════════════════════════════
// API Routes
// ═══════════════════════════════════════════════════════════════

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "", `http://localhost:${PORT}`);
  const path = url.pathname;
  const method = req.method || "GET";
  const tid = getTenantId(req);

  if (method === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  if (path === "/health") {
    sendResponse(res, json({ status: "ok", service: "assets", port: PORT, uptime: process.uptime() }));
    return;
  }

  try {
    // ── Assets ─────────────────────────────────────────────
    if (path === "/api/assets" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const status = url.searchParams.get("status");
      const category = url.searchParams.get("category");
      const location = url.searchParams.get("location");
      let query = "SELECT a.*, c.name as categoryName, c.color as categoryColor, l.name as locationName, l.code as locationCode FROM assets a LEFT JOIN asset_categories c ON a.category = c.id LEFT JOIN asset_locations l ON a.location = l.id WHERE a.tenantId = ?";
      const params: any[] = [tid];
      if (q) { query += " AND (a.name LIKE ? OR a.tag LIKE ? OR a.serial LIKE ? OR a.manufacturer LIKE ?)"; const p = `%${q}%`; params.push(p, p, p, p); }
      if (status) { query += " AND a.status = ?"; params.push(status); }
      if (category) { query += " AND a.category = ?"; params.push(category); }
      if (location) { query += " AND a.location = ?"; params.push(location); }
      query += " ORDER BY a.createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }

    if (path === "/api/assets" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const tag = body.tag || `AST-${String(Date.now()).slice(-6)}`;
      db.prepare(`INSERT INTO assets (id, tenantId, tag, name, category, serial, manufacturer, model, assignedTo, location, status, condition, purchaseDate, purchaseValue, currentValue, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, tag, body.name, body.category || null, body.serial || null, body.manufacturer || null, body.model || null, body.assignedTo || null, body.location || null, body.status || "in-storage", body.condition || "good", body.purchaseDate || null, Number(body.purchaseValue) || 0, Number(body.currentValue) || 0, body.notes || null);
      const item = db.prepare("SELECT * FROM assets WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }

    const assetMatch = path.match(/^\/api\/assets\/([^\/]+)$/);
    if (assetMatch) {
      const id = assetMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT a.*, c.name as categoryName, c.color as categoryColor, l.name as locationName, l.code as locationCode FROM assets a LEFT JOIN asset_categories c ON a.category = c.id LEFT JOIN asset_locations l ON a.location = l.id WHERE a.id = ? AND a.tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        const maintenance = db.prepare("SELECT * FROM asset_maintenance WHERE assetId = ? ORDER BY scheduledDate DESC").all(id);
        sendResponse(res, json({ item: { ...item as any, maintenance } }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery("assets", ["tag", "name", "category", "serial", "manufacturer", "model", "assignedTo", "location", "status", "condition", "purchaseDate", "purchaseValue", "currentValue", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE assets SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM assets WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM assets WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Categories ─────────────────────────────────────────
    if (path === "/api/categories" && method === "GET") {
      const items = db.prepare("SELECT c.*, (SELECT COUNT(*) FROM assets a WHERE a.category = c.id) as assetCount FROM asset_categories c WHERE c.tenantId = ? ORDER BY c.name").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/categories" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare("INSERT INTO asset_categories (id, tenantId, name, description, color) VALUES (?, ?, ?, ?, ?)").run(id, tid, body.name, body.description || null, body.color || "#107C10");
      const item = db.prepare("SELECT * FROM asset_categories WHERE id = ?").get(id);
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
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery("asset_categories", ["name", "description", "color"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE asset_categories SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM asset_categories WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM asset_categories WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Locations ──────────────────────────────────────────
    if (path === "/api/locations" && method === "GET") {
      const items = db.prepare("SELECT l.*, (SELECT COUNT(*) FROM assets a WHERE a.location = l.id) as assetCount FROM asset_locations l WHERE l.tenantId = ? ORDER BY l.name").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/locations" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare("INSERT INTO asset_locations (id, tenantId, name, code, address, type) VALUES (?, ?, ?, ?, ?, ?)").run(id, tid, body.name, body.code || null, body.address || null, body.type || "office");
      const item = db.prepare("SELECT * FROM asset_locations WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const locMatch = path.match(/^\/api\/locations\/([^\/]+)$/);
    if (locMatch) {
      const id = locMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM asset_locations WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery("asset_locations", ["name", "code", "address", "type"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE asset_locations SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM asset_locations WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM asset_locations WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Maintenance ────────────────────────────────────────
    if (path === "/api/maintenance" && method === "GET") {
      const assetId = url.searchParams.get("assetId");
      let query = "SELECT m.*, a.tag as assetTag, a.name as assetName FROM asset_maintenance m LEFT JOIN assets a ON m.assetId = a.id WHERE m.tenantId = ?";
      const params: any[] = [tid];
      if (assetId) { query += " AND m.assetId = ?"; params.push(assetId); }
      query += " ORDER BY m.scheduledDate DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/maintenance" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(`INSERT INTO asset_maintenance (id, tenantId, assetId, type, description, scheduledDate, completedDate, cost, performedBy, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.assetId, body.type || "preventive", body.description || null, body.scheduledDate || null, body.completedDate || null, Number(body.cost) || 0, body.performedBy || null, body.status || "scheduled", body.notes || null);
      const item = db.prepare("SELECT * FROM asset_maintenance WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const maintMatch = path.match(/^\/api\/maintenance\/([^\/]+)$/);
    if (maintMatch) {
      const id = maintMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM asset_maintenance WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery("asset_maintenance", ["assetId", "type", "description", "scheduledDate", "completedDate", "cost", "performedBy", "status", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE asset_maintenance SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM asset_maintenance WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM asset_maintenance WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Dashboard ──────────────────────────────────────────
    if (path === "/api/dashboard" && method === "GET") {
      const totalAssets = (db.prepare("SELECT COUNT(*) as c FROM assets WHERE tenantId = ?").get(tid) as any).c;
      const inUse = (db.prepare("SELECT COUNT(*) as c FROM assets WHERE tenantId = ? AND status = 'in-use'").get(tid) as any).c;
      const inStorage = (db.prepare("SELECT COUNT(*) as c FROM assets WHERE tenantId = ? AND status = 'in-storage'").get(tid) as any).c;
      const inMaintenance = (db.prepare("SELECT COUNT(*) as c FROM assets WHERE tenantId = ? AND status = 'maintenance'").get(tid) as any).c;
      const retired = (db.prepare("SELECT COUNT(*) as c FROM assets WHERE tenantId = ? AND status = 'retired'").get(tid) as any).c;
      const totalValue = (db.prepare("SELECT SUM(currentValue) as v FROM assets WHERE tenantId = ?").get(tid) as any).v || 0;
      const purchaseValue = (db.prepare("SELECT SUM(purchaseValue) as v FROM assets WHERE tenantId = ?").get(tid) as any).v || 0;
      const pendingMaintenance = (db.prepare("SELECT COUNT(*) as c FROM asset_maintenance WHERE tenantId = ? AND status = 'scheduled'").get(tid) as any).c;
      const byCategory = db.prepare("SELECT c.name, c.color, COUNT(a.id) as count FROM asset_categories c LEFT JOIN assets a ON a.category = c.id AND a.tenantId = ? WHERE c.tenantId = ? GROUP BY c.id ORDER BY count DESC").all(tid, tid);
      const byCondition = db.prepare("SELECT condition as name, COUNT(*) as count FROM assets WHERE tenantId = ? GROUP BY condition").all(tid);
      sendResponse(res, json({
        totalAssets, inUse, inStorage, inMaintenance, retired,
        totalCurrentValue: totalValue,
        totalPurchaseValue: purchaseValue,
        depreciation: purchaseValue - totalValue,
        pendingMaintenance,
        byCategory,
        byCondition,
      }));
      return;
    }

    sendResponse(res, json({ error: "Not found", path }, 404));
  } catch (err: any) {
    console.error("[assets-service] Error:", err);
    sendResponse(res, json({ error: err.message }, 500));
  }
});

server.listen(PORT, () => {
  console.log(`[assets-service] OryxOS Assets microservice running on port ${PORT}`);
  console.log(`[assets-service] Database: ${DB_PATH}`);
});

process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
