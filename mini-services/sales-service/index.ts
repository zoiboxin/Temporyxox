/**
 * OryxOS Sales Microservice — Port 3022
 * Independent database for Sales & Billing data (orders, payments, subscriptions)
 *
 * Architecture: Each module microservice has its own SQLite database
 * The Next.js frontend calls this via gateway routes: /api/ms/sales/*
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3022;
const DB_PATH = "sales.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    orderNo TEXT NOT NULL,
    customerId TEXT,
    customerName TEXT,
    status TEXT DEFAULT 'draft',
    items TEXT DEFAULT '[]',
    subtotal REAL DEFAULT 0,
    taxRate REAL DEFAULT 0,
    taxAmount REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    total REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    orderDate TEXT,
    expectedDelivery TEXT,
    channel TEXT DEFAULT 'online',
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    paymentNo TEXT NOT NULL,
    method TEXT DEFAULT 'card',
    status TEXT DEFAULT 'completed',
    amount REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    reference TEXT,
    payer TEXT,
    paidAt TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    plan TEXT DEFAULT 'pro',
    status TEXT DEFAULT 'active',
    amount REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    cycle TEXT DEFAULT 'monthly',
    seats INTEGER DEFAULT 1,
    customerName TEXT,
    nextBilling TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_orders_tenant ON orders(tenantId);
  CREATE INDEX IF NOT EXISTS idx_payments_tenant ON payments(tenantId);
  CREATE INDEX IF NOT EXISTS idx_subs_tenant ON subscriptions(tenantId);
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
  return "sal_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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

function safeJsonParse(s: any): any {
  if (Array.isArray(s)) return s;
  if (!s) return [];
  try { return JSON.parse(s); } catch { return []; }
}

interface LineItem { desc: string; qty: number; price: number; }

function computeTotals(items: LineItem[], taxRate: number, discount: number) {
  const subtotal = (items || []).reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
  const afterDiscount = Math.max(0, subtotal - (Number(discount) || 0));
  const taxAmount = Math.round(afterDiscount * (Number(taxRate) || 0)) / 100;
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    total: Math.round((afterDiscount + taxAmount) * 100) / 100,
  };
}

function nextNo(table: string, prefix: string): string {
  const row = db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get() as any;
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${String((row?.c || 0) + 1).padStart(4, "0")}`;
}

// ═══════════════════════════════════════════════════════════════
// Seed data (if empty)
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM orders").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";
  const now = new Date();
  const ym = (offsetM: number, day: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() - offsetM, day);
    return d.toISOString().slice(0, 10);
  };

  const insertOrder = db.prepare(
    `INSERT INTO orders (id, tenantId, orderNo, customerId, customerName, status, items, subtotal, taxRate, taxAmount, discount, total, currency, orderDate, expectedDelivery, channel, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const orders = [
    { no: "SO-2025-0001", customer: "Innovation Industries", status: "delivered", channel: "wholesale", month: 4, day: 12,
      items: [{ desc: "Enterprise platform license (annual)", qty: 1, price: 48000 }, { desc: "Onboarding & training package", qty: 1, price: 4500 }], taxRate: 5, discount: 2500, notes: "Renewal — signed contract #A-114" },
    { no: "SO-2025-0002", customer: "TechWave Solutions", status: "delivered", channel: "online", month: 3, day: 8,
      items: [{ desc: "Platform seats (25 × annual)", qty: 25, price: 1200 }, { desc: "Premium support tier", qty: 1, price: 6000 }], taxRate: 5, discount: 0, notes: "" },
    { no: "SO-2025-0003", customer: "Greenfield Energy", status: "shipped", channel: "wholesale", month: 2, day: 20,
      items: [{ desc: "Industrial IoT gateway", qty: 12, price: 3400 }, { desc: "Sensor kit (expanded)", qty: 24, price: 480 }, { desc: "Installation service", qty: 1, price: 9500 }], taxRate: 5, discount: 4000, notes: "Phase 1 rollout" },
    { no: "SO-2025-0004", customer: "Al-Rashid Holdings", status: "processing", channel: "retail", month: 1, day: 15,
      items: [{ desc: "Analytics add-on (annual)", qty: 1, price: 18500 }, { desc: "Data migration service", qty: 1, price: 7200 }], taxRate: 5, discount: 0, notes: "" },
    { no: "SO-2025-0005", customer: "Innovation Industries", status: "confirmed", channel: "online", month: 1, day: 28,
      items: [{ desc: "API usage credits (1M calls)", qty: 4, price: 2500 }], taxRate: 5, discount: 0, notes: "Auto-renewal" },
    { no: "SO-2025-0006", customer: "TechWave Solutions", status: "draft", channel: "online", month: 0, day: 6,
      items: [{ desc: "Platform seats (10 × monthly)", qty: 10, price: 130 }, { desc: "Sandbox environment", qty: 1, price: 900 }], taxRate: 5, discount: 0, notes: "Awaiting PO number" },
    { no: "SO-2025-0007", customer: "Gulf Trading Group", status: "cancelled", channel: "retail", month: 2, day: 3,
      items: [{ desc: "Pilot program (3 months)", qty: 1, price: 21000 }], taxRate: 5, discount: 0, notes: "Budget frozen — revisit next quarter" },
    { no: "SO-2025-0008", customer: "Greenfield Energy", status: "confirmed", channel: "wholesale", month: 0, day: 12,
      items: [{ desc: "Phase 2 sensor deployment", qty: 36, price: 520 }, { desc: "Field engineer days", qty: 5, price: 1400 }], taxRate: 5, discount: 1500, notes: "Follows successful Phase 1" },
  ];

  orders.forEach((o) => {
    const totals = computeTotals(o.items, o.taxRate, o.discount);
    insertOrder.run(
      getId(), tid, o.no, null, o.customer, o.status, JSON.stringify(o.items),
      totals.subtotal, o.taxRate, totals.taxAmount, o.discount, totals.total,
      "USD", ym(o.month, o.day), ym(Math.max(0, o.month - 1), Math.min(28, o.day + 10)),
      o.channel, o.notes
    );
  });

  const insertPayment = db.prepare(
    `INSERT INTO payments (id, tenantId, paymentNo, method, status, amount, currency, reference, payer, paidAt, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const payments = [
    { no: "PMT-2025-0001", method: "bank", status: "completed", amount: 52500, ref: "SO-2025-0001", payer: "Innovation Industries", when: ym(4, 15), notes: "Wire transfer" },
    { no: "PMT-2025-0002", method: "card", status: "completed", amount: 36000, ref: "SO-2025-0002", payer: "TechWave Solutions", when: ym(3, 11), notes: "" },
    { no: "PMT-2025-0003", method: "bank", status: "completed", amount: 43680, ref: "SO-2025-0003", payer: "Greenfield Energy", when: ym(2, 24), notes: "50% advance on Phase 1" },
    { no: "PMT-2025-0004", method: "online", status: "pending", amount: 26925, ref: "SO-2025-0004", payer: "Al-Rashid Holdings", when: ym(0, 2), notes: "Awaiting bank confirmation" },
    { no: "PMT-2025-0005", method: "card", status: "completed", amount: 1200, ref: "INV-2025-0002", payer: "Hadid Consulting", when: ym(1, 18), notes: "Monthly retainer" },
    { no: "PMT-2025-0006", method: "bank", status: "refunded", amount: 21000, ref: "SO-2025-0007", payer: "Gulf Trading Group", when: ym(2, 6), notes: "Order cancelled — full refund issued" },
    { no: "PMT-2025-0007", method: "online", status: "completed", amount: 10500, ref: "SO-2025-0005", payer: "Innovation Industries", when: ym(0, 9), notes: "API credits top-up" },
  ];

  payments.forEach((p) => {
    insertPayment.run(getId(), tid, p.no, p.method, p.status, p.amount, "USD", p.ref, p.payer, p.when, p.notes);
  });

  const insertSub = db.prepare(
    `INSERT INTO subscriptions (id, tenantId, name, plan, status, amount, currency, cycle, seats, customerName, nextBilling)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const subs = [
    { name: "Innovation Industries — Enterprise", plan: "enterprise", status: "active", amount: 48000, cycle: "yearly", seats: 60, customer: "Innovation Industries", next: ym(7, 12) },
    { name: "TechWave Solutions — Pro", plan: "pro", status: "active", amount: 3600, cycle: "monthly", seats: 25, customer: "TechWave Solutions", next: ym(0, 28) },
    { name: "Greenfield Energy — Enterprise", plan: "enterprise", status: "active", amount: 62000, cycle: "yearly", seats: 80, customer: "Greenfield Energy", next: ym(5, 2) },
    { name: "Al-Rashid Holdings — Pro", plan: "pro", status: "past-due", amount: 1850, cycle: "monthly", seats: 12, customer: "Al-Rashid Holdings", next: ym(0, 3) },
    { name: "Hadid Consulting — Starter", plan: "starter", status: "active", amount: 1200, cycle: "monthly", seats: 5, customer: "Hadid Consulting", next: ym(0, 18) },
    { name: "Gulf Trading Group — Trial", plan: "pro", status: "trialing", amount: 0, cycle: "monthly", seats: 10, customer: "Gulf Trading Group", next: ym(0, 25) },
    { name: "NexCore Systems — Pro", plan: "pro", status: "cancelled", amount: 2990, cycle: "monthly", seats: 20, customer: "NexCore Systems", next: null },
  ];

  subs.forEach((s) => {
    insertSub.run(getId(), tid, s.name, s.plan, s.status, s.amount, "USD", s.cycle, s.seats, s.customer, s.next);
  });

  console.log(`[sales-service] Seeded ${orders.length} orders, ${payments.length} payments, ${subs.length} subscriptions`);
}

seedIfEmpty();

// ═══════════════════════════════════════════════════════════════
// HTTP Server
// ═══════════════════════════════════════════════════════════════

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://localhost:${PORT}`);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = req.method || "GET";
  const tid = getTenantId(req);

  if (method === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  if (path === "/health") {
    sendJson(res, { status: "ok", service: "sales", port: PORT, uptime: process.uptime() });
    return;
  }

  try {
    // ── Stats ─────────────────────────────────────────────
    if (path === "/api/stats" && method === "GET") {
      const orders = db.prepare("SELECT * FROM orders WHERE tenantId = ?").all(tid) as any[];
      const payments = db.prepare("SELECT * FROM payments WHERE tenantId = ?").all(tid) as any[];
      const subs = db.prepare("SELECT * FROM subscriptions WHERE tenantId = ?").all(tid) as any[];

      const activeOrders = orders.filter((o) => o.status !== "cancelled" && o.status !== "draft");
      const revenueAll = activeOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);

      const now = new Date();
      const monthKey = (d: string | null) => (d ? String(d).slice(0, 7) : null);
      const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonth = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, "0")}`;

      const revenueThisMonth = activeOrders
        .filter((o) => monthKey(o.orderDate) === thisMonth)
        .reduce((s, o) => s + (Number(o.total) || 0), 0);
      const revenueLastMonth = activeOrders
        .filter((o) => monthKey(o.orderDate) === lastMonth)
        .reduce((s, o) => s + (Number(o.total) || 0), 0);

      // 6-month revenue series
      const monthly: { month: string; revenue: number; orders: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const monthOrders = activeOrders.filter((o) => monthKey(o.orderDate) === key);
        monthly.push({
          month: d.toLocaleDateString("en-US", { month: "short" }),
          revenue: Math.round(monthOrders.reduce((s, o) => s + (Number(o.total) || 0), 0)),
          orders: monthOrders.length,
        });
      }

      // Payments: collected this month
      const collectedThisMonth = payments
        .filter((p) => p.status === "completed" && monthKey(p.paidAt) === thisMonth)
        .reduce((s, p) => s + (Number(p.amount) || 0), 0);

      // Subscriptions MRR (normalize yearly → /12)
      const activeSubs = subs.filter((s) => s.status === "active" || s.status === "trialing");
      const mrr = activeSubs.reduce(
        (s, x) => s + (x.cycle === "yearly" ? (Number(x.amount) || 0) / 12 : Number(x.amount) || 0),
        0
      );

      const byStatus: Record<string, number> = {};
      const byChannel: Record<string, number> = {};
      for (const o of orders) {
        byStatus[o.status] = (byStatus[o.status] || 0) + 1;
        byChannel[o.channel] = (byChannel[o.channel] || 0) + (Number(o.total) || 0);
      }

      const byCustomer: Record<string, number> = {};
      for (const o of activeOrders) {
        const name = o.customerName || "Unknown";
        byCustomer[name] = (byCustomer[name] || 0) + (Number(o.total) || 0);
      }
      const topCustomers = Object.entries(byCustomer)
        .map(([name, total]) => ({ name, total: Math.round(total) }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

      sendJson(res, {
        revenueThisMonth,
        revenueLastMonth,
        revenueAll: Math.round(revenueAll),
        collectedThisMonth: Math.round(collectedThisMonth),
        ordersThisMonth: activeOrders.filter((o) => monthKey(o.orderDate) === thisMonth).length,
        avgOrderValue:
          activeOrders.length > 0
            ? Math.round(revenueAll / activeOrders.length)
            : 0,
        openOrders: orders.filter((o) => ["confirmed", "processing", "shipped"].includes(o.status)).length,
        monthly,
        byStatus,
        byChannel,
        topCustomers,
        mrr: Math.round(mrr),
        activeSubscriptions: subs.filter((s) => s.status === "active").length,
        pastDueSubscriptions: subs.filter((s) => s.status === "past-due").length,
      });
      return;
    }

    // ── Orders ────────────────────────────────────────────
    if (path === "/api/orders" && method === "GET") {
      const status = url.searchParams.get("status");
      let query = "SELECT * FROM orders WHERE tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND status = ?"; params.push(status); }
      query += " ORDER BY orderDate DESC, createdAt DESC";
      const items = db.prepare(query).all(...params) as any[];
      sendJson(res, { items: items.map((o) => ({ ...o, items: safeJsonParse(o.items) })) });
      return;
    }

    if (path === "/api/orders" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const items: LineItem[] = body.items || [];
      const taxRate = Number(body.taxRate || 0);
      const discount = Number(body.discount || 0);
      const totals = computeTotals(items, taxRate, discount);
      db.prepare(
        `INSERT INTO orders (id, tenantId, orderNo, customerId, customerName, status, items, subtotal, taxRate, taxAmount, discount, total, currency, orderDate, expectedDelivery, channel, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id, tid, body.orderNo || nextNo("orders", "SO"), body.customerId || null,
        body.customerName || null, body.status || "draft", JSON.stringify(items),
        totals.subtotal, taxRate, totals.taxAmount, discount, totals.total,
        body.currency || "USD", body.orderDate || new Date().toISOString().slice(0, 10),
        body.expectedDelivery || null, body.channel || "online", body.notes || null
      );
      const item = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as any;
      sendJson(res, { item: { ...item, items: safeJsonParse(item.items) } }, 201);
      return;
    }

    const orderMatch = path.match(/^\/api\/orders\/([^\/]+)$/);
    if (orderMatch) {
      const id = orderMatch[1];

      if (method === "GET") {
        const item = db.prepare("SELECT * FROM orders WHERE id = ? AND tenantId = ?").get(id, tid) as any;
        if (!item) { sendJson(res, { error: "Not found" }, 404); return; }
        sendJson(res, { item: { ...item, items: safeJsonParse(item.items) } });
        return;
      }

      if (method === "PATCH") {
        const body = await parseBody(req);
        const current = db.prepare("SELECT * FROM orders WHERE id = ? AND tenantId = ?").get(id, tid) as any;
        if (!current) { sendJson(res, { error: "Not found" }, 404); return; }

        const fields = ["customerId", "customerName", "status", "orderDate", "expectedDelivery", "channel", "notes", "currency"];
        const updates: string[] = [];
        const setValues: any[] = [];
        fields.forEach((f) => {
          if (body[f] !== undefined) { updates.push(`${f} = ?`); setValues.push(body[f]); }
        });

        const items = body.items !== undefined ? body.items : safeJsonParse(current.items);
        const taxRate = body.taxRate !== undefined ? Number(body.taxRate) : Number(current.taxRate);
        const discount = body.discount !== undefined ? Number(body.discount) : Number(current.discount);
        if (body.items !== undefined || body.taxRate !== undefined || body.discount !== undefined) {
          const totals = computeTotals(items, taxRate, discount);
          updates.push("items = ?", "taxRate = ?", "discount = ?", "subtotal = ?", "taxAmount = ?", "total = ?");
          setValues.push(JSON.stringify(items), taxRate, discount, totals.subtotal, totals.taxAmount, totals.total);
        }

        if (updates.length === 0) { sendJson(res, { error: "No fields to update" }, 400); return; }
        updates.push("updatedAt = datetime('now')");
        setValues.push(id, tid);
        db.prepare(`UPDATE orders SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
        const item = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as any;
        sendJson(res, { item: { ...item, items: safeJsonParse(item.items) } });
        return;
      }

      if (method === "DELETE") {
        db.prepare("DELETE FROM orders WHERE id = ? AND tenantId = ?").run(id, tid);
        sendJson(res, { ok: true });
        return;
      }
    }

    // ── Payments ──────────────────────────────────────────
    if (path === "/api/payments" && method === "GET") {
      const status = url.searchParams.get("status");
      let query = "SELECT * FROM payments WHERE tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND status = ?"; params.push(status); }
      query += " ORDER BY paidAt DESC, createdAt DESC";
      sendJson(res, { items: db.prepare(query).all(...params) });
      return;
    }

    if (path === "/api/payments" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO payments (id, tenantId, paymentNo, method, status, amount, currency, reference, payer, paidAt, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id, tid, body.paymentNo || nextNo("payments", "PMT"), body.method || "bank",
        body.status || "completed", Number(body.amount || 0), body.currency || "USD",
        body.reference || null, body.payer || null,
        body.paidAt || new Date().toISOString().slice(0, 10), body.notes || null
      );
      sendJson(res, { item: db.prepare("SELECT * FROM payments WHERE id = ?").get(id) }, 201);
      return;
    }

    const payMatch = path.match(/^\/api\/payments\/([^\/]+)$/);
    if (payMatch) {
      const id = payMatch[1];

      if (method === "PATCH") {
        const body = await parseBody(req);
        const fields = ["method", "status", "amount", "currency", "reference", "payer", "paidAt", "notes"];
        const updates: string[] = [];
        const setValues: any[] = [];
        fields.forEach((f) => {
          if (body[f] !== undefined) { updates.push(`${f} = ?`); setValues.push(body[f]); }
        });
        if (updates.length === 0) { sendJson(res, { error: "No fields to update" }, 400); return; }
        updates.push("updatedAt = datetime('now')");
        setValues.push(id, tid);
        db.prepare(`UPDATE payments SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
        sendJson(res, { item: db.prepare("SELECT * FROM payments WHERE id = ?").get(id) });
        return;
      }

      if (method === "DELETE") {
        db.prepare("DELETE FROM payments WHERE id = ? AND tenantId = ?").run(id, tid);
        sendJson(res, { ok: true });
        return;
      }
    }

    // ── Subscriptions ─────────────────────────────────────
    if (path === "/api/subscriptions" && method === "GET") {
      const status = url.searchParams.get("status");
      let query = "SELECT * FROM subscriptions WHERE tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND status = ?"; params.push(status); }
      query += " ORDER BY nextBilling ASC, createdAt DESC";
      sendJson(res, { items: db.prepare(query).all(...params) });
      return;
    }

    if (path === "/api/subscriptions" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO subscriptions (id, tenantId, name, plan, status, amount, currency, cycle, seats, customerName, nextBilling)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id, tid, body.name, body.plan || "pro", body.status || "active",
        Number(body.amount || 0), body.currency || "USD", body.cycle || "monthly",
        Number(body.seats || 1), body.customerName || null, body.nextBilling || null
      );
      sendJson(res, { item: db.prepare("SELECT * FROM subscriptions WHERE id = ?").get(id) }, 201);
      return;
    }

    const subMatch = path.match(/^\/api\/subscriptions\/([^\/]+)$/);
    if (subMatch) {
      const id = subMatch[1];

      if (method === "PATCH") {
        const body = await parseBody(req);
        const fields = ["name", "plan", "status", "amount", "currency", "cycle", "seats", "customerName", "nextBilling"];
        const updates: string[] = [];
        const setValues: any[] = [];
        fields.forEach((f) => {
          if (body[f] !== undefined) { updates.push(`${f} = ?`); setValues.push(body[f]); }
        });
        if (updates.length === 0) { sendJson(res, { error: "No fields to update" }, 400); return; }
        updates.push("updatedAt = datetime('now')");
        setValues.push(id, tid);
        db.prepare(`UPDATE subscriptions SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
        sendJson(res, { item: db.prepare("SELECT * FROM subscriptions WHERE id = ?").get(id) });
        return;
      }

      if (method === "DELETE") {
        db.prepare("DELETE FROM subscriptions WHERE id = ? AND tenantId = ?").run(id, tid);
        sendJson(res, { ok: true });
        return;
      }
    }

    sendJson(res, { error: `Not found: ${method} ${path}` }, 404);
  } catch (err: any) {
    console.error(`[sales-service] Error ${method} ${path}:`, err);
    sendJson(res, { error: err.message || "Internal error" }, 500);
  }
});

server.listen(PORT, () => {
  console.log(`[sales-service] listening on http://localhost:${PORT}`);
});
