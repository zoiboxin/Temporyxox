/**
 * OryxOS HR Microservice — Port 3010
 * Independent database for HR data (employees, departments, attendance, leave, payroll)
 * 
 * Architecture: Each module microservice has its own SQLite database
 * The Next.js frontend calls this via: fetch('/api/hr/...?XTransformPort=3010')
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3010;
const DB_PATH = "hr.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization — separate from main app database
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#0078D4',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS employees (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    employeeNo TEXT NOT NULL,
    firstName TEXT NOT NULL,
    lastName TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    departmentId TEXT,
    position TEXT,
    employmentType TEXT DEFAULT 'full-time',
    status TEXT DEFAULT 'active',
    hireDate TEXT,
    salary REAL,
    location TEXT,
    avatarUrl TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (departmentId) REFERENCES departments(id)
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    employeeId TEXT NOT NULL,
    date TEXT NOT NULL,
    checkIn TEXT,
    checkOut TEXT,
    status TEXT DEFAULT 'present',
    workHours REAL,
    notes TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS leave_requests (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    employeeId TEXT NOT NULL,
    type TEXT NOT NULL,
    startDate TEXT NOT NULL,
    endDate TEXT NOT NULL,
    days REAL NOT NULL,
    reason TEXT,
    status TEXT DEFAULT 'pending',
    approverId TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS payroll (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    employeeId TEXT NOT NULL,
    period TEXT NOT NULL,
    baseSalary REAL NOT NULL,
    bonus REAL DEFAULT 0,
    deductions REAL DEFAULT 0,
    netPay REAL NOT NULL,
    status TEXT DEFAULT 'draft',
    paidAt TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_employees_tenant ON employees(tenantId);
  CREATE INDEX IF NOT EXISTS idx_employees_dept ON employees(departmentId);
  CREATE INDEX IF NOT EXISTS idx_attendance_emp ON attendance(employeeId);
  CREATE INDEX IF NOT EXISTS idx_leave_emp ON leave_requests(employeeId);
  CREATE INDEX IF NOT EXISTS idx_payroll_emp ON payroll(employeeId);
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
  return "hr_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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

// Get tenantId from cookie or header (simplified for microservice)
function getTenantId(req: any): string | null {
  // In production, this would verify the session cookie
  // For now, accept tenantId from header or default
  const tenantId = req.headers["x-tenant-id"] || req.headers["x-oryxos-tenant"];
  return tenantId || "default-tenant";
}

// ═══════════════════════════════════════════════════════════════
// Seed data (if empty)
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM employees").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";
  const depts = [
    { id: getId(), name: "Engineering", color: "#0078D4", desc: "Product & platform engineering" },
    { id: getId(), name: "People & Culture", color: "#107C10", desc: "HR operations" },
    { id: getId(), name: "Sales", color: "#D83B01", desc: "Revenue & growth" },
    { id: getId(), name: "Finance", color: "#5C2D91", desc: "Accounting & finance" },
  ];

  const insertDept = db.prepare("INSERT INTO departments (id, tenantId, name, description, color) VALUES (?, ?, ?, ?, ?)");
  depts.forEach(d => insertDept.run(d.id, tid, d.name, d.desc, d.color));

  const employees = [
    { no: "EMP-001", first: "Sarah", last: "Al-Mansoori", email: "admin@oryxos.com", dept: depts[0].id, pos: "CEO", type: "full-time", sal: 35000 },
    { no: "EMP-002", first: "Ahmed", last: "Hassan", email: "manager@oryxos.com", dept: depts[0].id, pos: "Operations Manager", type: "full-time", sal: 22000 },
    { no: "EMP-003", first: "Layla", last: "Noor", email: "user@oryxos.com", dept: depts[0].id, pos: "Product Designer", type: "full-time", sal: 16000 },
    { no: "EMP-004", first: "Omar", last: "Khalid", email: "omar@oryxos.com", dept: depts[2].id, pos: "Sales Lead", type: "full-time", sal: 18000 },
    { no: "EMP-005", first: "Fatima", last: "Zahra", email: "fatima@oryxos.com", dept: depts[1].id, pos: "HR Specialist", type: "full-time", sal: 14000 },
    { no: "EMP-006", first: "Yusuf", last: "Rahman", email: "yusuf@oryxos.com", dept: depts[0].id, pos: "Senior Engineer", type: "full-time", sal: 24000 },
    { no: "EMP-007", first: "Maryam", last: "Saleh", email: "maryam@oryxos.com", dept: depts[3].id, pos: "Financial Analyst", type: "full-time", sal: 17000 },
    { no: "EMP-008", first: "Khalid", last: "Ibrahim", email: "khalid@oryxos.com", dept: depts[2].id, pos: "Account Executive", type: "full-time", sal: 15000 },
    { no: "EMP-009", first: "Aisha", last: "Tariq", email: "aisha@oryxos.com", dept: depts[0].id, pos: "Frontend Engineer", type: "contract", sal: 19000 },
    { no: "EMP-010", first: "Bilal", last: "Nasser", email: "bilal@oryxos.com", dept: depts[0].id, pos: "DevOps Engineer", type: "full-time", sal: 21000 },
  ];

  const insertEmp = db.prepare(`INSERT INTO employees (id, tenantId, employeeNo, firstName, lastName, email, phone, departmentId, position, employmentType, status, hireDate, salary, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`);
  employees.forEach(e => {
    insertEmp.run(getId(), tid, e.no, e.first, e.last, e.email, null, e.dept, e.pos, e.type, "2024-01-15", e.sal, "Doha, Qatar");
  });

  console.log(`[hr-service] Seeded ${depts.length} departments and ${employees.length} employees`);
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
    res.end(JSON.stringify({ status: "ok", service: "hr", port: PORT, uptime: process.uptime() }));
    return;
  }

  try {
    // ── Employees ─────────────────────────────────────────
    if (path === "/api/employees" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const deptId = url.searchParams.get("departmentId");
      const status = url.searchParams.get("status");

      let query = "SELECT e.*, d.name as departmentName, d.color as departmentColor FROM employees e LEFT JOIN departments d ON e.departmentId = d.id WHERE e.tenantId = ?";
      const params: any[] = [tid];

      if (q) {
        query += " AND (e.firstName LIKE ? OR e.lastName LIKE ? OR e.email LIKE ? OR e.employeeNo LIKE ?)";
        const pattern = `%${q}%`;
        params.push(pattern, pattern, pattern, pattern);
      }
      if (deptId) { query += " AND e.departmentId = ?"; params.push(deptId); }
      if (status) { query += " AND e.status = ?"; params.push(status); }

      query += " ORDER BY e.createdAt DESC";
      const items = db.prepare(query).all(...params);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/employees" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const empNo = body.employeeNo || `EMP-${Date.now()}`;
      db.prepare(`INSERT INTO employees (id, tenantId, employeeNo, firstName, lastName, email, phone, departmentId, position, employmentType, status, hireDate, salary, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, tid, empNo, body.firstName, body.lastName, body.email, body.phone || null, body.departmentId || null, body.position || null, body.employmentType || "full-time", body.status || "active", body.hireDate || null, body.salary || null, body.location || null);
      const item = db.prepare("SELECT * FROM employees WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    // Single employee
    const empMatch = path.match(/^\/api\/employees\/([^\/]+)$/);
    if (empMatch) {
      const id = empMatch[1];
      if (method === "GET") {
        const item = db.prepare("SELECT e.*, d.name as departmentName, d.color as departmentColor FROM employees e LEFT JOIN departments d ON e.departmentId = d.id WHERE e.id = ? AND e.tenantId = ?").get(id, tid);
        if (!item) { res.writeHead(404, { "Content-Type": "application/json", ...corsHeaders() }); res.end(JSON.stringify({ error: "Not found" })); return; }
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ item }));
        return;
      }
      if (method === "PATCH") {
        const body = await parseBody(req);
        const setValues: any[] = [];
        const fields = ["firstName", "lastName", "email", "phone", "departmentId", "position", "employmentType", "status", "salary", "location", "avatarUrl"];
        const updates: string[] = [];
        fields.forEach(f => {
          if (body[f] !== undefined) {
            updates.push(`${f} = ?`);
            setValues.push(body[f]);
          }
        });
        if (updates.length === 0) { res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() }); res.end(JSON.stringify({ error: "No fields to update" })); return; }
        updates.push("updatedAt = datetime('now')");
        setValues.push(id, tid);
        db.prepare(`UPDATE employees SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
        const item = db.prepare("SELECT * FROM employees WHERE id = ?").get(id);
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ item }));
        return;
      }
      if (method === "DELETE") {
        db.prepare("DELETE FROM employees WHERE id = ? AND tenantId = ?").run(id, tid);
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ ok: true }));
        return;
      }
    }

    // ── Departments ───────────────────────────────────────
    if (path === "/api/departments" && method === "GET") {
      const items = db.prepare("SELECT d.*, (SELECT COUNT(*) FROM employees e WHERE e.departmentId = d.id) as employeeCount FROM departments d WHERE d.tenantId = ? ORDER BY d.name").all(tid);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/departments" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare("INSERT INTO departments (id, tenantId, name, description, color) VALUES (?, ?, ?, ?, ?)").run(id, tid, body.name, body.description || null, body.color || "#0078D4");
      const item = db.prepare("SELECT * FROM departments WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    // ── Attendance ────────────────────────────────────────
    if (path === "/api/attendance" && method === "GET") {
      const items = db.prepare("SELECT a.*, e.firstName, e.lastName, e.employeeNo, d.name as departmentName, d.color as departmentColor FROM attendance a JOIN employees e ON a.employeeId = e.id LEFT JOIN departments d ON e.departmentId = d.id WHERE a.tenantId = ? ORDER BY a.date DESC LIMIT 100").all(tid);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    // ── Leave Requests ────────────────────────────────────
    if (path === "/api/leave" && method === "GET") {
      const items = db.prepare("SELECT l.*, e.firstName, e.lastName, e.employeeNo, d.name as departmentName, d.color as departmentColor FROM leave_requests l JOIN employees e ON l.employeeId = e.id LEFT JOIN departments d ON e.departmentId = d.id WHERE l.tenantId = ? ORDER BY l.createdAt DESC").all(tid);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/leave" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare("INSERT INTO leave_requests (id, tenantId, employeeId, type, startDate, endDate, days, reason, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").run(id, tid, body.employeeId, body.type, body.startDate, body.endDate, body.days, body.reason || null, "pending");
      const item = db.prepare("SELECT * FROM leave_requests WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    if (path === "/api/leave" && method === "PATCH") {
      const body = await parseBody(req);
      db.prepare("UPDATE leave_requests SET status = ?, approverId = ?, updatedAt = datetime('now') WHERE id = ? AND tenantId = ?").run(body.status, body.approverId || null, body.id, tid);
      const item = db.prepare("SELECT * FROM leave_requests WHERE id = ?").get(body.id);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    // ── Payroll ───────────────────────────────────────────
    if (path === "/api/payroll" && method === "GET") {
      const items = db.prepare("SELECT p.*, e.firstName, e.lastName, e.employeeNo, d.name as departmentName, d.color as departmentColor FROM payroll p JOIN employees e ON p.employeeId = e.id LEFT JOIN departments d ON e.departmentId = d.id WHERE p.tenantId = ? ORDER BY p.createdAt DESC").all(tid);
      const totalNet = items.reduce((s: number, p: any) => s + (p.netPay || 0), 0);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items, totalNetPay: totalNet }));
      return;
    }

    // ── Stats ─────────────────────────────────────────────
    if (path === "/api/stats" && method === "GET") {
      const totalEmployees = (db.prepare("SELECT COUNT(*) as c FROM employees WHERE tenantId = ?").get(tid) as any).c;
      const activeEmployees = (db.prepare("SELECT COUNT(*) as c FROM employees WHERE tenantId = ? AND status = 'active'").get(tid) as any).c;
      const onLeave = (db.prepare("SELECT COUNT(*) as c FROM employees WHERE tenantId = ? AND status = 'on-leave'").get(tid) as any).c;
      const pendingLeaves = (db.prepare("SELECT COUNT(*) as c FROM leave_requests WHERE tenantId = ? AND status = 'pending'").get(tid) as any).c;
      const totalDepts = (db.prepare("SELECT COUNT(*) as c FROM departments WHERE tenantId = ?").get(tid) as any).c;
      const payrollResult = db.prepare("SELECT SUM(netPay) as total FROM payroll WHERE tenantId = ? AND status = 'paid'").get(tid) as any;
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({
        totalEmployees, activeEmployees, onLeave, pendingLeaves, totalDepts,
        monthlyPayroll: payrollResult?.total || 0,
      }));
      return;
    }

    // 404
    res.writeHead(404, { "Content-Type": "application/json", ...corsHeaders() });
    res.end(JSON.stringify({ error: "Not found", path }));
  } catch (err: any) {
    console.error("[hr-service] Error:", err);
    res.writeHead(500, { "Content-Type": "application/json", ...corsHeaders() });
    res.end(JSON.stringify({ error: err.message }));
  }
});

server.listen(PORT, () => {
  console.log(`[hr-service] OryxOS HR microservice running on port ${PORT}`);
  console.log(`[hr-service] Database: ${DB_PATH}`);
});

// Graceful shutdown
process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
