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

  CREATE TABLE IF NOT EXISTS team (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT,
    department TEXT,
    email TEXT,
    avatarColor TEXT DEFAULT '#0078D4',
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS discussions (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    projectId TEXT,
    title TEXT NOT NULL,
    body TEXT,
    category TEXT DEFAULT 'General',
    authorId TEXT,
    authorName TEXT,
    pinned INTEGER DEFAULT 0,
    closed INTEGER DEFAULT 0,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    targetType TEXT NOT NULL,
    targetId TEXT NOT NULL,
    authorId TEXT,
    authorName TEXT,
    body TEXT NOT NULL,
    createdAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS wiki_pages (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    projectId TEXT,
    title TEXT NOT NULL,
    content TEXT,
    category TEXT DEFAULT 'General',
    authorId TEXT,
    authorName TEXT,
    pinned INTEGER DEFAULT 0,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    tenantId TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT,
    type TEXT DEFAULT 'info',
    projectId TEXT,
    authorId TEXT,
    authorName TEXT,
    pinned INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active',
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_projects_tenant ON projects(tenantId);
  CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(projectId);
  CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
  CREATE INDEX IF NOT EXISTS idx_tasks_tenant ON tasks(tenantId);
  CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(projectId);
  CREATE INDEX IF NOT EXISTS idx_milestones_tenant ON milestones(tenantId);
  CREATE INDEX IF NOT EXISTS idx_comments_target ON comments(targetType, targetId);
  CREATE INDEX IF NOT EXISTS idx_discussions_tenant ON discussions(tenantId);
  CREATE INDEX IF NOT EXISTS idx_wiki_tenant ON wiki_pages(tenantId);
  CREATE INDEX IF NOT EXISTS idx_announcements_tenant ON announcements(tenantId);
  CREATE INDEX IF NOT EXISTS idx_team_tenant ON team(tenantId);
`);

// ── Idempotent column migrations (safe on existing databases) ──
function ensureColumn(table: string, col: string, decl: string) {
  const cols = (db.prepare(`PRAGMA table_info(${table})`).all() as any[]).map((c) => c.name);
  if (!cols.includes(col)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${decl}`);
    console.log(`[projects-service] Migrated: added ${table}.${col}`);
  }
}
// PM upgrade: dependencies, subtasks, time tracking, workflow metadata
ensureColumn("tasks", "dependsOn", "TEXT");
ensureColumn("tasks", "subtasks", "TEXT");       // JSON [{id,title,done}]
ensureColumn("tasks", "timeEntries", "TEXT");    // JSON [{userId,userName,hours,date,note}]
ensureColumn("tasks", "estimatedHours", "REAL");
ensureColumn("tasks", "actualHours", "REAL");
ensureColumn("projects", "metadata", "TEXT");    // JSON {workflowStages:[{id,label,color}]}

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

// Task select with project + team (assignee) name resolution
const TASK_SELECT = `
  SELECT t.*, p.name AS projectName, p.key AS projectKey, p.color AS projectColor,
         tm.name AS assigneeName, tm.role AS assigneeRole, tm.avatarColor AS assigneeColor
  FROM tasks t
  LEFT JOIN projects p ON t.projectId = p.id
  LEFT JOIN team tm ON t.assigneeId = tm.id
`;

