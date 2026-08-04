import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tid = user.tenantId;
  const { searchParams } = new URL(req.url);
  const limit = parseInt(searchParams.get("limit") || "50");
  const filter = searchParams.get("filter") || "all"; // all | hr | crm | erp | projects | finance | collaboration

  // Gather recent items from multiple sources, each tagged with a module + icon + color
  const [
    activities,
    deals,
    tasks,
    messages,
    invoices,
    expenses,
    leaveRequests,
    goals,
    articles,
    orders,
    projects,
    employees,
  ] = await Promise.all([
    db.activity.findMany({ where: { tenantId: tid }, include: { user: true, customer: true }, orderBy: { createdAt: "desc" }, take: 10 }),
    db.deal.findMany({ where: { tenantId: tid }, include: { customer: true }, orderBy: { updatedAt: "desc" }, take: 8 }),
    db.task.findMany({ where: { project: { tenantId: tid } }, include: { assignee: true, project: true }, orderBy: { updatedAt: "desc" }, take: 10 }),
    db.message.findMany({ where: { channel: { tenantId: tid } }, include: { user: true, channel: true }, orderBy: { createdAt: "desc" }, take: 10 }),
    db.invoice.findMany({ where: { tenantId: tid }, orderBy: { updatedAt: "desc" }, take: 5 }),
    db.expense.findMany({ where: { tenantId: tid }, orderBy: { createdAt: "desc" }, take: 5 }),
    db.leaveRequest.findMany({ where: { tenantId: tid }, include: { employee: true }, orderBy: { updatedAt: "desc" }, take: 5 }),
    db.goal.findMany({ where: { tenantId: tid }, orderBy: { updatedAt: "desc" }, take: 5 }),
    db.knowledgeArticle.findMany({ where: { tenantId: tid }, orderBy: { createdAt: "desc" }, take: 5 }),
    db.order.findMany({ where: { tenantId: tid }, orderBy: { createdAt: "desc" }, take: 5 }),
    db.project.findMany({ where: { tenantId: tid }, orderBy: { updatedAt: "desc" }, take: 5 }),
    db.employee.findMany({ where: { tenantId: tid }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);

  type FeedItem = {
    id: string;
    module: string;
    type: string;
    title: string;
    description?: string;
    actor?: string;
    actorAvatar?: string;
    timestamp: Date;
    color: string;
    icon: string;
    link?: string;
  };

  const items: FeedItem[] = [];

  // CRM activities
  activities.forEach((a) => {
    items.push({
      id: `act-${a.id}`,
      module: "crm",
      type: a.type,
      title: a.title,
      description: a.description || undefined,
      actor: a.user?.name,
      timestamp: a.createdAt,
      color: "#0078D4",
      icon: a.type === "call" ? "Phone" : a.type === "email" ? "Mail" : a.type === "meeting" ? "Users" : a.type === "task" ? "CheckSquare" : "Info",
      link: "#crm",
    });
  });

  // Deal updates
  deals.forEach((d) => {
    items.push({
      id: `deal-${d.id}`,
      module: "crm",
      type: "deal",
      title: `Deal ${d.stage === "closed-won" ? "won" : d.stage === "closed-lost" ? "lost" : "updated"}: ${d.title}`,
      description: `$${d.value.toLocaleString()} · ${d.customer?.name || "—"}`,
      actor: "Sales Team",
      timestamp: d.updatedAt,
      color: d.stage === "closed-won" ? "#107C10" : d.stage === "closed-lost" ? "#A4262C" : "#0078D4",
      icon: "TrendingUp",
      link: "#crm",
    });
  });

  // Task updates
  tasks.forEach((t) => {
    items.push({
      id: `task-${t.id}`,
      module: "projects",
      type: "task",
      title: `Task ${t.status === "done" ? "completed" : "updated"}: ${t.title}`,
      description: `${t.project?.name || ""} · ${t.assignee?.name || "Unassigned"}`,
      actor: t.assignee?.name,
      timestamp: t.updatedAt,
      color: t.status === "done" ? "#107C10" : t.status === "blocked" ? "#A4262C" : "#5C2D91",
      icon: "CheckSquare",
      link: "#projects",
    });
  });

  // Messages
  messages.forEach((m) => {
    if (m.type === "system") return;
    items.push({
      id: `msg-${m.id}`,
      module: "collaboration",
      type: "message",
      title: `Message in #${m.channel?.name || "general"}`,
      description: m.content.slice(0, 80),
      actor: m.user?.name,
      timestamp: m.createdAt,
      color: "#6264A7",
      icon: "MessageSquare",
      link: "#collaboration",
    });
  });

  // Invoices
  invoices.forEach((i) => {
    items.push({
      id: `inv-${i.id}`,
      module: "finance",
      type: "invoice",
      title: `Invoice ${i.invoiceNo} ${i.status === "paid" ? "paid" : "created"}: $${i.total.toLocaleString()}`,
      description: i.type === "sales" ? "Sales invoice" : "Purchase invoice",
      timestamp: i.updatedAt,
      color: i.status === "paid" ? "#107C10" : i.status === "overdue" ? "#A4262C" : "#008575",
      icon: "FileText",
      link: "#finance",
    });
  });

  // Expenses
  expenses.forEach((e) => {
    items.push({
      id: `exp-${e.id}`,
      module: "finance",
      type: "expense",
      title: `Expense ${e.status === "approved" ? "approved" : "submitted"}: ${e.description}`,
      description: `$${e.amount.toLocaleString()} · ${e.category}`,
      timestamp: e.createdAt,
      color: "#008575",
      icon: "Receipt",
      link: "#finance",
    });
  });

  // Leave requests
  leaveRequests.forEach((l) => {
    items.push({
      id: `leave-${l.id}`,
      module: "hr",
      type: "leave",
      title: `Leave ${l.status === "approved" ? "approved" : l.status === "rejected" ? "rejected" : "requested"}: ${l.employee ? `${l.employee.firstName} ${l.employee.lastName}` : ""}`,
      description: `${l.type} · ${l.days} day${l.days > 1 ? "s" : ""}`,
      timestamp: l.updatedAt,
      color: l.status === "approved" ? "#107C10" : l.status === "rejected" ? "#A4262C" : "#FFB900",
      icon: "Calendar",
      link: "#hr",
    });
  });

  // Goals
  goals.forEach((g) => {
    items.push({
      id: `goal-${g.id}`,
      module: "goals",
      type: "goal",
      title: `Goal ${g.status === "completed" ? "completed" : "updated"}: ${g.title}`,
      description: `${g.progress}% progress`,
      timestamp: g.updatedAt,
      color: g.status === "completed" ? "#107C10" : "#D83B01",
      icon: "Target",
      link: "#goals",
    });
  });

  // Knowledge articles
  articles.forEach((a) => {
    items.push({
      id: `kb-${a.id}`,
      module: "knowledge",
      type: "article",
      title: `Article published: ${a.title}`,
      description: a.excerpt || a.category,
      timestamp: a.createdAt,
      color: "#107C10",
      icon: "BookOpen",
      link: "#knowledge",
    });
  });

  // Orders
  orders.forEach((o) => {
    items.push({
      id: `order-${o.id}`,
      module: "erp",
      type: "order",
      title: `Order ${o.orderNo} ${o.status === "delivered" ? "delivered" : "created"}: $${o.total.toLocaleString()}`,
      description: o.type === "sales" ? "Sales order" : "Purchase order",
      timestamp: o.createdAt,
      color: o.status === "delivered" ? "#107C10" : o.status === "cancelled" ? "#A4262C" : "#D83B01",
      icon: "Package",
      link: "#erp",
    });
  });

  // Project updates
  projects.forEach((p) => {
    items.push({
      id: `proj-${p.id}`,
      module: "projects",
      type: "project",
      title: `Project ${p.status === "completed" ? "completed" : "updated"}: ${p.name}`,
      description: `${p.progress}% complete · ${p.priority} priority`,
      timestamp: p.updatedAt,
      color: p.status === "completed" ? "#107C10" : "#5C2D91",
      icon: "KanbanSquare",
      link: "#projects",
    });
  });

  // New employees
  employees.forEach((e) => {
    items.push({
      id: `emp-${e.id}`,
      module: "hr",
      type: "employee",
      title: `New employee: ${e.firstName} ${e.lastName}`,
      description: `${e.position || ""} · ${e.employeeNo}`,
      timestamp: e.createdAt,
      color: "#107C10",
      icon: "UserPlus",
      link: "#hr",
    });
  });

  // Sort all by timestamp desc
  items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  // Filter by module if requested
  const filtered = filter === "all" ? items : items.filter((i) => i.module === filter);

  return NextResponse.json({
    items: filtered.slice(0, limit).map((i) => ({
      ...i,
      timestamp: i.timestamp.toISOString(),
    })),
    total: items.length,
    byModule: {
      all: items.length,
      hr: items.filter((i) => i.module === "hr").length,
      crm: items.filter((i) => i.module === "crm").length,
      erp: items.filter((i) => i.module === "erp").length,
      projects: items.filter((i) => i.module === "projects").length,
      finance: items.filter((i) => i.module === "finance").length,
      collaboration: items.filter((i) => i.module === "collaboration").length,
      goals: items.filter((i) => i.module === "goals").length,
      knowledge: items.filter((i) => i.module === "knowledge").length,
    },
  });
}
