/**
 * OryxOS ERP Microservice — Port 3012
 * Independent database for ERP data (products, suppliers, orders, order_items)
 *
 * Architecture: Each module microservice has its own SQLite database
 * The Next.js frontend calls this via: fetch('/api/erp/...?XTransformPort=3012')
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3012;
const DB_PATH = "erp.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization — separate from main app database
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    sku TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    price REAL DEFAULT 0,
    cost REAL DEFAULT 0,
    unit TEXT DEFAULT 'pcs',
    stockQty REAL DEFAULT 0,
    reorderLevel REAL DEFAULT 0,
    status TEXT DEFAULT 'active',
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS suppliers (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    contactPerson TEXT,
    address TEXT,
    rating REAL DEFAULT 0,
    status TEXT DEFAULT 'active',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    orderNo TEXT NOT NULL,
    type TEXT DEFAULT 'sales',
    customerId TEXT,
    supplierId TEXT,
    status TEXT DEFAULT 'pending',
    total REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    orderDate TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (supplierId) REFERENCES suppliers(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    orderId TEXT NOT NULL,
    productId TEXT,
    quantity REAL DEFAULT 1,
    unitPrice REAL DEFAULT 0,
    total REAL DEFAULT 0,
    FOREIGN KEY (orderId) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (productId) REFERENCES products(id) ON DELETE SET NULL
  );

  CREATE INDEX IF NOT EXISTS idx_products_tenant ON products(tenantId);
  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
  CREATE INDEX IF NOT EXISTS idx_suppliers_tenant ON suppliers(tenantId);
  CREATE INDEX IF NOT EXISTS idx_orders_tenant ON orders(tenantId);
  CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
  CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(orderId);
  CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(productId);
`);

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Cookie, x-tenant-id, x-oryxos-tenant",
    "Access-Control-Allow-Credentials": "true",
  };
}

function sendJson(res: any, data: any, status = 200) {
  res.writeHead(status, { "Content-Type": "application/json", ...corsHeaders() });
  res.end(JSON.stringify(data));
}

function getId() {
  return "erp_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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

// ═══════════════════════════════════════════════════════════════
// Seed data (if empty)
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM products").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";

  // 6 Products
  const products = [
    { sku: "PRD-001", name: "Premium Laptop Stand", description: "Aluminum adjustable laptop stand", category: "Office Supplies", price: 89.99, cost: 42.5, unit: "pcs", stockQty: 120, reorderLevel: 30, status: "active" },
    { sku: "PRD-002", name: "Mechanical Keyboard", description: "RGB backlit mechanical keyboard, cherry MX", category: "Electronics", price: 145.0, cost: 78.0, unit: "pcs", stockQty: 45, reorderLevel: 25, status: "active" },
    { sku: "PRD-003", name: "4K Monitor 27\"", description: "27-inch 4K UHD IPS monitor", category: "Electronics", price: 389.0, cost: 245.0, unit: "pcs", stockQty: 18, reorderLevel: 10, status: "active" },
    { sku: "PRD-004", name: "Office Chair Ergonomic", description: "Mesh ergonomic office chair with lumbar support", category: "Furniture", price: 249.5, cost: 138.0, unit: "pcs", stockQty: 8, reorderLevel: 15, status: "active" },
    { sku: "PRD-005", name: "Wireless Mouse", description: "Ergonomic wireless mouse, silent click", category: "Electronics", price: 34.99, cost: 14.2, unit: "pcs", stockQty: 230, reorderLevel: 50, status: "active" },
    { sku: "PRD-006", name: "Notebook A5 Hard Cover", description: "Premium hardcover notebook, 200 pages", category: "Office Supplies", price: 12.75, cost: 4.5, unit: "pcs", stockQty: 5, reorderLevel: 40, status: "active" },
  ];

  const insertProduct = db.prepare(
    `INSERT INTO products (id, tenantId, sku, name, description, category, price, cost, unit, stockQty, reorderLevel, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const productIds: string[] = [];
  products.forEach((p) => {
    const id = getId();
    productIds.push(id);
    insertProduct.run(id, tid, p.sku, p.name, p.description, p.category, p.price, p.cost, p.unit, p.stockQty, p.reorderLevel, p.status);
  });

  // 2 Suppliers
  const suppliers = [
    { name: "Global Tech Distribution", email: "sales@globaltech-dist.com", phone: "+971 4 800 1100", contactPerson: "James Whitfield", address: "Jebel Ali Free Zone, Dubai, UAE", rating: 4.7, status: "active" },
    { name: "OfficeGear Wholesale", email: "orders@officegear-wholesale.com", phone: "+974 4499 2200", contactPerson: "Layla Mansour", address: "Industrial Area, Doha, Qatar", rating: 4.3, status: "active" },
  ];

  const insertSupplier = db.prepare(
    `INSERT INTO suppliers (id, tenantId, name, email, phone, contactPerson, address, rating, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const supplierIds: string[] = [];
  suppliers.forEach((s) => {
    const id = getId();
    supplierIds.push(id);
    insertSupplier.run(id, tid, s.name, s.email, s.phone, s.contactPerson, s.address, s.rating, s.status);
  });

  // 3 Orders with items
  const orders = [
    { orderNo: "ORD-2025-001", type: "sales", customerId: "cust_001", supplierId: null, status: "completed", total: 524.97, currency: "USD", orderDate: "2025-01-05", notes: "Standard delivery", items: [
      { productId: productIds[0], quantity: 3, unitPrice: 89.99, total: 269.97 },
      { productId: productIds[4], quantity: 5, unitPrice: 34.99, total: 174.95 },
      { productId: productIds[5], quantity: 8, unitPrice: 12.75, total: 102.00 },
    ]},
    { orderNo: "ORD-2025-002", type: "sales", customerId: "cust_002", supplierId: null, status: "pending", total: 778.00, currency: "USD", orderDate: "2025-01-12", notes: "Awaiting payment confirmation", items: [
      { productId: productIds[1], quantity: 2, unitPrice: 145.0, total: 290.00 },
      { productId: productIds[2], quantity: 1, unitPrice: 389.0, total: 389.00 },
      { productId: productIds[0], quantity: 1, unitPrice: 89.99, total: 89.99 },
      { productId: productIds[4], quantity: 1, unitPrice: 34.99, total: 34.99 },
    ]},
    { orderNo: "PO-2025-001", type: "purchase", customerId: null, supplierId: supplierIds[0], status: "in-transit", total: 3680.0, currency: "USD", orderDate: "2025-01-08", notes: "Restock — Electronics", items: [
      { productId: productIds[1], quantity: 20, unitPrice: 78.0, total: 1560.0 },
      { productId: productIds[2], quantity: 8, unitPrice: 245.0, total: 1960.0 },
      { productId: productIds[4], quantity: 10, unitPrice: 14.2, total: 142.0 },
      { productId: productIds[0], quantity: 2, unitPrice: 9.0, total: 18.0 },
    ]},
  ];

  const insertOrder = db.prepare(
    `INSERT INTO orders (id, tenantId, orderNo, type, customerId, supplierId, status, total, currency, orderDate, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertOrderItem = db.prepare(
    `INSERT INTO order_items (id, orderId, productId, quantity, unitPrice, total) VALUES (?, ?, ?, ?, ?, ?)`
  );

  orders.forEach((o) => {
    const orderId = getId();
    insertOrder.run(orderId, tid, o.orderNo, o.type, o.customerId, o.supplierId, o.status, o.total, o.currency, o.orderDate, o.notes);
    o.items.forEach((it: any) => {
      insertOrderItem.run(getId(), orderId, it.productId, it.quantity, it.unitPrice, it.total);
    });
  });

  console.log(`[erp-service] Seeded ${products.length} products, ${suppliers.length} suppliers, ${orders.length} orders`);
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

  // Handle CORS preflight
  if (method === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  // Health check
  if (path === "/health") {
    sendJson(res, { status: "ok", service: "erp", port: PORT, uptime: process.uptime() });
    return;
  }

  try {
    // ── Products ──────────────────────────────────────────
    if (path === "/api/products" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const category = url.searchParams.get("category");
      let query = "SELECT * FROM products WHERE tenantId = ?";
      const params: any[] = [tid];
      if (q) {
        query += " AND (name LIKE ? OR sku LIKE ? OR description LIKE ?)";
        const pattern = `%${q}%`;
        params.push(pattern, pattern, pattern);
      }
      if (category) { query += " AND category = ?"; params.push(category); }
      query += " ORDER BY createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendJson(res, { items });
      return;
    }

    if (path === "/api/products" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO products (id, tenantId, sku, name, description, category, price, cost, unit, stockQty, reorderLevel, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.sku, body.name, body.description || null, body.category || null, body.price || 0, body.cost || 0, body.unit || "pcs", body.stockQty || 0, body.reorderLevel || 0, body.status || "active");
      const item = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
      sendJson(res, { item }, 201);
      return;
    }

    // Single product (GET/PATCH/DELETE)
    const prodMatch = path.match(/^\/api\/products\/([^\/]+)$/);
    if (prodMatch) {
      const id = prodMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM products WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendJson(res, { error: "Not found" }, 404); return; }
        sendJson(res, { item });
        return;
      }
      if (method === "PATCH") {
        const body = await parseBody(req);
        const fields = ["sku", "name", "description", "category", "price", "cost", "unit", "stockQty", "reorderLevel", "status"];
        const updates: string[] = [];
        const setValues: any[] = [];
        fields.forEach((f) => {
          if (body[f] !== undefined) {
            updates.push(`${f} = ?`);
            setValues.push(body[f]);
          }
        });
        if (updates.length === 0) { sendJson(res, { error: "No fields to update" }, 400); return; }
        updates.push("updatedAt = datetime('now')");
        setValues.push(id, tid);
        db.prepare(`UPDATE products SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
        const item = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
        sendJson(res, { item });
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM products WHERE id = ? AND tenantId = ?").run(id, tid);
        sendJson(res, { ok: true });
        return;
      }
    }

    // ── Orders ────────────────────────────────────────────
    if (path === "/api/orders" && method === "GET") {
      const status = url.searchParams.get("status");
      const type = url.searchParams.get("type");
      let query = "SELECT * FROM orders WHERE tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND status = ?"; params.push(status); }
      if (type) { query += " AND type = ?"; params.push(type); }
      query += " ORDER BY orderDate DESC, createdAt DESC";
      const items = db.prepare(query).all(...params);

      // Attach items + product info for each order
      const itemsByOrder = db.prepare(`
        SELECT oi.*, p.name as productName, p.sku as productSku
        FROM order_items oi
        LEFT JOIN products p ON oi.productId = p.id
        WHERE oi.orderId IN (SELECT id FROM orders WHERE tenantId = ?)
      `).all(tid);
      const itemsMap: Record<string, any[]> = {};
      itemsByOrder.forEach((oi: any) => {
        if (!itemsMap[oi.orderId]) itemsMap[oi.orderId] = [];
        itemsMap[oi.orderId].push(oi);
      });
      items.forEach((o: any) => { o.items = itemsMap[o.id] || []; });

      // Optionally attach supplier name
      const enriched = items.map((o: any) => {
        if (o.supplierId) {
          const sup = db.prepare("SELECT name, contactPerson FROM suppliers WHERE id = ?").get(o.supplierId) as any;
          o.supplierName = sup?.name || null;
        }
        return o;
      });

      sendJson(res, { items: enriched });
      return;
    }

    if (path === "/api/orders" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const orderNo = body.orderNo || `ORD-${Date.now()}`;
      const total = body.total || (body.items || []).reduce((s: number, it: any) => s + (it.total || it.quantity * it.unitPrice || 0), 0);
      db.prepare(
        `INSERT INTO orders (id, tenantId, orderNo, type, customerId, supplierId, status, total, currency, orderDate, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, orderNo, body.type || "sales", body.customerId || null, body.supplierId || null, body.status || "pending", total, body.currency || "USD", body.orderDate || new Date().toISOString().slice(0, 10), body.notes || null);

      if (Array.isArray(body.items)) {
        const insertItem = db.prepare(`INSERT INTO order_items (id, orderId, productId, quantity, unitPrice, total) VALUES (?, ?, ?, ?, ?, ?)`);
        body.items.forEach((it: any) => {
          const itTotal = it.total || (it.quantity || 0) * (it.unitPrice || 0);
          insertItem.run(getId(), id, it.productId || null, it.quantity || 1, it.unitPrice || 0, itTotal);
        });
      }

      const item = db.prepare("SELECT * FROM orders WHERE id = ?").get(id);
      const orderItems = db.prepare("SELECT oi.*, p.name as productName, p.sku as productSku FROM order_items oi LEFT JOIN products p ON oi.productId = p.id WHERE oi.orderId = ?").all(id);
      sendJson(res, { item: { ...(item as any), items: orderItems } }, 201);
      return;
    }

    // Single order (GET/PATCH)
    const orderMatch = path.match(/^\/api\/orders\/([^\/]+)$/);
    if (orderMatch) {
      const id = orderMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM orders WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendJson(res, { error: "Not found" }, 404); return; }
        const orderItems = db.prepare("SELECT oi.*, p.name as productName, p.sku as productSku FROM order_items oi LEFT JOIN products p ON oi.productId = p.id WHERE oi.orderId = ?").all(id);
        sendJson(res, { item: { ...(item as any), items: orderItems } });
        return;
      }
      if (method === "PATCH") {
        const body = await parseBody(req);
        const fields = ["orderNo", "type", "customerId", "supplierId", "status", "total", "currency", "orderDate", "notes"];
        const updates: string[] = [];
        const setValues: any[] = [];
        fields.forEach((f) => {
          if (body[f] !== undefined) {
            updates.push(`${f} = ?`);
            setValues.push(body[f]);
          }
        });
        if (updates.length > 0) {
          updates.push("updatedAt = datetime('now')");
          setValues.push(id, tid);
          db.prepare(`UPDATE orders SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
        }
        const item = db.prepare("SELECT * FROM orders WHERE id = ?").get(id);
        const orderItems = db.prepare("SELECT oi.*, p.name as productName, p.sku as productSku FROM order_items oi LEFT JOIN products p ON oi.productId = p.id WHERE oi.orderId = ?").all(id);
        sendJson(res, { item: { ...(item as any), items: orderItems } });
        return;
      }
    }

    // ── Suppliers ─────────────────────────────────────────
    if (path === "/api/suppliers" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      let query = "SELECT * FROM suppliers WHERE tenantId = ?";
      const params: any[] = [tid];
      if (q) {
        query += " AND (name LIKE ? OR contactPerson LIKE ? OR email LIKE ?)";
        const pattern = `%${q}%`;
        params.push(pattern, pattern, pattern);
      }
      query += " ORDER BY createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendJson(res, { items });
      return;
    }

    if (path === "/api/suppliers" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO suppliers (id, tenantId, name, email, phone, contactPerson, address, rating, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.name, body.email || null, body.phone || null, body.contactPerson || null, body.address || null, body.rating || 0, body.status || "active");
      const item = db.prepare("SELECT * FROM suppliers WHERE id = ?").get(id);
      sendJson(res, { item }, 201);
      return;
    }

    // ── Stats ─────────────────────────────────────────────
    if (path === "/api/stats" && method === "GET") {
      const totalProducts = (db.prepare("SELECT COUNT(*) as c FROM products WHERE tenantId = ?").get(tid) as any).c;
      const lowStockItems = db.prepare("SELECT * FROM products WHERE tenantId = ? AND stockQty <= reorderLevel AND status = 'active'").all(tid);
      const lowStockCount = lowStockItems.length;
      const openOrders = (db.prepare("SELECT COUNT(*) as c FROM orders WHERE tenantId = ? AND status NOT IN ('completed', 'cancelled', 'rejected')").get(tid) as any).c;
      const inventoryValueResult = db.prepare("SELECT COALESCE(SUM(stockQty * cost), 0) as total FROM products WHERE tenantId = ?").get(tid) as any;
      const inventoryRetailResult = db.prepare("SELECT COALESCE(SUM(stockQty * price), 0) as total FROM products WHERE tenantId = ?").get(tid) as any;
      const totalSuppliers = (db.prepare("SELECT COUNT(*) as c FROM suppliers WHERE tenantId = ?").get(tid) as any).c;

      const ordersByStatus = db.prepare("SELECT status, COUNT(*) as count, COALESCE(SUM(total), 0) as totalValue FROM orders WHERE tenantId = ? GROUP BY status").all(tid);

      sendJson(res, {
        totalProducts,
        lowStockCount,
        lowStockItems,
        openOrders,
        inventoryValue: inventoryValueResult?.total || 0,
        inventoryRetailValue: inventoryRetailResult?.total || 0,
        totalSuppliers,
        ordersByStatus: ordersByStatus.reduce((acc: Record<string, any>, r: any) => { acc[r.status] = { count: r.count, value: r.totalValue }; return acc; }, {}),
      });
      return;
    }

    // 404
    sendJson(res, { error: "Not found", path }, 404);
  } catch (err: any) {
    console.error("[erp-service] Error:", err);
    sendJson(res, { error: err.message }, 500);
  }
});

server.listen(PORT, () => {
  console.log(`[erp-service] OryxOS ERP microservice running on port ${PORT}`);
  console.log(`[erp-service] Database: ${DB_PATH}`);
});

// Graceful shutdown
process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
