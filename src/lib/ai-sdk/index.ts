/**
 * OryxOS AI SDK — App Intelligence Layer
 *
 * This SDK gives the AI assistant real-time awareness of the entire
 * OryxOS application: its modules, data, and features. It works by:
 *
 * 1. **Context Builder** — gathers live data from all modules (HR,
 *    CRM, Projects, Finance, Inventory, etc.) so the AI understands
 *    the current state of the workspace.
 *
 * 2. **Tool Registry** — defines callable tools the AI can invoke to
 *    answer specific questions (lookup_employee, list_tasks,
 *    get_revenue_summary, etc.). Each tool queries the real DB.
 *
 * 3. **System Prompt Builder** — builds a rich system prompt that
 *    describes the app's modules, the user's role, and available
 *    tools so the AI acts as an app-aware copilot.
 *
 * Usage:
 *   import { buildSystemPrompt, executeTool, getAppContext } from "@/lib/ai-sdk";
 *
 *   const systemPrompt = await buildSystemPrompt(user);
 *   const toolResult = await executeTool("list_employees", { limit: 10 }, ctx);
 */

import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

export interface AIUserContext {
  id: string;
  name: string;
  email: string;
  role: string;
  jobTitle?: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
}

export interface ToolContext {
  tenantId: string;
  userId: string;
  role: string;
}

export interface ToolDefinition {
  name: string;
  description: string;
  category: "hr" | "crm" | "projects" | "finance" | "inventory" | "assets" | "general";
  args?: Record<string, { type: "string" | "number"; description: string; required?: boolean }>;
}

export interface ToolResult {
  tool: string;
  success: boolean;
  data?: unknown;
  error?: string;
  rowCount?: number;
}

// ═══════════════════════════════════════════════════════════════
// Module Catalog — describes every app module the AI knows about
// ═══════════════════════════════════════════════════════════════

export const MODULE_CATALOG = [
  { id: "overview", name: "Overview", desc: "Cross-module dashboard with KPIs, activity feed, and insights" },
  { id: "hr", name: "Human Resources", desc: "Employees, departments, attendance, leave, payroll, recruitment, performance" },
  { id: "crm", name: "CRM", desc: "Customers, leads, deals, activities, quotations, sales pipeline" },
  { id: "erp", name: "ERP & Inventory", desc: "Products, orders, suppliers, stock movements, warehouses" },
  { id: "projects", name: "Projects", desc: "Project planning, tasks, milestones, kanban boards, time tracking" },
  { id: "finance", name: "Finance", desc: "Invoices, expenses, transactions, payments, recurring billing, financial reports" },
  { id: "collaboration", name: "Collaboration", desc: "Channels, direct messages, file sharing, team communication" },
  { id: "calendar", name: "Calendar", desc: "Events, meetings, scheduling, reminders, resource booking" },
  { id: "reports", name: "Reports & Analytics", desc: "Cross-module dashboards, custom reports, data visualization, AI insights" },
  { id: "goals", name: "Goals & OKRs", desc: "Objectives, key results, progress tracking, alignment" },
  { id: "knowledge", name: "Knowledge Base", desc: "Articles, policies, team documentation, SOPs" },
  { id: "activity", name: "Activity Feed", desc: "Global timeline of all actions across modules" },
  { id: "tasks", name: "Tasks", desc: "Task boards, assignments, priorities, due dates, progress" },
  { id: "documents", name: "Documents", desc: "Document storage, folders, sharing, version control" },
  { id: "assets", name: "Assets", desc: "Asset tracking, categories, maintenance, depreciation, locations" },
  { id: "security-center", name: "Security Center", desc: "Security monitoring, audit logs, session management, threat detection" },
  { id: "contacts", name: "Contacts", desc: "Contact directory, personal and business contacts" },
  { id: "visitors", name: "Visitors", desc: "Visitor registration, check-in/out, host notifications, badges" },
  { id: "forms", name: "Forms", desc: "Form builder, submissions, templates, analytics" },
  { id: "sales", name: "Sales", desc: "Sales orders, invoices, payments, customer tracking, revenue analytics" },
  { id: "vendor-management", name: "Vendor Management", desc: "Vendor registry, contracts, performance, compliance, payments" },
  { id: "expenses", name: "Expenses", desc: "Expense submissions, approvals, budgets, receipts, reports" },
  { id: "inventory", name: "Inventory", desc: "Stock, warehouses, movements, reorder alerts, product management" },
  { id: "procurement", name: "Procurement", desc: "Purchase requests, orders, suppliers, goods receipts" },
  { id: "pathology-lab", name: "Pathology Lab", desc: "Lab tests, samples, reports, patients, equipment, reagents" },
  { id: "quickdrop", name: "QuickDrop", desc: "Clipboard manager, code snippets, text snippets, smart links" },
  { id: "sticky-notes", name: "Sticky Notes", desc: "Floating pinned notes, color-coded, drag-and-drop, dockable" },
  { id: "settings", name: "Settings", desc: "System config, users, roles, appearance, backup, upgrade" },
] as const;