function parseTask(t: any) {
  return {
    ...t,
    labels: safeJsonParse(t.labels),
    subtasks: safeJsonParse(t.subtasks) || [],
    timeEntries: safeJsonParse(t.timeEntries) || [],
  };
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

// ── Collaboration seed: team, discussions, wiki, announcements ──
// Runs independently of the project seed so existing databases also get data.
function seedCollabIfEmpty() {
  const tid = "default-tenant";
  const isEmpty = (table: string) =>
    (db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get() as any).c === 0;

  // ── Team members (EMP-xxx ids match task assigneeId references) ──
  if (isEmpty("team")) {
    const team = [
      { id: "EMP-001", name: "Fatima Al-Marri", role: "Project Manager", department: "Delivery", email: "fatima.m@oryxos.qa", avatarColor: "#5C2D91" },
      { id: "EMP-002", name: "Ahmed Al-Thani", role: "Engineering Lead", department: "Engineering", email: "ahmed.t@oryxos.qa", avatarColor: "#0078D4" },
      { id: "EMP-003", name: "Priya Sharma", role: "Senior Designer", department: "Design", email: "priya.s@oryxos.qa", avatarColor: "#C239B3" },
      { id: "EMP-004", name: "Khalid Al-Kuwari", role: "DevOps Engineer", department: "Infrastructure", email: "khalid.k@oryxos.qa", avatarColor: "#00838F" },
      { id: "EMP-005", name: "Layla Haddad", role: "QA Engineer", department: "Quality", email: "layla.h@oryxos.qa", avatarColor: "#107C10" },
      { id: "EMP-006", name: "Omar Farouk", role: "Senior Backend Engineer", department: "Engineering", email: "omar.f@oryxos.qa", avatarColor: "#D83B01" },
      { id: "EMP-007", name: "Sara Mansour", role: "Business Analyst", department: "Product", email: "sara.m@oryxos.qa", avatarColor: "#8A6A00" },
      { id: "EMP-008", name: "Hassan Al-Sayed", role: "Financial Controller", department: "Finance", email: "hassan.s@oryxos.qa", avatarColor: "#A4262C" },
      { id: "EMP-009", name: "Maya Fernandez", role: "Mobile Engineer", department: "Engineering", email: "maya.f@oryxos.qa", avatarColor: "#744DA9" },
      { id: "EMP-010", name: "Yousef Al-Emadi", role: "Solutions Architect", department: "Engineering", email: "yousef.e@oryxos.qa", avatarColor: "#038387" },
      { id: "EMP-011", name: "Noura Al-Sulaiti", role: "HR Coordinator", department: "People", email: "noura.a@oryxos.qa", avatarColor: "#CA5010" },
      { id: "EMP-012", name: "Daniel Okoye", role: "Frontend Engineer", department: "Engineering", email: "daniel.o@oryxos.qa", avatarColor: "#6B69D5" },
    ];
    const ins = db.prepare(
      `INSERT INTO team (id, tenantId, name, role, department, email, avatarColor) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    team.forEach((m) => ins.run(m.id, tid, m.name, m.role, m.department, m.email, m.avatarColor));
    console.log(`[projects-service] Seeded ${team.length} team members`);
  }

  // ── Discussions + replies ──
  if (isEmpty("discussions")) {
    const discussions = [
      { title: "Sprint 14 kickoff — scope & priorities", body: "Team, sprint 14 starts Monday. Key goals: close the multi-tenant RLS work, ship the dashboard widgets framework and start offline sync design. Please review the sprint board before the standup and flag any blockers in this thread.", category: "Sprint", author: { id: "EMP-001", name: "Fatima Al-Marri" }, pinned: 1 },
      { title: "Design system audit results", body: "The audit found 42 hard-coded colors outside the token system. I have mapped each to its Office palette replacement in the token migration sheet. Frontend tasks are already created in ORYX — pick them up when you have capacity.", category: "Design", author: { id: "EMP-003", name: "Priya Sharma" }, pinned: 1 },
      { title: "Offline sync engine — conflict resolution strategy", body: "We are leaning toward last-write-wins with per-field merge for checklists and a queue-based retry for mutations. Sharing the RFC doc on the wiki. Comments welcome until Thursday.", category: "Engineering", author: { id: "EMP-006", name: "Omar Farouk" }, pinned: 0 },
      { title: "Weekly demo — Thursday 3 PM", body: "Demo agenda: mobile push notifications, audit log service preview and the new Gantt zoom controls. Bring your builds.", category: "Team", author: { id: "EMP-002", name: "Ahmed Al-Thani" }, pinned: 0 },
    ];
    const insD = db.prepare(
      `INSERT INTO discussions (id, tenantId, title, body, category, authorId, authorName, pinned) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insC = db.prepare(
      `INSERT INTO comments (id, tenantId, targetType, targetId, authorId, authorName, body) VALUES (?, ?, 'discussion', ?, ?, ?, ?)`
    );
    const replies: Record<number, { a: string; n: string; b: string }[]> = {
      0: [
        { a: "EMP-006", n: "Omar Farouk", b: "RLS work is on track, the last policy tests pass in staging. Should close it by Wednesday." },
        { a: "EMP-009", n: "Maya Fernandez", b: "Offline sync design needs the widgets framework API first — flagging a soft dependency." },
        { a: "EMP-001", n: "Fatima Al-Marri", b: "Noted, Maya. I have linked the two tasks so the dependency is visible on the board." },
      ],
      1: [
        { a: "EMP-012", n: "Daniel Okoye", b: "Great audit. I can take the token migration for the dashboard shell this week." },
      ],
      2: [
        { a: "EMP-010", n: "Yousef Al-Emadi", b: "RFC looks solid. One concern: queue-based retry can duplicate mutations on flaky networks — we need idempotency keys." },
        { a: "EMP-006", n: "Omar Farouk", b: "Agreed. Added an idempotency key section to the RFC, thanks Yousef." },
      ],
    };
    discussions.forEach((d, idx) => {
      const id = getId();
      insD.run(id, tid, d.title, d.body, d.category, d.author.id, d.author.name, d.pinned);
      (replies[idx] || []).forEach((r, rIdx) => {
        insC.run(getId(), tid, id, r.a, r.n, r.b);
      });
    });
    console.log(`[projects-service] Seeded ${discussions.length} discussions`);
  }

  // ── Wiki pages ──
  if (isEmpty("wiki_pages")) {
    const pages = [
      { title: "Getting started with Projects", category: "General", body: "## Welcome to Projects\n\nProjects is OryxOS's work management hub. Start here:\n\n- **Projects** — create a project, set priority, dates & budget\n- **Board** — drag tasks across your project's custom workflow\n- **Gantt** — visualize schedules with dependency arrows\n- **Discussions** — decide in the open, not in DMs\n\n### Conventions\n\n1. Every task needs an assignee and a due date before it enters *In Progress*\n2. Log time as you work — timesheets power the weekly report\n3. Use labels (frontend, backend, security) for cross-project filtering" },
      { title: "Workflow & stage definitions", category: "Processes", body: "## Standard workflow\n\n`todo → in-progress → review → done`\n\nAgile teams may switch the project workflow to the **Agile Sprint** preset in Settings → Workflows:\n\n`backlog → sprint → coding → testing → done`\n\n### Rules\n\n- *Review* requires a second reviewer assigned\n- Blocked tasks carry the `blocked` label plus a comment explaining the blocker\n- Workflows are per-project — changes apply to the board instantly" },
      { title: "Time tracking policy", category: "Processes", body: "## Logging time\n\nLog time from any task dialog (Time tab → Log Time) using 0.25h increments.\n\n### Weekly timesheet\n\nTimesheets aggregate logged hours per person per day. Submit by **Friday 4 PM**.\n\n- Estimated vs actual is tracked per task\n- Over-estimation beyond 20% requires a comment\n- Billable tags are coming with the Finance integration" },
      { title: "Release checklist", category: "Engineering", body: "## Pre-release\n\n- [ ] All milestone tasks closed\n- [ ] Smoke test on staging passed\n- [ ] Changelog written\n- [ ] Announcement posted\n\n## Go-live\n\n- [ ] Tag release\n- [ ] Post announcement with highlights\n- [ ] Close the milestone\n\nPaste this checklist into a task's subtasks to track it." },
      { title: "API & integration notes", category: "Engineering", body: "## Projects service (port 3013)\n\nREST endpoints live under `/api/ms/*` through the gateway:\n\n- `GET /api/ms/projects` — list with task counts\n- `GET /api/ms/tasks` — includes subtasks, timeEntries, dependencies\n- `GET /api/ms/discussions` — threaded team discussions\n- `GET /api/ms/timesheets` — flattened time entries\n\nTime entries are stored as JSON arrays on each task and aggregated server-side for timesheets." },
    ];
    const ins = db.prepare(
      `INSERT INTO wiki_pages (id, tenantId, title, content, category, authorId, authorName, pinned) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const authors = [
      { id: "EMP-001", name: "Fatima Al-Marri" },
      { id: "EMP-002", name: "Ahmed Al-Thani" },
      { id: "EMP-001", name: "Fatima Al-Marri" },
      { id: "EMP-006", name: "Omar Farouk" },
      { id: "EMP-010", name: "Yousef Al-Emadi" },
    ];
    pages.forEach((p, i) =>
      ins.run(getId(), tid, p.title, p.body, p.category, authors[i].id, authors[i].name, i === 0 ? 1 : 0)
    );
    console.log(`[projects-service] Seeded ${pages.length} wiki pages`);
  }

  // ── Announcements ──
  if (isEmpty("announcements")) {
    const items = [
      { title: "OryxOS Platform v2 — Beta opening soon", body: "The Platform Beta milestone lands at the end of the month. Customer-facing onboarding ships with SSO, audit logs and the new dashboard widgets. Team leads: confirm your smoke-test owners by Wednesday standup.", type: "success", author: { id: "EMP-001", name: "Fatima Al-Marri" }, pinned: 1 },
      { title: "Scheduled maintenance — Saturday 22:00–00:00", body: "Projects and Messaging services move to WAL snapshotting this weekend. Expect a brief read-only window. Board drafts are saved locally, no data loss expected.", type: "warning", author: { id: "EMP-004", name: "Khalid Al-Kuwari" }, pinned: 0 },
      { title: "Sprint demos move to Thursday", body: "By popular vote the weekly demo is now Thursday 15:00 in Room 2 and on the Meetings channel. Recordings will be posted to the wiki within 24h.", type: "info", author: { id: "EMP-002", name: "Ahmed Al-Thani" }, pinned: 0 },
      { title: "Timesheet reminder", body: "Reminder: submit your weekly timesheet by Friday 16:00. Unsubmitted hours for the previous week will be flagged in the delivery report.", type: "urgent", author: { id: "EMP-008", name: "Hassan Al-Sayed" }, pinned: 0 },
    ];
    const ins = db.prepare(
      `INSERT INTO announcements (id, tenantId, title, body, type, authorId, authorName, pinned) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    items.forEach((a) => ins.run(getId(), tid, a.title, a.body, a.type, a.author.id, a.author.name, a.pinned));
    console.log(`[projects-service] Seeded ${items.length} announcements`);
  }
}

seedIfEmpty();
seedCollabIfEmpty();

// ── Backfill: generate time entries for tasks that have spent hours but no
//    timeEntries (legacy seeds). Idempotent — only touches empty entries. ──
function backfillTimeEntries() {
  const tasks = db.prepare(
    `SELECT id, assigneeId, spent, timeEntries FROM tasks WHERE tenantId = ?`
  ).all("default-tenant") as any[];
  const team = db.prepare(`SELECT id, name FROM team WHERE tenantId = ?`).all("default-tenant") as any[];
  const nameOf = new Map(team.map((m: any) => [m.id, m.name]));
  let updated = 0;
  for (const t of tasks) {
    const existing = safeJsonParse(t.timeEntries);
    if (Array.isArray(existing) && existing.length > 0) continue;
    const spent = Number(t.spent) || 0;
    if (spent <= 0) continue;
    const userName = nameOf.get(t.assigneeId) || "Unassigned";
    const entries: any[] = [];
    let remaining = spent;
    let dayOffset = 1;
    while (remaining > 0.001 && dayOffset <= 9) {
      const chunk = Math.min(remaining, dayOffset % 3 === 0 ? 4 : dayOffset % 2 === 0 ? 3 : 2);
      const d = new Date(Date.now() - dayOffset * 86400000);
      entries.push({
        userId: t.assigneeId || null,
        userName,
        hours: Math.round(chunk * 10) / 10,
        date: d.toISOString().slice(0, 10),
        note: "Progress work",
      });
      remaining -= chunk;
      dayOffset += 1;
    }
    if (entries.length > 0) {
      db.prepare(`UPDATE tasks SET timeEntries = ? WHERE id = ?`).run(JSON.stringify(entries), t.id);
      updated++;
    }
  }
  if (updated > 0) console.log(`[projects-service] Backfilled timeEntries on ${updated} tasks`);
}

backfillTimeEntries();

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

      // Append task counts + milestone counts (+ parse metadata)
      const enriched = items.map(p => {
        const taskCount = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE projectId = ?").get(p.id) as any).c;
        const doneCount = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE projectId = ? AND status = 'done'").get(p.id) as any).c;
        const milestoneCount = (db.prepare("SELECT COUNT(*) as c FROM milestones WHERE projectId = ?").get(p.id) as any).c;
        return { ...p, metadata: safeJsonParse(p.metadata), taskCount, doneTaskCount: doneCount, milestoneCount };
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
        `INSERT INTO projects (id, tenantId, name, key, description, status, priority, startDate, dueDate, progress, budget, color, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.name, key, body.description || null, body.status || "active", body.priority || "medium", body.startDate || null, body.dueDate || null, body.progress || 0, body.budget || null, body.color || "#5C2D91",
        body.metadata ? (typeof body.metadata === "string" ? body.metadata : JSON.stringify(body.metadata)) : null);
      const item = db.prepare("SELECT * FROM projects WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item: { ...item, metadata: safeJsonParse((item as any).metadata) } }));
      return;
    }

    // Bulk template seeding — create milestones + tasks for a project in one
    // transaction (used by the New Project template gallery on the frontend)
    const seedMatch = path.match(/^\/api\/projects\/([^\/]+)\/seed$/);
    if (seedMatch && method === "POST") {
      const pid = seedMatch[1];
      const body = await parseBody(req);
      const parent = db.prepare("SELECT id FROM projects WHERE id = ? AND tenantId = ?").get(pid, tid);
      if (!parent) {
        res.writeHead(404, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "Project not found" }));
        return;
      }
      const milestones: any[] = Array.isArray(body.milestones) ? body.milestones : [];
      const tasks: any[] = Array.isArray(body.tasks) ? body.tasks : [];
      const seed = db.transaction(() => {
        for (const m of milestones) {
          db.prepare(
            `INSERT INTO milestones (id, tenantId, projectId, title, description, dueDate, status) VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).run("msl_" + Math.random().toString(36).substring(2, 12) + Date.now().toString(36), tid, pid,
            String(m.title || "Milestone").slice(0, 200), m.description || null, m.dueDate || null, m.status || "planned");
        }
        let order = 0;
        for (const t of tasks) {
          db.prepare(
            `INSERT INTO tasks (id, tenantId, projectId, title, description, status, priority, type, dueDate, estimate, "order", labels, subtasks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run("tsk_" + Math.random().toString(36).substring(2, 12) + Date.now().toString(36), tid, pid,
            String(t.title || "Task").slice(0, 300), t.description || null, t.status || "todo",
            t.priority || "medium", t.type || "task", t.dueDate || null, t.estimate ?? null,
            t.order ?? order++,
            t.labels ? JSON.stringify(t.labels) : null,
            Array.isArray(t.subtasks) ? JSON.stringify(t.subtasks.map((s: any, i: number) => ({ id: "sub" + i + Math.random().toString(36).slice(2, 6), title: String(s), done: false }))) : null);
        }
      });
      seed();
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ ok: true, milestonesCreated: milestones.length, tasksCreated: tasks.length }));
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
        const tasks = db.prepare("SELECT * FROM tasks WHERE projectId = ? ORDER BY \"order\" ASC, createdAt DESC").all(id).map((t: any) => ({
          ...t, subtasks: safeJsonParse(t.subtasks) || [], timeEntries: safeJsonParse(t.timeEntries) || [],
        }));
        const milestones = db.prepare("SELECT * FROM milestones WHERE projectId = ? ORDER BY dueDate ASC").all(id);
        res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ item: { ...item, metadata: safeJsonParse((item as any).metadata) }, tasks, milestones }));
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
        if (body.metadata !== undefined) {
          updates.push("metadata = ?");
          setValues.push(typeof body.metadata === "string" ? body.metadata : JSON.stringify(body.metadata));
        }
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
        res.end(JSON.stringify({ item: { ...item, metadata: safeJsonParse((item as any).metadata) } }));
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

      let query = TASK_SELECT + " WHERE t.tenantId = ?";
      const params: any[] = [tid];

      if (projectId) { query += " AND t.projectId = ?"; params.push(projectId); }
      if (status) { query += " AND t.status = ?"; params.push(status); }
      if (assigneeId) { query += " AND t.assigneeId = ?"; params.push(assigneeId); }

      query += " ORDER BY t.\"order\" ASC, t.createdAt DESC LIMIT 500";
      const items = (db.prepare(query).all(...params) as any[]).map(parseTask);

      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/tasks" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      const labels = body.labels ? (Array.isArray(body.labels) ? JSON.stringify(body.labels) : body.labels) : null;
      db.prepare(
        `INSERT INTO tasks (id, tenantId, projectId, title, description, status, priority, type, assigneeId, creatorId, dueDate, estimate, spent, "order", labels, dependsOn, subtasks, timeEntries, estimatedHours, actualHours) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.projectId, body.title, body.description || null, body.status || "todo", body.priority || "medium", body.type || "task", body.assigneeId || null, body.creatorId || null, body.dueDate || null, body.estimate || null, body.spent || 0, body.order || 0, labels, body.dependsOn || null,
        body.subtasks ? JSON.stringify(body.subtasks) : null,
        body.timeEntries ? JSON.stringify(body.timeEntries) : null,
        body.estimatedHours ?? null, body.actualHours ?? null);
      const item = db.prepare(TASK_SELECT + " WHERE t.id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item: parseTask(item) }));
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
      const fields = ["title", "description", "status", "priority", "type", "assigneeId", "creatorId", "dueDate", "estimate", "spent", "order", "dependsOn", "estimatedHours", "actualHours"];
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
      if (body.subtasks !== undefined) {
        updates.push("subtasks = ?");
        setValues.push(JSON.stringify(body.subtasks));
      }
      if (body.timeEntries !== undefined) {
        updates.push("timeEntries = ?");
        setValues.push(JSON.stringify(body.timeEntries));
      }
      if (updates.length === 0) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "No fields to update" }));
        return;
      }
      updates.push("updatedAt = datetime('now')");
      setValues.push(id, tid);
      db.prepare(`UPDATE tasks SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
      const item = db.prepare(TASK_SELECT + " WHERE t.id = ?").get(id);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item: parseTask(item) }));
      return;
    }

    // ── Task delete ───────────────────────────────────────
    if (path === "/api/tasks" && method === "DELETE") {
      const body = await parseBody(req);
      if (!body.id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      db.prepare("DELETE FROM tasks WHERE id = ? AND tenantId = ?").run(body.id, tid);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ ok: true }));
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

    // ── Milestone delete ──────────────────────────────────
    if (path === "/api/milestones" && method === "DELETE") {
      const body = await parseBody(req);
      if (!body.id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      db.prepare("DELETE FROM milestones WHERE id = ? AND tenantId = ?").run(body.id, tid);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    // ── Team (assignee directory) ─────────────────────────
    if (path === "/api/team" && method === "GET") {
      const items = db.prepare(
        "SELECT id, name, role, department, email, avatarColor FROM team WHERE tenantId = ? ORDER BY name ASC"
      ).all(tid);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    // ── Discussions (project chat / forum) ────────────────
    if (path === "/api/discussions" && method === "GET") {
      const projectId = url.searchParams.get("projectId");
      const includeReplies = url.searchParams.get("replies");
      let query = "SELECT d.*, p.name as projectName, p.key as projectKey, p.color as projectColor FROM discussions d LEFT JOIN projects p ON d.projectId = p.id WHERE d.tenantId = ?";
      const params: any[] = [tid];
      if (projectId) { query += " AND d.projectId = ?"; params.push(projectId); }
      query += " ORDER BY d.pinned DESC, d.createdAt DESC";
      const items = db.prepare(query).all(...params) as any[];
      if (includeReplies === "1") {
        const replyStmt = db.prepare("SELECT * FROM comments WHERE targetType = 'discussion' AND targetId = ? ORDER BY createdAt ASC");
        for (const d of items) d.replies = replyStmt.all(d.id);
      }
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/discussions" && method === "POST") {
      const body = await parseBody(req);
      const id = getId();
      db.prepare(
        `INSERT INTO discussions (id, tenantId, projectId, title, body, category, authorId, authorName, pinned) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.projectId || null, body.title, body.body || null, body.category || "General", body.authorId || null, body.authorName || null, body.pinned ? 1 : 0);
      const item = db.prepare("SELECT d.*, p.name as projectName, p.key as projectKey FROM discussions d LEFT JOIN projects p ON d.projectId = p.id WHERE d.id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item: { ...(item as any), replies: [] } }));
      return;
    }

    if (path === "/api/discussions" && method === "PATCH") {
      const body = await parseBody(req);
      if (!body.id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      const fields = ["title", "body", "category", "projectId"];
      const updates: string[] = [];
      const setValues: any[] = [];
      fields.forEach(f => {
        if (body[f] !== undefined) { updates.push(`${f} = ?`); setValues.push(body[f]); }
      });
      if (body.pinned !== undefined) { updates.push("pinned = ?"); setValues.push(body.pinned ? 1 : 0); }
      if (body.closed !== undefined) { updates.push("closed = ?"); setValues.push(body.closed ? 1 : 0); }
      if (updates.length === 0) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "No fields to update" }));
        return;
      }
      updates.push("updatedAt = datetime('now')");
      setValues.push(body.id, tid);
      db.prepare(`UPDATE discussions SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
      const item = db.prepare("SELECT * FROM discussions WHERE id = ?").get(body.id);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    if (path === "/api/discussions" && method === "DELETE") {
      const body = await parseBody(req);
      if (!body.id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      db.prepare("DELETE FROM comments WHERE targetType = 'discussion' AND targetId = ?").run(body.id);
      db.prepare("DELETE FROM discussions WHERE id = ? AND tenantId = ?").run(body.id, tid);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    // ── Comments (task/project comments & discussion replies) ──
    if (path === "/api/comments" && method === "GET") {
      const targetType = url.searchParams.get("targetType");
      const targetId = url.searchParams.get("targetId");
      let query = "SELECT * FROM comments WHERE tenantId = ?";
      const params: any[] = [tid];
      if (targetType) { query += " AND targetType = ?"; params.push(targetType); }
      if (targetId) { query += " AND targetId = ?"; params.push(targetId); }
      query += " ORDER BY createdAt ASC";
      const items = db.prepare(query).all(...params);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/comments" && method === "POST") {
      const body = await parseBody(req);
      if (!body.targetType || !body.targetId || !body.body) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "targetType, targetId and body are required" }));
        return;
      }
      const id = getId();
      db.prepare(
        `INSERT INTO comments (id, tenantId, targetType, targetId, authorId, authorName, body) VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.targetType, body.targetId, body.authorId || null, body.authorName || null, body.body);
      const item = db.prepare("SELECT * FROM comments WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    if (path === "/api/comments" && method === "DELETE") {
      const body = await parseBody(req);
      if (!body.id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      db.prepare("DELETE FROM comments WHERE id = ? AND tenantId = ?").run(body.id, tid);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    // ── Wiki ──────────────────────────────────────────────
    if (path === "/api/wiki" && method === "GET") {
      const projectId = url.searchParams.get("projectId");
      let query = "SELECT w.*, p.name as projectName, p.key as projectKey FROM wiki_pages w LEFT JOIN projects p ON w.projectId = p.id WHERE w.tenantId = ?";
      const params: any[] = [tid];
      if (projectId) { query += " AND w.projectId = ?"; params.push(projectId); }
      query += " ORDER BY w.pinned DESC, w.updatedAt DESC";
      const items = db.prepare(query).all(...params);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/wiki" && method === "POST") {
      const body = await parseBody(req);
      if (!body.title) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "title required" }));
        return;
      }
      const id = getId();
      db.prepare(
        `INSERT INTO wiki_pages (id, tenantId, projectId, title, content, category, authorId, authorName, pinned) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.projectId || null, body.title, body.content || "", body.category || "General", body.authorId || null, body.authorName || null, body.pinned ? 1 : 0);
      const item = db.prepare("SELECT * FROM wiki_pages WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    if (path === "/api/wiki" && method === "PATCH") {
      const body = await parseBody(req);
      if (!body.id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      const fields = ["title", "content", "category", "projectId"];
      const updates: string[] = [];
      const setValues: any[] = [];
      fields.forEach(f => {
        if (body[f] !== undefined) { updates.push(`${f} = ?`); setValues.push(body[f]); }
      });
      if (body.pinned !== undefined) { updates.push("pinned = ?"); setValues.push(body.pinned ? 1 : 0); }
      if (updates.length === 0) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "No fields to update" }));
        return;
      }
      updates.push("updatedAt = datetime('now')");
      setValues.push(body.id, tid);
      db.prepare(`UPDATE wiki_pages SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
      const item = db.prepare("SELECT * FROM wiki_pages WHERE id = ?").get(body.id);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    if (path === "/api/wiki" && method === "DELETE") {
      const body = await parseBody(req);
      if (!body.id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      db.prepare("DELETE FROM wiki_pages WHERE id = ? AND tenantId = ?").run(body.id, tid);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    // ── Announcements ─────────────────────────────────────
    if (path === "/api/announcements" && method === "GET") {
      const status = url.searchParams.get("status");
      const projectId = url.searchParams.get("projectId");
      let query = "SELECT a.*, p.name as projectName, p.key as projectKey FROM announcements a LEFT JOIN projects p ON a.projectId = p.id WHERE a.tenantId = ?";
      const params: any[] = [tid];
      if (status) { query += " AND a.status = ?"; params.push(status); }
      if (projectId) { query += " AND a.projectId = ?"; params.push(projectId); }
      query += " ORDER BY a.pinned DESC, a.createdAt DESC";
      const items = db.prepare(query).all(...params);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items }));
      return;
    }

    if (path === "/api/announcements" && method === "POST") {
      const body = await parseBody(req);
      if (!body.title) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "title required" }));
        return;
      }
      const id = getId();
      db.prepare(
        `INSERT INTO announcements (id, tenantId, title, body, type, projectId, authorId, authorName, pinned) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, tid, body.title, body.body || "", body.type || "info", body.projectId || null, body.authorId || null, body.authorName || null, body.pinned ? 1 : 0);
      const item = db.prepare("SELECT * FROM announcements WHERE id = ?").get(id);
      res.writeHead(201, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    if (path === "/api/announcements" && method === "PATCH") {
      const body = await parseBody(req);
      if (!body.id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      const fields = ["title", "body", "type", "projectId", "status"];
      const updates: string[] = [];
      const setValues: any[] = [];
      fields.forEach(f => {
        if (body[f] !== undefined) { updates.push(`${f} = ?`); setValues.push(body[f]); }
      });
      if (body.pinned !== undefined) { updates.push("pinned = ?"); setValues.push(body.pinned ? 1 : 0); }
      if (updates.length === 0) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "No fields to update" }));
        return;
      }
      updates.push("updatedAt = datetime('now')");
      setValues.push(body.id, tid);
      db.prepare(`UPDATE announcements SET ${updates.join(", ")} WHERE id = ? AND tenantId = ?`).run(...setValues);
      const item = db.prepare("SELECT * FROM announcements WHERE id = ?").get(body.id);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ item }));
      return;
    }

    if (path === "/api/announcements" && method === "DELETE") {
      const body = await parseBody(req);
      if (!body.id) {
        res.writeHead(400, { "Content-Type": "application/json", ...corsHeaders() });
        res.end(JSON.stringify({ error: "id required" }));
        return;
      }
      db.prepare("DELETE FROM announcements WHERE id = ? AND tenantId = ?").run(body.id, tid);
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    // ── Timesheets (flattened time entries) ───────────────
    if (path === "/api/timesheets" && method === "GET") {
      const rows = db.prepare(
        TASK_SELECT + " WHERE t.tenantId = ?"
      ).all(tid) as any[];
      const entries: any[] = [];
      for (const t of rows) {
        const parsed = parseTask(t);
        for (const e of parsed.timeEntries || []) {
          entries.push({
            taskId: parsed.id,
            taskTitle: parsed.title,
            taskStatus: parsed.status,
            projectId: parsed.projectId,
            projectKey: parsed.projectKey,
            projectName: parsed.projectName,
            userId: e.userId || null,
            userName: e.userName || parsed.assigneeName || "Unassigned",
            date: e.date || null,
            hours: Number(e.hours) || 0,
            note: e.note || "",
          });
        }
      }
      entries.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      res.writeHead(200, { "Content-Type": "application/json", ...corsHeaders() });
      res.end(JSON.stringify({ items: entries }));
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
