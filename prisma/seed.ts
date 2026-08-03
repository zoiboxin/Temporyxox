// OryxOS seed script — creates demo tenant, users, and sample data
// Run: bun run prisma/seed.ts
import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "crypto";

const db = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

async function main() {
  console.log("🌱 Seeding OryxOS...");

  // ---- Tenant ----
  const tenant = await db.tenant.upsert({
    where: { slug: "oryx-demo" },
    update: {},
    create: {
      name: "Oryx Demo Corp",
      slug: "oryx-demo",
      plan: "enterprise",
      status: "active",
      industry: "Technology",
      country: "Qatar",
      timezone: "Asia/Qatar",
      seats: 50,
    },
  });

  // ---- Users ----
  const owner = await db.user.upsert({
    where: { email: "admin@oryxos.com" },
    update: {},
    create: {
      tenantId: tenant.id,
      email: "admin@oryxos.com",
      passwordHash: hashPassword("OryxOS2025!"),
      name: "Sarah Al-Mansoori",
      firstName: "Sarah",
      lastName: "Al-Mansoori",
      role: "owner",
      jobTitle: "Chief Executive Officer",
      phone: "+974 5555 0100",
      status: "active",
    },
  });

  const manager = await db.user.upsert({
    where: { email: "manager@oryxos.com" },
    update: {},
    create: {
      tenantId: tenant.id,
      email: "manager@oryxos.com",
      passwordHash: hashPassword("OryxOS2025!"),
      name: "Ahmed Hassan",
      firstName: "Ahmed",
      lastName: "Hassan",
      role: "manager",
      jobTitle: "Operations Manager",
      phone: "+974 5555 0101",
      status: "active",
    },
  });

  const member = await db.user.upsert({
    where: { email: "user@oryxos.com" },
    update: {},
    create: {
      tenantId: tenant.id,
      email: "user@oryxos.com",
      passwordHash: hashPassword("OryxOS2025!"),
      name: "Layla Noor",
      firstName: "Layla",
      lastName: "Noor",
      role: "member",
      jobTitle: "Product Designer",
      phone: "+974 5555 0102",
      status: "active",
    },
  });

  // ---- Departments ----
  const engineering = await db.department.create({
    data: { tenantId: tenant.id, name: "Engineering", color: "#0078D4", description: "Product & platform engineering" },
  });
  const people = await db.department.create({
    data: { tenantId: tenant.id, name: "People & Culture", color: "#107C10", description: "HR operations" },
  });
  const sales = await db.department.create({
    data: { tenantId: tenant.id, name: "Sales", color: "#D83B01", description: "Revenue & growth" },
  });
  const finance = await db.department.create({
    data: { tenantId: tenant.id, name: "Finance", color: "#5C2D91", description: "Accounting & finance" },
  });

  // ---- Employees ----
  const employees = [
    { no: "EMP-001", first: "Sarah", last: "Al-Mansoori", email: "admin@oryxos.com", dept: engineering.id, pos: "CEO", type: "full-time", sal: 35000, userId: owner.id },
    { no: "EMP-002", first: "Ahmed", last: "Hassan", email: "manager@oryxos.com", dept: engineering.id, pos: "Operations Manager", type: "full-time", sal: 22000, userId: manager.id },
    { no: "EMP-003", first: "Layla", last: "Noor", email: "user@oryxos.com", dept: engineering.id, pos: "Product Designer", type: "full-time", sal: 16000, userId: member.id },
    { no: "EMP-004", first: "Omar", last: "Khalid", email: "omar@oryxos.com", dept: sales.id, pos: "Sales Lead", type: "full-time", sal: 18000 },
    { no: "EMP-005", first: "Fatima", last: "Zahra", email: "fatima@oryxos.com", dept: people.id, pos: "HR Specialist", type: "full-time", sal: 14000 },
    { no: "EMP-006", first: "Yusuf", last: "Rahman", email: "yusuf@oryxos.com", dept: engineering.id, pos: "Senior Engineer", type: "full-time", sal: 24000 },
    { no: "EMP-007", first: "Maryam", last: "Saleh", email: "maryam@oryxos.com", dept: finance.id, pos: "Financial Analyst", type: "full-time", sal: 17000 },
    { no: "EMP-008", first: "Khalid", last: "Ibrahim", email: "khalid@oryxos.com", dept: sales.id, pos: "Account Executive", type: "full-time", sal: 15000 },
    { no: "EMP-009", first: "Aisha", last: "Tariq", email: "aisha@oryxos.com", dept: engineering.id, pos: "Frontend Engineer", type: "contract", sal: 19000 },
    { no: "EMP-010", first: "Bilal", last: "Nasser", email: "bilal@oryxos.com", dept: engineering.id, pos: "DevOps Engineer", type: "full-time", sal: 21000 },
  ];

  for (const e of employees) {
    await db.employee.create({
      data: {
        tenantId: tenant.id,
        employeeNo: e.no,
        firstName: e.first,
        lastName: e.last,
        email: e.email,
        departmentId: e.dept,
        position: e.pos,
        employmentType: e.type as any,
        salary: e.sal,
        userId: e.userId,
        hireDate: new Date(2024, 0, 15),
        status: "active",
        location: "Doha, Qatar",
      },
    });
  }

  // ---- Attendance (last 7 days for first 5 employees) ----
  const allEmps = await db.employee.findMany({ take: 5 });
  for (const emp of allEmps) {
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const hour = 8 + Math.floor(Math.random() * 2);
      const checkIn = new Date(date);
      checkIn.setHours(hour, Math.floor(Math.random() * 50), 0, 0);
      const checkOut = new Date(date);
      checkOut.setHours(17, Math.floor(Math.random() * 50), 0, 0);
      const late = hour >= 9;
      await db.attendance.create({
        data: {
          tenantId: tenant.id,
          employeeId: emp.id,
          date,
          checkIn,
          checkOut,
          status: late ? "late" : "present",
          workHours: 8,
        },
      });
    }
  }

  // ---- Leave requests ----
  await db.leaveRequest.create({
    data: { tenantId: tenant.id, employeeId: allEmps[2].id, type: "annual", startDate: new Date(2025, 0, 20), endDate: new Date(2025, 0, 24), days: 5, reason: "Family vacation", status: "pending" },
  });
  await db.leaveRequest.create({
    data: { tenantId: tenant.id, employeeId: allEmps[3].id, type: "sick", startDate: new Date(2025, 0, 10), endDate: new Date(2025, 0, 11), days: 2, reason: "Flu", status: "approved" },
  });

  // ---- CRM Customers ----
  const customers = [
    { name: "Global Tech Solutions", email: "contact@globaltech.com", phone: "+1 555 0100", company: "Global Tech Solutions", status: "active", value: 125000, source: "referral" },
    { name: "Innovation Hub LLC", email: "hello@innovationhub.com", phone: "+1 555 0101", company: "Innovation Hub", status: "active", value: 88000, source: "website" },
    { name: "Quantum Systems", email: "sales@quantumsys.com", phone: "+1 555 0102", company: "Quantum Systems", status: "prospect", value: 45000, source: "ads" },
    { name: "Apex Industries", email: "info@apexind.com", phone: "+1 555 0103", company: "Apex Industries", status: "lead", value: 20000, source: "event" },
    { name: "Horizon Enterprises", email: "team@horizonent.com", phone: "+1 555 0104", company: "Horizon Enterprises", status: "active", value: 175000, source: "referral" },
    { name: "Vertex Partners", email: "office@vertex.co", phone: "+1 555 0105", company: "Vertex Partners", status: "churned", value: 30000, source: "cold-outreach" },
  ];
  const createdCustomers = [];
  for (const c of customers) {
    const cust = await db.customer.create({ data: { tenantId: tenant.id, ...c, ownerId: manager.id } });
    createdCustomers.push(cust);
  }

  // ---- Leads ----
  const leads = [
    { name: "Daniel Carter", company: "BrightWave Inc", email: "daniel@brightwave.com", source: "website", stage: "new", score: 35, value: 12000 },
    { name: "Sofia Martinez", company: "CloudPeak", email: "sofia@cloudpeak.com", source: "ads", stage: "contacted", score: 55, value: 28000 },
    { name: "Liam Chen", company: "NexaCore", email: "liam@nexacore.com", source: "referral", stage: "qualified", score: 78, value: 65000 },
    { name: "Emma Wilson", company: "DataFlow", email: "emma@dataflow.com", source: "event", stage: "proposal", score: 82, value: 95000 },
    { name: "Noah Patel", company: "Skyline Labs", email: "noah@skylinelabs.com", source: "cold-outreach", stage: "negotiation", score: 90, value: 140000 },
  ];
  for (const l of leads) {
    await db.lead.create({ data: { tenantId: tenant.id, ...l, ownerId: manager.id } });
  }

  // ---- Deals ----
  const deals = [
    { title: "Enterprise Platform License", customerId: createdCustomers[0].id, value: 125000, stage: "negotiation", probability: 70, expectedClose: new Date(2025, 1, 15) },
    { title: "Annual Support Contract", customerId: createdCustomers[1].id, value: 42000, stage: "proposal", probability: 55, expectedClose: new Date(2025, 1, 28) },
    { title: "Custom Integration", customerId: createdCustomers[2].id, value: 28000, stage: "qualification", probability: 35, expectedClose: new Date(2025, 2, 10) },
    { title: "Onboarding Package", customerId: createdCustomers[4].id, value: 55000, stage: "closed-won", probability: 100, expectedClose: new Date(2025, 0, 5) },
    { title: "Premium Add-ons", customerId: createdCustomers[0].id, value: 18000, stage: "prospecting", probability: 20, expectedClose: new Date(2025, 2, 20) },
  ];
  for (const d of deals) {
    await db.deal.create({ data: { tenantId: tenant.id, ...d, ownerId: manager.id } });
  }

  // ---- Products ----
  const products = [
    { sku: "ORYX-LIC-ENT", name: "OryxOS Enterprise License", category: "Software", price: 2999, cost: 400, stockQty: 100, reorderLevel: 10, unit: "license" },
    { sku: "ORYX-LIC-PRO", name: "OryxOS Professional License", category: "Software", price: 999, cost: 150, stockQty: 250, reorderLevel: 20, unit: "license" },
    { sku: "ORYX-SUP-ANN", name: "Annual Premium Support", category: "Service", price: 1499, cost: 300, stockQty: 500, reorderLevel: 50, unit: "contract" },
    { sku: "ORYX-IMP-PKG", name: "Implementation Package", category: "Service", price: 4999, cost: 1200, stockQty: 50, reorderLevel: 5, unit: "package" },
    { sku: "ORYX-TRN-ADV", name: "Advanced Training (per seat)", category: "Service", price: 399, cost: 80, stockQty: 1000, reorderLevel: 100, unit: "seat" },
    { sku: "ORYX-HW-DLG", name: "Hardware Dongle", category: "Hardware", price: 49, cost: 12, stockQty: 80, reorderLevel: 30, unit: "pcs" },
  ];
  for (const p of products) {
    await db.product.create({ data: { tenantId: tenant.id, ...p } });
  }

  // ---- Suppliers ----
  await db.supplier.create({ data: { tenantId: tenant.id, name: "TechDistrib ME", email: "sales@techdistrib.me", phone: "+974 4444 0100", contactPerson: "Rashid Ali", rating: 5, status: "active" } });
  await db.supplier.create({ data: { tenantId: tenant.id, name: "Cloud Hardware Co", email: "orders@cloudhw.com", phone: "+1 555 0200", contactPerson: "Jennifer Lee", rating: 4, status: "active" } });

  // ---- Orders ----
  const order1 = await db.order.create({
    data: { tenantId: tenant.id, orderNo: "SO-2025-001", type: "sales", customerId: createdCustomers[0].id, status: "delivered", total: 8997, currency: "USD", orderDate: new Date(2025, 0, 5) },
  });
  await db.orderItem.create({ data: { orderId: order1.id, productId: (await db.product.findFirst({ where: { sku: "ORYX-LIC-PRO" } }))!.id, quantity: 3, unitPrice: 999, total: 2997 } });
  await db.orderItem.create({ data: { orderId: order1.id, productId: (await db.product.findFirst({ where: { sku: "ORYX-SUP-ANN" } }))!.id, quantity: 4, unitPrice: 1499, total: 5999 } });

  const order2 = await db.order.create({
    data: { tenantId: tenant.id, orderNo: "SO-2025-002", type: "sales", customerId: createdCustomers[1].id, status: "shipped", total: 4999, currency: "USD", orderDate: new Date(2025, 0, 12) },
  });
  await db.orderItem.create({ data: { orderId: order2.id, productId: (await db.product.findFirst({ where: { sku: "ORYX-IMP-PKG" } }))!.id, quantity: 1, unitPrice: 4999, total: 4999 } });

  const order3 = await db.order.create({
    data: { tenantId: tenant.id, orderNo: "SO-2025-003", type: "sales", customerId: createdCustomers[4].id, status: "pending", total: 17994, currency: "USD", orderDate: new Date(2025, 0, 18) },
  });
  await db.orderItem.create({ data: { orderId: order3.id, productId: (await db.product.findFirst({ where: { sku: "ORYX-LIC-ENT" } }))!.id, quantity: 6, unitPrice: 2999, total: 17994 } });

  // ---- Projects ----
  const proj1 = await db.project.create({
    data: { tenantId: tenant.id, name: "OryxOS Mobile App", key: "ORY", description: "Cross-platform mobile companion app", status: "active", priority: "high", startDate: new Date(2024, 11, 1), dueDate: new Date(2025, 2, 30), progress: 45, budget: 150000, color: "#0078D4" },
  });
  const proj2 = await db.project.create({
    data: { tenantId: tenant.id, name: "AI Assistant Integration", key: "AI", description: "Embed LLM-powered assistant across modules", status: "active", priority: "critical", startDate: new Date(2025, 0, 1), dueDate: new Date(2025, 1, 28), progress: 62, budget: 80000, color: "#5C2D91" },
  });
  const proj3 = await db.project.create({
    data: { tenantId: tenant.id, name: "Marketplace Launch", key: "MKT", description: "Launch the OryxOS extension marketplace", status: "planning", priority: "medium", startDate: new Date(2025, 1, 1), dueDate: new Date(2025, 4, 15), progress: 10, budget: 120000, color: "#107C10" },
  });
  const proj4 = await db.project.create({
    data: { tenantId: tenant.id, name: "Enterprise SSO", key: "SSO", description: "SAML & OIDC single sign-on", status: "completed", priority: "high", startDate: new Date(2024, 9, 1), dueDate: new Date(2024, 11, 15), progress: 100, budget: 45000, color: "#D83B01" },
  });

  // ---- Tasks ----
  const tasks = [
    { projectId: proj1.id, title: "Design mobile onboarding flow", status: "done", priority: "high", type: "story", assigneeId: member.id, creatorId: owner.id, order: 1, estimate: 16, spent: 14 },
    { projectId: proj1.id, title: "Implement biometric auth", status: "in-progress", priority: "high", type: "task", assigneeId: manager.id, creatorId: owner.id, order: 1, estimate: 24, spent: 10 },
    { projectId: proj1.id, title: "Offline data sync", status: "todo", priority: "medium", type: "task", assigneeId: member.id, creatorId: manager.id, order: 2, estimate: 32 },
    { projectId: proj1.id, title: "Push notification service", status: "review", priority: "medium", type: "task", assigneeId: manager.id, creatorId: manager.id, order: 1, estimate: 12, spent: 12 },
    { projectId: proj1.id, title: "Crash on iOS 17 logout", status: "todo", priority: "urgent", type: "bug", assigneeId: member.id, creatorId: manager.id, order: 3, estimate: 4 },
    { projectId: proj2.id, title: "Integrate LLM streaming API", status: "done", priority: "critical", type: "task", assigneeId: manager.id, creatorId: owner.id, order: 1, estimate: 20, spent: 22 },
    { projectId: proj2.id, title: "Build context retrieval pipeline", status: "in-progress", priority: "high", type: "task", assigneeId: member.id, creatorId: manager.id, order: 1, estimate: 30, spent: 18 },
    { projectId: proj2.id, title: "Design assistant UI", status: "done", priority: "high", type: "story", assigneeId: member.id, creatorId: owner.id, order: 2, estimate: 12, spent: 10 },
    { projectId: proj2.id, title: "Train domain-specific prompts", status: "todo", priority: "medium", type: "task", assigneeId: manager.id, creatorId: manager.id, order: 2, estimate: 16 },
    { projectId: proj3.id, title: "Marketplace requirements doc", status: "in-progress", priority: "medium", type: "story", assigneeId: member.id, creatorId: owner.id, order: 1, estimate: 8, spent: 4 },
    { projectId: proj3.id, title: "Vendor onboarding flow", status: "todo", priority: "low", type: "task", assigneeId: manager.id, creatorId: owner.id, order: 1, estimate: 20 },
    { projectId: proj3.id, title: "Payment integration", status: "blocked", priority: "high", type: "task", assigneeId: member.id, creatorId: manager.id, order: 2, estimate: 24 },
  ];
  for (const t of tasks) {
    await db.task.create({
      data: {
        ...t,
        dueDate: new Date(2025, 1, 15 + Math.floor(Math.random() * 20)),
      } as any,
    });
  }

  // ---- Milestones ----
  await db.milestone.create({ data: { projectId: proj1.id, title: "Alpha release", dueDate: new Date(2025, 1, 1), status: "closed" } });
  await db.milestone.create({ data: { projectId: proj1.id, title: "Beta release", dueDate: new Date(2025, 2, 15), status: "open" } });
  await db.milestone.create({ data: { projectId: proj2.id, title: "GA launch", dueDate: new Date(2025, 1, 28), status: "open" } });

  // ---- Channels + Messages ----
  const general = await db.channel.create({ data: { tenantId: tenant.id, name: "general", type: "public", topic: "Company-wide announcements" } });
  const engineeringCh = await db.channel.create({ data: { tenantId: tenant.id, name: "engineering", type: "public", topic: "Engineering discussions" } });
  const salesCh = await db.channel.create({ data: { tenantId: tenant.id, name: "sales", type: "public", topic: "Sales & pipeline" } });
  const random = await db.channel.create({ data: { tenantId: tenant.id, name: "random", type: "public", topic: "Off-topic" } });

  const messages = [
    { channelId: general.id, userId: owner.id, content: "Welcome to OryxOS Collaboration! 🎉", type: "system" },
    { channelId: general.id, userId: owner.id, content: "Q1 kickoff meeting tomorrow at 10 AM. Please review the roadmap doc beforehand." },
    { channelId: general.id, userId: manager.id, content: "Got it! I'll prepare the operations update." },
    { channelId: general.id, userId: member.id, content: "I'll have the design walk-through ready too." },
    { channelId: engineeringCh.id, userId: manager.id, content: "Pushed the auth refactor to the `feat/auth-v2` branch. Reviews welcome!" },
    { channelId: engineeringCh.id, userId: member.id, content: "Nice — I'll take a look after standup." },
    { channelId: engineeringCh.id, userId: owner.id, content: "Reminder: code freeze this Friday for the v2.4 release." },
    { channelId: salesCh.id, userId: manager.id, content: "Closed the Apex deal! 🚀 $125k ARR" },
    { channelId: salesCh.id, userId: owner.id, content: "Incredible work team! 🎉" },
    { channelId: random.id, userId: member.id, content: "Anyone tried the new coffee place on the 3rd floor? ☕" },
  ];
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    const ts = new Date();
    ts.setMinutes(ts.getMinutes() - (messages.length - i) * 7);
    await db.message.create({ data: { ...m, createdAt: ts } });
  }

  // ---- Notifications ----
  const notifs = [
    { userId: owner.id, type: "task", title: "Task assigned", body: "You were assigned to 'Q1 Roadmap Review'", link: "#projects" },
    { userId: owner.id, type: "message", title: "New message in #sales", body: "Ahmed: Closed the Apex deal! 🚀", link: "#collaboration" },
    { userId: owner.id, type: "info", title: "Weekly digest ready", body: "Your weekly OryxOS summary is available", link: "#overview" },
    { userId: manager.id, type: "warning", title: "Low inventory alert", body: "Hardware Dongle is below reorder level", link: "#erp" },
    { userId: manager.id, type: "success", title: "Deal closed", body: "Onboarding Package deal won — $55,000", link: "#crm" },
    { userId: member.id, type: "task", title: "Task due soon", body: "'Offline data sync' is due in 2 days", link: "#projects" },
  ];
  for (const n of notifs) {
    await db.notification.create({ data: { tenantId: tenant.id, ...n, read: false } });
  }

  // ---- Activities ----
  const acts = [
    { userId: manager.id, customerId: createdCustomers[0].id, type: "call", title: "Discovery call with Global Tech", status: "completed" },
    { userId: manager.id, customerId: createdCustomers[1].id, type: "email", title: "Sent proposal to Innovation Hub", status: "completed" },
    { userId: owner.id, customerId: createdCustomers[4].id, type: "meeting", title: "Quarterly review with Horizon", status: "planned", dueDate: new Date(2025, 1, 20) },
    { userId: manager.id, customerId: createdCustomers[3].id, type: "task", title: "Follow up with Apex", status: "planned", dueDate: new Date(2025, 1, 10) },
  ];
  for (const a of acts) {
    await db.activity.create({ data: { tenantId: tenant.id, ...a } });
  }

  console.log("✅ Seed complete!");
  console.log("   Tenant: oryx-demo");
  console.log("   Users:  admin@oryxos.com / manager@oryxos.com / user@oryxos.com");
  console.log("   Password: OryxOS2025!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