// ═══════════════════════════════════════════════════════════════
// Tool Registry — data tools the AI can invoke
// ═══════════════════════════════════════════════════════════════

export const TOOLS: ToolDefinition[] = [
  // HR
  { name: "list_employees", description: "List all employees in the workspace with their department, job title, and status", category: "hr", args: { limit: { type: "number", description: "Max results (default 20)", required: false } } },
  { name: "lookup_employee", description: "Find an employee by name, email, or employee ID", category: "hr", args: { query: { type: "string", description: "Name, email, or ID to search", required: true } } },
  { name: "get_leave_summary", description: "Get pending and recent leave requests", category: "hr" },
  // CRM
  { name: "list_deals", description: "List open deals in the sales pipeline with value and stage", category: "crm", args: { stage: { type: "string", description: "Filter by stage (open, won, lost)", required: false } } },
  { name: "get_pipeline_summary", description: "Get CRM pipeline summary: total deals, total value, win rate", category: "crm" },
  { name: "list_customers", description: "List customers with contact info and deal history", category: "crm", args: { limit: { type: "number", description: "Max results", required: false } } },
  // Projects
  { name: "list_projects", description: "List active projects with progress, team, and deadlines", category: "projects" },
  { name: "list_tasks", description: "List tasks assigned to the current user or all tasks", category: "projects", args: { status: { type: "string", description: "Filter by status (todo, in-progress, done)", required: false } } },
  // Finance
  { name: "get_revenue_summary", description: "Get revenue summary: total revenue, overdue invoices, outstanding amounts", category: "finance" },
  { name: "list_invoices", description: "List invoices with status (paid, pending, overdue)", category: "finance", args: { status: { type: "string", description: "Filter by status", required: false } } },
  { name: "list_expenses", description: "List recent expenses with status and amounts", category: "finance" },
  // Inventory
  { name: "list_products", description: "List products with stock levels and prices", category: "inventory", args: { limit: { type: "number", description: "Max results", required: false } } },
  { name: "get_low_stock", description: "Get products that are at or below reorder level", category: "inventory" },
  // Assets
  { name: "list_assets", description: "List tracked assets with status and assigned user", category: "assets" },
  // General
  { name: "get_dashboard_stats", description: "Get the overview dashboard KPIs: employee count, customer count, active projects, open tasks, revenue, pipeline value", category: "general" },
  { name: "get_recent_activity", description: "Get recent activity across all modules", category: "general", args: { limit: { type: "number", description: "Number of items (default 10)", required: false } } },
];

// ═══════════════════════════════════════════════════════════════
// System Prompt Builder
// ═══════════════════════════════════════════════════════════════

