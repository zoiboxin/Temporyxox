// Seed Knowledge Base + Goals/OKR data
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Knowledge Base + Goals data...");
  const tenant = await db.tenant.findFirst({ where: { slug: "oryx-demo" } });
  if (!tenant) throw new Error("Tenant not found");
  const tid = tenant.id;
  const users = await db.user.findMany({ where: { tenantId: tid } });
  const owner = users.find((u) => u.role === "owner") || users[0];
  const manager = users.find((u) => u.role === "manager") || users[1];

  // ---- Knowledge Articles ----
  const articles = [
    {
      title: "Getting Started with OryxOS",
      slug: "getting-started",
      category: "general",
      excerpt: "A complete guide to setting up your workspace and inviting your team.",
      content: "# Getting Started with OryxOS\n\nWelcome to OryxOS! This guide will help you get up and running quickly.\n\n## 1. Set Up Your Workspace\n\nAfter signing up, you'll be greeted by the onboarding wizard. Complete it to configure your company details and select modules.\n\n## 2. Invite Team Members\n\nNavigate to Settings → Workspace to invite colleagues. Each member gets a role (owner, admin, manager, member).\n\n## 3. Explore Modules\n\nOryxOS includes HR, CRM, ERP, Projects, Collaboration, Finance, Calendar, Reports, and AI Assistant modules.\n\n## 4. Use the Command Palette\n\nPress `Cmd+K` (Mac) or `Ctrl+K` (Windows) anywhere to quickly navigate between modules.\n\n## 5. Ask the AI Assistant\n\nThe AI Assistant can answer questions about your data, generate summaries, and help with tasks.",
      tagsJson: JSON.stringify(["onboarding", "setup", "beginner"]),
      authorId: owner.id,
      pinned: true,
      views: 342,
      helpfulYes: 28,
      helpfulNo: 2,
    },
    {
      title: "Employee Onboarding Checklist",
      slug: "employee-onboarding-checklist",
      category: "hr",
      excerpt: "Standard checklist for onboarding new employees across departments.",
      content: "# Employee Onboarding Checklist\n\nUse this checklist to ensure a smooth onboarding experience for new hires.\n\n## Pre-Arrival\n- [ ] Create employee record in HR module\n- [ ] Assign to department\n- [ ] Prepare workspace and equipment\n- [ ] Send welcome email with first-day instructions\n\n## Day 1\n- [ ] Office tour and introductions\n- [ ] IT setup (laptop, email, accounts)\n- [ ] Review company policies\n- [ ] Set up OryxOS account\n\n## Week 1\n- [ ] Department-specific training\n- [ ] Assign a mentor\n- [ ] Set 30-day goals in OKR module\n- [ ] Schedule weekly check-ins\n\n## 30 Days\n- [ ] Performance review meeting\n- [ ] Complete onboarding feedback survey",
      tagsJson: JSON.stringify(["hr", "onboarding", "checklist"]),
      authorId: manager.id,
      views: 187,
      helpfulYes: 15,
      helpfulNo: 1,
    },
    {
      title: "CRM Pipeline Management Best Practices",
      slug: "crm-pipeline-best-practices",
      category: "crm",
      excerpt: "Learn how to effectively manage your sales pipeline and close more deals.",
      content: "# CRM Pipeline Management\n\n## Understanding Deal Stages\n\n1. **Prospecting** — Initial contact and qualification\n2. **Qualification** — Confirm budget, authority, need, timeline\n3. **Proposal** — Send pricing and scope\n4. **Negotiation** — Address objections and finalize terms\n5. **Closed-Won / Closed-Lost** — Final outcome\n\n## Tips for Higher Win Rates\n\n- Update deal stages promptly\n- Set realistic probability percentages\n- Log all activities (calls, emails, meetings)\n- Use the AI Assistant to summarize deal context\n- Review your pipeline weekly in Reports module",
      tagsJson: JSON.stringify(["crm", "sales", "pipeline"]),
      authorId: manager.id,
      views: 134,
      helpfulYes: 12,
      helpfulNo: 0,
    },
    {
      title: "Inventory Management Guide",
      slug: "inventory-management-guide",
      category: "erp",
      excerpt: "How to manage products, track stock levels, and handle reorders.",
      content: "# Inventory Management\n\n## Product Setup\n\nEach product has a SKU, name, category, price, cost, and stock quantity. Set a reorder level to get alerts when stock runs low.\n\n## Order Types\n\n- **Sales Orders** — When you sell to customers (decrements stock on delivery)\n- **Purchase Orders** — When you buy from suppliers (increments stock on creation)\n\n## Stock Alerts\n\nThe ERP module highlights products below their reorder level in yellow, and out-of-stock items in red.\n\n## Best Practices\n\n- Conduct monthly stock audits\n- Set realistic reorder levels based on lead times\n- Use the Reports module to analyze inventory value trends",
      tagsJson: JSON.stringify(["erp", "inventory", "products"]),
      authorId: manager.id,
      views: 98,
      helpfulYes: 8,
      helpfulNo: 1,
    },
    {
      title: "Project Management with Kanban",
      slug: "project-kanban-guide",
      category: "projects",
      excerpt: "Master the kanban board for efficient project and task management.",
      content: "# Project Kanban Guide\n\n## Board Columns\n\n1. **To Do** — Tasks not yet started\n2. **In Progress** — Active work\n3. **Review** — Awaiting review/approval\n4. **Done** — Completed tasks\n5. **Blocked** — Tasks with blockers\n\n## Drag and Drop\n\nSimply drag task cards between columns to update their status. Changes save automatically.\n\n## Task Details\n\nEach task shows priority, type, assignee, due date, and time tracking. Click a task to see full details.\n\n## Tips\n\n- Keep WIP (work in progress) limits\n- Review blocked tasks daily\n- Use milestones to track major deliverables",
      tagsJson: JSON.stringify(["projects", "kanban", "agile"]),
      authorId: owner.id,
      views: 156,
      helpfulYes: 14,
      helpfulNo: 0,
    },
    {
      title: "Company Holiday Policy",
      slug: "holiday-policy",
      category: "policy",
      excerpt: "Official company policy for public holidays, annual leave, and sick days.",
      content: "# Holiday & Leave Policy\n\n## Public Holidays\n\nThe company observes all national public holidays. Employees are not required to work on these days.\n\n## Annual Leave\n\n- Full-time employees: 25 days per year\n- Part-time employees: Pro-rated based on hours\n- Unused leave can be carried forward (max 5 days)\n\n## Sick Leave\n\n- 10 paid sick days per year\n- Medical certificate required for 3+ consecutive days\n- Log sick leave in the HR module → Leave Requests tab\n\n## Requesting Leave\n\n1. Navigate to HR module → Leave Requests\n2. Click 'Request Leave'\n3. Select type (annual, sick, personal, unpaid)\n4. Manager will approve/reject within 48 hours",
      tagsJson: JSON.stringify(["policy", "hr", "leave", "holidays"]),
      authorId: owner.id,
      pinned: true,
      views: 224,
      helpfulYes: 19,
      helpfulNo: 3,
    },
    {
      title: "Using the AI Assistant Effectively",
      slug: "ai-assistant-guide",
      category: "it",
      excerpt: "Tips and prompts for getting the most out of the OryxOS AI Assistant.",
      content: "# AI Assistant Guide\n\nThe OryxOS AI Assistant is powered by GLM-4 and can help you across all modules.\n\n## Quick Prompts\n\n- \"Summarize my tasks for this week\"\n- \"Analyze the sales pipeline\"\n- \"Who's on leave today?\"\n- \"Generate a financial report summary\"\n- \"What are the low-stock items?\"\n\n## Tips\n\n- Be specific in your questions\n- Reference module names for context\n- Ask for summaries before meetings\n- Use it for draft emails and messages\n\n## Limitations\n\n- The assistant doesn't modify data directly\n- Responses are based on your tenant's context\n- Always verify critical information",
      tagsJson: JSON.stringify(["ai", "assistant", "productivity"]),
      authorId: owner.id,
      views: 203,
      helpfulYes: 22,
      helpfulNo: 0,
    },
    {
      title: "Security Best Practices",
      slug: "security-best-practices",
      category: "it",
      excerpt: "Guidelines for keeping your OryxOS workspace and data secure.",
      content: "# Security Best Practices\n\n## Passwords\n\n- Use strong, unique passwords (min 12 characters)\n- Enable 2FA in Settings → Security\n- Never share credentials\n\n## Sessions\n\n- Review active sessions regularly\n- Sign out from devices you no longer use\n- Sessions expire after 7 days\n\n## Data Access\n\n- Roles determine what users can see and do\n- Only owners/admins can access the Control Panel\n- All actions are logged in the Audit Log\n\n## Reporting Issues\n\nReport any suspicious activity to your administrator immediately. Use the Control Panel → Security tab to review failed login attempts.",
      tagsJson: JSON.stringify(["security", "it", "best-practices"]),
      authorId: owner.id,
      views: 89,
      helpfulYes: 7,
      helpfulNo: 0,
    },
  ];

  for (const a of articles) {
    await db.knowledgeArticle.create({ data: { tenantId: tid, ...a } });
  }

  // ---- Goals / OKRs ----
  const goals = [
    // Q1 Objectives
    {
      title: "Increase Annual Recurring Revenue to $2M",
      description: "Grow ARR from $1.5M to $2M by end of Q1 through new enterprise deals and expansion.",
      type: "objective",
      ownerId: owner.id,
      priority: "critical",
      progress: 62,
      targetValue: 2000000,
      currentValue: 1620000,
      unit: "$",
      startDate: new Date(2025, 0, 1),
      dueDate: new Date(2025, 2, 31),
    },
    {
      title: "Close 15 enterprise deals",
      description: "Sign 15 new enterprise-tier customers in Q1",
      type: "key-result",
      ownerId: manager.id,
      priority: "high",
      progress: 53,
      targetValue: 15,
      currentValue: 8,
      unit: "deals",
      startDate: new Date(2025, 0, 1),
      dueDate: new Date(2025, 2, 31),
    },
    {
      title: "Improve trial-to-paid conversion to 35%",
      description: "Optimize onboarding to increase conversion rate",
      type: "key-result",
      ownerId: manager.id,
      priority: "high",
      progress: 70,
      targetValue: 35,
      currentValue: 28,
      unit: "%",
      startDate: new Date(2025, 0, 1),
      dueDate: new Date(2025, 2, 31),
    },
    {
      title: "Launch OryxOS Mobile App",
      description: "Ship the cross-platform mobile companion app for iOS and Android",
      type: "objective",
      ownerId: owner.id,
      priority: "high",
      progress: 45,
      startDate: new Date(2024, 11, 1),
      dueDate: new Date(2025, 2, 30),
    },
    {
      title: "Complete beta testing with 50 users",
      description: "Run closed beta with 50 internal + external testers",
      type: "key-result",
      ownerId: manager.id,
      priority: "high",
      progress: 80,
      targetValue: 50,
      currentValue: 40,
      unit: "users",
      startDate: new Date(2025, 0, 15),
      dueDate: new Date(2025, 1, 28),
    },
    {
      title: "Achieve 4.5+ App Store rating",
      description: "Maintain high user satisfaction in beta",
      type: "key-result",
      ownerId: manager.id,
      priority: "medium",
      progress: 60,
      targetValue: 4.5,
      currentValue: 4.2,
      unit: "stars",
      startDate: new Date(2025, 0, 15),
      dueDate: new Date(2025, 2, 15),
    },
    {
      title: "Reduce Customer Churn to Under 3%",
      description: "Improve retention through better onboarding and support",
      type: "objective",
      ownerId: owner.id,
      priority: "high",
      progress: 75,
      targetValue: 3,
      currentValue: 3.8,
      unit: "%",
      startDate: new Date(2025, 0, 1),
      dueDate: new Date(2025, 5, 30),
    },
    {
      title: "Implement proactive customer success outreach",
      description: "Contact at-risk accounts before they churn",
      type: "key-result",
      ownerId: manager.id,
      priority: "high",
      progress: 90,
      targetValue: 100,
      currentValue: 90,
      unit: "%",
      startDate: new Date(2025, 0, 1),
      dueDate: new Date(2025, 2, 31),
    },
    {
      title: "Hire 5 New Engineers",
      description: "Expand engineering team to support product roadmap",
      type: "objective",
      ownerId: owner.id,
      priority: "medium",
      progress: 40,
      targetValue: 5,
      currentValue: 2,
      unit: "hires",
      startDate: new Date(2025, 0, 1),
      dueDate: new Date(2025, 3, 30),
    },
    {
      title: "Achieve SOC 2 Type II Certification",
      description: "Complete audit and receive SOC 2 Type II certification",
      type: "objective",
      ownerId: owner.id,
      priority: "critical",
      progress: 55,
      startDate: new Date(2024, 9, 1),
      dueDate: new Date(2025, 5, 30),
    },
  ];

  const createdGoals: any[] = [];
  for (const g of goals) {
    const goal = await db.goal.create({ data: { tenantId: tid, ...g } });
    createdGoals.push(goal);
  }

  // Link key results to objectives (parentId)
  // Goal 0 (ARR objective) → Goals 1, 2 (key results)
  await db.goal.update({ where: { id: createdGoals[1].id }, data: { parentId: createdGoals[0].id } });
  await db.goal.update({ where: { id: createdGoals[2].id }, data: { parentId: createdGoals[0].id } });
  // Goal 3 (Mobile app objective) → Goals 4, 5 (key results)
  await db.goal.update({ where: { id: createdGoals[4].id }, data: { parentId: createdGoals[3].id } });
  await db.goal.update({ where: { id: createdGoals[5].id }, data: { parentId: createdGoals[3].id } });
  // Goal 6 (Churn objective) → Goal 7 (key result)
  await db.goal.update({ where: { id: createdGoals[7].id }, data: { parentId: createdGoals[6].id } });

  console.log(`✅ Seeded ${articles.length} articles + ${goals.length} goals (with key-result linking)`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await db.$disconnect(); });
