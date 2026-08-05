/**
 * OryxOS Expense Management Microservice — Port 3019
 * Independent database for expense management (expenses, budgets, recurring, approvals, attachments, categories)
 *
 * Architecture: Each module microservice has its own SQLite database (expenses.db)
 * The Next.js frontend calls this via: fetch('/api/expenses/...?XTransformPort=3019')
 *
 * Polyglot Contract:
 *   GET    /health
 *   GET    /api/expenses?status=&category=&submittedBy=&from=&to=
 *   POST   /api/expenses
 *   GET    /api/expenses/:id
 *   PUT    /api/expenses/:id
 *   DELETE /api/expenses/:id
 *   GET    /api/budgets?period=
 *   POST   /api/budgets
 *   GET    /api/budgets/:id
 *   PUT    /api/budgets/:id
 *   DELETE /api/budgets/:id
 *   GET    /api/recurring
 *   POST   /api/recurring
 *   GET    /api/recurring/:id
 *   PUT    /api/recurring/:id
 *   DELETE /api/recurring/:id
 *   GET    /api/approvals?status=&approverId=
 *   POST   /api/approvals
 *   GET    /api/approvals/:id
 *   PUT    /api/approvals/:id
 *   DELETE /api/approvals/:id
 *   GET    /api/attachments?expenseId=
 *   POST   /api/attachments
 *   GET    /api/attachments/:id
 *   DELETE /api/attachments/:id
 *   GET    /api/categories
 *   POST   /api/categories
 *   GET    /api/dashboard
 *
 * Tenant isolation: all tables include `tenantId`; resolved from `x-tenant-id` header.
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3019;
const DB_PATH = "expenses.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS expense_categories (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#D83B01',
    type TEXT DEFAULT 'operating',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    expenseNo TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    categoryId TEXT,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    date TEXT,
    vendor TEXT,
    submittedBy TEXT,
    department TEXT,
    status TEXT DEFAULT 'pending',
    paymentMethod TEXT,
    paidAt TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (categoryId) REFERENCES expense_categories(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS expense_budgets (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    categoryId TEXT,
    department TEXT,
    period TEXT NOT NULL,
    amount REAL NOT NULL,
    spent REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (categoryId) REFERENCES expense_categories(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS expense_recurring (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    categoryId TEXT,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    frequency TEXT DEFAULT 'monthly',
    nextDate TEXT,
    endDate TEXT,
    vendor TEXT,
    status TEXT DEFAULT 'active',
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (categoryId) REFERENCES expense_categories(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS expense_approvals (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    expenseId TEXT NOT NULL,
    approverId TEXT,
    approverName TEXT,
    status TEXT DEFAULT 'pending',
    comment TEXT,
    approvedAt TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (expenseId) REFERENCES expenses(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS expense_attachments (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    expenseId TEXT NOT NULL,
    filename TEXT NOT NULL,
    url TEXT,
    mimeType TEXT,
    size INTEGER DEFAULT 0,
    uploadedBy TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (expenseId) REFERENCES expenses(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_expenses_tenant ON expenses(tenantId);
  CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status);
  CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(categoryId);
  CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
  CREATE INDEX IF NOT EXISTS idx_budgets_tenant ON expense_budgets(tenantId);
  CREATE INDEX IF NOT EXISTS idx_recurring_tenant ON expense_recurring(tenantId);
  CREATE INDEX IF NOT EXISTS idx_approvals_expense ON expense_approvals(expenseId);
  CREATE INDEX IF NOT EXISTS idx_attachments_expense ON expense_attachments(expenseId);
  CREATE INDEX IF NOT EXISTS idx_categories_tenant ON expense_categories(tenantId);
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
  return "exp_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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

// Recalculate budget spent after each expense create/update/delete
function recalcBudgetSpent(tid: string, budgetId: string) {
  const budget = db.prepare("SELECT * FROM expense_budgets WHERE id = ? AND tenantId = ?").get(budgetId, tid) as any;
  if (!budget) return;
  let spent = 0;
  if (budget.categoryId && budget.department) {
    spent = (db.prepare("SELECT COALESCE(SUM(amount), 0) as v FROM expenses WHERE tenantId = ? AND categoryId = ? AND status = 'approved'").get(tid, budget.categoryId) as any).v || 0;
  } else if (budget.categoryId) {
    spent = (db.prepare("SELECT COALESCE(SUM(amount), 0) as v FROM expenses WHERE tenantId = ? AND categoryId = ? AND status = 'approved'").get(tid, budget.categoryId) as any).v || 0;
  } else if (budget.department) {
    spent = (db.prepare("SELECT COALESCE(SUM(amount), 0) as v FROM expenses WHERE tenantId = ? AND department = ? AND status = 'approved'").get(tid, budget.department) as any).v || 0;
  } else {
    spent = (db.prepare("SELECT COALESCE(SUM(amount), 0) as v FROM expenses WHERE tenantId = ? AND status = 'approved'").get(tid) as any).v || 0;
  }
  db.prepare("UPDATE expense_budgets SET spent = ?, updatedAt = datetime('now') WHERE id = ?").run(spent, budgetId);
}

// ═══════════════════════════════════════════════════════════════
// Seed data
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM expenses").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";

  const categories = [
    { name: "Travel & Accommodation", desc: "Business travel, hotels, flights", color: "#D83B01", type: "operating" },
    { name: "Software & SaaS", desc: "Software subscriptions, licenses", color: "#0078D4", type: "operating" },
    { name: "Office Supplies", desc: "Stationery, kitchen, office", color: "#107C10", type: "operating" },
    { name: "Marketing & Advertising", desc: "Ads, content, events", color: "#5C2D91", type: "operating" },
    { name: "Meals & Entertainment", desc: "Team meals, client entertainment", color: "#C239B3", type: "operating" },
    { name: "Equipment & Hardware", desc: "Laptops, peripherals, tools", color: "#6264A7", type: "capital" },
    { name: "Professional Services", desc: "Legal, accounting, consulting", color: "#0099BC", type: "operating" },
    { name: "Training & Development", desc: "Conferences, courses", color: "#498205", type: "operating" },
  ];
  const catInsert = db.prepare("INSERT INTO expense_categories (id, tenantId, name, description, color, type) VALUES (?, ?, ?, ?, ?, ?)");
  const catIds: string[] = [];
  categories.forEach(c => { const id = getId(); catIds.push(id); catInsert.run(id, tid, c.name, c.desc, c.color, c.type); });

  const expenses = [
    { no: "EXP-2025-0001", title: "Client on-site visit — Dubai", desc: "2-day client workshop", cat: catIds[0], amt: 1850, date: daysAgo(120), vendor: "Qatar Airways", sub: "Omar Khalid", dept: "Sales", status: "approved", method: "card", paid: daysAgo(115) },
    { no: "EXP-2025-0002", title: "JetBrains All Products Pack", desc: "Annual team licenses", cat: catIds[1], amt: 2400, date: daysAgo(140), vendor: "JetBrains", sub: "Bilal Nasser", dept: "Engineering", status: "approved", method: "bank-transfer", paid: daysAgo(138) },
    { no: "EXP-2025-0003", title: "Office supplies — Q1", desc: "Stationery and toner", cat: catIds[2], amt: 420, date: daysAgo(110), vendor: "Office World", sub: "Fatima Zahra", dept: "Operations", status: "approved", method: "card", paid: daysAgo(108) },
    { no: "EXP-2025-0004", title: "LinkedIn Ads — Lead Gen", desc: "Q1 lead generation campaign", cat: catIds[3], amt: 2400, date: daysAgo(95), vendor: "LinkedIn", sub: "Omar Khalid", dept: "Sales", status: "pending", method: null, paid: null },
    { no: "EXP-2025-0005", title: "Sentry + Datadog monitoring", desc: "Engineering observability", cat: catIds[1], amt: 890, date: daysAgo(88), vendor: "Sentry", sub: "Bilal Nasser", dept: "Engineering", status: "approved", method: "card", paid: daysAgo(85) },
    { no: "EXP-2025-0006", title: "Web Summit — Conference Passes", desc: "3× passes for sales team", cat: catIds[7], amt: 2700, date: daysAgo(60), vendor: "Web Summit", sub: "Omar Khalid", dept: "Sales", status: "pending", method: null, paid: null },
    { no: "EXP-2025-0007", title: "Team lunch — Engineering", desc: "Quarterly team lunch", cat: catIds[4], amt: 380, date: daysAgo(55), vendor: "Local Restaurant", sub: "Fatima Zahra", dept: "Operations", status: "approved", method: "card", paid: daysAgo(53) },
    { no: "EXP-2025-0008", title: "Mechanical keyboards (×6)", desc: "Engineering team upgrade", cat: catIds[5], amt: 720, date: daysAgo(50), vendor: "Keychron", sub: "Bilal Nasser", dept: "Engineering", status: "rejected", method: null, paid: null },
    { no: "EXP-2025-0009", title: "Figma organization plan", desc: "Annual Figma org", cat: catIds[1], amt: 540, date: daysAgo(45), vendor: "Figma", sub: "Layla Noor", dept: "Engineering", status: "approved", method: "card", paid: daysAgo(43) },
    { no: "EXP-2025-0010", title: "Legal retainer — March", desc: "Monthly retainer", cat: catIds[6], amt: 3000, date: daysAgo(40), vendor: "Al Rashid Legal", sub: "Maryam Saleh", dept: "Finance", status: "approved", method: "bank-transfer", paid: daysAgo(38) },
    { no: "EXP-2025-0011", title: "Content production — Blog", desc: "Freelance writers + video", cat: catIds[3], amt: 1500, date: daysAgo(30), vendor: "PixelPrint", sub: "Omar Khalid", dept: "Sales", status: "pending", method: null, paid: null },
    { no: "EXP-2025-0012", title: "Annual cybersecurity training", desc: "Security awareness for all staff", cat: catIds[7], amt: 1200, date: daysAgo(22), vendor: "SecureNet", sub: "Bilal Nasser", dept: "Engineering", status: "approved", method: "card", paid: daysAgo(20) },
    { no: "EXP-2025-0013", title: "Team dinner — Sales kickoff", desc: "Sales kickoff dinner", cat: catIds[4], amt: 920, date: daysAgo(15), vendor: "Steakhouse", sub: "Khalid Ibrahim", dept: "Sales", status: "approved", method: "card", paid: daysAgo(13) },
    { no: "EXP-2025-0014", title: "AWS Reserved Instance top-up", desc: "Additional RI capacity", cat: catIds[1], amt: 4200, date: daysAgo(8), vendor: "CloudPro", sub: "Bilal Nasser", dept: "Engineering", status: "pending", method: null, paid: null },
    { no: "EXP-2025-0015", title: "Office chairs (×4)", desc: "Replacement chairs", cat: catIds[5], amt: 2800, date: daysAgo(3), vendor: "Furniture Haus", sub: "Fatima Zahra", dept: "Operations", status: "pending", method: null, paid: null },
  ];
  const expInsert = db.prepare(`INSERT INTO expenses (id, tenantId, expenseNo, title, description, categoryId, amount, currency, date, vendor, submittedBy, department, status, paymentMethod, paidAt, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const expIds: string[] = [];
  expenses.forEach(e => { const id = getId(); expIds.push(id); expInsert.run(id, tid, e.no, e.title, e.desc, e.cat, e.amt, "USD", e.date, e.vendor, e.sub, e.dept, e.status, e.method, e.paid, null); });

  // Budgets — 5
  const budgets = [
    { cat: catIds[1], dept: "Engineering", period: "2025-Q1", amount: 12000, notes: "Q1 software budget" },
    { cat: catIds[3], dept: "Sales", period: "2025-Q1", amount: 8000, notes: "Q1 marketing budget" },
    { cat: catIds[0], dept: "Sales", period: "2025-Q1", amount: 5000, notes: "Q1 travel budget" },
    { cat: catIds[4], dept: "Operations", period: "2025-Q1", amount: 2000, notes: "Q1 meals budget" },
    { cat: catIds[5], dept: "Operations", period: "2025-Q1", amount: 6000, notes: "Q1 equipment budget" },
  ];
  const budInsert = db.prepare(`INSERT INTO expense_budgets (id, tenantId, categoryId, department, period, amount, spent, currency, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  budgets.forEach(b => budInsert.run(getId(), tid, b.cat, b.dept, b.period, b.amount, 0, "USD", b.notes));

  // Recurring — 4
  const recurring = [
    { title: "AWS Cloud Infrastructure", desc: "Monthly AWS bill", cat: catIds[1], amt: 3800, freq: "monthly", next: daysAgo(2), end: null, vendor: "CloudPro", status: "active" },
    { title: "Figma Organization", desc: "Annual Figma plan", cat: catIds[1], amt: 540, freq: "yearly", next: daysAgo(380), end: null, vendor: "Figma", status: "active" },
    { title: "Legal Retainer", desc: "Monthly retainer", cat: catIds[6], amt: 3000, freq: "monthly", next: daysAgo(5), end: null, vendor: "Al Rashid Legal", status: "active" },
    { title: "Office Cleaning", desc: "Weekly cleaning service", cat: catIds[2], amt: 480, freq: "monthly", next: daysAgo(1), end: null, vendor: "CleanCo", status: "paused" },
  ];
  const recInsert = db.prepare(`INSERT INTO expense_recurring (id, tenantId, title, description, categoryId, amount, currency, frequency, nextDate, endDate, vendor, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  recurring.forEach(r => recInsert.run(getId(), tid, r.title, r.desc, r.cat, r.amt, "USD", r.freq, r.next, r.end, r.vendor, r.status));

  // Approvals — 6 (covering pending/rejected expenses)
  const approvals = [
    { exp: 3, approverId: "EMP-002", approverName: "Ahmed Hassan", status: "pending", comment: null, approved: null },
    { exp: 5, approverId: "EMP-002", approverName: "Ahmed Hassan", status: "pending", comment: null, approved: null },
    { exp: 7, approverId: "EMP-002", approverName: "Ahmed Hassan", status: "pending", comment: null, approved: null },
    { exp: 10, approverId: "EMP-002", approverName: "Ahmed Hassan", status: "pending", comment: null, approved: null },
    { exp: 13, approverId: "EMP-002", approverName: "Ahmed Hassan", status: "pending", comment: null, approved: null },
    { exp: 14, approverId: "EMP-002", approverName: "Ahmed Hassan", status: "pending", comment: null, approved: null },
  ];
  const apprInsert = db.prepare(`INSERT INTO expense_approvals (id, tenantId, expenseId, approverId, approverName, status, comment, approvedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  approvals.forEach(a => apprInsert.run(getId(), tid, expIds[a.exp], a.approverId, a.approverName, a.status, a.comment, a.approved));

  // Attachments — 8
  const attachments = [
    { exp: 0, filename: "qatar-airways-dxb-boarding.pdf", url: "/uploads/exp-2025-0001-boarding.pdf", mime: "application/pdf", size: 184320, by: "Omar Khalid" },
    { exp: 1, filename: "jetbrains-invoice-2025.pdf", url: "/uploads/exp-2025-0002-invoice.pdf", mime: "application/pdf", size: 92160, by: "Bilal Nasser" },
    { exp: 2, filename: "office-supplies-receipt.jpg", url: "/uploads/exp-2025-0003-receipt.jpg", mime: "image/jpeg", size: 245760, by: "Fatima Zahra" },
    { exp: 4, filename: "sentry-datadog-invoice.pdf", url: "/uploads/exp-2025-0005-invoice.pdf", mime: "application/pdf", size: 76800, by: "Bilal Nasser" },
    { exp: 6, filename: "team-lunch-receipt.jpg", url: "/uploads/exp-2025-0007-receipt.jpg", mime: "image/jpeg", size: 153600, by: "Fatima Zahra" },
    { exp: 8, filename: "figma-subscription.pdf", url: "/uploads/exp-2025-0009-subscription.pdf", mime: "application/pdf", size: 61440, by: "Layla Noor" },
    { exp: 9, filename: "legal-retainer-march.pdf", url: "/uploads/exp-2025-0010-retainer.pdf", mime: "application/pdf", size: 102400, by: "Maryam Saleh" },
    { exp: 11, filename: "security-training-invoice.pdf", url: "/uploads/exp-2025-0012-training.pdf", mime: "application/pdf", size: 88064, by: "Bilal Nasser" },
  ];
  const attInsert = db.prepare(`INSERT INTO expense_attachments (id, tenantId, expenseId, filename, url, mimeType, size, uploadedBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  attachments.forEach(a => attInsert.run(getId(), tid, expIds[a.exp], a.filename, a.url, a.mime, a.size, a.by));

  // Recalculate budget spent now that expenses exist
  const allBudgets = db.prepare("SELECT id FROM expense_budgets WHERE tenantId = ?").all(tid) as any[];
  allBudgets.forEach(b => recalcBudgetSpent(tid, b.id));

  console.log(`[expense-service] Seeded ${categories.length} categories, ${expenses.length} expenses, ${budgets.length} budgets, ${recurring.length} recurring, ${approvals.length} approvals, ${attachments.length} attachments`);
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
    sendResponse(res, json({ status: "ok", service: "expense", port: PORT, uptime: process.uptime() }));
    return;
  }

  try {
    // ── Expenses ───────────────────────────────────────────
    if (path === "/api/expenses" && method === "GET") {
      const status = url.searchParams.get("status");
      const category = url.searchParams.get("category");
      const submittedBy = url.searchParams.get("submittedBy");
      const department = url.searchParams.get("department");
      const from = url.searchParams.get("from");
      const to = url.searchParams.get("to");
      let query = "SELECT e.*, c.name as categoryName, c.color as categoryColor FROM expenses e LEFT JOIN expense_categories c ON e.categoryId = c.id WHERE e.tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND e.status = ?"; params.push(status); }
      if (category) { query += " AND e.categoryId = ?"; params.push(category); }
      if (submittedBy) { query += " AND e.submittedBy LIKE ?"; params.push(`%${submittedBy}%`); }
      if (department) { query += " AND e.department = ?"; params.push(department); }
      if (from) { query += " AND e.date >= ?"; params.push(from); }
      if (to) { query += " AND e.date <= ?"; params.push(to); }
      query += " ORDER BY e.date DESC, e.createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/expenses" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const expNo = body.expenseNo || `EXP-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
      db.prepare(`INSERT INTO expenses (id, tenantId, expenseNo, title, description, categoryId, amount, currency, date, vendor, submittedBy, department, status, paymentMethod, paidAt, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, expNo, body.title, body.description || null, body.categoryId || null, Number(body.amount) || 0, body.currency || "USD", body.date || new Date().toISOString().slice(0, 10), body.vendor || null, body.submittedBy || null, body.department || null, body.status || "pending", body.paymentMethod || null, body.paidAt || null, body.notes || null);
      const item = db.prepare("SELECT * FROM expenses WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const expMatch = path.match(/^\/api\/expenses\/([^\/]+)$/);
    if (expMatch) {
      const id = expMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT e.*, c.name as categoryName, c.color as categoryColor FROM expenses e LEFT JOIN expense_categories c ON e.categoryId = c.id WHERE e.id = ? AND e.tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        const approvals = db.prepare("SELECT * FROM expense_approvals WHERE expenseId = ? ORDER BY createdAt DESC").all(id);
        const attachments = db.prepare("SELECT * FROM expense_attachments WHERE expenseId = ? ORDER BY createdAt DESC").all(id);
        sendResponse(res, json({ item: { ...(item as any), approvals, attachments } }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["expenseNo", "title", "description", "categoryId", "amount", "currency", "date", "vendor", "submittedBy", "department", "status", "paymentMethod", "paidAt", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE expenses SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM expenses WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM expenses WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Budgets ────────────────────────────────────────────
    if (path === "/api/budgets" && method === "GET") {
      const period = url.searchParams.get("period");
      let query = "SELECT b.*, c.name as categoryName, c.color as categoryColor FROM expense_budgets b LEFT JOIN expense_categories c ON b.categoryId = c.id WHERE b.tenantId = ?";
      const params: any[] = [tid];
      if (period) { query += " AND b.period = ?"; params.push(period); }
      query += " ORDER BY b.period DESC, b.department";
      const items = db.prepare(query).all(...params) as any[];
      const enriched = items.map(b => ({ ...b, remaining: Math.max(0, b.amount - b.spent), utilization: b.amount > 0 ? Math.round((b.spent / b.amount) * 100) : 0 }));
      sendResponse(res, json({ items: enriched }));
      return;
    }
    if (path === "/api/budgets" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(`INSERT INTO expense_budgets (id, tenantId, categoryId, department, period, amount, spent, currency, notes) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`)
        .run(id, tid, body.categoryId || null, body.department || null, body.period, Number(body.amount) || 0, body.currency || "USD", body.notes || null);
      recalcBudgetSpent(tid, id);
      const item = db.prepare("SELECT * FROM expense_budgets WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const budMatch = path.match(/^\/api\/budgets\/([^\/]+)$/);
    if (budMatch) {
      const id = budMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM expense_budgets WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["categoryId", "department", "period", "amount", "currency", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE expense_budgets SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        recalcBudgetSpent(tid, id);
        const item = db.prepare("SELECT * FROM expense_budgets WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM expense_budgets WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Recurring ──────────────────────────────────────────
    if (path === "/api/recurring" && method === "GET") {
      const items = db.prepare("SELECT r.*, c.name as categoryName, c.color as categoryColor FROM expense_recurring r LEFT JOIN expense_categories c ON r.categoryId = c.id WHERE r.tenantId = ? ORDER BY r.nextDate DESC").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/recurring" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(`INSERT INTO expense_recurring (id, tenantId, title, description, categoryId, amount, currency, frequency, nextDate, endDate, vendor, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.title, body.description || null, body.categoryId || null, Number(body.amount) || 0, body.currency || "USD", body.frequency || "monthly", body.nextDate || null, body.endDate || null, body.vendor || null, body.status || "active");
      const item = db.prepare("SELECT * FROM expense_recurring WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const recMatch = path.match(/^\/api\/recurring\/([^\/]+)$/);
    if (recMatch) {
      const id = recMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM expense_recurring WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["title", "description", "categoryId", "amount", "currency", "frequency", "nextDate", "endDate", "vendor", "status"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE expense_recurring SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM expense_recurring WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM expense_recurring WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Approvals ──────────────────────────────────────────
    if (path === "/api/approvals" && method === "GET") {
      const status = url.searchParams.get("status");
      const approverId = url.searchParams.get("approverId");
      let query = "SELECT a.*, e.expenseNo, e.title as expenseTitle, e.amount, e.submittedBy FROM expense_approvals a LEFT JOIN expenses e ON a.expenseId = e.id WHERE a.tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND a.status = ?"; params.push(status); }
      if (approverId) { query += " AND a.approverId = ?"; params.push(approverId); }
      query += " ORDER BY a.createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/approvals" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(`INSERT INTO expense_approvals (id, tenantId, expenseId, approverId, approverName, status, comment, approvedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.expenseId, body.approverId || null, body.approverName || null, body.status || "pending", body.comment || null, body.approvedAt || null);
      // If approved/rejected, update the parent expense status
      if (body.status === "approved" || body.status === "rejected") {
        db.prepare("UPDATE expenses SET status = ?, updatedAt = datetime('now') WHERE id = ? AND tenantId = ?").run(body.status, body.expenseId, tid);
        if (body.status === "approved") {
          const bud = db.prepare("SELECT b.id FROM expense_budgets b JOIN expenses e ON e.categoryId = b.categoryId WHERE e.id = ?").all(body.expenseId) as any[];
          bud.forEach(b => recalcBudgetSpent(tid, b.id));
        }
      }
      const item = db.prepare("SELECT * FROM expense_approvals WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const apprMatch = path.match(/^\/api\/approvals\/([^\/]+)$/);
    if (apprMatch) {
      const id = apprMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM expense_approvals WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["expenseId", "approverId", "approverName", "status", "comment", "approvedAt"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE expense_approvals SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM expense_approvals WHERE id = ?").get(id) as any;
        if (item && (body.status === "approved" || body.status === "rejected")) {
          db.prepare("UPDATE expenses SET status = ?, updatedAt = datetime('now') WHERE id = ? AND tenantId = ?").run(body.status, item.expenseId, tid);
          if (body.status === "approved") {
            const bud = db.prepare("SELECT b.id FROM expense_budgets b JOIN expenses e ON e.categoryId = b.categoryId WHERE e.id = ?").all(item.expenseId) as any[];
            bud.forEach(b => recalcBudgetSpent(tid, b.id));
          }
        }
        const updated = db.prepare("SELECT * FROM expense_approvals WHERE id = ?").get(id);
        sendResponse(res, json({ item: updated }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM expense_approvals WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Attachments ────────────────────────────────────────
    if (path === "/api/attachments" && method === "GET") {
      const expenseId = url.searchParams.get("expenseId");
      let query = "SELECT a.*, e.expenseNo, e.title as expenseTitle FROM expense_attachments a LEFT JOIN expenses e ON a.expenseId = e.id WHERE a.tenantId = ?";
      const params: any[] = [tid];
      if (expenseId) { query += " AND a.expenseId = ?"; params.push(expenseId); }
      query += " ORDER BY a.createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/attachments" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(`INSERT INTO expense_attachments (id, tenantId, expenseId, filename, url, mimeType, size, uploadedBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.expenseId, body.filename, body.url || null, body.mimeType || null, Number(body.size) || 0, body.uploadedBy || null);
      const item = db.prepare("SELECT * FROM expense_attachments WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const attMatch = path.match(/^\/api\/attachments\/([^\/]+)$/);
    if (attMatch) {
      const id = attMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM expense_attachments WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM expense_attachments WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Categories ─────────────────────────────────────────
    if (path === "/api/categories" && method === "GET") {
      const items = db.prepare("SELECT c.*, (SELECT COUNT(*) FROM expenses e WHERE e.categoryId = c.id) as expenseCount, (SELECT COALESCE(SUM(amount), 0) FROM expenses e WHERE e.categoryId = c.id AND e.status = 'approved') as totalSpent FROM expense_categories c WHERE c.tenantId = ? ORDER BY c.name").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/categories" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare("INSERT INTO expense_categories (id, tenantId, name, description, color, type) VALUES (?, ?, ?, ?, ?, ?)").run(id, tid, body.name, body.description || null, body.color || "#D83B01", body.type || "operating");
      const item = db.prepare("SELECT * FROM expense_categories WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }

    // ── Dashboard ──────────────────────────────────────────
    if (path === "/api/dashboard" && method === "GET") {
      const totalExpenses = (db.prepare("SELECT COUNT(*) as c FROM expenses WHERE tenantId = ?").get(tid) as any).c;
      const pendingExpenses = (db.prepare("SELECT COUNT(*) as c FROM expenses WHERE tenantId = ? AND status = 'pending'").get(tid) as any).c;
      const approvedExpenses = (db.prepare("SELECT COUNT(*) as c FROM expenses WHERE tenantId = ? AND status = 'approved'").get(tid) as any).c;
      const rejectedExpenses = (db.prepare("SELECT COUNT(*) as c FROM expenses WHERE tenantId = ? AND status = 'rejected'").get(tid) as any).c;
      const totalSpent = (db.prepare("SELECT COALESCE(SUM(amount), 0) as v FROM expenses WHERE tenantId = ? AND status = 'approved'").get(tid) as any).v || 0;
      const monthSpent = (db.prepare("SELECT COALESCE(SUM(amount), 0) as v FROM expenses WHERE tenantId = ? AND status = 'approved' AND date >= date('now','start of month')").get(tid) as any).v || 0;
      const totalBudget = (db.prepare("SELECT COALESCE(SUM(amount), 0) as v FROM expense_budgets WHERE tenantId = ?").get(tid) as any).v || 0;
      const totalBudgetSpent = (db.prepare("SELECT COALESCE(SUM(spent), 0) as v FROM expense_budgets WHERE tenantId = ?").get(tid) as any).v || 0;
      const recurringMonthly = (db.prepare("SELECT COALESCE(SUM(amount), 0) as v FROM expense_recurring WHERE tenantId = ? AND status = 'active' AND frequency = 'monthly'").get(tid) as any).v || 0;
      const byStatus = db.prepare("SELECT status, COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM expenses WHERE tenantId = ? GROUP BY status").all(tid);
      const byCategory = db.prepare("SELECT c.name, c.color, COUNT(e.id) as expenseCount, COALESCE(SUM(e.amount), 0) as total FROM expense_categories c LEFT JOIN expenses e ON e.categoryId = c.id AND e.tenantId = ? AND e.status = 'approved' WHERE c.tenantId = ? GROUP BY c.id ORDER BY total DESC").all(tid, tid);
      const byDepartment = db.prepare("SELECT department, COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM expenses WHERE tenantId = ? AND status = 'approved' AND department IS NOT NULL GROUP BY department ORDER BY total DESC").all(tid);
      const recentExpenses = db.prepare("SELECT e.*, c.name as categoryName, c.color as categoryColor FROM expenses e LEFT JOIN expense_categories c ON e.categoryId = c.id WHERE e.tenantId = ? ORDER BY e.createdAt DESC LIMIT 10").all(tid);
      sendResponse(res, json({
        totalExpenses, pendingExpenses, approvedExpenses, rejectedExpenses,
        totalSpent, monthSpent,
        totalBudget, totalBudgetSpent, budgetUtilization: totalBudget > 0 ? Math.round((totalBudgetSpent / totalBudget) * 100) : 0,
        recurringMonthly,
        byStatus, byCategory, byDepartment, recentExpenses,
      }));
      return;
    }

    sendResponse(res, json({ error: "Not found", path }, 404));
  } catch (err: any) {
    console.error("[expense-service] Error:", err);
    sendResponse(res, json({ error: err.message }, 500));
  }
});

server.listen(PORT, () => {
  console.log(`[expense-service] OryxOS Expense Management microservice running on port ${PORT}`);
  console.log(`[expense-service] Database: ${DB_PATH}`);
});

process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