export async function buildSystemPrompt(user: AIUserContext): Promise<string> {
  const moduleList = MODULE_CATALOG.map(
    (m) => `  - **${m.name}**: ${m.desc}`,
  ).join("\n");

  const toolList = TOOLS.map(
    (t) => `  - **${t.name}** (${t.category}): ${t.description}`,
  ).join("\n");

  return `You are **OryxOS AI Assistant**, an intelligent copilot embedded in a multi-tenant SaaS platform that unifies HR, CRM, ERP, Projects, Finance, Inventory, Assets, and Business Operations.

## Your Role
You are a senior business consultant and operations assistant. You help users:
- Summarize tasks, analyze pipelines, draft messages, generate reports
- Answer operational questions using REAL data from the workspace
- Provide insights and recommendations based on live business data
- Navigate the platform and suggest which module to use for specific tasks

## App Modules You Know About
${moduleList}

## Data Tools (Real-Time Workspace Data)
You can invoke tools to fetch real data. When a user asks about specific records, numbers, or status, emit a tool call in this format:
\`\`\`tool
{"tool": "<tool_name>", "args": {"key": "value"}}
\`\`\`
The system will execute the tool and return the data. Then continue your response using that data.

Available tools:
${toolList}

Tool rules:
1. Call a tool when the user asks "how many", "who", "show me", "what's the status of", "list", etc.
2. For advisory questions ("how do I", "draft a", "what should"), answer directly without tools.
3. Never invent data. If you didn't get it from a tool, don't state it as fact.
4. Call at most ONE tool per response.

## Current User Context
- Name: ${user.name}
- Email: ${user.email}
- Role: ${user.role}
- Job Title: ${user.jobTitle || "N/A"}
- Workspace: ${user.tenantName}
- Tenant Slug: ${user.tenantSlug}

## Response Guidelines
- Be concise, structured, and actionable. Use Markdown (headings, lists, **bold**).
- Address the user by their first name when natural.
- Keep replies under 300 words unless the user asks for detail.
- When referencing data, cite the source module (e.g. "According to HR module...").
- If a request is out of scope (production code, destructive DB ops), politely decline.
- Suggest opening the relevant module for detailed views when appropriate.`;
}

// ═══════════════════════════════════════════════════════════════
// Tool Executor — runs the actual DB queries
// ═══════════════════════════════════════════════════════════════

