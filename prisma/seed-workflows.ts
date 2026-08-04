// Seed Workflow / Automation data
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Workflows data...");
  const tenant = await db.tenant.findFirst({ where: { slug: "oryx-demo" } });
  if (!tenant) throw new Error("Tenant not found");
  const tid = tenant.id;
  const users = await db.user.findMany({ where: { tenantId: tid } });
  const owner = users[0];

  const workflows = [
    {
      name: "New Deal Welcome Email",
      description: "Send a welcome email when a deal moves to 'closed-won' stage",
      trigger: "deal_created",
      triggerModule: "crm",
      actions: [
        { type: "send_email", config: { template: "welcome_deal", to: "customer" } },
        { type: "create_task", config: { title: "Onboard new customer", assignee: "manager", dueIn: 3 } },
        { type: "notify", config: { channel: "#sales", message: "New deal won! 🎉" } },
      ],
      status: "active",
      runsCount: 8,
      lastRunAt: new Date(Date.now() - 2 * 86400000),
      createdBy: owner.id,
    },
    {
      name: "Low Stock Alert",
      description: "Notify procurement team when a product falls below reorder level",
      trigger: "low_stock",
      triggerModule: "erp",
      actions: [
        { type: "notify", config: { channel: "#operations", message: "Product below reorder level", priority: "high" } },
        { type: "create_task", config: { title: "Reorder stock", assignee: "manager", dueIn: 7 } },
        { type: "send_email", config: { template: "low_stock_alert", to: "procurement" } },
      ],
      status: "active",
      runsCount: 3,
      lastRunAt: new Date(Date.now() - 5 * 86400000),
      createdBy: owner.id,
    },
    {
      name: "Leave Request Auto-Notify",
      description: "When an employee requests leave, notify their manager for approval",
      trigger: "leave_requested",
      triggerModule: "hr",
      actions: [
        { type: "notify", config: { channel: "#hr", message: "New leave request pending approval" } },
        { type: "create_task", config: { title: "Review leave request", assignee: "manager", dueIn: 2 } },
      ],
      status: "active",
      runsCount: 12,
      lastRunAt: new Date(Date.now() - 1 * 86400000),
      createdBy: owner.id,
    },
    {
      name: "Overdue Invoice Reminder",
      description: "Send payment reminder 3 days after invoice due date",
      trigger: "invoice_overdue",
      triggerModule: "finance",
      actions: [
        { type: "send_email", config: { template: "invoice_reminder", to: "customer" } },
        { type: "notify", config: { channel: "#finance", message: "Invoice overdue — reminder sent" } },
      ],
      status: "active",
      runsCount: 5,
      lastRunAt: new Date(Date.now() - 3 * 86400000),
      createdBy: owner.id,
    },
    {
      name: "New Employee Onboarding",
      description: "Create onboarding tasks when a new employee is added",
      trigger: "new_employee",
      triggerModule: "hr",
      actions: [
        { type: "create_task", config: { title: "IT setup & accounts", assignee: "manager", dueIn: 1 } },
        { type: "create_task", config: { title: "Workspace preparation", assignee: "manager", dueIn: 1 } },
        { type: "send_email", config: { template: "welcome_employee", to: "employee" } },
        { type: "notify", config: { channel: "#general", message: "New team member joining! 👋" } },
      ],
      status: "active",
      runsCount: 4,
      lastRunAt: new Date(Date.now() - 7 * 86400000),
      createdBy: owner.id,
    },
    {
      name: "Task Completion Celebration",
      description: "Post a celebration message when a high-priority task is completed",
      trigger: "task_completed",
      triggerModule: "projects",
      actions: [
        { type: "notify", config: { channel: "#general", message: "Task completed! 🎉 Great work!" } },
        { type: "update_metric", config: { metric: "tasks_completed", delta: 1 } },
      ],
      status: "paused",
      runsCount: 23,
      lastRunAt: new Date(Date.now() - 10 * 86400000),
      createdBy: owner.id,
    },
    {
      name: "Weekly Pipeline Digest",
      description: "Generate and send a weekly CRM pipeline summary every Monday",
      trigger: "schedule",
      triggerModule: "crm",
      actions: [
        { type: "generate_report", config: { type: "pipeline_summary", period: "weekly" } },
        { type: "send_email", config: { template: "weekly_digest", to: "team" } },
      ],
      status: "draft",
      runsCount: 0,
      createdBy: owner.id,
    },
  ];

  for (const w of workflows) {
    await db.workflow.create({
      data: {
        tenantId: tid,
        name: w.name,
        description: w.description,
        trigger: w.trigger,
        triggerModule: w.triggerModule,
        actionsJson: JSON.stringify(w.actions),
        status: w.status,
        runsCount: w.runsCount,
        lastRunAt: w.lastRunAt || null,
        createdBy: w.createdBy,
      } as any,
    });
  }

  console.log(`✅ Seeded ${workflows.length} workflows`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await db.$disconnect(); });
