/**
 * OryxOS Projects Microservice — Port 3013
 * Independent database for project management (projects, tasks, milestones)
 *
 * Architecture: Each module microservice has its own SQLite database (projects.db)
 * The Next.js frontend calls this via: fetch('/api/projects/...?XTransformPort=3013')
 */

import { createServer } from "http";
import { Database } from "bun:sqlite";

const PORT = 3013;
const DB_PATH = "projects.db";

// ═══════════════════════════════════════════════════════════════
// Database initialization — separate from main app database
// ═══════════════════════════════════════════════════════════════

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    key TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'active',
    priority TEXT DEFAULT 'medium',
    startDate TEXT,
    dueDate TEXT,
    progress INTEGER DEFAULT 0,
    budget REAL,
    color TEXT DEFAULT '#5C2D91',
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    projectId TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo',
    priority TEXT DEFAULT 'medium',
    type TEXT DEFAULT 'task',
    assigneeId TEXT,
    creatorId TEXT,
    dueDate TEXT,
    estimate REAL,
    spent REAL DEFAULT 0,
    "order" INTEGER DEFAULT 0,
    labels TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS milestones (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    projectId TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    dueDate TEXT,
    status TEXT DEFAULT 'planned',
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_projects_tenant ON projects(tenantId);
  CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(projectId);
  CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
  CREATE INDEX IF NOT EXISTS idx_tasks_tenant ON tasks(tenantId);
  CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(projectId);
  CREATE INDEX IF NOT EXISTS idx_milestones_tenant ON milestones(tenantId);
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
  return "prj_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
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

// ═══════════════════════════════════════════════════════════════
// Seed data (if empty)
// ═══════════════════════════════════════════════════════════════

function seedIfEmpty() {
  const count = db.prepare("SELECT COUNT(*) as c FROM projects").get() as any;
  if (count.c > 0) return;

  const tid = "default-tenant";
  const projects = [
    { id: getId(), name: "OryxOS Platform v2", key: "ORYX", desc: "Next-generation multi-tenant SaaS platform rewrite", status: "active", priority: "high", startDate: "2025-01-05", dueDate: "2025-09-30", progress: 65, budget: 250000, color: "#5C2D91" },
    { id: getId(), name: "Mobile App Launch", key: "MOB", desc: "iOS and Android companion apps for OryxOS", status: "active", priority: "high", startDate: "2025-03-01", dueDate: "2025-08-15", progress: 40, budget: 120000, color: "#0078D4" },
    { id: getId(), name: "Enterprise SSO Integration", key: "SSO", desc: "SAML & OIDC integration for enterprise customers", status: "on-hold", priority: "medium", startDate: "2025-02-10", dueDate: "2025-07-20", progress: 25, budget: 45000, color: "#107C10" },
    { id: getId(), name: "AI Assistant Rollout", key: "AI", desc: "In-app AI copilot powered by z-ai-web-dev-sdk", status: "planning", priority: "medium", startDate: "2025-06-01", dueDate: "2025-12-15", progress: 10, budget: 80000, color: "#D83B01" },
  ];

  const insertProject = db.prepare(
    `INSERT INTO projects (id, tenantId, name, key, description, status, priority, startDate, dueDate, progress, budget, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  projects.forEach(p => {
    insertProject.run(p.id, tid, p.name, p.key, p.desc, p.status, p.priority, p.startDate, p.dueDate, p.progress, p.budget, p.color);
  });

  const tasks = [
    { p: 0, title: "Design system audit & token migration", desc: "Migrate all colors to Office 365 palette tokens", status: "done", priority: "high", type: "task", assignee: "EMP-003", estimate: 24, spent: 22, order: 1, labels: ["design", "frontend"] },
    { p: 0, title: "Multi-tenant Prisma schema", desc: "Add tenantId to all models and enforce row-level security", status: "done", priority: "high", type: "task", assignee: "EMP-006", estimate: 32, spent: 30, order: 2, labels: ["backend", "database"] },
    { p: 0, title: "Build microservice framework", desc: "Standardize HR/CRM/ERP/Projects/Finance services", status: "in-progress", priority: "high", type: "task", assignee: "EMP-010", estimate: 40, spent: 26, order: 3, labels: ["backend", "infra"] },
    { p: 0, title: "Dashboard widgets framework", desc: "Pluggable widget system for module dashboards", status: "in-progress", priority: "medium", type: "feature", assignee: "EMP-003", estimate: 28, spent: 12, order: 4, labels: ["frontend"] },
    { p: 0, title: "Audit log service", desc: "Centralized audit logging across modules", status: "todo", priority: "low", type: "task", assignee: null, estimate: 16, spent: 0, order: 5, labels: ["backend"] },
    { p: 1, title: "React Native scaffold", desc: "Set up RN project with navigation & auth", status: "done", priority: "high", type: "task", assignee: "EMP-009", estimate: 20, spent: 22, order: 1, labels: ["mobile"] },
    { p: 1, title: "Offline sync engine", desc: "Local persistence with conflict resolution", status: "in-progress", priority: "high", type: "feature", assignee: "EMP-006", estimate: 48, spent: 18, order: 2, labels: ["mobile", "backend"] },
    { p: 1, title: "Push notifications", desc: "FCM + APNS integration via notification-service", status: "todo", priority: "medium", type: "task", assignee: "EMP-010", estimate: 24, spent: 0, order: 3, labels: ["mobile", "infra"] },
    { p: 1, title: "App Store / Play Store submission", desc: "Prepare listings, screenshots, review process", status: "todo", priority: "low", type: "task", assignee: null, estimate: 12, spent: 0, order: 4, labels: ["release"] },
    { p: 2, title: "SAML 2.0 provider config", desc: "Support Azure AD, Okta, Google Workspace", status: "in-progress", priority: "high", type: "task", assignee: "EMP-010", estimate: 30, spent: 12, order: 1, labels: ["backend", "security"] },
    { p: 2, title: "OIDC discovery & token validation", desc: "Implement standard OIDC flow with PKCE", status: "todo", priority: "medium", type: "feature", assignee: "EMP-006", estimate: 24, spent: 0, order: 2, labels: ["backend", "security"] },
    { p: 3, title: "AI copilot prompt engineering", desc: "Design system prompts for each module", status: "in-progress", priority: "medium", type: "task", assignee: "EMP-003", estimate: 18, spent: 6, order: 1, labels: ["ai"] },
  ];

  const insertTask = db.prepare(
    `INSERT INTO tasks (id, tenantId, projectId, title, description, status, priority, type, assigneeId, creatorId, dueDate, estimate, spent, "order", labels) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  tasks.forEach((t, idx) => {
    const dueDate = new Date(Date.now() + (idx - 4) * 7 * 86400000).toISOString().slice(0, 10);
    insertTask.run(getId(), tid, projects[t.p].id, t.title, t.desc, t.status, t.priority, t.type, t.assignee, "EMP-002", dueDate, t.estimate, t.spent, t.order, JSON.stringify(t.labels));
  });

  const milestones = [
    { p: 0, title: "Platform Alpha", desc: "Internal alpha release with core modules wired up", dueDate: "2025-05-30", status: "done" },
    { p: 0, title: "Platform Beta", desc: "Customer-facing beta with onboarding flow", dueDate: "2025-07-30", status: "in-progress" },
    { p: 1, title: "Mobile MVP", desc: "First TestFlight / Internal beta build", dueDate: "2025-06-15", status: "in-progress" },
    { p: 3, title: "AI Copilot v1", desc: "First release of in-app AI assistant", dueDate: "2025-10-01", status: "planned" },
  ];

  const insertMilestone = db.prepare(
    `INSERT INTO milestones (id, tenantId, projectId, title, description, dueDate, status) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  milestones.forEach(m => {
    insertMilestone.run(getId(), tid, projects[m.p].id, m.title, m.desc, m.dueDate, m.status);
  });

  console.log(`[projects-service] Seeded ${projects.length} projects, ${tasks.length} tasks, ${milestones.length} milestones`);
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
    res.end(JSON.stringify({ status: "ok", service: "projects", port: PORT, uptime: process.uptime() }));
    return;
  }

  try {
    // ── Projects list (with search) ───────────────────────
    if (path === "/api/projects" && method === "GET") {
      const q = url.searchParams.get("q") || "";
      const status = url.searchParams.get("status");
      const priority = url.searchParams.get("priority");

      let query = "SELECT * FROM projects WHERE tenantId = ?";
      const params: any[] = [tid];

      if (q) {
        query += " AND (name LIKE ? OR key LIKE ? OR description LIKE ?)";
        const pattern = `%${q}%`;
        params.push(pattern, pattern, pattern);
      }
      if (status) { query += " AND status = ?"; params.push(status); }
      if (priority) { query += " AND priority = ?"; params.push(priority); }

      query += " ORDER BY createdAt DESC";
      const items = db.prepare(query).all(...params) as any[];

      // Append task counts + milestone counts
      const enriched = items.map(p => {
        const taskCount = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE projectId = ?").get(p.id) as any).c;
        const doneCount = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE projectId = ? AND status = 'done'").get(p.id) as any).c;
        const milestoneCount = (db.prepare("SELECT COUNT(*) as c FROM milestones WHERE projectId = ?").get(p.id) as any).c;
        return { ...p, taskCount, doneTaskCount: doneCount, milestoneCount };
      });

      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items: enriched }));
      return;
    }

    if (path === "/api/projects" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const key = body.key || (body.name || "PRJ").toUpperCase().replace(/\s+/g, "-").slice(0, 6);
      db.prepare(
        `INSERT INTO projects (id, tenantId, name, key, description, status, priority, startDate, dueDate, progress, budget, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.name, key, body.description || null, body.status || "active", body.priority || "medium", body.startDate || null, body.dueDate || null, body.progress || 0, body.budget || null, body.color || "#5C2D91");
      const item = db.prepare("SELECT * FROM projects WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    // Single project (include tasks + milestones)
    const projMatch = path.match(/^\/api\/projects\/([^\/]+)$/);
    if (projMatch) {
      const id = projMatch[1];

      if (method === "GET") {
        const item = db.prepare("SELECT * FROM projects WHERE id = ? AND tenantId = ?").get(id, tid);
        if (!item) {
          res.writeHead(404, { "Content-Type": "application/json", ...corsHeaders() });
          res.end(JSON.stringify({ error: "Not found" }));
          return;
        }
        const tasks = db.prepare("SELECT * FROM tasks WHERE projectId = ? ORDER BY \"order\" ASC, createdAt DESC").all(id);
        const milestones = db.prepare("SELECT * FROM milestones WHERE projectId = ? ORDER BY dueDate ASC").all(id);
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ item, tasks, milestones }));
        return;
      }

      if (method === "PATCH") {
        const body = await parseBody(req);
        const fields = ["name", "key", "description", "status", "priority", "startDate", "dueDate", "progress", "budget", "color"];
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
        updates.push("updatedAt = datetime('now')");
        setValues.push(id, tid);
        db.prepare(`UPDATE projects SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
        const item = db.prepare("SELECT * FROM projects WHERE id = ?").get(id);
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ item }));
        return;
      }

      if (method === "DELETE") {
        db.prepare("DELETE FROM projects WHERE id = ? AND tenantId = ?").run(id, tid);
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ ok: true }));
        return;
      }
    }

    // ── Tasks (filter by projectId, status) ───────────────
    if (path === "/api/tasks" && method === "GET") {
      const projectId = url.searchParams.get("projectId");
      const status = url.searchParams.get("status");
      const assigneeId = url.searchParams.get("assigneeId");

      let query = "SELECT t.*, p.name as projectName, p.key as projectKey FROM tasks t LEFT JOIN projects p ON t.projectId = p.id WHERE t.tenantId = ?";
      const params: any[] = [tid];

      if (projectId) { query += " AND t.projectId = ?"; params.push(projectId); }
      if (status) { query += " AND t.status = ?"; params.push(status); }
      if (assigneeId) { query += " AND t.assigneeId = ?"; params.push(assigneeId); }

      query += " ORDER BY t.\"order\" ASC, t.createdAt DESC LIMIT 500";
      const items = db.prepare(query).all(...params) as any[];
      const enriched = items.map(t => ({ ...t, labels: safeJsonParse(t.labels) }));

      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items: enriched }));
      return;
    }

    if (path === "/api/tasks" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const labels = body.labels ? (Array.isArray(body.labels) ? JSON.stringify(body.labels) : body.labels) : null;
      db.prepare(
        `INSERT INTO tasks (id, tenantId, projectId, title, description, status, priority, type, assigneeId, creatorId, dueDate, estimate, spent, "order", labels) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.projectId, body.title, body.description || null, body.status || "todo", body.priority || "medium", body.type || "task", body.assigneeId || null, body.creatorId || null, body.dueDate || null, body.estimate || null, body.spent || 0, body.order || 0, labels);
      const item = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item: { ...item as any, labels: safeJsonParse((item as any).labels) } }));
      return;
    }

    if (path === "/api/tasks" && method === "PATCH") {
      const body = await parseBody(req);
      const id = body.id;
      if (!id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      const fields = ["title", "description", "status", "priority", "type", "assigneeId", "creatorId", "dueDate", "estimate", "spent", "order"];
      const updates: string[] = [];
      const setValues: any[] = [];
      fields.forEach(f => {
        if (body[f] !== undefined) {
          updates.push(`${f} = ?`);
          setValues.push(body[f]);
        }
      });
      if (body.labels !== undefined) {
        updates.push("labels = ?");
        setValues.push(Array.isArray(body.labels) ? JSON.stringify(body.labels) : body.labels);
      }
      if (updates.length === 0) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "No fields to update" }));
        return;
      }
      updates.push("updatedAt = datetime('now')");
      setValues.push(id, tid);
      db.prepare(`UPDATE tasks SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
      const item = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item: { ...item as any, labels: safeJsonParse((item as any).labels) } }));
      return;
    }

    // ── Milestones ────────────────────────────────────────
    if (path === "/api/milestones" && method === "GET") {
      const projectId = url.searchParams.get("projectId");
      let query = "SELECT m.*, p.name as projectName, p.key as projectKey, p.color as projectColor FROM milestones m LEFT JOIN projects p ON m.projectId = p.id WHERE m.tenantId = ?";
      const params: any[] = [tid];
      if (projectId) { query += " AND m.projectId = ?"; params.push(projectId); }
      query += " ORDER BY m.dueDate ASC";
      const items = db.prepare(query).all(...params);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/milestones" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        "INSERT INTO milestones (id, tenantId, projectId, title, description, dueDate, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).run(id, tid, body.projectId, body.title, body.description || null, body.dueDate || null, body.status || "planned");
      const item = db.prepare("SELECT * FROM milestones WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    if (path === "/api/milestones" && method === "PATCH") {
      const body = await parseBody(req);
      const id = body.id;
      if (!id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      const fields = ["title", "description", "dueDate", "status"];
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
      db.prepare(`UPDATE milestones SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
      const item = db.prepare("SELECT * FROM milestones WHERE id = ?").get(id);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    // ── Stats ─────────────────────────────────────────────
    if (path === "/api/stats" && method === "GET") {
      const totalProjects = (db.prepare("SELECT COUNT(*) as c FROM projects WHERE tenantId = ?").get(tid) as any).c;
      const activeProjects = (db.prepare("SELECT COUNT(*) as c FROM projects WHERE tenantId = ? AND status = 'active'").get(tid) as any).c;
      const totalTasks = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE tenantId = ?").get(tid) as any).c;
      const doneTasks = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE tenantId = ? AND status = 'done'").get(tid) as any).c;
      const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
      const today = new Date().toISOString().slice(0, 10);
      const overdueTasks = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE tenantId = ? AND dueDate < ? AND status != 'done'").get(tid, today) as any).c;
      const totalMilestones = (db.prepare("SELECT COUNT(*) as c FROM milestones WHERE tenantId = ?").get(tid) as any).c;
      const totalBudget = (db.prepare("SELECT COALESCE(SUM(budget), 0) as s FROM projects WHERE tenantId = ?").get(tid) as any).s;

      // Tasks by status
      const tasksByStatus = db.prepare(
        "SELECT status, COUNT(*) as count FROM tasks WHERE tenantId = ? GROUP BY status"
      ).all(tid);

      // Projects by status
      const projectsByStatus = db.prepare(
        "SELECT status, COUNT(*) as count FROM projects WHERE tenantId = ? GROUP BY status"
      ).all(tid);

      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({
        totalProjects,
        activeProjects,
        totalTasks,
        doneTasks,
        completionRate,
        overdueTasks,
        totalMilestones,
        totalBudget,
        tasksByStatus,
        projectsByStatus,
      }));
      return;
    }

    // 404
    res.writeHead(404, { "Content-Type": "application/json", ...corsHeaders() });
    res.end(JSON.stringify({ error: "Not found", path }));
  } catch (err: any) {
    console.error("[projects-service] Error:", err);
    res.writeHead(500, { "Content-Type": "application/json", ...corsHeaders() });
    res.end(JSON.stringify({ error: err.message }));
  }
});

server.listen(PORT, () => {
  console.log(`[projects-service] OryxOS Projects microservice running on port ${PORT}`);
  console.log(`[projects-service] Database: ${DB_PATH}`);
});

// Graceful shutdown
process.on("SIGTERM", () => { server.close(); db.close(); process.exit(0); });
process.on("SIGINT", () => { server.close(); db.close(); process.exit(0); });