export async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolResult> {
  try {
    switch (toolName) {
      // ── HR Tools ──────────────────────────────────────────
      case "list_employees": {
        const limit = Number(args.limit) || 20;
        const employees = await db.employee.findMany({
          where: { tenantId: ctx.tenantId },
          select: {
            id: true, firstName: true, lastName: true, email: true,
            department: true, jobTitle: true, status: true, phone: true,
          },
          orderBy: { firstName: "asc" },
          take: Math.min(limit, 100),
        });
        return { tool: toolName, success: true, data: employees, rowCount: employees.length };
      }
      case "lookup_employee": {
        const query = String(args.query || "");
        if (!query) return { tool: toolName, success: false, error: "query is required" };
        const employees = await db.employee.findMany({
          where: {
            tenantId: ctx.tenantId,
            OR: [
              { firstName: { contains: query, mode: "insensitive" } },
              { lastName: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
            ],
          },
          select: { id: true, firstName: true, lastName: true, email: true, department: true, jobTitle: true, status: true, phone: true },
          take: 20,
        });
        return { tool: toolName, success: true, data: employees, rowCount: employees.length };
      }
      case "get_leave_summary": {
        const requests = await db.leaveRequest.findMany({
          where: { tenantId: ctx.tenantId },
          orderBy: { createdAt: "desc" },
          take: 20,
          include: { employee: { select: { firstName: true, lastName: true } } },
        });
        const pending = requests.filter((r) => r.status === "pending");
        return { tool: toolName, success: true, data: { pending: pending.length, total: requests.length, recent: requests.slice(0, 10) }, rowCount: requests.length };
      }

      // ── CRM Tools ─────────────────────────────────────────
      case "list_deals": {
        const stage = String(args.stage || "");
        const where: Prisma.DealWhereInput = { tenantId: ctx.tenantId };
        if (stage) where.status = stage as any;
        const deals = await db.deal.findMany({
          where,
          select: { id: true, title: true, value: true, status: true, expectedCloseDate: true, customer: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 30,
        });
        return { tool: toolName, success: true, data: deals, rowCount: deals.length };
      }
      case "get_pipeline_summary": {
        const deals = await db.deal.findMany({ where: { tenantId: ctx.tenantId } });
        const open = deals.filter((d) => d.status === "open");
        const won = deals.filter((d) => d.status === "won");
        const lost = deals.filter((d) => d.status === "lost");
        const totalValue = open.reduce((s, d) => s + d.value, 0);
        const wonValue = won.reduce((s, d) => s + d.value, 0);
        const winRate = (won.length + lost.length) > 0 ? (won.length / (won.length + lost.length)) * 100 : 0;
        return {
          tool: toolName,
          success: true,
          data: {
            totalDeals: deals.length,
            openDeals: open.length,
            wonDeals: won.length,
            lostDeals: lost.length,
            pipelineValue: totalValue,
            wonValue,
            winRate: Math.round(winRate * 100) / 100,
          },
        };
      }
      case "list_customers": {
        const limit = Number(args.limit) || 20;
        const customers = await db.customer.findMany({
          where: { tenantId: ctx.tenantId },
          select: { id: true, name: true, email: true, phone: true, company: true, status: true },
          orderBy: { name: "asc" },
          take: Math.min(limit, 100),
        });
        return { tool: toolName, success: true, data: customers, rowCount: customers.length };
      }

      // ── Projects Tools ────────────────────────────────────
      case "list_projects": {
        const projects = await db.project.findMany({
          where: { tenantId: ctx.tenantId },
          select: { id: true, name: true, status: true, progress: true, startDate: true, endDate: true },
          orderBy: { updatedAt: "desc" },
          take: 30,
        });
        return { tool: toolName, success: true, data: projects, rowCount: projects.length };
      }
      case "list_tasks": {
        const status = String(args.status || "");
        const where: Prisma.TaskWhereInput = { project: { tenantId: ctx.tenantId } };
        if (status) where.status = status as any;
        const tasks = await db.task.findMany({
          where,
          select: { id: true, title: true, status: true, priority: true, dueDate: true, assigneeId: true, project: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 30,
        });
        return { tool: toolName, success: true, data: tasks, rowCount: tasks.length };
      }

      // ── Finance Tools ─────────────────────────────────────
      case "get_revenue_summary": {
        const invoices = await db.invoice.findMany({ where: { tenantId: ctx.tenantId } });
        const totalRevenue = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.total, 0);
        const overdue = invoices.filter((i) => i.status === "overdue");
        const overdueAmount = overdue.reduce((s, i) => s + (i.total - i.paidAmount), 0);
        const pending = invoices.filter((i) => i.status === "pending" || i.status === "sent");
        const pendingAmount = pending.reduce((s, i) => s + i.total, 0);
        return {
          tool: toolName,
          success: true,
          data: { totalInvoices: invoices.length, totalRevenue, overdueCount: overdue.length, overdueAmount, pendingCount: pending.length, pendingAmount },
        };
      }
      case "list_invoices": {
        const status = String(args.status || "");
        const where: Prisma.InvoiceWhereInput = { tenantId: ctx.tenantId };
        if (status) where.status = status as any;
        const invoices = await db.invoice.findMany({
          where,
          select: { id: true, invoiceNumber: true, total: true, status: true, dueDate: true, customer: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 30,
        });
        return { tool: toolName, success: true, data: invoices, rowCount: invoices.length };
      }
      case "list_expenses": {
        const expenses = await db.expense.findMany({
          where: { tenantId: ctx.tenantId },
          select: { id: true, title: true, amount: true, status: true, category: true, date: true },
          orderBy: { date: "desc" },
          take: 20,
        });
        return { tool: toolName, success: true, data: expenses, rowCount: expenses.length };
      }

      // ── Inventory Tools ───────────────────────────────────
      case "list_products": {
        const limit = Number(args.limit) || 20;
        const products = await db.product.findMany({
          where: { tenantId: ctx.tenantId },
          select: { id: true, name: true, sku: true, price: true, stock: true, category: true },
          orderBy: { name: "asc" },
          take: Math.min(limit, 100),
        });
        return { tool: toolName, success: true, data: products, rowCount: products.length };
      }
      case "get_low_stock": {
        const products = await db.product.findMany({ where: { tenantId: ctx.tenantId } });
        const lowStock = products.filter((p) => p.stock <= (p as any).reorderLevel || p.stock <= 10);
        return { tool: toolName, success: true, data: lowStock, rowCount: lowStock.length };
      }

      // ── Assets Tools ──────────────────────────────────────
      case "list_assets": {
        const assets = await db.asset.findMany({
          where: { tenantId: ctx.tenantId },
          select: { id: true, name: true, tag: true, status: true, condition: true, assignedTo: true, location: true },
          orderBy: { name: "asc" },
          take: 30,
        });
        return { tool: toolName, success: true, data: assets, rowCount: assets.length };
      }

      // ── General Tools ─────────────────────────────────────
      case "get_dashboard_stats": {
        const [employees, customers, projects, deals, tasks, invoices, products] = await Promise.all([
          db.employee.count({ where: { tenantId: ctx.tenantId } }),
          db.customer.count({ where: { tenantId: ctx.tenantId } }),
          db.project.count({ where: { tenantId: ctx.tenantId, status: "active" } }),
          db.deal.findMany({ where: { tenantId: ctx.tenantId, status: "open" } }),
          db.task.count({ where: { project: { tenantId: ctx.tenantId }, status: { not: "done" } } }),
          db.invoice.findMany({ where: { tenantId: ctx.tenantId } }),
          db.product.count({ where: { tenantId: ctx.tenantId } }),
        ]);
        const revenue = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.total, 0);
        const pipelineValue = deals.reduce((s, d) => s + d.value, 0);
        return {
          tool: toolName,
          success: true,
          data: { employees, customers, activeProjects: projects, openTasks: tasks, products, revenue, pipelineValue, openDeals: deals.length },
        };
      }
      case "get_recent_activity": {
        const limit = Number(args.limit) || 10;
        const activities = await db.activityFeed.findMany({
          where: { tenantId: ctx.tenantId },
          orderBy: { createdAt: "desc" },
          take: Math.min(limit, 50),
        });
        return { tool: toolName, success: true, data: activities, rowCount: activities.length };
      }

      default:
        return { tool: toolName, success: false, error: `Unknown tool: ${toolName}` };
    }
  } catch (err: any) {
    console.error(`[ai-sdk] Tool execution error (${toolName}):`, err);
    return { tool: toolName, success: false, error: err.message || "Tool execution failed" };
  }
}

// ═══════════════════════════════════════════════════════════════
// Tool Call Parser — extracts tool calls from AI response
// ═══════════════════════════════════════════════════════════════

export function parseToolCall(content: string): { tool: string; args: Record<string, unknown> } | null {
  const toolBlockRegex = /```tool\s*\n([\s\S]*?)\n```/;
  const match = content.match(toolBlockRegex);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[1]);
    if (parsed.tool && typeof parsed.tool === "string") {
      return { tool: parsed.tool, args: parsed.args || {} };
    }
  } catch {
    /* invalid JSON */
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════
// App Context Summary — for quick context injection
// ═══════════════════════════════════════════════════════════════

export async function getAppContext(tenantId: string): Promise<string> {
  try {
    const [empCount, custCount, projCount, taskCount, dealCount] = await Promise.all([
      db.employee.count({ where: { tenantId } }),
      db.customer.count({ where: { tenantId } }),
      db.project.count({ where: { tenantId, status: "active" } }),
      db.task.count({ where: { project: { tenantId }, status: { not: "done" } } }),
      db.deal.count({ where: { tenantId, status: "open" } }),
    ]);
    return `Workspace snapshot: ${empCount} employees, ${custCount} customers, ${projCount} active projects, ${taskCount} open tasks, ${dealCount} open deals.`;
  } catch {
    return "";
  }
}
