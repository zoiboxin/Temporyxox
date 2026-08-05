import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET() {
  const { user } = await getSessionFromCookie();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tid = user.tenantId;

  // Gather data for insights
  const [
    deals,
    tasks,
    invoices,
    expenses,
    leaveRequests,
    products,
    projects,
    employees,
    customers,
    goals,
  ] = await Promise.all([
    db.deal.findMany({ where: { tenantId: tid } }),
    db.task.findMany({ where: { project: { tenantId: tid } } }),
    db.invoice.findMany({ where: { tenantId: tid } }),
    db.expense.findMany({ where: { tenantId: tid } }),
    db.leaveRequest.findMany({ where: { tenantId: tid } }),
    db.product.findMany({ where: { tenantId: tid } }),
    db.project.findMany({ where: { tenantId: tid } }),
    db.employee.findMany({ where: { tenantId: tid } }),
    db.customer.findMany({ where: { tenantId: tid } }),
    db.goal.findMany({ where: { tenantId: tid } }),
  ]);

  const insights: any[] = [];

  // 1. Overdue invoices
  const overdueInvoices = invoices.filter((i) => i.status === "overdue");
  if (overdueInvoices.length > 0) {
    const total = overdueInvoices.reduce((s, i) => s + (i.total - i.paidAmount), 0);
    insights.push({
      id: "overdue-invoices",
      type: "warning",
      priority: "high",
      icon: "AlertTriangle",
      color: "#A4262C",
      title: `${overdueInvoices.length} overdue invoice${overdueInvoices.length > 1 ? "s" : ""}`,
      description: `$${total.toLocaleString()} in overdue payments. Send reminders to improve cash flow.`,
      action: "View Invoices",
      module: "finance",
      metric: `${total}`,
    });
  }

  // 2. Pending leave requests
  const pendingLeaves = leaveRequests.filter((l) => l.status === "pending");
  if (pendingLeaves.length > 0) {
    insights.push({
      id: "pending-leaves",
      type: "info",
      priority: "medium",
      icon: "Calendar",
      color: "#FFB900",
      title: `${pendingLeaves.length} leave request${pendingLeaves.length > 1 ? "s" : ""} pending`,
      description: "Review and approve pending leave requests from your team.",
      action: "Review Leaves",
      module: "hr",
      metric: `${pendingLeaves.length}`,
    });
  }

  // 3. Low stock products
  const lowStock = products.filter((p) => p.stockQty <= p.reorderLevel);
  if (lowStock.length > 0) {
    insights.push({
      id: "low-stock",
      type: "warning",
      priority: "high",
      icon: "Package",
      color: "#D83B01",
      title: `${lowStock.length} product${lowStock.length > 1 ? "s" : ""} low on stock`,
      description: lowStock.slice(0, 2).map((p) => p.name).join(", ") + (lowStock.length > 2 ? ` +${lowStock.length - 2} more` : ""),
      action: "View Inventory",
      module: "erp",
      metric: `${lowStock.length}`,
    });
  }

  // 4. Stalled deals (no update in 14+ days, not closed)
  const now = new Date();
  const stalledDeals = deals.filter((d) => {
    if (d.stage.startsWith("closed")) return false;
    const updated = new Date(d.updatedAt);
    return (now.getTime() - updated.getTime()) > 14 * 86400000;
  });
  if (stalledDeals.length > 0) {
    const value = stalledDeals.reduce((s, d) => s + d.value, 0);
    insights.push({
      id: "stalled-deals",
      type: "warning",
      priority: "medium",
      icon: "TrendingUp",
      color: "#0078D4",
      title: `${stalledDeals.length} deal${stalledDeals.length > 1 ? "s" : ""} need attention`,
      description: `$${value.toLocaleString()} in pipeline hasn't updated in 14+ days. Follow up to keep deals moving.`,
      action: "View Pipeline",
      module: "crm",
      metric: `${value}`,
    });
  }

  // 5. Blocked tasks
  const blockedTasks = tasks.filter((t) => t.status === "blocked");
  if (blockedTasks.length > 0) {
    insights.push({
      id: "blocked-tasks",
      type: "error",
      priority: "high",
      icon: "AlertOctagon",
      color: "#A4262C",
      title: `${blockedTasks.length} blocked task${blockedTasks.length > 1 ? "s" : ""}`,
      description: "Tasks are blocked and need attention to unblock progress.",
      action: "View Board",
      module: "projects",
      metric: `${blockedTasks.length}`,
    });
  }

  // 6. Overdue tasks
  const overdueTasks = tasks.filter((t) => {
    if (t.status === "done" || !t.dueDate) return false;
    return new Date(t.dueDate) < now;
  });
  if (overdueTasks.length > 0) {
    insights.push({
      id: "overdue-tasks",
      type: "warning",
      priority: "medium",
      icon: "Clock",
      color: "#D83B01",
      title: `${overdueTasks.length} overdue task${overdueTasks.length > 1 ? "s" : ""}`,
      description: "Tasks past their due date. Reassign or update deadlines.",
      action: "View Tasks",
      module: "projects",
      metric: `${overdueTasks.length}`,
    });
  }

  // 7. Pending expense approvals
  const pendingExpenses = expenses.filter((e) => e.status === "pending");
  if (pendingExpenses.length > 0) {
    const total = pendingExpenses.reduce((s, e) => s + e.amount, 0);
    insights.push({
      id: "pending-expenses",
      type: "info",
      priority: "medium",
      icon: "Receipt",
      color: "#008575",
      title: `${pendingExpenses.length} expense${pendingExpenses.length > 1 ? "s" : ""} awaiting approval`,
      description: `$${total.toLocaleString()} in pending expenses. Review and approve to process payroll.`,
      action: "Review Expenses",
      module: "finance",
      metric: `${total}`,
    });
  }

  // 8. Positive insight — win rate
  const wonDeals = deals.filter((d) => d.stage === "closed-won");
  const lostDeals = deals.filter((d) => d.stage === "closed-lost");
  if (wonDeals.length + lostDeals.length > 0) {
    const winRate = Math.round((wonDeals.length / (wonDeals.length + lostDeals.length)) * 100);
    if (winRate >= 70) {
      insights.push({
        id: "win-rate",
        type: "success",
        priority: "low",
        icon: "Trophy",
        color: "#107C10",
        title: `Great win rate: ${winRate}%`,
        description: `Your team is closing ${winRate}% of deals. Keep up the momentum!`,
        action: "View Reports",
        module: "reports",
        metric: `${winRate}%`,
      });
    }
  }

  // 9. Goal progress
  const activeGoals = goals.filter((g) => g.status === "active" && !g.parentId);
  const goalsNearCompletion = activeGoals.filter((g) => g.progress >= 75 && g.progress < 100);
  if (goalsNearCompletion.length > 0) {
    insights.push({
      id: "goals-near",
      type: "success",
      priority: "low",
      icon: "Target",
      color: "#D83B01",
      title: `${goalsNearCompletion.length} goal${goalsNearCompletion.length > 1 ? "s" : ""} near completion`,
      description: goalsNearCompletion[0]?.title?.slice(0, 60) + "..." || "Almost there!",
      action: "View Goals",
      module: "goals",
      metric: `${goalsNearCompletion[0]?.progress || 0}%`,
    });
  }

  // 10. Team growth
  const recentEmployees = employees.filter((e) => {
    const hired = new Date(e.createdAt);
    return (now.getTime() - hired.getTime()) < 30 * 86400000;
  });
  if (recentEmployees.length > 0) {
    insights.push({
      id: "team-growth",
      type: "success",
      priority: "low",
      icon: "UserPlus",
      color: "#107C10",
      title: `${recentEmployees.length} new team member${recentEmployees.length > 1 ? "s" : ""} this month`,
      description: "Welcome new hires! Ensure their onboarding is on track.",
      action: "View Directory",
      module: "directory",
      metric: `+${recentEmployees.length}`,
    });
  }

  // Sort by priority
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  insights.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  return NextResponse.json({
    insights: insights.slice(0, 8),
    summary: {
      total: insights.length,
      high: insights.filter((i) => i.priority === "high").length,
      medium: insights.filter((i) => i.priority === "medium").length,
      low: insights.filter((i) => i.priority === "low").length,
    },
  });
}
