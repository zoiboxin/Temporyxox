/**
 * OryxOS Procurement Microservice — Port 3016
 * Independent database for procurement (requests, suppliers, purchase orders, goods receipts)
 *
 * Architecture: Each module microservice has its own SQLite database (procurement.db)
 * The Next.js frontend calls this via: fetch('/api/procurement/...?XTransformPort=3016')
 *
 * Polyglot Contract:
 *   GET    /health
 *   GET    /api/requests?status=&requester=
 *   POST   /api/requests
 *   GET    /api/requests/:id
 *   PUT    /api/requests/:id
 *   DELETE /api/requests/:id
 *   GET    /api/suppliers
 *   POST   /api/suppliers
 *   GET    /api/suppliers/:id
 *   PUT    /api/suppliers/:id
 *   DELETE /api/suppliers/:id
 *   GET    /api/purchase-orders?status=&supplierId=
 *   POST   /api/purchase-orders
 *   GET    /api/purchase-orders/:id
 *   PUT    /api/purchase-orders/:id
 *   GET    /api/goods-receipts?poId=
 *   POST   /api/goods-receipts
 *   GET    /api/dashboard
 *
 * Tenant isolation: all tables include `tenantId`; resolved from `x-tenant-id` header.
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3016;
const DB_PATH = "procurement.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS suppliers (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    code TEXT,
    contactName TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    paymentTerms TEXT DEFAULT 'net-30',
    rating INTEGER DEFAULT 3,
    status TEXT DEFAULT 'active',
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS procurement_requests (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    requestNo TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    requestedBy TEXT,
    department TEXT,
    priority TEXT DEFAULT 'medium',
    status TEXT DEFAULT 'pending',
    estimatedValue REAL DEFAULT 0,
    requiredBy TEXT,
    approvedBy TEXT,
    approvedAt TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS purchase_orders (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    poNo TEXT NOT NULL,
    requestId TEXT,
    supplierId TEXT,
    status TEXT DEFAULT 'draft',
    orderDate TEXT,
    expectedDate TEXT,
    subtotal REAL DEFAULT 0,
    taxRate REAL DEFAULT 0,
    taxAmount REAL DEFAULT 0,
    total REAL DEFAULT 0,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (requestId) REFERENCES procurement_requests(id) ON DELETE SET NULL,
    FOREIGN KEY (supplierId) REFERENCES suppliers(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS po_items (
    id TEXT PRIMARY KEY,
    poId TEXT NOT NULL,
    description TEXT NOT NULL,
    quantity REAL NOT NULL DEFAULT 1,
    unit TEXT DEFAULT 'ea',
    unitPrice REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL DEFAULT 0,
    receivedQty REAL DEFAULT 0,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (poId) REFERENCES purchase_orders(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS goods_receipts (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    grnNo TEXT NOT NULL,
    poId TEXT NOT NULL,
    supplierId TEXT,
    receivedBy TEXT,
    receivedDate TEXT,
    status TEXT DEFAULT 'partial',
    notes TEXT,
    itemsJson TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (poId) REFERENCES purchase_orders(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_suppliers_tenant ON suppliers(tenantId);
  CREATE INDEX IF NOT EXISTS idx_requests_tenant ON procurement_requests(tenantId);
  CREATE INDEX IF NOT EXISTS idx_requests_status ON procurement_requests(status);
  CREATE INDEX IF NOT EXISTS idx_po_tenant ON purchase_orders(tenantId);
  CREATE INDEX IF NOT EXISTS idx_po_supplier ON purchase_orders(supplierId);
  CREATE INDEX IF NOT EXISTS idx_po_items_po ON po_items(poId);
  CREATE INDEX IF NOT EXISTS idx_grn_po ON goods_receipts(poId);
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
  return "prc_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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

function safeJsonParse(v: any): any {
  if (v == null) return null;
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return v; }
}

function buildUpdateQuery(fields: string[], body: any) {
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

function computeTotals(items: any[], taxRate: number) {
  const subtotal = (items || []).reduce((s, it) => s + (Number(it.quantity || 0) * Number(it.unitPrice || 0)), 0);
  const taxAmount = (subtotal * (Number(taxRate) || 0)) / 100;
  const total = subtotal + taxAmount;
  return { subtotal: Math.round(subtotal * 100) / 100, taxAmount: Math.round(taxAmount * 100) / 100, total: Math.round(total * 100) / 100 };
}

// ═══════════════════════════════════════════════════════════════
// Seed data
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM suppliers").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";

  const suppliers = [
    { name: "TechSource LLC", code: "SUP-001", contact: "James Whitfield", email: "sales@techsource.com", phone: "+974 4498 2200", address: "Salwa Rd, Doha, Qatar", terms: "net-30", rating: 5, status: "active" },
    { name: "Office World Qatar", code: "SUP-002", contact: "Hala Mansour", email: "info@officeworld.qa", phone: "+974 4432 1190", address: "C-Ring Rd, Doha, Qatar", terms: "net-15", rating: 4, status: "active" },
    { name: "CloudPro AWS Reseller", code: "SUP-003", contact: "Anil Kumar", email: "anil@cloudpro.io", phone: "+971 4 553 2240", address: "DIFC, Dubai, UAE", terms: "net-30", rating: 5, status: "active" },
    { name: "Gulf Stationers", code: "SUP-004", contact: "Fatima Saleh", email: "orders@gulfstationers.com", phone: "+966 11 472 9900", address: "Olaya St, Riyadh, KSA", terms: "net-45", rating: 3, status: "active" },
    { name: "Furniture Haus", code: "SUP-005", contact: "Daniel Eckert", email: "daniel@furniturehaus.de", phone: "+49 30 8859 2200", address: "Berlin, Germany", terms: "net-60", rating: 4, status: "active" },
    { name: "AutoPro Fleet Services", code: "SUP-006", contact: "Saud Al-Otaibi", email: "service@autopro.qa", phone: "+974 4460 7788", address: "Industrial Area, Doha, Qatar", terms: "net-15", rating: 4, status: "active" },
    { name: "PixelPrint Marketing", code: "SUP-007", contact: "Priya Nair", email: "hello@pixelprint.in", phone: "+91 80 2345 6789", address: "Bangalore, India", terms: "net-30", rating: 5, status: "active" },
    { name: "SecureNet Solutions", code: "SUP-008", contact: "Majid Rahmani", email: "majid@securenet.ae", phone: "+971 2 6678 1200", address: "Abu Dhabi, UAE", terms: "net-30", rating: 3, status: "inactive" },
  ];
  const supInsert = db.prepare(`INSERT INTO suppliers (id, tenantId, name, code, contactName, email, phone, address, paymentTerms, rating, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const supIds: string[] = [];
  suppliers.forEach(s => { const id = getId(); supIds.push(id); supInsert.run(id, tid, s.name, s.code, s.contact, s.email, s.phone, s.address, s.terms, s.rating, s.status, null); });

  const requests = [
    { no: "PR-2025-001", title: "New Laptops for Engineering Team", desc: "5× MacBook Pro 16\" for new hires", by: "Sarah Al-Mansoori", dept: "Engineering", pri: "high", status: "approved", est: 14000, req: daysAgo(25), appr: "Sarah Al-Mansoori", apprAt: daysAgo(23) },
    { no: "PR-2025-002", title: "Office Supplies — Q1", desc: "Stationery, toner, paper", by: "Fatima Zahra", dept: "Operations", pri: "medium", status: "approved", est: 1200, req: daysAgo(40), appr: "Ahmed Hassan", apprAt: daysAgo(38) },
    { no: "PR-2025-003", title: "Annual AWS Cloud Credits", desc: "Reserved instances for production", by: "Bilal Nasser", dept: "Engineering", pri: "high", status: "approved", est: 42000, req: daysAgo(60), appr: "Sarah Al-Mansoori", apprAt: daysAgo(58) },
    { no: "PR-2025-004", title: "Marketing Brochures — Conference", desc: "5,000 printed brochures for Web Summit", by: "Omar Khalid", dept: "Sales", pri: "medium", status: "pending", est: 3200, req: daysAgo(15), appr: null, apprAt: null },
    { no: "PR-2025-005", title: "Ergonomic Chairs — Finance Team", desc: "4× Herman Miller Aeron", by: "Maryam Saleh", dept: "Finance", pri: "low", status: "approved", est: 5600, req: daysAgo(35), appr: "Ahmed Hassan", apprAt: daysAgo(34) },
    { no: "PR-2025-006", title: "Vehicle Service — Patrol", desc: "30K service for Nissan Patrol", by: "Ahmed Hassan", dept: "Operations", pri: "medium", status: "approved", est: 350, req: daysAgo(5), appr: "Sarah Al-Mansoori", apprAt: daysAgo(4) },
    { no: "PR-2025-007", title: "Security Audit Tooling", desc: "Annual license renewal", by: "Bilal Nasser", dept: "Engineering", pri: "high", status: "rejected", est: 8900, req: daysAgo(50), appr: "Sarah Al-Mansoori", apprAt: daysAgo(48) },
    { no: "PR-2025-008", title: "Office Furniture — Dubai Branch", desc: "Standing desks + chairs for 6 new hires", by: "Khalid Ibrahim", dept: "Sales", pri: "medium", status: "approved", est: 8400, req: daysAgo(20), appr: "Ahmed Hassan", apprAt: daysAgo(18) },
    { no: "PR-2025-009", title: "Trade Show Booth Materials", desc: "Booth construction and printed displays", by: "Omar Khalid", dept: "Sales", pri: "medium", status: "pending", est: 6500, req: daysAgo(10), appr: null, apprAt: null },
    { no: "PR-2025-010", title: "iPhones for Sales Team", desc: "4× iPhone 15 Pro for new reps", by: "Khalid Ibrahim", dept: "Sales", pri: "medium", status: "approved", est: 4400, req: daysAgo(120), appr: "Sarah Al-Mansoori", apprAt: daysAgo(118) },
    { no: "PR-2025-011", title: "Conference Room AV Upgrade", desc: "New Poly Studio + 75\" display", by: "Layla Noor", dept: "Operations", pri: "low", status: "approved", est: 5200, req: daysAgo(70), appr: "Ahmed Hassan", apprAt: daysAgo(68) },
    { no: "PR-2025-012", title: "Annual Team Retreat", desc: "Venue + catering for 30 people", by: "Fatima Zahra", dept: "Operations", pri: "low", status: "draft", est: 9500, req: daysAgo(2), appr: null, apprAt: null },
  ];
  const reqInsert = db.prepare(`INSERT INTO procurement_requests (id, tenantId, requestNo, title, description, requestedBy, department, priority, status, estimatedValue, requiredBy, approvedBy, approvedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const reqIds: string[] = [];
  requests.forEach(r => { const id = getId(); reqIds.push(id); reqInsert.run(id, tid, r.no, r.title, r.desc, r.by, r.dept, r.pri, r.status, r.est, r.req, r.appr, r.apprAt); });

  const pos = [
    { no: "PO-2025-001", req: reqIds[0], sup: supIds[0], status: "received", order: daysAgo(22), exp: daysAgo(10), items: [{ desc: "MacBook Pro 16\" M3 Max", qty: 5, price: 2800 }] },
    { no: "PO-2025-002", req: reqIds[1], sup: supIds[1], status: "received", order: daysAgo(37), exp: daysAgo(30), items: [{ desc: "Paper A4 ream", qty: 50, price: 5 }, { desc: "Toner HP 414X", qty: 8, price: 110 }] },
    { no: "PO-2025-003", req: reqIds[2], sup: supIds[2], status: "received", order: daysAgo(57), exp: daysAgo(55), items: [{ desc: "AWS Reserved Instances 1yr", qty: 1, price: 42000 }] },
    { no: "PO-2025-004", req: reqIds[4], sup: supIds[4], status: "received", order: daysAgo(33), exp: daysAgo(18), items: [{ desc: "Herman Miller Aeron", qty: 4, price: 1400 }] },
    { no: "PO-2025-005", req: reqIds[7], sup: supIds[4], status: "sent", order: daysAgo(17), exp: daysAgo(2), items: [{ desc: "Standing Desk Electric", qty: 6, price: 720 }, { desc: "Ergonomic Chair", qty: 6, price: 680 }] },
    { no: "PO-2025-006", req: reqIds[9], sup: supIds[0], status: "received", order: daysAgo(117), exp: daysAgo(100), items: [{ desc: "iPhone 15 Pro 256GB", qty: 4, price: 1100 }] },
  ];
  const poInsert = db.prepare(`INSERT INTO purchase_orders (id, tenantId, poNo, requestId, supplierId, status, orderDate, expectedDate, subtotal, taxRate, taxAmount, total, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const poItemInsert = db.prepare(`INSERT INTO po_items (id, poId, description, quantity, unit, unitPrice, total) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  const poIds: string[] = [];
  pos.forEach(po => {
    const id = getId();
    poIds.push(id);
    const taxRate = 0;
    const totals = computeTotals(po.items, taxRate);
    poInsert.run(id, tid, po.no, po.req, po.sup, po.status, po.order, po.exp, totals.subtotal, taxRate, totals.taxAmount, totals.total, null);
    po.items.forEach(it => poItemInsert.run(getId(), id, it.desc, it.qty, "ea", it.price, Math.round(it.qty * it.price * 100) / 100));
  });

  const grns = [
    { no: "GRN-2025-001", po: poIds[0], sup: supIds[0], by: "Bilal Nasser", date: daysAgo(9), status: "completed", items: [{ desc: "MacBook Pro 16\" M3 Max", qty: 5 }] },
    { no: "GRN-2025-002", po: poIds[1], sup: supIds[1], by: "Fatima Zahra", date: daysAgo(29), status: "completed", items: [{ desc: "Paper A4 ream", qty: 50 }, { desc: "Toner HP 414X", qty: 8 }] },
    { no: "GRN-2025-003", po: poIds[2], sup: supIds[2], by: "Bilal Nasser", date: daysAgo(54), status: "completed", items: [{ desc: "AWS Reserved Instances 1yr", qty: 1 }] },
    { no: "GRN-2025-004", po: poIds[3], sup: supIds[4], by: "Maryam Saleh", date: daysAgo(17), status: "partial", items: [{ desc: "Herman Miller Aeron", qty: 3 }] },
  ];
  const grnInsert = db.prepare(`INSERT INTO goods_receipts (id, tenantId, grnNo, poId, supplierId, receivedBy, receivedDate, status, notes, itemsJson) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  grns.forEach(g => grnInsert.run(getId(), tid, g.no, g.po, g.sup, g.by, g.date, g.status, null, JSON.stringify(g.items)));

  console.log(`[procurement-service] Seeded ${suppliers.length} suppliers, ${requests.length} requests, ${pos.length} POs, ${grns.length} goods receipts`);
}

seedIfEmpty();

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
    sendResponse(res, json({ status: "ok", service: "procurement", port: PORT, uptime: process.uptime() }));
    return;
  }

  try {
    // ── Requests ───────────────────────────────────────────
    if (path === "/api/requests" && method === "GET") {
      const status = url.searchParams.get("status");
      const requester = url.searchParams.get("requester");
      const department = url.searchParams.get("department");
      let query = "SELECT * FROM procurement_requests WHERE tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND status = ?"; params.push(status); }
      if (requester) { query += " AND requestedBy LIKE ?"; params.push(`%${requester}%`); }
      if (department) { query += " AND department = ?"; params.push(department); }
      query += " ORDER BY createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/requests" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const reqNo = body.requestNo || `PR-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`;
      db.prepare(`INSERT INTO procurement_requests (id, tenantId, requestNo, title, description, requestedBy, department, priority, status, estimatedValue, requiredBy, approvedBy, approvedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, reqNo, body.title, body.description || null, body.requestedBy || null, body.department || null, body.priority || "medium", body.status || "pending", Number(body.estimatedValue) || 0, body.requiredBy || null, body.approvedBy || null, body.approvedAt || null);
      const item = db.prepare("SELECT * FROM procurement_requests WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const reqMatch = path.match(/^\/api\/requests\/([^\/]+)$/);
    if (reqMatch) {
      const id = reqMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM procurement_requests WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        const pos = db.prepare("SELECT * FROM purchase_orders WHERE requestId = ?").all(id);
        sendResponse(res, json({ item: { ...(item as any), purchaseOrders: pos } }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["requestNo", "title", "description", "requestedBy", "department", "priority", "status", "estimatedValue", "requiredBy", "approvedBy", "approvedAt"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE procurement_requests SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM procurement_requests WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM procurement_requests WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Suppliers ──────────────────────────────────────────
    if (path === "/api/suppliers" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const status = url.searchParams.get("status");
      let query = "SELECT s.*, (SELECT COUNT(*) FROM purchase_orders p WHERE p.supplierId = s.id) as poCount FROM suppliers s WHERE s.tenantId = ?";
      const params: any[] = [tid];
      if (q) { query += " AND (s.name LIKE ? OR s.code LIKE ? OR s.contactName LIKE ?)"; const p = `%${q}%`; params.push(p, p, p); }
      if (status) { query += " AND s.status = ?"; params.push(status); }
      query += " ORDER BY s.name";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/suppliers" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const code = body.code || `SUP-${String(Date.now()).slice(-4)}`;
      db.prepare(`INSERT INTO suppliers (id, tenantId, name, code, contactName, email, phone, address, paymentTerms, rating, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.name, code, body.contactName || null, body.email || null, body.phone || null, body.address || null, body.paymentTerms || "net-30", Number(body.rating) || 3, body.status || "active", body.notes || null);
      const item = db.prepare("SELECT * FROM suppliers WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const supMatch = path.match(/^\/api\/suppliers\/([^\/]+)$/);
    if (supMatch) {
      const id = supMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM suppliers WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        const pos = db.prepare("SELECT * FROM purchase_orders WHERE supplierId = ? ORDER BY orderDate DESC").all(id);
        sendResponse(res, json({ item: { ...(item as any), purchaseOrders: pos } }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["name", "code", "contactName", "email", "phone", "address", "paymentTerms", "rating", "status", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE suppliers SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM suppliers WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM suppliers WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Purchase Orders ────────────────────────────────────
    if (path === "/api/purchase-orders" && method === "GET") {
      const status = url.searchParams.get("status");
      const supplierId = url.searchParams.get("supplierId");
      let query = "SELECT p.*, s.name as supplierName, s.code as supplierCode, r.requestNo, r.title as requestTitle FROM purchase_orders p LEFT JOIN suppliers s ON p.supplierId = s.id LEFT JOIN procurement_requests r ON p.requestId = r.id WHERE p.tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND p.status = ?"; params.push(status); }
      if (supplierId) { query += " AND p.supplierId = ?"; params.push(supplierId); }
      query += " ORDER BY p.orderDate DESC, p.createdAt DESC";
      const items = db.prepare(query).all(...params) as any[];
      const enriched = items.map(p => ({ ...p, items: db.prepare("SELECT * FROM po_items WHERE poId = ?").all(p.id) }));
      sendResponse(res, json({ items: enriched }));
      return;
    }
    if (path === "/api/purchase-orders" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const poNo = body.poNo || `PO-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`;
      const taxRate = Number(body.taxRate) || 0;
      const items = body.items || [];
      const totals = computeTotals(items, taxRate);
      db.prepare(`INSERT INTO purchase_orders (id, tenantId, poNo, requestId, supplierId, status, orderDate, expectedDate, subtotal, taxRate, taxAmount, total, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, poNo, body.requestId || null, body.supplierId || null, body.status || "draft", body.orderDate || new Date().toISOString().slice(0, 10), body.expectedDate || null, totals.subtotal, taxRate, totals.taxAmount, totals.total, body.notes || null);
      items.forEach((it: any) => db.prepare(`INSERT INTO po_items (id, poId, description, quantity, unit, unitPrice, total) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(getId(), id, it.description, Number(it.quantity) || 1, it.unit || "ea", Number(it.unitPrice) || 0, Math.round((Number(it.quantity) || 1) * (Number(it.unitPrice) || 0) * 100) / 100));
      const item = db.prepare("SELECT * FROM purchase_orders WHERE id = ?").get(id);
      const savedItems = db.prepare("SELECT * FROM po_items WHERE poId = ?").all(id);
      sendResponse(res, json({ item: { ...(item as any), items: savedItems } }, 201));
      return;
    }
    const poMatch = path.match(/^\/api\/purchase-orders\/([^\/]+)$/);
    if (poMatch) {
      const id = poMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT p.*, s.name as supplierName, s.code as supplierCode, r.requestNo, r.title as requestTitle FROM purchase_orders p LEFT JOIN suppliers s ON p.supplierId = s.id LEFT JOIN procurement_requests r ON p.requestId = r.id WHERE p.id = ? AND p.tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        const items = db.prepare("SELECT * FROM po_items WHERE poId = ?").all(id);
        const receipts = db.prepare("SELECT * FROM goods_receipts WHERE poId = ?").all(id);
        sendResponse(res, json({ item: { ...(item as any), items, goodsReceipts: receipts } }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["poNo", "requestId", "supplierId", "status", "orderDate", "expectedDate", "taxRate", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        if (Array.isArray(body.items)) {
          db.prepare("DELETE FROM po_items WHERE poId = ?").run(id);
          body.items.forEach((it: any) => db.prepare(`INSERT INTO po_items (id, poId, description, quantity, unit, unitPrice, total) VALUES (?, ?, ?, ?, ?, ?, ?)`)
            .run(getId(), id, it.description, Number(it.quantity) || 1, it.unit || "ea", Number(it.unitPrice) || 0, Math.round((Number(it.quantity) || 1) * (Number(it.unitPrice) || 0) * 100) / 100));
          const taxRate = Number(body.taxRate) || 0;
          const totals = computeTotals(body.items, taxRate);
          updates.push("subtotal = ?", "taxAmount = ?", "total = ?");
          values.push(totals.subtotal, totals.taxAmount, totals.total);
        }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE purchase_orders SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM purchase_orders WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
    }

    // ── Goods Receipts ─────────────────────────────────────
    if (path === "/api/goods-receipts" && method === "GET") {
      const poId = url.searchParams.get("poId");
      let query = "SELECT g.*, p.poNo, s.name as supplierName FROM goods_receipts g LEFT JOIN purchase_orders p ON g.poId = p.id LEFT JOIN suppliers s ON g.supplierId = s.id WHERE g.tenantId = ?";
      const params: any[] = [tid];
      if (poId) { query += " AND g.poId = ?"; params.push(poId); }
      query += " ORDER BY g.receivedDate DESC";
      const items = db.prepare(query).all(...params) as any[];
      const enriched = items.map(g => ({ ...g, items: safeJsonParse(g.itemsJson) }));
      sendResponse(res, json({ items: enriched }));
      return;
    }
    if (path === "/api/goods-receipts" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const grnNo = body.grnNo || `GRN-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`;
      const items = body.items || [];
      db.prepare(`INSERT INTO goods_receipts (id, tenantId, grnNo, poId, supplierId, receivedBy, receivedDate, status, notes, itemsJson) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, grnNo, body.poId, body.supplierId || null, body.receivedBy || null, body.receivedDate || new Date().toISOString().slice(0, 10), body.status || "partial", body.notes || null, JSON.stringify(items));
      const item = db.prepare("SELECT * FROM goods_receipts WHERE id = ?").get(id);
      sendResponse(res, json({ item: { ...(item as any), items } }, 201));
      return;
    }

    // ── Dashboard ──────────────────────────────────────────
    if (path === "/api/dashboard" && method === "GET") {
      const totalRequests = (db.prepare("SELECT COUNT(*) as c FROM procurement_requests WHERE tenantId = ?").get(tid) as any).c;
      const pendingRequests = (db.prepare("SELECT COUNT(*) as c FROM procurement_requests WHERE tenantId = ? AND status = 'pending'").get(tid) as any).c;
      const approvedRequests = (db.prepare("SELECT COUNT(*) as c FROM procurement_requests WHERE tenantId = ? AND status = 'approved'").get(tid) as any).c;
      const totalSuppliers = (db.prepare("SELECT COUNT(*) as c FROM suppliers WHERE tenantId = ?").get(tid) as any).c;
      const activeSuppliers = (db.prepare("SELECT COUNT(*) as c FROM suppliers WHERE tenantId = ? AND status = 'active'").get(tid) as any).c;
      const totalPOs = (db.prepare("SELECT COUNT(*) as c FROM purchase_orders WHERE tenantId = ?").get(tid) as any).c;
      const openPOs = (db.prepare("SELECT COUNT(*) as c FROM purchase_orders WHERE tenantId = ? AND status IN ('draft','sent')").get(tid) as any).c;
      const totalSpend = (db.prepare("SELECT SUM(total) as v FROM purchase_orders WHERE tenantId = ?").get(tid) as any).v || 0;
      const byStatus = db.prepare("SELECT status, COUNT(*) as count FROM procurement_requests WHERE tenantId = ? GROUP BY status").all(tid);
      const byPriority = db.prepare("SELECT priority, COUNT(*) as count FROM procurement_requests WHERE tenantId = ? GROUP BY priority").all(tid);
      const topSuppliers = db.prepare("SELECT s.name, s.code, COUNT(p.id) as poCount, SUM(p.total) as totalSpend FROM suppliers s LEFT JOIN purchase_orders p ON p.supplierId = s.id AND p.tenantId = ? WHERE s.tenantId = ? GROUP BY s.id ORDER BY totalSpend DESC LIMIT 5").all(tid, tid);
      sendResponse(res, json({
        totalRequests, pendingRequests, approvedRequests,
        totalSuppliers, activeSuppliers,
        totalPOs, openPOs,
        totalSpend,
        byStatus, byPriority, topSuppliers,
      }));
      return;
    }

    sendResponse(res, json({ error: "Not found", path }, 404));
  } catch (err: any) {
    console.error("[procurement-service] Error:", err);
    sendResponse(res, json({ error: err.message }, 500));
  }
});

server.listen(PORT, () => {
  console.log(`[procurement-service] OryxOS Procurement microservice running on port ${PORT}`);
  console.log(`[procurement-service] Database: ${DB_PATH}`);
});

process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
