// Seed Finance + Calendar data for OryxOS
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Finance + Calendar data...");
  const tenant = await db.tenant.findFirst({ where: { slug: "oryx-demo" } });
  if (!tenant) throw new Error("Tenant not found — run base seed first");
  const tid = tenant.id;

  const customers = await db.customer.findMany({ where: { tenantId: tid } });
  const suppliers = await db.supplier.findMany({ where: { tenantId: tid } });
  const users = await db.user.findMany({ where: { tenantId: tid } });
  const manager = users.find((u) => u.role === "manager") || users[0];

  // ---- Invoices ----
  const invoices = [
    { invoiceNo: "INV-2025-001", customerId: customers[0]?.id, type: "sales", status: "paid", subtotal: 12500, taxRate: 0.05, taxAmount: 625, total: 13125, paidAmount: 13125, issueDate: new Date(2025, 0, 5), dueDate: new Date(2025, 0, 20), itemsJson: JSON.stringify([{ desc: "Enterprise License (5 seats)", qty: 5, price: 2500, total: 12500 }]) },
    { invoiceNo: "INV-2025-002", customerId: customers[1]?.id, type: "sales", status: "sent", subtotal: 8800, taxRate: 0.05, taxAmount: 440, total: 9240, paidAmount: 0, issueDate: new Date(2025, 0, 10), dueDate: new Date(2025, 1, 10), itemsJson: JSON.stringify([{ desc: "Professional License (8 seats)", qty: 8, price: 1100, total: 8800 }]) },
    { invoiceNo: "INV-2025-003", customerId: customers[4]?.id, type: "sales", status: "overdue", subtotal: 17500, taxRate: 0.05, taxAmount: 875, total: 18375, paidAmount: 0, issueDate: new Date(2024, 11, 15), dueDate: new Date(2024, 12, 15), itemsJson: JSON.stringify([{ desc: "Annual Enterprise License", qty: 1, price: 17500, total: 17500 }]) },
    { invoiceNo: "INV-2025-004", customerId: customers[2]?.id, type: "sales", status: "draft", subtotal: 4500, taxRate: 0.05, taxAmount: 225, total: 4725, paidAmount: 0, issueDate: new Date(2025, 0, 22), dueDate: new Date(2025, 1, 22), itemsJson: JSON.stringify([{ desc: "Implementation Services", qty: 1, price: 4500, total: 4500 }]) },
    { invoiceNo: "INV-2025-005", customerId: customers[0]?.id, type: "sales", status: "paid", subtotal: 6200, taxRate: 0.05, taxAmount: 310, total: 6510, paidAmount: 6510, issueDate: new Date(2025, 0, 28), dueDate: new Date(2025, 1, 12), itemsJson: JSON.stringify([{ desc: "Premium Support Add-on", qty: 1, price: 6200, total: 6200 }]) },
    { invoiceNo: "PUR-2025-001", supplierId: suppliers[0]?.id, type: "purchase", status: "paid", subtotal: 3200, taxRate: 0, taxAmount: 0, total: 3200, paidAmount: 3200, issueDate: new Date(2025, 0, 8), dueDate: new Date(2025, 0, 22), itemsJson: JSON.stringify([{ desc: "Cloud infrastructure (Jan)", qty: 1, price: 3200, total: 3200 }]) },
    { invoiceNo: "PUR-2025-002", supplierId: suppliers[1]?.id, type: "purchase", status: "sent", subtotal: 1800, taxRate: 0, taxAmount: 0, total: 1800, paidAmount: 0, issueDate: new Date(2025, 0, 15), dueDate: new Date(2025, 1, 15), itemsJson: JSON.stringify([{ desc: "Office supplies Q1", qty: 1, price: 1800, total: 1800 }]) },
  ];
  for (const inv of invoices) {
    await db.invoice.create({ data: { tenantId: tid, ...inv } });
  }

  // ---- Expenses ----
  const expenses = [
    { category: "software", description: "AWS cloud hosting (Jan)", amount: 3200, vendor: "Amazon Web Services", status: "approved", date: new Date(2025, 0, 8), submittedBy: manager.id },
    { category: "software", description: "GitHub Enterprise", amount: 480, vendor: "GitHub", status: "approved", date: new Date(2025, 0, 5), submittedBy: manager.id },
    { category: "marketing", description: "LinkedIn Ads campaign", amount: 1500, vendor: "LinkedIn", status: "pending", date: new Date(2025, 0, 12), submittedBy: manager.id },
    { category: "travel", description: "Client visit — Dubai", amount: 850, vendor: "Qatar Airways", status: "pending", date: new Date(2025, 0, 18), submittedBy: manager.id },
    { category: "office", description: "Office supplies & stationery", amount: 320, vendor: "Office Depot", status: "approved", date: new Date(2025, 0, 10), submittedBy: manager.id },
    { category: "utilities", description: "Office internet & phone", amount: 180, vendor: "Ooredoo", status: "approved", date: new Date(2025, 0, 3), submittedBy: manager.id },
    { category: "software", description: "Figma organization plan", amount: 540, vendor: "Figma", status: "reimbursed", date: new Date(2024, 11, 28), submittedBy: manager.id },
    { category: "marketing", description: "Conference sponsorship", amount: 2500, vendor: "TechSummit", status: "approved", date: new Date(2025, 0, 20), submittedBy: manager.id },
    { category: "travel", description: "Team offsite catering", amount: 620, vendor: "Catering Co", status: "pending", date: new Date(2025, 0, 25), submittedBy: manager.id },
    { category: "office", description: "New monitor (2x)", amount: 780, vendor: "Dell", status: "approved", date: new Date(2025, 0, 15), submittedBy: manager.id },
  ];
  for (const e of expenses) {
    await db.expense.create({ data: { tenantId: tid, ...e } });
  }

  // ---- Transactions ----
  const transactions = [
    { type: "income", category: "sales", description: "INV-2025-001 payment — Global Tech", amount: 13125, date: new Date(2025, 0, 18), account: "main", reference: "INV-2025-001" },
    { type: "income", category: "sales", description: "INV-2025-005 payment — Horizon", amount: 6510, date: new Date(2025, 0, 30), account: "main", reference: "INV-2025-005" },
    { type: "income", category: "subscription", description: "Monthly subscriptions", amount: 8400, date: new Date(2025, 0, 1), account: "main" },
    { type: "income", category: "services", description: "Consulting services", amount: 5200, date: new Date(2025, 0, 14), account: "main" },
    { type: "expense", category: "software", description: "AWS hosting", amount: 3200, date: new Date(2025, 0, 8), account: "main" },
    { type: "expense", category: "payroll", description: "January payroll", amount: 182000, date: new Date(2025, 0, 28), account: "payroll" },
    { type: "expense", category: "marketing", description: "Ads & campaigns", amount: 4000, date: new Date(2025, 0, 20), account: "main" },
    { type: "expense", category: "office", description: "Office & utilities", amount: 1280, date: new Date(2025, 0, 10), account: "main" },
    { type: "expense", category: "software", description: "SaaS subscriptions", amount: 1620, date: new Date(2025, 0, 5), account: "main" },
    { type: "transfer", category: "internal", description: "Tax reserve transfer", amount: 15000, date: new Date(2025, 0, 25), account: "tax" },
    { type: "income", category: "sales", description: "INV-2024-098 payment — Vertex", amount: 9800, date: new Date(2024, 11, 30), account: "main" },
    { type: "expense", category: "travel", description: "Business travel Q4", amount: 2400, date: new Date(2024, 11, 18), account: "main" },
  ];
  for (const t of transactions) {
    await db.transaction.create({ data: { tenantId: tid, ...t } });
  }

  // ---- Calendar Events ----
  const now = new Date();
  const events = [
    { title: "Q1 All-hands Meeting", type: "meeting", start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 0), end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 11, 30), location: "Main Conference Room", organizerId: users[0]?.id, color: "#0078D4", attendeesJson: JSON.stringify(users.map((u) => u.id)) },
    { title: "Product Roadmap Review", type: "meeting", start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 14, 0), end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 15, 0), location: "Engineering Room", organizerId: manager.id, color: "#5C2D91" },
    { title: "Sprint Planning — Oryx Mobile", type: "meeting", start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 9, 0), end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 10, 0), location: "Zoom", organizerId: manager.id, color: "#107C10" },
    { title: "Client Demo — Apex Industries", type: "meeting", start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4, 15, 0), end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4, 16, 0), location: "Client Office", organizerId: manager.id, color: "#D83B01" },
    { title: "Submit January Tax Filing", type: "task", start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5, 9, 0), end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5, 10, 0), organizerId: manager.id, color: "#FFB900" },
    { title: "Team Lunch", type: "reminder", start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 30), end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 14, 0), location: "Rooftop Café", color: "#6264A7" },
    { title: "Payroll Processing", type: "task", start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 9, 0), end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 12, 0), organizerId: manager.id, color: "#107C10" },
    { title: "Marketing Campaign Launch", type: "milestone", start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 10, 0, 0), allDay: true, color: "#D83B01" },
    { title: "National Sports Day", type: "holiday", start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14, 0, 0), allDay: true, color: "#605E5C" },
    { title: "Code Review Session", type: "meeting", start: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 16, 0), end: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 17, 0), location: "Engineering Room", organizerId: manager.id, color: "#0078D4" },
    { title: "1:1 with Sarah", type: "meeting", start: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 11, 0), end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 11, 30), organizerId: manager.id, color: "#5C2D91" },
  ];
  for (const ev of events) {
    await db.calendarEvent.create({ data: { tenantId: tid, ...ev } });
  }

  console.log("✅ Finance + Calendar seed complete!");
  console.log(`   ${invoices.length} invoices, ${expenses.length} expenses, ${transactions.length} transactions, ${events.length} events`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await db.$disconnect(); });
