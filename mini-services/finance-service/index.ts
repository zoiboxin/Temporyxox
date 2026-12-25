/**
 * OryxOS Finance Microservice — Port 3014
 * Independent database for finance (invoices, expenses, transactions)
 *
 * Architecture: Each module microservice has its own SQLite database (finance.db)
 * The Next.js frontend calls this via: fetch('/api/finance/...?XTransformPort=3014')
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3014;
const DB_PATH = "finance.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization — separate from main app database
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    invoiceNo TEXT NOT NULL,
    type TEXT DEFAULT 'sales',
    customerId TEXT,
    supplierId TEXT,
    status TEXT DEFAULT 'draft',
    issueDate TEXT,
    dueDate TEXT,
    subtotal REAL DEFAULT 0,
    taxRate REAL DEFAULT 0,
    taxAmount REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    total REAL DEFAULT 0,
    paidAmount REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    notes TEXT,
    items TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    date TEXT,
    vendor TEXT,
    status TEXT DEFAULT 'pending',
    submittedBy TEXT,
    approvedBy TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    type TEXT NOT NULL,
    category TEXT,
    description TEXT,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    date TEXT,
    account TEXT,
    reference TEXT,
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS estimates (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    estimateNo TEXT NOT NULL,
    customerId TEXT,
    customerName TEXT,
    status TEXT DEFAULT 'draft',
    issueDate TEXT,
    expiryDate TEXT,
    subtotal REAL DEFAULT 0,
    taxRate REAL DEFAULT 0,
    taxAmount REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    total REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    notes TEXT,
    items TEXT,
    convertedInvoiceId TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS billing_settings (
    tenantId TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_invoices_tenant ON invoices(tenantId);
  CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
  CREATE INDEX IF NOT EXISTS idx_invoices_type ON invoices(type);
  CREATE INDEX IF NOT EXISTS idx_expenses_tenant ON expenses(tenantId);
  CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status);
  CREATE INDEX IF NOT EXISTS idx_transactions_tenant ON transactions(tenantId);
  CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
  CREATE INDEX IF NOT EXISTS idx_estimates_tenant ON estimates(tenantId);
  CREATE INDEX IF NOT EXISTS idx_estimates_status ON estimates(status);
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

function getId() {
  return "fin_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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

function safeJsonParse(v: any): any {
  if (v == null) return null;
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return v; }
}

// Auto invoice number: INV-YYYY-NNN
function generateInvoiceNo(type: string): string {
  const year = new Date().getFullYear();
  const prefix = type === "purchase" ? "PUR" : "INV";
  const count = (db.prepare("SELECT COUNT(*) as c FROM invoices WHERE type = ?").get(type) as any).c;
  const seq = String(count + 1).padStart(4, "0");
  return `${prefix}-${year}-${seq}`;
}

// Auto estimate number: EST-YYYY-NNN
function generateEstimateNo(): string {
  const year = new Date().getFullYear();
  const count = (db.prepare("SELECT COUNT(*) as c FROM estimates WHERE tenantId = ?").get("default-tenant") as any).c;
  const seq = String(count + 1).padStart(4, "0");
  return `EST-${year}-${seq}`;
}

// Billing settings defaults
const DEFAULT_BILLING_SETTINGS = {
  companyName: "Oryx Demo Corp",
  companyAddress: "",
  companyEmail: "",
  companyPhone: "",
  companyWebsite: "",
  taxId: "",
  logo: null as string | null,
  accentColor: "#0078D4",
  template: "modern" as "modern" | "classic" | "minimal",
  invoicePrefix: "INV",
  nextInvoiceNumber: 8,
  paymentTermsDays: 15,
  defaultTaxRate: 5,
  defaultCurrency: "USD",
  defaultNotes: "Thank you for your business.",
  invoiceFooter: "Payment is due within the stated terms. Late payments may incur a 1.5% monthly late fee.",
};

function getBillingSettings(tid: string) {
  const row = db.prepare("SELECT data FROM billing_settings WHERE tenantId = ?").get(tid) as any;
  if (!row) return { ...DEFAULT_BILLING_SETTINGS };
  try {
    return { ...DEFAULT_BILLING_SETTINGS, ...JSON.parse(row.data) };
  } catch {
    return { ...DEFAULT_BILLING_SETTINGS };
  }
}

// Relative date helper — keeps seed data within "last N months" dashboard windows
function monthsAgo(months: number, day = 1): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  d.setDate(day);
  return d.toISOString().slice(0, 10);
}
function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

// Auto-calculate totals based on items + taxRate + discount
function computeTotals(items: any[], taxRate: number, discount: number) {
  const subtotal = (items || []).reduce((sum, it) => sum + (Number(it.quantity || 0) * Number(it.unitPrice || 0)), 0);
  const taxAmount = (subtotal * (Number(taxRate) || 0)) / 100;
  const total = subtotal + taxAmount - (Number(discount) || 0);
  return { subtotal: Math.round(subtotal * 100) / 100, taxAmount: Math.round(taxAmount * 100) / 100, total: Math.round(total * 100) / 100 };
}

// ═══════════════════════════════════════════════════════════════
// Seed data (if empty)
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM invoices").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";
  const insertInvoice = db.prepare(
    `INSERT INTO invoices (id, tenantId, invoiceNo, type, customerId, supplierId, status, issueDate, dueDate, subtotal, taxRate, taxAmount, discount, total, paidAmount, currency, notes, items) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const invoices = [
    { no: "INV-2025-0001", type: "sales", customer: "CUST-ACME", status: "paid", issue: monthsAgo(5, 5), due: monthsAgo(5, 20), items: [{ name: "Platform Subscription - Pro", quantity: 1, unitPrice: 2400 }, { name: "Onboarding", quantity: 1, unitPrice: 500 }], taxRate: 5, discount: 0, paid: 0, notes: "Annual subscription" },
    { no: "INV-2025-0002", type: "sales", customer: "CUST-GLOBEX", status: "paid", issue: monthsAgo(5, 15), due: monthsAgo(5, 30), items: [{ name: "Platform Subscription - Enterprise", quantity: 1, unitPrice: 8500 }, { name: "Custom Integration", quantity: 1, unitPrice: 3000 }], taxRate: 0, discount: 500, paid: 0, notes: "Enterprise rollout" },
    { no: "INV-2025-0003", type: "sales", customer: "CUST-INITECH", status: "sent", issue: monthsAgo(4, 1), due: monthsAgo(4, 15), items: [{ name: "Platform Subscription - Pro", quantity: 2, unitPrice: 2400 }], taxRate: 5, discount: 0, paid: 0, notes: "" },
    { no: "INV-2025-0004", type: "sales", customer: "CUST-UMBRELLA", status: "overdue", issue: monthsAgo(5, 20), due: monthsAgo(4, 4), items: [{ name: "Platform Subscription - Pro", quantity: 1, unitPrice: 2400 }, { name: "Premium Support", quantity: 1, unitPrice: 1200 }], taxRate: 5, discount: 0, paid: 1000, notes: "Partial payment received" },
    { no: "INV-2025-0005", type: "sales", customer: "CUST-HYDRA", status: "draft", issue: monthsAgo(2, 1), due: monthsAgo(2, 15), items: [{ name: "Platform Subscription - Enterprise", quantity: 1, unitPrice: 8500 }], taxRate: 0, discount: 0, paid: 0, notes: "" },
    { no: "PUR-2025-0001", type: "purchase", supplier: "SUP-AWS", status: "paid", issue: monthsAgo(5, 10), due: monthsAgo(5, 25), items: [{ name: "Cloud Infrastructure", quantity: 1, unitPrice: 4200 }], taxRate: 0, discount: 0, paid: 0, notes: "Monthly cloud bill" },
    { no: "PUR-2025-0002", type: "purchase", supplier: "SUP-GOOGLE", status: "sent", issue: monthsAgo(4, 10), due: monthsAgo(4, 25), items: [{ name: "Workspace Licenses", quantity: 25, unitPrice: 18 }], taxRate: 0, discount: 0, paid: 0, notes: "Q1 workspace renewal" },
  ];

  invoices.forEach(inv => {
    const totals = computeTotals(inv.items, inv.taxRate, inv.discount);
    const paidAmount = inv.paid > 0 ? inv.paid : (inv.status === "paid" ? totals.total : 0);
    insertInvoice.run(
      getId(), tid, inv.no, inv.type, inv.type === "sales" ? inv.customer : null, inv.type === "purchase" ? inv.supplier : null,
      inv.status, inv.issue, inv.due, totals.subtotal, inv.taxRate, totals.taxAmount, inv.discount, totals.total, paidAmount,
      "USD", inv.notes || null, JSON.stringify(inv.items)
    );
  });

  // Expenses
  const insertExpense = db.prepare(
    `INSERT INTO expenses (id, tenantId, category, description, amount, currency, date, vendor, status, submittedBy, approvedBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const expenses = [
    { cat: "Software", desc: "JetBrains IDE licenses", amt: 1200, date: monthsAgo(5, 8), vendor: "JetBrains", status: "approved", sub: "EMP-006", appr: "EMP-002" },
    { cat: "Travel", desc: "Client on-site visit - Dubai", amt: 1850, date: monthsAgo(5, 22), vendor: "Qatar Airways", status: "approved", sub: "EMP-004", appr: "EMP-002" },
    { cat: "Office", desc: "Office supplies - Q1", amt: 420, date: monthsAgo(5, 15), vendor: "Office Depot", status: "approved", sub: "EMP-005", appr: "EMP-002" },
    { cat: "Marketing", desc: "LinkedIn Ads - Lead Gen", amt: 2400, date: monthsAgo(4, 3), vendor: "LinkedIn", status: "pending", sub: "EMP-004", appr: null },
    { cat: "Software", desc: "Sentry + Datadog monitoring", amt: 890, date: monthsAgo(4, 5), vendor: "Sentry", status: "approved", sub: "EMP-010", appr: "EMP-002" },
    { cat: "Travel", desc: "Conference travel - Web Summit", amt: 3100, date: monthsAgo(4, 18), vendor: "Emirates", status: "pending", sub: "EMP-003", appr: null },
    { cat: "Office", desc: "Team lunch - quarterly", amt: 380, date: monthsAgo(3, 28), vendor: "Local Restaurant", status: "approved", sub: "EMP-005", appr: "EMP-002" },
    { cat: "Marketing", desc: "Content production - blog & videos", amt: 1500, date: monthsAgo(2, 2), vendor: "Freelance Writers", status: "pending", sub: "EMP-004", appr: null },
    { cat: "Software", desc: "Figma organization plan", amt: 540, date: monthsAgo(2, 5), vendor: "Figma", status: "approved", sub: "EMP-003", appr: "EMP-002" },
    { cat: "Equipment", desc: "Mechanical keyboards (engineering team)", amt: 720, date: monthsAgo(2, 10), vendor: "Keychron", status: "rejected", sub: "EMP-010", appr: "EMP-002" },
  ];
  expenses.forEach(e => {
    insertExpense.run(getId(), tid, e.cat, e.desc, e.amt, "USD", e.date, e.vendor, e.status, e.sub, e.appr);
  });

  // Transactions
  const insertTxn = db.prepare(
    `INSERT INTO transactions (id, tenantId, type, category, description, amount, currency, date, account, reference) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const transactions = [
    { type: "income", cat: "Sales", desc: "INV-2025-0001 payment", amt: 3045, date: monthsAgo(5, 18), acct: "Bank - Main", ref: "INV-2025-0001" },
    { type: "income", cat: "Sales", desc: "INV-2025-0002 payment", amt: 11000, date: monthsAgo(5, 28), acct: "Bank - Main", ref: "INV-2025-0002" },
    { type: "expense", cat: "Software", desc: "AWS cloud", amt: 4200, date: monthsAgo(5, 25), acct: "Bank - Main", ref: "PUR-2025-0001" },
    { type: "expense", cat: "Software", desc: "JetBrains licenses", amt: 1200, date: monthsAgo(5, 12), acct: "Credit Card", ref: "EXP-0001" },
    { type: "expense", cat: "Travel", desc: "Dubai client visit", amt: 1850, date: monthsAgo(5, 26), acct: "Credit Card", ref: "EXP-0002" },
    { type: "income", cat: "Sales", desc: "INV-2025-0004 partial payment", amt: 1000, date: monthsAgo(4, 3), acct: "Bank - Main", ref: "INV-2025-0004" },
    { type: "expense", cat: "Office", desc: "Office supplies", amt: 420, date: monthsAgo(5, 18), acct: "Credit Card", ref: "EXP-0003" },
    { type: "expense", cat: "Software", desc: "Sentry monitoring", amt: 890, date: monthsAgo(4, 8), acct: "Credit Card", ref: "EXP-0005" },
    { type: "income", cat: "Interest", desc: "Bank interest", amt: 28, date: monthsAgo(2, 1), acct: "Bank - Main", ref: "INT" },
    { type: "expense", cat: "Office", desc: "Team lunch", amt: 380, date: monthsAgo(3, 1), acct: "Credit Card", ref: "EXP-0007" },
    { type: "expense", cat: "Software", desc: "Figma org plan", amt: 540, date: monthsAgo(2, 8), acct: "Credit Card", ref: "EXP-0009" },
    { type: "expense", cat: "Payroll", desc: "Last month payroll run", amt: 182000, date: monthsAgo(1, 28), acct: "Bank - Payroll", ref: "PAY-MAR" },
  ];
  transactions.forEach(t => {
    insertTxn.run(getId(), tid, t.type, t.cat, t.desc, t.amt, "USD", t.date, t.acct, t.ref);
  });

  console.log(`[finance-service] Seeded ${invoices.length} invoices, ${expenses.length} expenses, ${transactions.length} transactions`);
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
    res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
    res.end(JSON.stringify({ status: "ok", service: "finance", port: PORT, uptime: process.uptime() }));
    return;
  }

  try {
    // ── Invoices ──────────────────────────────────────────
    if (path === "/api/invoices" && method === "GET") {
      const status = url.searchParams.get("status");
      const type = url.searchParams.get("type");
      const customerId = url.searchParams.get("customerId");

      let query = "SELECT * FROM invoices WHERE tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND status = ?"; params.push(status); }
      if (type) { query += " AND type = ?"; params.push(type); }
      if (customerId) { query += " AND customerId = ?"; params.push(customerId); }
      query += " ORDER BY issueDate DESC, createdAt DESC";

      const items = db.prepare(query).all(...params) as any[];
      const enriched = items.map(i => ({ ...i, items: safeJsonParse(i.items) }));

      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items: enriched }));
      return;
    }

    if (path === "/api/invoices" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const type = body.type || "sales";
      const invoiceNo = body.invoiceNo || generateInvoiceNo(type);
      const taxRate = Number(body.taxRate || 0);
      const discount = Number(body.discount || 0);
      const items = body.items || [];
      const totals = computeTotals(items, taxRate, discount);
      const paidAmount = Number(body.paidAmount || 0);

      db.prepare(
        `INSERT INTO invoices (id, tenantId, invoiceNo, type, customerId, supplierId, status, issueDate, dueDate, subtotal, taxRate, taxAmount, discount, total, paidAmount, currency, notes, items) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id, tid, invoiceNo, type, body.customerId || null, body.supplierId || null,
        body.status || "draft", body.issueDate || new Date().toISOString().slice(0, 10),
        body.dueDate || null, totals.subtotal, taxRate, totals.taxAmount, discount, totals.total, paidAmount,
        body.currency || "USD", body.notes || null, JSON.stringify(items)
      );
      const item = db.prepare("SELECT * FROM invoices WHERE id = ?").get(id) as any;
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item: { ...item, items: safeJsonParse(item.items) } }));
      return;
    }

    const invMatch = path.match(/^\/api\/invoices\/([^\/]+)$/);
    if (invMatch) {
      const id = invMatch[1];

      if (method === "GET") {
        const item = db.prepare("SELECT * FROM invoices WHERE id = ? AND tenantId = ?").get(id, tid) as any;
        if (!item) {
          res.writeHead(404, { "Content-Type": "application/json", ...corsHeaders() });
          res.end(JSON.stringify({ error: "Not found" }));
          return;
        }
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ item: { ...item, items: safeJsonParse(item.items) } }));
        return;
      }

      if (method === "PATCH") {
        const body = await parseBody(req);
        const fields = ["customerId", "supplierId", "status", "issueDate", "dueDate", "paidAmount", "currency", "notes"];
        const updates: string[] = [];
        const setValues: any[] = [];
        fields.forEach(f => {
          if (body[f] !== undefined) {
            updates.push(`${f} = ?`);
            setValues.push(body[f]);
          }
        });

        // Recompute totals if items / taxRate / discount change
        const current = db.prepare("SELECT * FROM invoices WHERE id = ? AND tenantId = ?").get(id, tid) as any;
        if (!current) {
          res.writeHead(404, { "Content-Type": "application/json", ...corsHeaders() });
          res.end(JSON.stringify({ error: "Not found" }));
          return;
        }
        const items = body.items !== undefined ? body.items : safeJsonParse(current.items);
        const taxRate = body.taxRate !== undefined ? Number(body.taxRate) : Number(current.taxRate);
        const discount = body.discount !== undefined ? Number(body.discount) : Number(current.discount);
        if (body.items !== undefined || body.taxRate !== undefined || body.discount !== undefined) {
          const totals = computeTotals(items, taxRate, discount);
          updates.push("items = ?", "taxRate = ?", "discount = ?", "subtotal = ?", "taxAmount = ?", "total = ?");
          setValues.push(JSON.stringify(items), taxRate, discount, totals.subtotal, totals.taxAmount, totals.total);
        }

        if (updates.length === 0) {
          res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
          res.end(JSON.stringify({ error: "No fields to update" }));
          return;
        }
        updates.push("updatedAt = datetime('now')");
        setValues.push(id, tid);
        db.prepare(`UPDATE invoices SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
        const item = db.prepare("SELECT * FROM invoices WHERE id = ?").get(id) as any;
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ item: { ...item, items: safeJsonParse(item.items) } }));
        return;
      }
    }

    // ── Billing settings (invoice customization) ─────────
    if (path === "/api/billing-settings" && method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ settings: getBillingSettings(tid) }));
      return;
    }

    if (path === "/api/billing-settings" && (method === "PUT" || method === "POST" || method === "PATCH")) {
      const body = await parseBody(req);
      const current = getBillingSettings(tid);
      const merged = { ...current };
      // Only accept known keys, sanitize types
      for (const key of Object.keys(DEFAULT_BILLING_SETTINGS)) {
        if (body[key] === undefined) continue;
        if (key === "nextInvoiceNumber") {
          const n = Number(body[key]);
          if (Number.isFinite(n) && n >= 1) (merged as any)[key] = Math.floor(n);
        } else if (key === "paymentTermsDays" || key === "defaultTaxRate") {
          const n = Number(body[key]);
          if (Number.isFinite(n) && n >= 0) (merged as any)[key] = n;
        } else if (key === "logo") {
          const v = body[key];
          (merged as any)[key] = typeof v === "string" && v.length <= 300000 ? v : null;
        } else if (key === "template") {
          const v = String(body[key]);
          if (["modern", "classic", "minimal"].includes(v)) (merged as any)[key] = v;
        } else if (key === "accentColor") {
          const v = String(body[key]);
          if (/^#[0-9a-fA-F]{6}$/.test(v)) (merged as any)[key] = v;
        } else {
          (merged as any)[key] = String(body[key]).slice(0, 2000);
        }
      }
      db.prepare(
        `INSERT INTO billing_settings (tenantId, data, updatedAt) VALUES (?, ?, datetime('now'))
         ON CONFLICT(tenantId) DO UPDATE SET data = excluded.data, updatedAt = excluded.updatedAt`
      ).run(tid, JSON.stringify(merged));
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ settings: merged }));
      return;
    }

    // ── Estimates (quotes) ───────────────────────────────
    if (path === "/api/estimates" && method === "GET") {
      const status = url.searchParams.get("status");
      let query = "SELECT * FROM estimates WHERE tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND status = ?"; params.push(status); }
      query += " ORDER BY issueDate DESC, createdAt DESC";
      const items = db.prepare(query).all(...params) as any[];
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items: items.map(e => ({ ...e, items: safeJsonParse(e.items) })) }));
      return;
    }

    if (path === "/api/estimates" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const items = body.items || [];
      const taxRate = Number(body.taxRate || 0);
      const discount = Number(body.discount || 0);
      const totals = computeTotals(items, taxRate, discount);
      db.prepare(
        `INSERT INTO estimates (id, tenantId, estimateNo, customerId, customerName, status, issueDate, expiryDate, subtotal, taxRate, taxAmount, discount, total, currency, notes, items)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id, tid, body.estimateNo || generateEstimateNo(), body.customerId || null,
        body.customerName || null, body.status || "draft",
        body.issueDate || new Date().toISOString().slice(0, 10), body.expiryDate || null,
        totals.subtotal, taxRate, totals.taxAmount, discount, totals.total,
        body.currency || "USD", body.notes || null, JSON.stringify(items)
      );
      const item = db.prepare("SELECT * FROM estimates WHERE id = ?").get(id) as any;
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item: { ...item, items: safeJsonParse(item.items) } }));
      return;
    }

    const estMatch = path.match(/^\/api\/estimates\/([^\/]+)(\/convert)?$/);
    if (estMatch) {
      const id = estMatch[1];
      const isConvert = !!estMatch[2];
      const current = db.prepare("SELECT * FROM estimates WHERE id = ? AND tenantId = ?").get(id, tid) as any;
      if (!current) {
        res.writeHead(404, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "Not found" }));
        return;
      }

      // Convert estimate → invoice
      if (isConvert && method === "POST") {
        if (current.convertedInvoiceId) {
          res.writeHead(409, { "Content-Type": "application/json", ...corsHeaders() });
          res.end(JSON.stringify({ error: "Estimate already converted", invoiceId: current.convertedInvoiceId }));
          return;
        }
        const items = safeJsonParse(current.items) || [];
        const invId = getId();
        const invoiceNo = generateInvoiceNo("sales");
        db.prepare(
          `INSERT INTO invoices (id, tenantId, invoiceNo, type, customerId, supplierId, status, issueDate, dueDate, subtotal, taxRate, taxAmount, discount, total, paidAmount, currency, notes, items)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          invId, tid, invoiceNo, "sales", current.customerId, null, "draft",
          new Date().toISOString().slice(0, 10),
          new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
          current.subtotal, current.taxRate, current.taxAmount, current.discount, current.total, 0,
          current.currency, current.notes ? `Converted from estimate ${current.estimateNo}. ${current.notes}` : `Converted from estimate ${current.estimateNo}`,
          JSON.stringify(items)
        );
        db.prepare("UPDATE estimates SET status = 'converted', convertedInvoiceId = ?, updatedAt = datetime('now') WHERE id = ? AND tenantId = ?").run(invId, id, tid);
        const inv = db.prepare("SELECT * FROM invoices WHERE id = ?").get(invId) as any;
        const est = db.prepare("SELECT * FROM estimates WHERE id = ?").get(id) as any;
        res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ invoice: { ...inv, items: safeJsonParse(inv.items) }, estimate: { ...est, items: safeJsonParse(est.items) } }));
        return;
      }

      if (method === "GET") {
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ item: { ...current, items: safeJsonParse(current.items) } }));
        return;
      }

      if (method === "PATCH") {
        const body = await parseBody(req);
        const fields = ["customerId", "customerName", "status", "issueDate", "expiryDate", "currency", "notes"];
        const updates: string[] = [];
        const setValues: any[] = [];
        fields.forEach(f => {
          if (body[f] !== undefined) {
            updates.push(`${f} = ?`);
            setValues.push(body[f]);
          }
        });
        const items = body.items !== undefined ? body.items : safeJsonParse(current.items);
        const taxRate = body.taxRate !== undefined ? Number(body.taxRate) : Number(current.taxRate);
        const discount = body.discount !== undefined ? Number(body.discount) : Number(current.discount);
        if (body.items !== undefined || body.taxRate !== undefined || body.discount !== undefined) {
          const totals = computeTotals(items, taxRate, discount);
          updates.push("items = ?", "taxRate = ?", "discount = ?", "subtotal = ?", "taxAmount = ?", "total = ?");
          setValues.push(JSON.stringify(items), taxRate, discount, totals.subtotal, totals.taxAmount, totals.total);
        }
        if (updates.length === 0) {
          res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
          res.end(JSON.stringify({ error: "No fields to update" }));
          return;
        }
        updates.push("updatedAt = datetime('now')");
        setValues.push(id, tid);
        db.prepare(`UPDATE estimates SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
        const item = db.prepare("SELECT * FROM estimates WHERE id = ?").get(id) as any;
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ item: { ...item, items: safeJsonParse(item.items) } }));
        return;
      }

      if (method === "DELETE") {
        if (current.convertedInvoiceId) {
          res.writeHead(409, { "Content-Type": "application/json", ...corsHeaders() });
          res.end(JSON.stringify({ error: "Converted estimates cannot be deleted" }));
          return;
        }
        db.prepare("DELETE FROM estimates WHERE id = ? AND tenantId = ?").run(id, tid);
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ ok: true }));
        return;
      }
    }

    // ── Expenses ──────────────────────────────────────────
    if (path === "/api/expenses" && method === "GET") {
      const status = url.searchParams.get("status");
      const category = url.searchParams.get("category");

      let query = "SELECT * FROM expenses WHERE tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND status = ?"; params.push(status); }
      if (category) { query += " AND category = ?"; params.push(category); }
      query += " ORDER BY date DESC, createdAt DESC";

      const items = db.prepare(query).all(...params);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/expenses" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO expenses (id, tenantId, category, description, amount, currency, date, vendor, status, submittedBy, approvedBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id, tid, body.category, body.description || null, body.amount, body.currency || "USD",
        body.date || new Date().toISOString().slice(0, 10), body.vendor || null,
        body.status || "pending", body.submittedBy || null, body.approvedBy || null
      );
      const item = db.prepare("SELECT * FROM expenses WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    if (path === "/api/expenses" && method === "PATCH") {
      const body = await parseBody(req);
      const id = body.id;
      if (!id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }

      const fields = ["category", "description", "amount", "currency", "date", "vendor", "submittedBy"];
      const updates: string[] = [];
      const setValues: any[] = [];
      fields.forEach(f => {
        if (body[f] !== undefined) {
          updates.push(`${f} = ?`);
          setValues.push(body[f]);
        }
      });

      // Approve action — set status + approver
      if (body.action === "approve") {
        updates.push("status = ?", "approvedBy = ?");
        setValues.push("approved", body.approvedBy || null);
      } else if (body.action === "reject") {
        updates.push("status = ?", "approvedBy = ?");
        setValues.push("rejected", body.approvedBy || null);
      } else if (body.status !== undefined) {
        updates.push("status = ?");
        setValues.push(body.status);
        if (body.approvedBy !== undefined) {
          updates.push("approvedBy = ?");
          setValues.push(body.approvedBy);
        }
      }

      if (updates.length === 0) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "No fields to update" }));
        return;
      }
      setValues.push(id, tid);
      db.prepare(`UPDATE expenses SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
      const item = db.prepare("SELECT * FROM expenses WHERE id = ?").get(id);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    // ── Transactions ──────────────────────────────────────
    if (path === "/api/transactions" && method === "GET") {
      const type = url.searchParams.get("type");
      const account = url.searchParams.get("account");
      let query = "SELECT * FROM transactions WHERE tenantId = ?";
      const params: any[] = [tid];
      if (type) { query += " AND type = ?"; params.push(type); }
      if (account) { query += " AND account = ?"; params.push(account); }
      query += " ORDER BY date DESC, createdAt DESC LIMIT 500";

      const items = db.prepare(query).all(...params);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/transactions" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO transactions (id, tenantId, type, category, description, amount, currency, date, account, reference) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id, tid, body.type, body.category || null, body.description || null, body.amount,
        body.currency || "USD", body.date || new Date().toISOString().slice(0, 10),
        body.account || null, body.reference || null
      );
      const item = db.prepare("SELECT * FROM transactions WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    if (path === "/api/transactions" && method === "PATCH") {
      const body = await parseBody(req);
      const id = body.id;
      if (!id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      const fields = ["type", "category", "description", "amount", "currency", "date", "account", "reference"];
      const updates: string[] = [];
      const setValues: any[] = [];
      fields.forEach(f => {
        if (body[f] !== undefined) {
          updates.push(`${f} = ?`);
          setValues.push(body[f]);
        }
      });
      if (updates.length === 0) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "No fields to update" }));
        return;
      }
      setValues.push(id, tid);
      db.prepare(`UPDATE transactions SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
      const item = db.prepare("SELECT * FROM transactions WHERE id = ?").get(id);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    // ── Overview / Financial dashboard ───────────────────
    if (path === "/api/overview" && method === "GET") {
      const totalRevenue = (db.prepare(
        "SELECT COALESCE(SUM(total), 0) as s FROM invoices WHERE tenantId = ? AND type = 'sales' AND status IN ('paid', 'partial')"
      ).get(tid) as any).s;
      const totalExpenses = (db.prepare(
        "SELECT COALESCE(SUM(amount), 0) as s FROM expenses WHERE tenantId = ? AND status = 'approved'"
      ).get(tid) as any).s;
      const netIncome = Number(totalRevenue) - Number(totalExpenses);

      const outstandingInvoices = (db.prepare(
        "SELECT COUNT(*) as c, COALESCE(SUM(total - paidAmount), 0) as s FROM invoices WHERE tenantId = ? AND type = 'sales' AND status IN ('sent', 'overdue', 'partial')"
      ).get(tid) as any);

      // Monthly trend (last 6 months)
      const monthlyTrend = db.prepare(`
        SELECT
          strftime('%Y-%m', date) as month,
          SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
          SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
        FROM transactions
        WHERE tenantId = ? AND date >= date('now', '-6 months')
        GROUP BY month
        ORDER BY month ASC
      `).all(tid);

      // Expense by category
      const expenseByCategory = db.prepare(`
        SELECT category, COALESCE(SUM(amount), 0) as total, COUNT(*) as count
        FROM expenses
        WHERE tenantId = ? AND status = 'approved'
        GROUP BY category
        ORDER BY total DESC
      `).all(tid);

      // Accounts summary (from transactions)
      const accounts = db.prepare(`
        SELECT
          account,
          SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
          SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense,
          SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END) as balance
        FROM transactions
        WHERE tenantId = ?
        GROUP BY account
        ORDER BY account ASC
      `).all(tid);

      // Invoice status breakdown
      const invoicesByStatus = db.prepare(`
        SELECT status, COUNT(*) as count, COALESCE(SUM(total), 0) as total
        FROM invoices
        WHERE tenantId = ?
        GROUP BY status
      `).all(tid);

      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({
        totalRevenue: Number(totalRevenue),
        totalExpenses: Number(totalExpenses),
        netIncome: Math.round(netIncome * 100) / 100,
        outstandingInvoices: {
          count: outstandingInvoices.c,
          amount: Number(outstandingInvoices.s),
        },
        monthlyTrend,
        expenseByCategory,
        accounts,
        invoicesByStatus,
      }));
      return;
    }

    // 404
    res.writeHead(404, { "Content-Type": "application/json", ...corsHeaders() });
    res.end(JSON.stringify({ error: "Not found", path }));
  } catch (err: any) {
    console.error("[finance-service] Error:", err);
    res.writeHead(500, { "Content-Type": "application/json", ...corsHeaders() });
    res.end(JSON.stringify({ error: err.message }));
  }
});

server.listen(PORT, () => {
  console.log(`[finance-service] OryxOS Finance microservice running on port ${PORT}`);
  console.log(`[finance-service] Database: ${DB_PATH}`);
});

// Graceful shutdown
process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
