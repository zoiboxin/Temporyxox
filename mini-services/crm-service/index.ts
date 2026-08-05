/**
 * OryxOS CRM Microservice — Port 3011
 * Independent database for CRM data (customers, leads, deals, activities)
 *
 * Architecture: Each module microservice has its own SQLite database
 * The Next.js frontend calls this via: fetch('/api/crm/...?XTransformPort=3011')
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3011;
const DB_PATH = "crm.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization — separate from main app database
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    company TEXT,
    position TEXT,
    address TEXT,
    status TEXT DEFAULT 'active',
    value REAL DEFAULT 0,
    source TEXT,
    ownerId TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    company TEXT,
    source TEXT,
    stage TEXT DEFAULT 'new',
    score INTEGER DEFAULT 0,
    value REAL DEFAULT 0,
    ownerId TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS deals (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    title TEXT NOT NULL,
    customerId TEXT,
    value REAL DEFAULT 0,
    stage TEXT DEFAULT 'prospecting',
    probability INTEGER DEFAULT 0,
    expectedClose TEXT,
    ownerId TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (customerId) REFERENCES customers(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    userId TEXT,
    customerId TEXT,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending',
    dueDate TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (customerId) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_customers_tenant ON customers(tenantId);
  CREATE INDEX IF NOT EXISTS idx_leads_tenant ON leads(tenantId);
  CREATE INDEX IF NOT EXISTS idx_deals_tenant ON deals(tenantId);
  CREATE INDEX IF NOT EXISTS idx_deals_customer ON deals(customerId);
  CREATE INDEX IF NOT EXISTS idx_activities_tenant ON activities(tenantId);
  CREATE INDEX IF NOT EXISTS idx_activities_customer ON activities(customerId);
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
  return "crm_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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
  const count = db.prepare("SELECT COUNT(*) as c FROM customers").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";

  // 6 Customers
  const customers = [
    { name: "Innovation Industries", email: "contact@innovation-ind.com", phone: "+974 4400 1100", company: "Innovation Industries LLC", position: "Procurement", address: "West Bay, Doha", status: "active", value: 125000, source: "referral", ownerId: "crm_owner_1" },
    { name: "Sara Al-Rashid", email: "sara@alrashid-holdings.com", phone: "+974 5500 2233", company: "Al-Rashid Holdings", position: "CFO", address: "Pearl Qatar, Doha", status: "active", value: 88000, source: "website", ownerId: "crm_owner_1" },
    { name: "TechWave Solutions", email: "hello@techwave.io", phone: "+971 4 555 1234", company: "TechWave Solutions FZ-LLC", position: "CTO", address: "Dubai Internet City", status: "active", value: 215000, source: "campaign", ownerId: "crm_owner_2" },
    { name: "Mohammed Bin Ali", email: "m.ali@gulfgroup.qa", phone: "+974 6611 7788", company: "Gulf Trading Group", position: "Operations Director", address: "Salwa Road, Doha", status: "prospect", value: 42000, source: "event", ownerId: "crm_owner_2" },
    { name: "Greenfield Energy", email: "procurement@greenfield-energy.com", phone: "+966 11 200 3300", company: "Greenfield Energy Co.", position: "VP Engineering", address: "Riyadh, KSA", status: "active", value: 340000, source: "partner", ownerId: "crm_owner_1" },
    { name: "Lina Hadid", email: "lina@hadid-consulting.com", phone: "+962 6 555 7788", company: "Hadid Consulting", position: "Founder", address: "Amman, Jordan", status: "inactive", value: 15000, source: "referral", ownerId: "crm_owner_2" },
  ];

  const insertCustomer = db.prepare(
    `INSERT INTO customers (id, tenantId, name, email, phone, company, position, address, status, value, source, ownerId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const customerIds: string[] = [];
  customers.forEach((c) => {
    const id = getId();
    customerIds.push(id);
    insertCustomer.run(id, tid, c.name, c.email, c.phone, c.company, c.position, c.address, c.status, c.value, c.source, c.ownerId);
  });

  // 5 Leads
  const leads = [
    { name: "Khalid Al-Suwaidi", email: "k.suwaidi@futuretech.ae", phone: "+971 50 1100 2200", company: "FutureTech", source: "LinkedIn", stage: "new", score: 35, value: 18000, ownerId: "crm_owner_1", notes: "Inquired about enterprise plan" },
    { name: "Aisha Mahmoud", email: "a.mahmoud@brightpath.io", phone: "+974 3399 4455", company: "BrightPath", source: "Webinar", stage: "contacted", score: 55, value: 32000, ownerId: "crm_owner_2", notes: "Requested demo next week" },
    { name: "Omar Bishara", email: "omar@nexcore.com", phone: "+966 55 2200 4400", company: "NexCore Systems", source: "Referral", stage: "qualified", score: 75, value: 95000, ownerId: "crm_owner_1", notes: "Strong interest in annual plan" },
    { name: "Nadia Farouk", email: "nadia.farouk@silkhq.com", phone: "+974 7700 1122", company: "Silk HQ", source: "Cold Outreach", stage: "contacted", score: 40, value: 22000, ownerId: "crm_owner_2", notes: "Comparing with competitor" },
    { name: "Yusuf Najjar", email: "y.najjar@horizonlogistics.com", phone: "+962 7 9555 6677", company: "Horizon Logistics", source: "Event", stage: "new", score: 25, value: 12000, ownerId: "crm_owner_1", notes: "Met at tech summit" },
  ];

  const insertLead = db.prepare(
    `INSERT INTO leads (id, tenantId, name, email, phone, company, source, stage, score, value, ownerId, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  leads.forEach((l) => {
    insertLead.run(getId(), tid, l.name, l.email, l.phone, l.company, l.source, l.stage, l.score, l.value, l.ownerId, l.notes);
  });

  // 5 Deals
  const deals = [
    { title: "Enterprise SaaS — Innovation Industries", customerId: customerIds[0], value: 125000, stage: "negotiation", probability: 70, expectedClose: "2025-02-15", ownerId: "crm_owner_1" },
    { title: "Annual Subscription — Al-Rashid Holdings", customerId: customerIds[1], value: 88000, stage: "proposal", probability: 55, expectedClose: "2025-03-01", ownerId: "crm_owner_1" },
    { title: "Platform License — TechWave Solutions", customerId: customerIds[2], value: 215000, stage: "closed-won", probability: 100, expectedClose: "2025-01-10", ownerId: "crm_owner_2" },
    { title: "Pilot Program — Gulf Trading Group", customerId: customerIds[3], value: 42000, stage: "prospecting", probability: 20, expectedClose: "2025-04-15", ownerId: "crm_owner_2" },
    { title: "Multi-year Contract — Greenfield Energy", customerId: customerIds[4], value: 340000, stage: "qualified", probability: 45, expectedClose: "2025-05-30", ownerId: "crm_owner_1" },
  ];

  const insertDeal = db.prepare(
    `INSERT INTO deals (id, tenantId, title, customerId, value, stage, probability, expectedClose, ownerId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  deals.forEach((d) => {
    insertDeal.run(getId(), tid, d.title, d.customerId, d.value, d.stage, d.probability, d.expectedClose, d.ownerId);
  });

  // 4 Activities
  const activities = [
    { userId: "crm_owner_1", customerId: customerIds[0], type: "call", title: "Follow-up call with Innovation Industries", description: "Discuss pricing options for enterprise tier", status: "pending", dueDate: "2025-01-20" },
    { userId: "crm_owner_2", customerId: customerIds[2], type: "email", title: "Send contract to TechWave", description: "Final contract for annual platform license", status: "completed", dueDate: "2025-01-08" },
    { userId: "crm_owner_1", customerId: customerIds[4], type: "meeting", title: "Kickoff meeting — Greenfield Energy", description: "Onboarding and integration planning", status: "pending", dueDate: "2025-01-25" },
    { userId: "crm_owner_2", customerId: customerIds[3], type: "task", title: "Prepare proposal for Gulf Trading", description: "Draft pilot program proposal with pricing tiers", status: "in-progress", dueDate: "2025-01-22" },
  ];

  const insertActivity = db.prepare(
    `INSERT INTO activities (id, tenantId, userId, customerId, type, title, description, status, dueDate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  activities.forEach((a) => {
    insertActivity.run(getId(), tid, a.userId, a.customerId, a.type, a.title, a.description, a.status, a.dueDate);
  });

  console.log(`[crm-service] Seeded ${customers.length} customers, ${leads.length} leads, ${deals.length} deals, ${activities.length} activities`);
}

seedIfEmpty();

// ═══════════════════════════════════════════════════════════════
// Group helper for leads/deals (grouped=true)
// ═══════════════════════════════════════════════════════════════

function groupBy(items: any[], key: string) {
  return items.reduce((acc: Record<string, any[]>, item) => {
    const k = item[key] || "unspecified";
    if (!acc[k]) acc[k] = [];
    acc[k].push(item);
    return acc;
  }, {});
}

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
    sendJson(res, { status: "ok", service: "crm", port: PORT, uptime: process.uptime() });
    return;
  }

  try {
    // ── Customers ─────────────────────────────────────────
    if (path === "/api/customers" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const status = url.searchParams.get("status");
      let query = "SELECT * FROM customers WHERE tenantId = ?";
      const params: any[] = [tid];
      if (q) {
        query += " AND (name LIKE ? OR email LIKE ? OR company LIKE ? OR phone LIKE ?)";
        const pattern = `%${q}%`;
        params.push(pattern, pattern, pattern, pattern);
      }
      if (status) { query += " AND status = ?"; params.push(status); }
      query += " ORDER BY createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendJson(res, { items });
      return;
    }

    if (path === "/api/customers" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO customers (id, tenantId, name, email, phone, company, position, address, status, value, source, ownerId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.name, body.email || null, body.phone || null, body.company || null, body.position || null, body.address || null, body.status || "active", body.value || 0, body.source || null, body.ownerId || null);
      const item = db.prepare("SELECT * FROM customers WHERE id = ?").get(id);
      sendJson(res, { item }, 201);
      return;
    }

    // Single customer (GET/PATCH/DELETE)
    const custMatch = path.match(/^\/api\/customers\/([^\/]+)$/);
    if (custMatch) {
      const id = custMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT * FROM customers WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) { sendJson(res, { error: "Not found" }, 404); return; }
        sendJson(res, { item });
        return;
      }
      if (method === "PATCH") {
        const body = await parseBody(req);
        const fields = ["name", "email", "phone", "company", "position", "address", "status", "value", "source", "ownerId"];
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
        db.prepare(`UPDATE customers SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
        const item = db.prepare("SELECT * FROM customers WHERE id = ?").get(id);
        sendJson(res, { item });
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM customers WHERE id = ? AND tenantId = ?").run(id, tid);
        sendJson(res, { ok: true });
        return;
      }
    }

    // ── Leads ─────────────────────────────────────────────
    if (path === "/api/leads" && method === "GET") {
      const grouped = url.searchParams.get("grouped") === "true";
      const stage = url.searchParams.get("stage");
      let query = "SELECT * FROM leads WHERE tenantId = ?";
      const params: any[] = [tid];
      if (stage) { query += " AND stage = ?"; params.push(stage); }
      query += " ORDER BY createdAt DESC";
      const items = db.prepare(query).all(...params);
      if (grouped) {
        sendJson(res, { items, groups: groupBy(items, "stage") });
      } else {
        sendJson(res, { items });
      }
      return;
    }

    if (path === "/api/leads" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO leads (id, tenantId, name, email, phone, company, source, stage, score, value, ownerId, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.name, body.email || null, body.phone || null, body.company || null, body.source || null, body.stage || "new", body.score || 0, body.value || 0, body.ownerId || null, body.notes || null);
      const item = db.prepare("SELECT * FROM leads WHERE id = ?").get(id);
      sendJson(res, { item }, 201);
      return;
    }

    if (path === "/api/leads" && method === "PATCH") {
      const body = await parseBody(req);
      if (!body.id) { sendJson(res, { error: "id required" }, 400); return; }
      const fields = ["name", "email", "phone", "company", "source", "stage", "score", "value", "ownerId", "notes"];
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
      setValues.push(body.id, tid);
      db.prepare(`UPDATE leads SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
      const item = db.prepare("SELECT * FROM leads WHERE id = ?").get(body.id);
      sendJson(res, { item });
      return;
    }

    // ── Deals ─────────────────────────────────────────────
    if (path === "/api/deals" && method === "GET") {
      const grouped = url.searchParams.get("grouped") === "true";
      const stage = url.searchParams.get("stage");
      let query = "SELECT d.*, c.name as customerName, c.company as customerCompany FROM deals d LEFT JOIN customers c ON d.customerId = c.id WHERE d.tenantId = ?";
      const params: any[] = [tid];
      if (stage) { query += " AND d.stage = ?"; params.push(stage); }
      query += " ORDER BY d.createdAt DESC";
      const items = db.prepare(query).all(...params);
      if (grouped) {
        sendJson(res, { items, groups: groupBy(items, "stage") });
      } else {
        sendJson(res, { items });
      }
      return;
    }

    if (path === "/api/deals" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO deals (id, tenantId, title, customerId, value, stage, probability, expectedClose, ownerId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.title, body.customerId || null, body.value || 0, body.stage || "prospecting", body.probability || 0, body.expectedClose || null, body.ownerId || null);
      const item = db.prepare("SELECT * FROM deals WHERE id = ?").get(id);
      sendJson(res, { item }, 201);
      return;
    }

    if (path === "/api/deals" && method === "PATCH") {
      const body = await parseBody(req);
      if (!body.id) { sendJson(res, { error: "id required" }, 400); return; }
      const fields = ["title", "customerId", "value", "stage", "probability", "expectedClose", "ownerId"];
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
      setValues.push(body.id, tid);
      db.prepare(`UPDATE deals SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
      const item = db.prepare("SELECT * FROM deals WHERE id = ?").get(body.id);
      sendJson(res, { item });
      return;
    }

    // ── Activities ────────────────────────────────────────
    if (path === "/api/activities" && method === "GET") {
      const customerId = url.searchParams.get("customerId");
      const status = url.searchParams.get("status");
      let query = "SELECT a.*, c.name as customerName FROM activities a LEFT JOIN customers c ON a.customerId = c.id WHERE a.tenantId = ?";
      const params: any[] = [tid];
      if (customerId) { query += " AND a.customerId = ?"; params.push(customerId); }
      if (status) { query += " AND a.status = ?"; params.push(status); }
      query += " ORDER BY a.dueDate ASC, a.createdAt DESC";
      const items = db.prepare(query).all(...params);
      sendJson(res, { items });
      return;
    }

    if (path === "/api/activities" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO activities (id, tenantId, userId, customerId, type, title, description, status, dueDate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.userId || null, body.customerId || null, body.type, body.title, body.description || null, body.status || "pending", body.dueDate || null);
      const item = db.prepare("SELECT * FROM activities WHERE id = ?").get(id);
      sendJson(res, { item }, 201);
      return;
    }

    // ── Stats ─────────────────────────────────────────────
    if (path === "/api/stats" && method === "GET") {
      const totalCustomers = (db.prepare("SELECT COUNT(*) as c FROM customers WHERE tenantId = ?").get(tid) as any).c;
      const activeCustomers = (db.prepare("SELECT COUNT(*) as c FROM customers WHERE tenantId = ? AND status = 'active'").get(tid) as any).c;
      const totalLeads = (db.prepare("SELECT COUNT(*) as c FROM leads WHERE tenantId = ?").get(tid) as any).c;
      const totalDeals = (db.prepare("SELECT COUNT(*) as c FROM deals WHERE tenantId = ?").get(tid) as any).c;
      const pendingActivities = (db.prepare("SELECT COUNT(*) as c FROM activities WHERE tenantId = ? AND status = 'pending'").get(tid) as any).c;

      const leadsByStage = db.prepare("SELECT stage, COUNT(*) as count FROM leads WHERE tenantId = ? GROUP BY stage").all(tid);
      const dealsByStage = db.prepare("SELECT stage, COUNT(*) as count, SUM(value) as totalValue FROM deals WHERE tenantId = ? GROUP BY stage").all(tid);

      const pipelineResult = db.prepare("SELECT COALESCE(SUM(value), 0) as total FROM deals WHERE tenantId = ? AND stage NOT IN ('closed-won', 'closed-lost')").get(tid) as any;
      const revenueResult = db.prepare("SELECT COALESCE(SUM(value), 0) as total FROM deals WHERE tenantId = ? AND stage = 'closed-won'").get(tid) as any;

      sendJson(res, {
        totalCustomers,
        activeCustomers,
        totalLeads,
        totalDeals,
        pendingActivities,
        leadsByStage: leadsByStage.reduce((acc: Record<string, number>, r: any) => { acc[r.stage] = r.count; return acc; }, {}),
        dealsByStage: dealsByStage.reduce((acc: Record<string, any>, r: any) => { acc[r.stage] = { count: r.count, value: r.totalValue || 0 }; return acc; }, {}),
        pipelineValue: pipelineResult?.total || 0,
        revenue: revenueResult?.total || 0,
      });
      return;
    }

    // 404
    sendJson(res, { error: "Not found", path }, 404);
  } catch (err: any) {
    console.error("[crm-service] Error:", err);
    sendJson(res, { error: err.message }, 500);
  }
});

server.listen(PORT, () => {
  console.log(`[crm-service] OryxOS CRM microservice running on port ${PORT}`);
  console.log(`[crm-service] Database: ${DB_PATH}`);
});

// Graceful shutdown
process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
