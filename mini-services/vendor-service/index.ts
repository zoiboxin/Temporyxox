/**
 * OryxOS Vendor Management Microservice — Port 3018
 * Independent database for vendor management (vendors, contacts, contracts, compliance, payments, performance, categories)
 *
 * Architecture: Each module microservice has its own SQLite database (vendors.db)
 * The Next.js frontend calls this via: fetch('/api/vendors/...?XTransformPort=3018')
 *
 * Polyglot Contract:
 *   GET    /health
 *   GET    /api/vendors?q=&status=&categoryId=
 *   POST   /api/vendors
 *   GET    /api/vendors/:id
 *   PUT    /api/vendors/:id
 *   DELETE /api/vendors/:id
 *   GET    /api/contacts?vendorId=
 *   POST   /api/contacts
 *   GET    /api/contacts/:id
 *   PUT    /api/contacts/:id
 *   DELETE /api/contacts/:id
 *   GET    /api/contracts?vendorId=&status=
 *   POST   /api/contracts
 *   GET    /api/contracts/:id
 *   PUT    /api/contracts/:id
 *   DELETE /api/contracts/:id
 *   GET    /api/compliance?vendorId=&status=
 *   POST   /api/compliance
 *   GET    /api/compliance/:id
 *   PUT    /api/compliance/:id
 *   DELETE /api/compliance/:id
 *   GET    /api/payments?vendorId=&status=
 *   POST   /api/payments
 *   GET    /api/payments/:id
 *   PUT    /api/payments/:id
 *   DELETE /api/payments/:id
 *   GET    /api/performance?vendorId=
 *   POST   /api/performance
 *   GET    /api/performance/:id          (note: no [id] route file requested)
 *   PUT    /api/performance/:id
 *   DELETE /api/performance/:id
 *   GET    /api/categories
 *   POST   /api/categories
 *   GET    /api/dashboard
 *
 * Tenant isolation: all tables include `tenantId`; resolved from `x-tenant-id` header.
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3018;
const DB_PATH = "vendors.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS vendor_categories (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#5C2D91',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS vendors (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    code TEXT,
    name TEXT NOT NULL,
    legalName TEXT,
    categoryId TEXT,
    type TEXT DEFAULT 'supplier',
    email TEXT,
    phone TEXT,
    website TEXT,
    address TEXT,
    taxId TEXT,
    paymentTerms TEXT DEFAULT 'net-30',
    bankAccount TEXT,
    rating INTEGER DEFAULT 3,
    status TEXT DEFAULT 'active',
    onboardedAt TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (categoryId) REFERENCES vendor_categories(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS vendor_contacts (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    vendorId TEXT NOT NULL,
    name TEXT NOT NULL,
    title TEXT,
    email TEXT,
    phone TEXT,
    isPrimary INTEGER DEFAULT 0,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (vendorId) REFERENCES vendors(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS vendor_contracts (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    vendorId TEXT NOT NULL,
    contractNo TEXT NOT NULL,
    title TEXT NOT NULL,
    type TEXT DEFAULT 'service',
    startDate TEXT,
    endDate TEXT,
    value REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    status TEXT DEFAULT 'active',
    terms TEXT,
    autoRenew INTEGER DEFAULT 0,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (vendorId) REFERENCES vendors(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS vendor_compliance (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    vendorId TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'certificate',
    issuedDate TEXT,
    expiryDate TEXT,
    status TEXT DEFAULT 'valid',
    issuer TEXT,
    documentUrl TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (vendorId) REFERENCES vendors(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS vendor_payments (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    vendorId TEXT NOT NULL,
    invoiceNo TEXT,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    dueDate TEXT,
    paidDate TEXT,
    method TEXT DEFAULT 'bank-transfer',
    status TEXT DEFAULT 'pending',
    reference TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (vendorId) REFERENCES vendors(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS vendor_performance (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    vendorId TEXT NOT NULL,
    period TEXT NOT NULL,
    onTimeDelivery INTEGER DEFAULT 0,
    qualityScore INTEGER DEFAULT 0,
    responsiveness INTEGER DEFAULT 0,
    costCompetitiveness INTEGER DEFAULT 0,
    overallRating INTEGER DEFAULT 0,
    comments TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (vendorId) REFERENCES vendors(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_vendors_tenant ON vendors(tenantId);
  CREATE INDEX IF NOT EXISTS idx_vendors_category ON vendors(categoryId);
  CREATE INDEX IF NOT EXISTS idx_vendors_status ON vendors(status);
  CREATE INDEX IF NOT EXISTS idx_contacts_vendor ON vendor_contacts(vendorId);
  CREATE INDEX IF NOT EXISTS idx_contracts_vendor ON vendor_contracts(vendorId);
  CREATE INDEX IF NOT EXISTS idx_compliance_vendor ON vendor_compliance(vendorId);
  CREATE INDEX IF NOT EXISTS idx_payments_vendor ON vendor_payments(vendorId);
  CREATE INDEX IF NOT EXISTS idx_performance_vendor ON vendor_performance(vendorId);
  CREATE INDEX IF NOT EXISTS idx_categories_tenant ON vendor_categories(tenantId);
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
  return "vnd_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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
function daysAhead(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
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

// ═══════════════════════════════════════════════════════════════
// Seed data
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM vendors").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";

  const categories = [
    { name: "IT & Software", desc: "Software vendors, cloud providers", color: "#0078D4" },
    { name: "Office Supplies", desc: "Stationery and office goods", color: "#107C10" },
    { name: "Logistics", desc: "Shipping and freight", color: "#D83B01" },
    { name: "Professional Services", desc: "Legal, accounting, consulting", color: "#5C2D91" },
    { name: "Manufacturing", desc: "Raw materials and components", color: "#6264A7" },
  ];
  const catInsert = db.prepare("INSERT INTO vendor_categories (id, tenantId, name, description, color) VALUES (?, ?, ?, ?, ?)");
  const catIds: string[] = [];
  categories.forEach(c => { const id = getId(); catIds.push(id); catInsert.run(id, tid, c.name, c.desc, c.color); });

  const vendors = [
    { code: "VND-001", name: "TechSource LLC", legal: "TechSource LLC", cat: catIds[0], type: "supplier", email: "vendors@techsource.com", phone: "+974 4498 2200", web: "techsource.com", addr: "Salwa Rd, Doha, Qatar", tax: "QA-1002345", terms: "net-30", rating: 5, status: "active", on: daysAgo(500) },
    { code: "VND-002", name: "CloudPro Systems", legal: "CloudPro Systems FZ-LLC", cat: catIds[0], type: "supplier", email: "partners@cloudpro.io", phone: "+971 4 553 2240", web: "cloudpro.io", addr: "DIFC, Dubai, UAE", tax: "AE-3001188", terms: "net-30", rating: 5, status: "active", on: daysAgo(420) },
    { code: "VND-003", name: "Office World Qatar", legal: "Office World Trading WLL", cat: catIds[1], type: "supplier", email: "b2b@officeworld.qa", phone: "+974 4432 1190", web: "officeworld.qa", addr: "C-Ring Rd, Doha, Qatar", tax: "QA-1005612", terms: "net-15", rating: 4, status: "active", on: daysAgo(380) },
    { code: "VND-004", name: "Gulf Logistics Co.", legal: "Gulf Logistics Company", cat: catIds[2], type: "supplier", email: "ops@gulflogistics.com", phone: "+966 11 472 9900", web: "gulflogistics.com", addr: "Olaya St, Riyadh, KSA", tax: "KSA-2299184", terms: "net-45", rating: 4, status: "active", on: daysAgo(310) },
    { code: "VND-005", name: "Al Rashid Legal", legal: "Al Rashid Legal Consultancy", cat: catIds[3], type: "service", email: "info@alrashid-legal.com", phone: "+974 4408 1100", web: "alrashid-legal.com", addr: "West Bay, Doha, Qatar", tax: "QA-1008901", terms: "net-30", rating: 5, status: "active", on: daysAgo(700) },
    { code: "VND-006", name: "Furniture Haus ME", legal: "Furniture Haus Middle East FZE", cat: catIds[1], type: "supplier", email: "trade@furniturehaus.ae", phone: "+971 4 8877 2200", web: "furniturehaus.ae", addr: "Jebel Ali Free Zone, Dubai, UAE", tax: "AE-3004577", terms: "net-60", rating: 4, status: "active", on: daysAgo(220) },
    { code: "VND-007", name: "AutoPro Fleet", legal: "AutoPro Fleet Services WLL", cat: catIds[3], type: "service", email: "fleet@autopro.qa", phone: "+974 4460 7788", web: "autopro.qa", addr: "Industrial Area, Doha, Qatar", tax: "QA-1007723", terms: "net-15", rating: 3, status: "active", on: daysAgo(180) },
    { code: "VND-008", name: "Qatar Industrial Supply", legal: "Qatar Industrial Supply Co.", cat: catIds[4], type: "supplier", email: "supply@qis.qa", phone: "+974 4465 3300", web: "qis.qa", addr: "Industrial Area, Doha, Qatar", tax: "QA-1003322", terms: "net-30", rating: 4, status: "active", on: daysAgo(540) },
    { code: "VND-009", name: "SecureNet Solutions", legal: "SecureNet Solutions FZ-LLC", cat: catIds[0], type: "supplier", email: "contact@securenet.ae", phone: "+971 2 6678 1200", web: "securenet.ae", addr: "Abu Dhabi, UAE", tax: "AE-3008891", terms: "net-30", rating: 3, status: "inactive", on: daysAgo(900) },
    { code: "VND-010", name: "PixelPrint Digital", legal: "PixelPrint Digital Media", cat: catIds[3], type: "service", email: "hello@pixelprint.in", phone: "+91 80 2345 6789", web: "pixelprint.in", addr: "Bangalore, India", tax: "IN-29AAACP1234R1Z5", terms: "net-30", rating: 5, status: "active", on: daysAgo(150) },
  ];
  const vndInsert = db.prepare(`INSERT INTO vendors (id, tenantId, code, name, legalName, categoryId, type, email, phone, website, address, taxId, paymentTerms, bankAccount, rating, status, onboardedAt, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const vndIds: string[] = [];
  vendors.forEach(v => { const id = getId(); vndIds.push(id); vndInsert.run(id, tid, v.code, v.name, v.legal, v.cat, v.type, v.email, v.phone, v.web, v.addr, v.tax, v.terms, null, v.rating, v.status, v.on, null); });

  // Contacts — 12
  const contacts = [
    { v: 0, name: "James Whitfield", title: "Sales Director", email: "james@techsource.com", phone: "+974 4498 2201", primary: 1 },
    { v: 0, name: "Mira Castro", title: "Account Manager", email: "mira@techsource.com", phone: "+974 4498 2202", primary: 0 },
    { v: 1, name: "Anil Kumar", title: "Partner Lead", email: "anil@cloudpro.io", phone: "+971 4 553 2241", primary: 1 },
    { v: 2, name: "Hala Mansour", title: "B2B Sales", email: "hala@officeworld.qa", phone: "+974 4432 1191", primary: 1 },
    { v: 3, name: "Faisal Al-Otaibi", title: "Operations Manager", email: "faisal@gulflogistics.com", phone: "+966 11 472 9901", primary: 1 },
    { v: 4, name: "Reem Al-Rashid", title: "Senior Partner", email: "reem@alrashid-legal.com", phone: "+974 4408 1101", primary: 1 },
    { v: 5, name: "Daniel Eckert", title: "Trade Manager", email: "daniel@furniturehaus.ae", phone: "+971 4 8877 2201", primary: 1 },
    { v: 6, name: "Saud Al-Otaibi", title: "Service Manager", email: "saud@autopro.qa", phone: "+974 4460 7789", primary: 1 },
    { v: 7, name: "Mariam Hassan", title: "Sales Rep", email: "mariam@qis.qa", phone: "+974 4465 3301", primary: 1 },
    { v: 8, name: "Majid Rahmani", title: "Account Exec", email: "majid@securenet.ae", phone: "+971 2 6678 1201", primary: 1 },
    { v: 9, name: "Priya Nair", title: "Founder", email: "priya@pixelprint.in", phone: "+91 80 2345 6790", primary: 1 },
    { v: 2, name: "Tariq Saleh", title: "Logistics", email: "tariq@officeworld.qa", phone: "+974 4432 1192", primary: 0 },
  ];
  const cntInsert = db.prepare(`INSERT INTO vendor_contacts (id, tenantId, vendorId, name, title, email, phone, isPrimary) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  contacts.forEach(c => cntInsert.run(getId(), tid, vndIds[c.v], c.name, c.title, c.email, c.phone, c.primary));

  // Contracts — 6
  const contracts = [
    { v: 0, no: "CTR-2025-001", title: "Annual IT Hardware Supply", type: "supply", start: daysAgo(365), end: daysAhead(0), value: 120000, status: "expiring", terms: "Annual supply agreement with quarterly deliverables.", auto: 1 },
    { v: 1, no: "CTR-2025-002", title: "Cloud Infrastructure Master", type: "service", start: daysAgo(200), end: daysAhead(165), value: 480000, status: "active", terms: "Reserved instance + on-demand cloud services.", auto: 1 },
    { v: 3, no: "CTR-2025-003", title: "Regional Freight Agreement", type: "service", start: daysAgo(150), end: daysAhead(215), value: 84000, status: "active", terms: "GCC-wide freight and customs clearance.", auto: 1 },
    { v: 4, no: "CTR-2025-004", title: "Retainer — Legal Advisory", type: "service", start: daysAgo(120), end: daysAhead(245), value: 36000, status: "active", terms: "Monthly retainer for legal advisory services.", auto: 1 },
    { v: 5, no: "CTR-2025-005", title: "Office Furniture Supply", type: "supply", start: daysAgo(100), end: daysAhead(265), value: 56000, status: "active", terms: "Standing offer for office furniture.", auto: 0 },
    { v: 8, no: "CTR-2024-009", title: "Security Audit License", type: "license", start: daysAgo(450), end: daysAgo(85), value: 18000, status: "expired", terms: "Annual security audit tooling license.", auto: 0 },
  ];
  const ctrInsert = db.prepare(`INSERT INTO vendor_contracts (id, tenantId, vendorId, contractNo, title, type, startDate, endDate, value, currency, status, terms, autoRenew) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  contracts.forEach(c => ctrInsert.run(getId(), tid, vndIds[c.v], c.no, c.title, c.type, c.start, c.end, c.value, "USD", c.status, c.terms, c.auto));

  // Compliance — 8
  const compliance = [
    { v: 0, name: "ISO 9001 Quality Management", type: "certificate", issued: daysAgo(720), expiry: daysAhead(15), status: "valid", issuer: "Bureau Veritas" },
    { v: 0, name: "ISO 27001 Information Security", type: "certificate", issued: daysAgo(700), expiry: daysAhead(60), status: "valid", issuer: "TÜV SÜD" },
    { v: 1, name: "SOC 2 Type II Report", type: "report", issued: daysAgo(180), expiry: daysAhead(185), status: "valid", issuer: "Deloitte" },
    { v: 3, name: "ISO 14001 Environmental", type: "certificate", issued: daysAgo(540), expiry: daysAhead(120), status: "valid", issuer: "DNV" },
    { v: 4, name: "GDPR Compliance Statement", type: "attestation", issued: daysAgo(120), expiry: daysAhead(245), status: "valid", issuer: "Internal" },
    { v: 5, name: "Fire Safety Certificate", type: "certificate", issued: daysAgo(300), expiry: daysAgo(30), status: "expired", issuer: "Civil Defense" },
    { v: 7, name: "Industrial Safety Audit", type: "audit", issued: daysAgo(90), expiry: daysAhead(275), status: "valid", issuer: "Ministry of Labour" },
    { v: 8, name: "PCI-DSS Compliance", type: "attestation", issued: daysAgo(400), expiry: daysAgo(35), status: "expiring", issuer: "QSA" },
  ];
  const cmpInsert = db.prepare(`INSERT INTO vendor_compliance (id, tenantId, vendorId, name, type, issuedDate, expiryDate, status, issuer, documentUrl, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  compliance.forEach(c => cmpInsert.run(getId(), tid, vndIds[c.v], c.name, c.type, c.issued, c.expiry, c.status, c.issuer, null, null));

  // Payments — 10
  const payments = [
    { v: 0, inv: "INV-2025-0001", amt: 14500, due: daysAgo(40), paid: daysAgo(35), method: "bank-transfer", status: "paid", ref: "TXN-998812" },
    { v: 1, inv: "INV-2025-0002", amt: 42000, due: daysAgo(25), paid: daysAgo(20), method: "bank-transfer", status: "paid", ref: "TXN-998813" },
    { v: 2, inv: "INV-2025-0003", amt: 1850, due: daysAgo(15), paid: daysAgo(10), method: "card", status: "paid", ref: "TXN-998814" },
    { v: 3, inv: "INV-2025-0004", amt: 7200, due: daysAgo(5), paid: null, method: "bank-transfer", status: "pending", ref: null },
    { v: 4, inv: "INV-2025-0005", amt: 3000, due: daysAgo(2), paid: null, method: "bank-transfer", status: "pending", ref: null },
    { v: 5, inv: "INV-2025-0006", amt: 8400, due: daysAhead(5), paid: null, method: "bank-transfer", status: "scheduled", ref: null },
    { v: 6, inv: "INV-2025-0007", amt: 350, due: daysAgo(20), paid: daysAgo(18), method: "card", status: "paid", ref: "TXN-998815" },
    { v: 7, inv: "INV-2025-0008", amt: 5600, due: daysAgo(60), paid: daysAgo(58), method: "bank-transfer", status: "paid", ref: "TXN-998816" },
    { v: 9, inv: "INV-2025-0009", amt: 2400, due: daysAgo(10), paid: null, method: "bank-transfer", status: "overdue", ref: null },
    { v: 0, inv: "INV-2025-0010", amt: 11200, due: daysAhead(10), paid: null, method: "bank-transfer", status: "scheduled", ref: null },
  ];
  const payInsert = db.prepare(`INSERT INTO vendor_payments (id, tenantId, vendorId, invoiceNo, amount, currency, dueDate, paidDate, method, status, reference, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  payments.forEach(p => payInsert.run(getId(), tid, vndIds[p.v], p.inv, p.amt, "USD", p.due, p.paid, p.method, p.status, p.ref, null));

  // Performance — 6
  const performance = [
    { v: 0, period: "2025-Q1", onTime: 95, quality: 92, resp: 88, cost: 85, overall: 90, comments: "Excellent on-time delivery and quality." },
    { v: 0, period: "2024-Q4", onTime: 88, quality: 90, resp: 80, cost: 82, overall: 85, comments: "Solid quarter with minor delays." },
    { v: 1, period: "2025-Q1", onTime: 100, quality: 96, resp: 92, cost: 88, overall: 94, comments: "Best-in-class cloud provider." },
    { v: 3, period: "2025-Q1", onTime: 82, quality: 85, resp: 78, cost: 88, overall: 83, comments: "Occasional freight delays." },
    { v: 4, period: "2025-Q1", onTime: 92, quality: 95, resp: 90, cost: 75, overall: 88, comments: "Premium service at higher cost." },
    { v: 7, period: "2024-Q4", onTime: 78, quality: 80, resp: 72, cost: 90, overall: 80, comments: "Inconsistent responsiveness." },
  ];
  const perfInsert = db.prepare(`INSERT INTO vendor_performance (id, tenantId, vendorId, period, onTimeDelivery, qualityScore, responsiveness, costCompetitiveness, overallRating, comments) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  performance.forEach(p => perfInsert.run(getId(), tid, vndIds[p.v], p.period, p.onTime, p.quality, p.resp, p.cost, p.overall, p.comments));

  console.log(`[vendor-service] Seeded ${categories.length} categories, ${vendors.length} vendors, ${contacts.length} contacts, ${contracts.length} contracts, ${compliance.length} compliance items, ${payments.length} payments, ${performance.length} performance records`);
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
    sendResponse(res, json({ status: "ok", service: "vendor", port: PORT, uptime: process.uptime() }));
    return;
  }

  try {
    // ── Vendors ────────────────────────────────────────────
    if (path === "/api/vendors" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const status = url.searchParams.get("status");
      const categoryId = url.searchParams.get("categoryId");
      let query = "SELECT v.*, c.name as categoryName, c.color as categoryColor FROM vendors v LEFT JOIN vendor_categories c ON v.categoryId = c.id WHERE v.tenantId = ?";
      const params: any[] = [tid];
      if (q) { query += " AND (v.name LIKE ? OR v.code LIKE ? OR v.legalName LIKE ?)"; const p = `%${q}%`; params.push(p, p, p); }
      if (status) { query += " AND v.status = ?"; params.push(status); }
      if (categoryId) { query += " AND v.categoryId = ?"; params.push(categoryId); }
      query += " ORDER BY v.createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/vendors" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const code = body.code || `VND-${String(Date.now()).slice(-4)}`;
      db.prepare(`INSERT INTO vendors (id, tenantId, code, name, legalName, categoryId, type, email, phone, website, address, taxId, paymentTerms, bankAccount, rating, status, onboardedAt, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, code, body.name, body.legalName || null, body.categoryId || null, body.type || "supplier", body.email || null, body.phone || null, body.website || null, body.address || null, body.taxId || null, body.paymentTerms || "net-30", body.bankAccount || null, Number(body.rating) || 3, body.status || "active", body.onboardedAt || new Date().toISOString().slice(0, 10), body.notes || null);
      const item = db.prepare("SELECT * FROM vendors WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const vndMatch = path.match(/^\/api\/vendors\/([^\/]+)$/);
    if (vndMatch) {
      const id = vndMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT v.*, c.name as categoryName, c.color as categoryColor FROM vendors v LEFT JOIN vendor_categories c ON v.categoryId = c.id WHERE v.id = ? AND v.tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        const contacts = db.prepare("SELECT * FROM vendor_contacts WHERE vendorId = ? ORDER BY isPrimary DESC, name").all(id);
        const contracts = db.prepare("SELECT * FROM vendor_contracts WHERE vendorId = ? ORDER BY createdAt DESC").all(id);
        const compliance = db.prepare("SELECT * FROM vendor_compliance WHERE vendorId = ? ORDER BY expiryDate DESC").all(id);
        const payments = db.prepare("SELECT * FROM vendor_payments WHERE vendorId = ? ORDER BY dueDate DESC").all(id);
        const performance = db.prepare("SELECT * FROM vendor_performance WHERE vendorId = ? ORDER BY period DESC").all(id);
        sendResponse(res, json({ item: { ...(item as any), contacts, contracts, compliance, payments, performance } }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["code", "name", "legalName", "categoryId", "type", "email", "phone", "website", "address", "taxId", "paymentTerms", "bankAccount", "rating", "status", "onboardedAt", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE vendors SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM vendors WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM vendors WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Contacts ───────────────────────────────────────────
    if (path === "/api/contacts" && method === "GET") {
      const vendorId = url.searchParams.get("vendorId");
      let query = "SELECT c.*, v.name as vendorName, v.code as vendorCode FROM vendor_contacts c LEFT JOIN vendors v ON c.vendorId = v.id WHERE c.tenantId = ?";
      const params: any[] = [tid];
      if (vendorId) { query += " AND c.vendorId = ?"; params.push(vendorId); }
      query += " ORDER BY c.isPrimary DESC, c.name";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/contacts" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare("INSERT INTO vendor_contacts (id, tenantId, vendorId, name, title, email, phone, isPrimary) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(id, tid, body.vendorId, body.name, body.title || null, body.email || null, body.phone || null, body.isPrimary ? 1 : 0);
      const item = db.prepare("SELECT * FROM vendor_contacts WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const cntMatch = path.match(/^\/api\/contacts\/([^\/]+)$/);
    if (cntMatch) {
      const id = cntMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM vendor_contacts WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["vendorId", "name", "title", "email", "phone", "isPrimary"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE vendor_contacts SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM vendor_contacts WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM vendor_contacts WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Contracts ──────────────────────────────────────────
    if (path === "/api/contracts" && method === "GET") {
      const vendorId = url.searchParams.get("vendorId");
      const status = url.searchParams.get("status");
      let query = "SELECT c.*, v.name as vendorName, v.code as vendorCode FROM vendor_contracts c LEFT JOIN vendors v ON c.vendorId = v.id WHERE c.tenantId = ?";
      const params: any[] = [tid];
      if (vendorId) { query += " AND c.vendorId = ?"; params.push(vendorId); }
      if (status) { query += " AND c.status = ?"; params.push(status); }
      query += " ORDER BY c.endDate DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/contracts" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const contractNo = body.contractNo || `CTR-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`;
      db.prepare(`INSERT INTO vendor_contracts (id, tenantId, vendorId, contractNo, title, type, startDate, endDate, value, currency, status, terms, autoRenew) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.vendorId, contractNo, body.title, body.type || "service", body.startDate || null, body.endDate || null, Number(body.value) || 0, body.currency || "USD", body.status || "active", body.terms || null, body.autoRenew ? 1 : 0);
      const item = db.prepare("SELECT * FROM vendor_contracts WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const ctrMatch = path.match(/^\/api\/contracts\/([^\/]+)$/);
    if (ctrMatch) {
      const id = ctrMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM vendor_contracts WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["vendorId", "contractNo", "title", "type", "startDate", "endDate", "value", "currency", "status", "terms", "autoRenew"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        updates.push("updatedAt = datetime('now')");
        values.push(id, tid);
        db.prepare(`UPDATE vendor_contracts SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM vendor_contracts WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM vendor_contracts WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Compliance ─────────────────────────────────────────
    if (path === "/api/compliance" && method === "GET") {
      const vendorId = url.searchParams.get("vendorId");
      const status = url.searchParams.get("status");
      let query = "SELECT c.*, v.name as vendorName, v.code as vendorCode FROM vendor_compliance c LEFT JOIN vendors v ON c.vendorId = v.id WHERE c.tenantId = ?";
      const params: any[] = [tid];
      if (vendorId) { query += " AND c.vendorId = ?"; params.push(vendorId); }
      if (status) { query += " AND c.status = ?"; params.push(status); }
      query += " ORDER BY c.expiryDate DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/compliance" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(`INSERT INTO vendor_compliance (id, tenantId, vendorId, name, type, issuedDate, expiryDate, status, issuer, documentUrl, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.vendorId, body.name, body.type || "certificate", body.issuedDate || null, body.expiryDate || null, body.status || "valid", body.issuer || null, body.documentUrl || null, body.notes || null);
      const item = db.prepare("SELECT * FROM vendor_compliance WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const cmpMatch = path.match(/^\/api\/compliance\/([^\/]+)$/);
    if (cmpMatch) {
      const id = cmpMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM vendor_compliance WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["vendorId", "name", "type", "issuedDate", "expiryDate", "status", "issuer", "documentUrl", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE vendor_compliance SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM vendor_compliance WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM vendor_compliance WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Payments ───────────────────────────────────────────
    if (path === "/api/payments" && method === "GET") {
      const vendorId = url.searchParams.get("vendorId");
      const status = url.searchParams.get("status");
      let query = "SELECT p.*, v.name as vendorName, v.code as vendorCode FROM vendor_payments p LEFT JOIN vendors v ON p.vendorId = v.id WHERE p.tenantId = ?";
      const params: any[] = [tid];
      if (vendorId) { query += " AND p.vendorId = ?"; params.push(vendorId); }
      if (status) { query += " AND p.status = ?"; params.push(status); }
      query += " ORDER BY p.dueDate DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/payments" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(`INSERT INTO vendor_payments (id, tenantId, vendorId, invoiceNo, amount, currency, dueDate, paidDate, method, status, reference, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.vendorId, body.invoiceNo || null, Number(body.amount) || 0, body.currency || "USD", body.dueDate || null, body.paidDate || null, body.method || "bank-transfer", body.status || "pending", body.reference || null, body.notes || null);
      const item = db.prepare("SELECT * FROM vendor_payments WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const payMatch = path.match(/^\/api\/payments\/([^\/]+)$/);
    if (payMatch) {
      const id = payMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM vendor_payments WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["vendorId", "invoiceNo", "amount", "currency", "dueDate", "paidDate", "method", "status", "reference", "notes"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE vendor_payments SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM vendor_payments WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM vendor_payments WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Performance ────────────────────────────────────────
    if (path === "/api/performance" && method === "GET") {
      const vendorId = url.searchParams.get("vendorId");
      let query = "SELECT p.*, v.name as vendorName, v.code as vendorCode FROM vendor_performance p LEFT JOIN vendors v ON p.vendorId = v.id WHERE p.tenantId = ?";
      const params: any[] = [tid];
      if (vendorId) { query += " AND p.vendorId = ?"; params.push(vendorId); }
      query += " ORDER BY p.period DESC";
      const items = db.prepare(query).all(...params);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/performance" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(`INSERT INTO vendor_performance (id, tenantId, vendorId, period, onTimeDelivery, qualityScore, responsiveness, costCompetitiveness, overallRating, comments) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, body.vendorId, body.period, Number(body.onTimeDelivery) || 0, Number(body.qualityScore) || 0, Number(body.responsiveness) || 0, Number(body.costCompetitiveness) || 0, Number(body.overallRating) || 0, body.comments || null);
      const item = db.prepare("SELECT * FROM vendor_performance WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }
    const perfMatch = path.match(/^\/api\/performance\/([^\/]+)$/);
    if (perfMatch) {
      const id = perfMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM vendor_performance WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendResponse(res, json({ error: "Not found" }, 404)); return; }
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "PUT") {
        const body = await parseBody(req);
        const { updates, values } = buildUpdateQuery(["vendorId", "period", "onTimeDelivery", "qualityScore", "responsiveness", "costCompetitiveness", "overallRating", "comments"], body);
        if (updates.length === 0) { sendResponse(res, json({ error: "No fields to update" }, 400)); return; }
        values.push(id, tid);
        db.prepare(`UPDATE vendor_performance SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...values);
        const item = db.prepare("SELECT * FROM vendor_performance WHERE id = ?").get(id);
        sendResponse(res, json({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM vendor_performance WHERE id = ? AND tenantId = ?").run(id, tid);
        sendResponse(res, json({ ok: true }));
        return;
      }
    }

    // ── Categories ─────────────────────────────────────────
    if (path === "/api/categories" && method === "GET") {
      const items = db.prepare("SELECT c.*, (SELECT COUNT(*) FROM vendors v WHERE v.categoryId = c.id) as vendorCount FROM vendor_categories c WHERE c.tenantId = ? ORDER BY c.name").all(tid);
      sendResponse(res, json({ items }));
      return;
    }
    if (path === "/api/categories" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare("INSERT INTO vendor_categories (id, tenantId, name, description, color) VALUES (?, ?, ?, ?, ?)").run(id, tid, body.name, body.description || null, body.color || "#5C2D91");
      const item = db.prepare("SELECT * FROM vendor_categories WHERE id = ?").get(id);
      sendResponse(res, json({ item }, 201));
      return;
    }

    // ── Dashboard ──────────────────────────────────────────
    if (path === "/api/dashboard" && method === "GET") {
      const totalVendors = (db.prepare("SELECT COUNT(*) as c FROM vendors WHERE tenantId = ?").get(tid) as any).c;
      const activeVendors = (db.prepare("SELECT COUNT(*) as c FROM vendors WHERE tenantId = ? AND status = 'active'").get(tid) as any).c;
      const inactiveVendors = (db.prepare("SELECT COUNT(*) as c FROM vendors WHERE tenantId = ? AND status = 'inactive'").get(tid) as any).c;
      const totalContracts = (db.prepare("SELECT COUNT(*) as c FROM vendor_contracts WHERE tenantId = ?").get(tid) as any).c;
      const activeContracts = (db.prepare("SELECT COUNT(*) as c FROM vendor_contracts WHERE tenantId = ? AND status = 'active'").get(tid) as any).c;
      const expiringContracts = (db.prepare("SELECT COUNT(*) as c FROM vendor_contracts WHERE tenantId = ? AND status = 'expiring'").get(tid) as any).c;
      const expiredCompliance = (db.prepare("SELECT COUNT(*) as c FROM vendor_compliance WHERE tenantId = ? AND status = 'expired'").get(tid) as any).c;
      const expiringCompliance = (db.prepare("SELECT COUNT(*) as c FROM vendor_compliance WHERE tenantId = ? AND status = 'expiring'").get(tid) as any).c;
      const pendingPayments = (db.prepare("SELECT COUNT(*) as c FROM vendor_payments WHERE tenantId = ? AND status IN ('pending','overdue','scheduled')").get(tid) as any).c;
      const overduePayments = (db.prepare("SELECT COUNT(*) as c FROM vendor_payments WHERE tenantId = ? AND status = 'overdue'").get(tid) as any).c;
      const totalOutstanding = (db.prepare("SELECT COALESCE(SUM(amount), 0) as v FROM vendor_payments WHERE tenantId = ? AND status IN ('pending','overdue','scheduled')").get(tid) as any).v || 0;
      const avgRating = (db.prepare("SELECT AVG(rating) as r FROM vendors WHERE tenantId = ?").get(tid) as any).r || 0;
      const byCategory = db.prepare("SELECT c.name, c.color, COUNT(v.id) as vendorCount FROM vendor_categories c LEFT JOIN vendors v ON v.categoryId = c.id AND v.tenantId = ? WHERE c.tenantId = ? GROUP BY c.id ORDER BY vendorCount DESC").all(tid, tid);
      const topVendors = db.prepare("SELECT v.name, v.code, v.rating, v.status FROM vendors v WHERE v.tenantId = ? ORDER BY v.rating DESC, v.name LIMIT 5").all(tid);
      const paymentStatusBreakdown = db.prepare("SELECT status, COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM vendor_payments WHERE tenantId = ? GROUP BY status").all(tid);
      sendResponse(res, json({
        totalVendors, activeVendors, inactiveVendors,
        totalContracts, activeContracts, expiringContracts,
        expiredCompliance, expiringCompliance,
        pendingPayments, overduePayments, totalOutstanding,
        avgRating: Math.round(avgRating * 10) / 10,
        byCategory, topVendors, paymentStatusBreakdown,
      }));
      return;
    }

    sendResponse(res, json({ error: "Not found", path }, 404));
  } catch (err: any) {
    console.error("[vendor-service] Error:", err);
    sendResponse(res, json({ error: err.message }, 500));
  }
});

server.listen(PORT, () => {
  console.log(`[vendor-service] OryxOS Vendor Management microservice running on port ${PORT}`);
  console.log(`[vendor-service] Database: ${DB_PATH}`);
});

process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
