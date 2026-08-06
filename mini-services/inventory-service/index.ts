/**
 * OryxOS Inventory Microservice — Port 3017
 * Independent database for inventory (products, warehouses, categories, stocks, movements)
 *
 * Architecture: Each module microservice has its own SQLite database (inventory.db)
 * The Next.js frontend calls this via: fetch('/api/inventory/...?XTransformPort=3017')
 *
 * Polyglot Contract:
 *   GET    /health
 *   GET    /api/products?q=&category=&sku=
 *   POST   /api/products
 *   GET    /api/products/:id
 *   PUT    /api/products/:id
 *   DELETE /api/products/:id
 *   GET    /api/warehouses
 *   POST   /api/warehouses
 *   GET    /api/warehouses/:id
 *   PUT    /api/warehouses/:id
 *   DELETE /api/warehouses/:id
 *   GET    /api/categories
 *   POST   /api/categories
 *   GET    /api/categories/:id
 *   PUT    /api/categories/:id
 *   DELETE /api/categories/:id
 *   GET    /api/stocks?warehouseId=&productId=
 *   POST   /api/stocks
 *   GET    /api/movements?type=&productId=&warehouseId=
 *   POST   /api/movements          → adjust stock automatically
 *   GET    /api/dashboard
 *
 * Tenant isolation: all tables include `tenantId`; resolved from `x-tenant-id` header.
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3017;
const DB_PATH = "inventory.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#107C10',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS warehouses (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    code TEXT,
    location TEXT,
    type TEXT DEFAULT 'central',
    capacity REAL DEFAULT 0,
    manager TEXT,
    status TEXT DEFAULT 'active',
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    sku TEXT NOT NULL,
    name TEXT NOT NULL,
    categoryId TEXT,
    description TEXT,
    unit TEXT DEFAULT 'ea',
    costPrice REAL DEFAULT 0,
    salePrice REAL DEFAULT 0,
    reorderLevel REAL DEFAULT 0,
    barcode TEXT,
    status TEXT DEFAULT 'active',
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (categoryId) REFERENCES categories(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS inventory_stocks (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    productId TEXT NOT NULL,
    warehouseId TEXT NOT NULL,
    quantity REAL DEFAULT 0,
    reserved REAL DEFAULT 0,
    batchNo TEXT,
    expiryDate TEXT,
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (productId) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouseId) REFERENCES warehouses(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS stock_movements (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    productId TEXT NOT NULL,
    warehouseId TEXT NOT NULL,
    type TEXT NOT NULL,
    quantity REAL NOT NULL,
    balanceAfter REAL,
    reference TEXT,
    notes TEXT,
    performedBy TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (productId) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouseId) REFERENCES warehouses(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_products_tenant ON products(tenantId);
  CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
  CREATE INDEX IF NOT EXISTS idx_products_category ON products(categoryId);
  CREATE INDEX IF NOT EXISTS idx_warehouses_tenant ON warehouses(tenantId);
  CREATE INDEX IF NOT EXISTS idx_stocks_product ON inventory_stocks(productId);
  CREATE INDEX IF NOT EXISTS idx_stocks_warehouse ON inventory_stocks(warehouseId);
  CREATE INDEX IF NOT EXISTS idx_movements_product ON stock_movements(productId);
  CREATE INDEX IF NOT EXISTS idx_movements_warehouse ON stock_movements(warehouseId);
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
  return "inv_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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

// Adjust stock + record a movement
function applyMovement(tid: string, productId: string, warehouseId: string, type: string, quantity: number, reference?: string, notes?: string, performedBy?: string) {
  let stock = db.prepare("SELECT * FROM inventory_stocks WHERE productId = ? AND warehouseId = ? AND tenantId = ?").get(productId, warehouseId, tid) as any;
  if (!stock) {
    const stockId = getId();
    db.prepare("INSERT INTO inventory_stocks (id, tenantId, productId, warehouseId, quantity, reserved) VALUES (?, ?, ?, ?, 0, 0)").run(stockId, tid, productId, warehouseId);
    stock = db.prepare("SELECT * FROM inventory_stocks WHERE id = ?").get(stockId) as any;
  }
  const delta = type === "in" ? Math.abs(quantity) : type === "out" ? -Math.abs(quantity) : quantity; // adjust = signed
  const newQty = Math.max(0, Number(stock.quantity) + delta);
  db.prepare("UPDATE inventory_stocks SET quantity = ?, updatedAt = datetime('now') WHERE id = ?").run(newQty, stock.id);
  const movementId = getId();
  db.prepare("INSERT INTO stock_movements (id, tenantId, productId, warehouseId, type, quantity, balanceAfter, reference, notes, performedBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(movementId, tid, productId, warehouseId, type, quantity, newQty, reference || null, notes || null, performedBy || null);
  return db.prepare("SELECT * FROM stock_movements WHERE id = ?").get(movementId);
}

// ═══════════════════════════════════════════════════════════════
// Seed data
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM products").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";

  const categories = [
    { name: "Electronics", desc: "Consumer electronics", color: "#0078D4" },
    { name: "Apparel", desc: "Clothing and accessories", color: "#D83B01" },
    { name: "Office Supplies", desc: "Day-to-day office", color: "#107C10" },
    { name: "Home & Kitchen", desc: "Home goods", color: "#5C2D91" },
    { name: "Tools & Hardware", desc: "Tools", color: "#6264A7" },
    { name: "Beauty & Personal Care", desc: "Personal care", color: "#C239B3" },
  ];
  const catInsert = db.prepare("INSERT INTO categories (id, tenantId, name, description, color) VALUES (?, ?, ?, ?, ?)");
  const catIds: string[] = [];
  categories.forEach(c => { const id = getId(); catIds.push(id); catInsert.run(id, tid, c.name, c.desc, c.color); });

  const warehouses = [
    { name: "Central Warehouse — Doha", code: "WH-DOH-1", loc: "Industrial Area, Doha, Qatar", type: "central", cap: 50000, mgr: "Bilal Nasser" },
    { name: "Regional Warehouse — Dubai", code: "WH-DXB-1", loc: "Al Quoz, Dubai, UAE", type: "regional", cap: 25000, mgr: "Khalid Ibrahim" },
    { name: "Regional Warehouse — Riyadh", code: "WH-RUH-1", loc: "Industrial City, Riyadh, KSA", type: "regional", cap: 22000, mgr: "Saud Al-Otaibi" },
    { name: "Returns & Refurb", code: "WH-RTN-1", loc: "Industrial Area, Doha, Qatar", type: "returns", cap: 5000, mgr: "Maryam Saleh" },
  ];
  const whInsert = db.prepare("INSERT INTO warehouses (id, tenantId, name, code, location, type, capacity, manager, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  const whIds: string[] = [];
  warehouses.forEach(w => { const id = getId(); whIds.push(id); whInsert.run(id, tid, w.name, w.code, w.loc, w.type, w.cap, w.mgr, "active"); });

  const products = [
    { sku: "SKU-1001", name: "Wireless Mouse Logitech M331", cat: catIds[0], unit: "ea", cost: 12, sale: 25, reorder: 50, barcode: "097855103315" },
    { sku: "SKU-1002", name: "USB-C Hub 7-in-1", cat: catIds[0], unit: "ea", cost: 22, sale: 49, reorder: 30, barcode: "097855103322" },
    { sku: "SKU-1003", name: "Bluetooth Speaker JBL Go3", cat: catIds[0], unit: "ea", cost: 35, sale: 69, reorder: 20, barcode: "050036385531" },
    { sku: "SKU-1004", name: "Mechanical Keyboard RGB", cat: catIds[0], unit: "ea", cost: 55, sale: 110, reorder: 25, barcode: "050036385548" },
    { sku: "SKU-2001", name: "Cotton T-Shirt White M", cat: catIds[1], unit: "ea", cost: 4, sale: 14, reorder: 100, barcode: "190000000117" },
    { sku: "SKU-2002", name: "Hoodie Grey L", cat: catIds[1], unit: "ea", cost: 11, sale: 32, reorder: 60, barcode: "190000000124" },
    { sku: "SKU-2003", name: "Cap Black", cat: catIds[1], unit: "ea", cost: 3, sale: 12, reorder: 80, barcode: "190000000131" },
    { sku: "SKU-3001", name: "A4 Paper Ream 80gsm", cat: catIds[2], unit: "ream", cost: 3, sale: 6, reorder: 200, barcode: "210000000118" },
    { sku: "SKU-3002", name: "Ballpoint Pen Blue (50pk)", cat: catIds[2], unit: "pack", cost: 4, sale: 9, reorder: 100, barcode: "210000000125" },
    { sku: "SKU-3003", name: "Sticky Notes 76x76mm", cat: catIds[2], unit: "pack", cost: 1.5, sale: 4, reorder: 150, barcode: "210000000132" },
    { sku: "SKU-4001", name: "Stainless Steel Bottle 1L", cat: catIds[3], unit: "ea", cost: 6, sale: 18, reorder: 50, barcode: "320000000119" },
    { sku: "SKU-4002", name: "Ceramic Mug 350ml", cat: catIds[3], unit: "ea", cost: 2.5, sale: 8, reorder: 80, barcode: "320000000126" },
    { sku: "SKU-5001", name: "Cordless Drill 18V", cat: catIds[4], unit: "ea", cost: 65, sale: 130, reorder: 15, barcode: "430000000120" },
    { sku: "SKU-5002", name: "Screwdriver Set 32pc", cat: catIds[4], unit: "set", cost: 12, sale: 28, reorder: 30, barcode: "430000000127" },
    { sku: "SKU-6001", name: "Vitamin C Serum 30ml", cat: catIds[5], unit: "ea", cost: 5, sale: 19, reorder: 60, barcode: "540000000121" },
  ];
  const prodInsert = db.prepare(`INSERT INTO products (id, tenantId, sku, name, categoryId, description, unit, costPrice, salePrice, reorderLevel, barcode, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const prodIds: string[] = [];
  products.forEach(p => { const id = getId(); prodIds.push(id); prodInsert.run(id, tid, p.sku, p.name, p.cat, null, p.unit, p.cost, p.sale, p.reorder, p.barcode, "active"); });

  // Stocks — 20 records
  const stockInsert = db.prepare(`INSERT INTO inventory_stocks (id, tenantId, productId, warehouseId, quantity, reserved) VALUES (?, ?, ?, ?, ?, ?)`);
  const stocks = [
    { p: 0, w: 0, q: 145, r: 5 },
    { p: 1, w: 0, q: 88, r: 2 },
    { p: 2, w: 0, q: 42, r: 0 },
    { p: 3, w: 0, q: 17, r: 0 },
    { p: 4, w: 0, q: 312, r: 12 },
    { p: 5, w: 0, q: 156, r: 4 },
    { p: 6, w: 0, q: 220, r: 0 },
    { p: 7, w: 0, q: 580, r: 50 },
    { p: 8, w: 0, q: 240, r: 8 },
    { p: 9, w: 0, q: 380, r: 0 },
    { p: 10, w: 1, q: 90, r: 1 },
    { p: 11, w: 1, q: 175, r: 3 },
    { p: 12, w: 1, q: 25, r: 0 },
    { p: 13, w: 1, q: 65, r: 2 },
    { p: 14, w: 1, q: 110, r: 0 },
    { p: 0, w: 2, q: 60, r: 0 },
    { p: 4, w: 2, q: 80, r: 5 },
    { p: 7, w: 2, q: 120, r: 0 },
    { p: 9, w: 2, q: 90, r: 0 },
    { p: 11, w: 3, q: 18, r: 0 },
  ];
  stocks.forEach(s => stockInsert.run(getId(), tid, prodIds[s.p], whIds[s.w], s.q, s.r));

  // Movements — 10 records (recent activity)
  const movements = [
    { p: 0, w: 0, type: "in", qty: 150, ref: "PO-2025-006", notes: "Restock from supplier", by: "Bilal Nasser" },
    { p: 4, w: 0, type: "out", qty: 30, ref: "SO-2025-014", notes: "Wholesale order", by: "Omar Khalid" },
    { p: 7, w: 0, type: "in", qty: 200, ref: "PO-2025-002", notes: "Quarterly restock", by: "Fatima Zahra" },
    { p: 12, w: 1, type: "out", qty: 5, ref: "SO-2025-022", notes: "Retail sale", by: "Khalid Ibrahim" },
    { p: 9, w: 2, type: "in", qty: 90, ref: "PO-2025-009", notes: "Stock transfer", by: "Saud Al-Otaibi" },
    { p: 11, w: 1, type: "out", qty: 25, ref: "SO-2025-031", notes: "Bulk order", by: "Khalid Ibrahim" },
    { p: 0, w: 2, type: "transfer", qty: 20, ref: "TR-2025-001", notes: "Transfer to Dubai", by: "Bilal Nasser" },
    { p: 6, w: 0, type: "adjust", qty: -5, ref: "ADJ-001", notes: "Damaged units written off", by: "Maryam Saleh" },
    { p: 14, w: 1, type: "in", qty: 60, ref: "PO-2025-011", notes: "New stock", by: "Khalid Ibrahim" },
    { p: 3, w: 0, type: "adjust", qty: -3, ref: "ADJ-002", notes: "Damaged in transit", by: "Maryam Saleh" },
  ];
  const moveInsert = db.prepare(`INSERT INTO stock_movements (id, tenantId, productId, warehouseId, type, quantity, balanceAfter, reference, notes, performedBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  movements.forEach(m => {
    const stock = db.prepare("SELECT * FROM inventory_stocks WHERE productId = ? AND warehouseId = ? AND tenantId = ?").get(prodIds[m.p], whIds[m.w], tid) as any;
    if (stock) {
      const newQty = stock.quantity;
      moveInsert.run(getId(), tid, prodIds[m.p], whIds[m.w], m.type, m.qty, newQty, m.ref, m.notes, m.by);
    }
  });

  console.log(`[inventory-service] Seeded ${categories.length} categories, ${warehouses.length} warehouses, ${products.length} products, ${stocks.length} stock records, ${movements.length} movements`);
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
    sendResponse(res, json({ status: "ok", service: "inventory", port: PORT, uptime: process.uptime() }));
    return;
  }

  try {
    // ── Products ───────────────────────────────────────────
    if (path === "/api/products" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const category = url.searchParams.get("category");
      const sku = url.searchParams.get("sku");
      const status = url.searchParams.get("status");
      let query = "SELECT p.*, c.name as categoryName, c.color as categoryColor FROM products p LEFT JOIN categories c ON p.categoryId = c.id WHERE p.tenantId = ?";
      const params: any[] = [tid];
      if (q) { query += " AND (p.name LIKE ? OR p.sku LIKE ? OR p.barcode LIKE ?)"; const p = `%${q}%`; params.push(p, p, p); }
      if (category) { query += " AND p.categoryId = ?"; params.push(category); }
      if (sku) { query += " AND p.sku = ?"; params.push(sku); }
      if (status) { query += " AND p.status = ?"; params.push(status); }
      query += " ORDER BY p.name";
      const items = db.prepare(query).all(...params) as any[];
      const enriched = items.map(p => ({ ...p, totalStock: (db.prepare("SELECT COALESCE(SUM(quantity), 0) as t FROM inventory_stocks WHERE productId = ?").get(p.id) as any).t }));
      sendResponse(res, json({ items: enriched }));
      return;
    }
    if (path === "/api/products" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const sku = body.sku || `SKU-${Date.now()}`;
      db.prepare(`INSERT INTO products (id, tenantId, sku, name, categoryId, description, unit, costPrice, salePrice, reorderLevel, barcode, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, sku, body.name, body.categoryId || null, body.description || null, body.unit || "ea", Number(body.costPrice) || 0, Number(body.salePrice) || 0, Number(body.reorderLevel) || 0, body.barcode || null, body.status || "active");
      const item = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const prodMatch = path.match(/^\/api\/products\/([^\/]+)$/);
    if (prodMatch) {
      const id = prodMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT p.*, c.name as categoryName, c.color as categoryColor FROM products p LEFT JOIN categories c ON p.categoryId = c.id WHERE p.id = ? AND p.tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        const stocks = db.prepare("SELECT s.*, w.name as warehouseName, w.code as warehouseCode FROM inventory_stocks s LEFT JOIN warehouses w ON s.warehouseId = w.id WHERE s.productId = ?").all(id);
        const recentMovements = db.prepare("SELECT m.*, w.name as warehouseName FROM stock_movements m LEFT JOIN warehouses w ON m.warehouseId = w.id WHERE m.productId = ? ORDER BY m.createdAt DESC LIMIT 20").all(id);
        sendResponse(res, json({ item: { ...(item as any), stocks, recentMovements } }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["sku", "name", "categoryId", "description", "unit", "costPrice", "salePrice", "reorderLevel", "barcode", "status"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE products SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM products WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Warehouses ─────────────────────────────────────────
    if (path === "/api/warehouses" && method === "GET") {
      const items = db.prepare("SELECT w.*, (SELECT COUNT(*) FROM inventory_stocks s WHERE s.warehouseId = w.id) as stockItems, (SELECT COALESCE(SUM(quantity), 0) FROM inventory_stocks s WHERE s.warehouseId = w.id) as totalUnits FROM warehouses w WHERE w.tenantId = ? ORDER BY w.name").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/warehouses" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const code = body.code || `WH-${String(Date.now()).slice(-4)}`;
      db.prepare(`INSERT INTO warehouses (id, tenantId, name, code, location, type, capacity, manager, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.name, code, body.location || null, body.type || "regional", Number(body.capacity) || 0, body.manager || null, body.status || "active");
      const item = db.prepare("SELECT * FROM warehouses WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const whMatch = path.match(/^\/api\/warehouses\/([^\/]+)$/);
    if (whMatch) {
      const id = whMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM warehouses WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        const stocks = db.prepare("SELECT s.*, p.sku, p.name as productName, p.unit FROM inventory_stocks s LEFT JOIN products p ON s.productId = p.id WHERE s.warehouseId = ?").all(id);
        sendResponse(res, json({ item: { ...(item as any), stocks } }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["name", "code", "location", "type", "capacity", "manager", "status"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE warehouses SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM warehouses WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM warehouses WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Categories ─────────────────────────────────────────
    if (path === "/api/categories" && method === "GET") {
      const items = db.prepare("SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.categoryId = c.id) as productCount FROM categories c WHERE c.tenantId = ? ORDER BY c.name").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/categories" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare("INSERT INTO categories (id, tenantId, name, description, color) VALUES (?, ?, ?, ?, ?)").run(id, tid, body.name, body.description || null, body.color || "#107C10");
      const item = db.prepare("SELECT * FROM categories WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const catMatch = path.match(/^\/api\/categories\/([^\/]+)$/);
    if (catMatch) {
      const id = catMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM categories WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["name", "description", "color"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE categories SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM categories WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM categories WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Stocks ─────────────────────────────────────────────
    if (path === "/api/stocks" && method === "GET") {
      const warehouseId = url.searchParams.get("warehouseId");
      const productId = url.searchParams.get("productId");
      const lowStock = url.searchParams.get("lowStock");
      let query = "SELECT s.*, p.sku, p.name as productName, p.unit, p.reorderLevel, w.name as warehouseName, w.code as warehouseCode FROM inventory_stocks s LEFT JOIN products p ON s.productId = p.id LEFT JOIN warehouses w ON s.warehouseId = w.id WHERE s.tenantId = ?";
      const params: any[] = [tid];
      if (warehouseId) { query += " AND s.warehouseId = ?"; params.push(warehouseId); }
      if (productId) { query += " AND s.productId = ?"; params.push(productId); }
      if (lowStock === "1" || lowStock === "true") { query += " AND s.quantity <= p.reorderLevel"; }
      query += " ORDER BY p.name";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/stocks" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const existing = db.prepare("SELECT * FROM inventory_stocks WHERE productId = ? AND warehouseId = ? AND tenantId = ?").get(body.productId, body.warehouseId, tid) as any;
      if (existing) {
        db.prepare("UPDATE inventory_stocks SET quantity = ?, reserved = ?, batchNo = ?, expiryDate = ?, updatedAt = datetime('now') WHERE id = ?")
          .run(Number(body.quantity) || 0, Number(body.reserved) || 0, body.batchNo || null, body.expiryDate || null, existing.id);
        sendResponse(res, json({ item: db.prepare("SELECT * FROM inventory_stocks WHERE id = ?").get(existing.id) }));
        return;
      }
      db.prepare(`INSERT INTO inventory_stocks (id, tenantId, productId, warehouseId, quantity, reserved, batchNo, expiryDate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.productId, body.warehouseId, Number(body.quantity) || 0, Number(body.reserved) || 0, body.batchNo || null, body.expiryDate || null);
      const item = db.prepare("SELECT * FROM inventory_stocks WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }

    // ── Movements ──────────────────────────────────────────
    if (path === "/api/movements" && method === "GET") {
      const type = url.searchParams.get("type");
      const productId = url.searchParams.get("productId");
      const warehouseId = url.searchParams.get("warehouseId");
      let query = "SELECT m.*, p.sku, p.name as productName, p.unit, w.name as warehouseName, w.code as warehouseCode FROM stock_movements m LEFT JOIN products p ON m.productId = p.id LEFT JOIN warehouses w ON m.warehouseId = w.id WHERE m.tenantId = ?";
      const params: any[] = [tid];
      if (type) { query += " AND m.type = ?"; params.push(type); }
      if (productId) { query += " AND m.productId = ?"; params.push(productId); }
      if (warehouseId) { query += " AND m.warehouseId = ?"; params.push(warehouseId); }
      query += " ORDER BY m.createdAt DESC LIMIT 200";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/movements" && method === "POST") {
      const body = await parseBody(req);
      const item = applyMovement(tid, body.productId, body.warehouseId, body.type, Number(body.quantity) || 0, body.reference, body.notes, body.performedBy);
      sendResponse(res, json({ item }, 201));
      return;
    }

    // ── Dashboard ──────────────────────────────────────────
    if (path === "/api/dashboard" && method === "GET") {
      const totalProducts = (db.prepare("SELECT COUNT(*) as c FROM products WHERE tenantId = ?").get(tid) as any).c;
      const activeProducts = (db.prepare("SELECT COUNT(*) as c FROM products WHERE tenantId = ? AND status = 'active'").get(tid) as any).c;
      const totalWarehouses = (db.prepare("SELECT COUNT(*) as c FROM warehouses WHERE tenantId = ?").get(tid) as any).c;
      const totalStockValue = (db.prepare("SELECT COALESCE(SUM(s.quantity * p.costPrice), 0) as v FROM inventory_stocks s JOIN products p ON s.productId = p.id WHERE s.tenantId = ?").get(tid) as any).v || 0;
      const totalUnits = (db.prepare("SELECT COALESCE(SUM(quantity), 0) as v FROM inventory_stocks WHERE tenantId = ?").get(tid) as any).v || 0;
      const lowStockItems = db.prepare("SELECT s.*, p.sku, p.name as productName, p.unit, p.reorderLevel, w.name as warehouseName FROM inventory_stocks s JOIN products p ON s.productId = p.id LEFT JOIN warehouses w ON s.warehouseId = w.id WHERE s.tenantId = ? AND s.quantity <= p.reorderLevel ORDER BY (p.reorderLevel - s.quantity) DESC LIMIT 10").all(tid);
      const byWarehouse = db.prepare("SELECT w.name, w.code, COUNT(s.id) as stockItems, COALESCE(SUM(s.quantity), 0) as totalUnits FROM warehouses w LEFT JOIN inventory_stocks s ON s.warehouseId = w.id AND s.tenantId = ? WHERE w.tenantId = ? GROUP BY w.id ORDER BY totalUnits DESC").all(tid, tid);
      const byCategory = db.prepare("SELECT c.name, c.color, COUNT(p.id) as productCount FROM categories c LEFT JOIN products p ON p.categoryId = c.id AND p.tenantId = ? WHERE c.tenantId = ? GROUP BY c.id ORDER BY productCount DESC").all(tid, tid);
      const recentMovements = db.prepare("SELECT m.*, p.sku, p.name as productName, w.name as warehouseName FROM stock_movements m LEFT JOIN products p ON m.productId = p.id LEFT JOIN warehouses w ON m.warehouseId = w.id WHERE m.tenantId = ? ORDER BY m.createdAt DESC LIMIT 10").all(tid);
      sendResponse(res, json({
        totalProducts, activeProducts, totalWarehouses,
        totalStockValue, totalUnits,
        lowStockCount: lowStockItems.length,
        lowStockItems, byWarehouse, byCategory, recentMovements,
      }));
      return;
    }

    sendResponse(res, json({ error: "Not found", path }, 404));
  } catch (err: any) {
    console.error("[inventory-service] Error:", err);
    sendResponse(res, json({ error: err.message }, 500));
  }
});

server.listen(PORT, () => {
  console.log(`[inventory-service] OryxOS Inventory microservice running on port ${PORT}`);
  console.log(`[inventory-service] Database: ${DB_PATH}`);
});

process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
