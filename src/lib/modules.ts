// OryxOS shared constants — module definitions, Office 365 accent colors

export interface ModuleDef {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: string; // lucide icon name
  color: string; // hex accent
  colorVar: string; // css var
}

export const MODULES: ModuleDef[] = [
  { id: "overview", label: "Overview", shortLabel: "Home", description: "Cross-module dashboard & insights", icon: "LayoutDashboard", color: "#0078D4", colorVar: "var(--module-crm)" },
  { id: "hr", label: "Human Resources", shortLabel: "HR", description: "Employees, attendance, leave & payroll", icon: "Users", color: "#107C10", colorVar: "var(--module-hr)" },
  { id: "crm", label: "CRM", shortLabel: "CRM", description: "Customers, leads, deals & activities", icon: "Contact", color: "#0078D4", colorVar: "var(--module-crm)" },
  { id: "erp", label: "ERP & Inventory", shortLabel: "ERP", description: "Products, orders, suppliers & stock", icon: "Package", color: "#D83B01", colorVar: "var(--module-erp)" },
  { id: "projects", label: "Projects", shortLabel: "Projects", description: "Projects, tasks, kanban & milestones", icon: "KanbanSquare", color: "#5C2D91", colorVar: "var(--module-projects)" },
  { id: "collaboration", label: "Collaboration", shortLabel: "Chat", description: "Channels, messaging & files", icon: "MessagesSquare", color: "#6264A7", colorVar: "var(--module-collab)" },
  { id: "finance", label: "Finance", shortLabel: "Finance", description: "Invoices, expenses, transactions & reports", icon: "Wallet", color: "#008575", colorVar: "var(--module-finance)" },
  { id: "calendar", label: "Calendar", shortLabel: "Calendar", description: "Events, meetings & scheduling", icon: "CalendarDays", color: "#0078D4", colorVar: "var(--module-crm)" },
  { id: "reports", label: "Reports & Analytics", shortLabel: "Reports", description: "Cross-module insights & exportable dashboards", icon: "BarChart3", color: "#008575", colorVar: "var(--module-finance)" },
  { id: "goals", label: "Goals & OKRs", shortLabel: "Goals", description: "Objectives, key results & progress tracking", icon: "Target", color: "#D83B01", colorVar: "var(--module-erp)" },
  { id: "knowledge", label: "Knowledge Base", shortLabel: "Docs", description: "Articles, policies & team documentation", icon: "BookOpen", color: "#107C10", colorVar: "var(--module-hr)" },
  { id: "activity", label: "Activity Feed", shortLabel: "Activity", description: "Global timeline across all modules", icon: "Activity", color: "#0078D4", colorVar: "var(--module-crm)" },
  { id: "pulse", label: "Team Pulse", shortLabel: "Pulse", description: "Polls, surveys & employee engagement", icon: "Gauge", color: "#6264A7", colorVar: "var(--module-collab)" },
  { id: "automation", label: "Automations", shortLabel: "Flows", description: "AI-powered workflow automation & triggers", icon: "Workflow", color: "#008575", colorVar: "var(--module-finance)" },
  { id: "directory", label: "Team Directory", shortLabel: "Directory", description: "Org chart & team member profiles", icon: "Users", color: "#107C10", colorVar: "var(--module-hr)" },
  { id: "ai-assistant", label: "AI Assistant", shortLabel: "AI", description: "LLM-powered automation & insights", icon: "Sparkles", color: "#0078D4", colorVar: "var(--module-crm)" },
  // New modules
  { id: "workspace", label: "Workspace", shortLabel: "Workspace", description: "Digital workplace hub", icon: "Layers", color: "#6264A7", colorVar: "var(--module-collab)" },
  { id: "tasks", label: "Tasks", shortLabel: "Tasks", description: "Task management & to-dos", icon: "CheckSquare", color: "#107C10", colorVar: "var(--module-hr)" },
  { id: "documents", label: "Documents", shortLabel: "Docs", description: "Document management", icon: "FileText", color: "#0078D4", colorVar: "var(--module-crm)" },
  { id: "assets", label: "Assets", shortLabel: "Assets", description: "Asset tracking & management", icon: "Package", color: "#D83B01", colorVar: "var(--module-erp)" },
  { id: "security-center", label: "Security Center", shortLabel: "Security", description: "Security & audit", icon: "Shield", color: "#5C2D91", colorVar: "var(--module-projects)" },
  { id: "contacts", label: "Contacts", shortLabel: "Contacts", description: "Contact directory & management", icon: "Contact", color: "#0078D4", colorVar: "var(--module-crm)" },
  { id: "visitors", label: "Visitors", shortLabel: "Visitors", description: "Visitor registration & check-in", icon: "UserCheck", color: "#107C10", colorVar: "var(--module-hr)" },
  { id: "forms", label: "Forms", shortLabel: "Forms", description: "Form builder & submissions", icon: "FileInput", color: "#5C2D91", colorVar: "var(--module-projects)" },
  { id: "sales", label: "Sales", shortLabel: "Sales", description: "Sales orders, customers & revenue", icon: "ShoppingCart", color: "#107C10", colorVar: "var(--module-hr)" },
  { id: "billing", label: "Billing", shortLabel: "Billing", description: "Invoices, payments & subscriptions", icon: "Receipt", color: "#0078D4", colorVar: "var(--module-crm)" },
  { id: "vendor-management", label: "Vendor Management", shortLabel: "Vendors", description: "Vendor & supplier management", icon: "Truck", color: "#D83B01", colorVar: "var(--module-erp)" },
  { id: "expenses", label: "Expenses", shortLabel: "Expenses", description: "Expense management & approvals", icon: "Receipt", color: "#D83B01", colorVar: "var(--module-erp)" },
  { id: "inventory", label: "Inventory", shortLabel: "Inventory", description: "Stock, warehouses & movements", icon: "Boxes", color: "#D83B01", colorVar: "var(--module-erp)" },
  { id: "procurement", label: "Procurement", shortLabel: "Procurement", description: "Purchase requests, orders & suppliers", icon: "ShoppingCart", color: "#008575", colorVar: "var(--module-finance)" },
  { id: "pathology-lab", label: "Pathology Lab", shortLabel: "Lab", description: "Lab tests, samples, reports & equipment", icon: "FlaskConical", color: "#0B9A8B", colorVar: "var(--module-finance)" },
  { id: "profile", label: "Profile", shortLabel: "Profile", description: "Your profile & preferences", icon: "UserCircle", color: "#0078D4", colorVar: "var(--module-crm)" },
  { id: "quickdrop", label: "QuickDrop", shortLabel: "QuickDrop", description: "Clipboard & snippets manager", icon: "Zap", color: "#10B981", colorVar: "var(--module-hr)" },
  { id: "sticky-notes", label: "Sticky Notes", shortLabel: "Notes", description: "Floating notes & reminders", icon: "StickyNote", color: "#eab308", colorVar: "var(--module-erp)" },
  { id: "settings", label: "Settings", shortLabel: "Settings", description: "Workspace settings & configuration", icon: "Settings", color: "#0078D4", colorVar: "var(--module-crm)" },
];

export const MODULE_MAP: Record<string, ModuleDef> = Object.fromEntries(
  MODULES.map((m) => [m.id, m])
);

// Office 365 app-style accent palette for module chips
export const OFFICE_ACCENTS: Record<string, { bg: string; text: string; soft: string }> = {
  hr: { bg: "#107C10", text: "#ffffff", soft: "#DFF6DD" },
  crm: { bg: "#0078D4", text: "#ffffff", soft: "#DEECF9" },
  erp: { bg: "#D83B01", text: "#ffffff", soft: "#FDE7E9" },
  projects: { bg: "#5C2D91", text: "#ffffff", soft: "#EAE3F2" },
  collaboration: { bg: "#6264A7", text: "#ffffff", soft: "#E5E6F7" },
  overview: { bg: "#0078D4", text: "#ffffff", soft: "#DEECF9" },
  "ai-assistant": { bg: "#0078D4", text: "#ffffff", soft: "#DEECF9" },
  cpanel: { bg: "#605E5C", text: "#ffffff", soft: "#EDEBE9" },
  finance: { bg: "#008575", text: "#ffffff", soft: "#D6F2EE" },
  workspace: { bg: "#6264A7", text: "#ffffff", soft: "#E8E7F0" },
  tasks: { bg: "#107C10", text: "#ffffff", soft: "#DFF6DD" },
  documents: { bg: "#0078D4", text: "#ffffff", soft: "#DEECF9" },
  assets: { bg: "#D83B01", text: "#ffffff", soft: "#FDE7E9" },
  "security-center": { bg: "#5C2D91", text: "#ffffff", soft: "#EAE3F2" },
  contacts: { bg: "#0078D4", text: "#ffffff", soft: "#DEECF9" },
  visitors: { bg: "#107C10", text: "#ffffff", soft: "#DFF6DD" },
  forms: { bg: "#5C2D91", text: "#ffffff", soft: "#EAE3F2" },
  sales: { bg: "#107C10", text: "#ffffff", soft: "#DFF6DD" },
  "vendor-management": { bg: "#D83B01", text: "#ffffff", soft: "#FDE7E9" },
  expenses: { bg: "#D83B01", text: "#ffffff", soft: "#FDE7E9" },
  inventory: { bg: "#D83B01", text: "#ffffff", soft: "#FDE7E9" },
  procurement: { bg: "#008575", text: "#ffffff", soft: "#D6F2EE" },
  "pathology-lab": { bg: "#0B9A8B", text: "#ffffff", soft: "#D4F5F0" },
  profile: { bg: "#0078D4", text: "#ffffff", soft: "#DEECF9" },
  quickdrop: { bg: "#10B981", text: "#ffffff", soft: "#D1FAE5" },
  "sticky-notes": { bg: "#eab308", text: "#ffffff", soft: "#FEF3C7" },
  settings: { bg: "#0078D4", text: "#ffffff", soft: "#DEECF9" },
};

export const PLAN_LABELS: Record<string, { label: string; color: string }> = {
  starter: { label: "Starter", color: "#605E5C" },
  growth: { label: "Growth", color: "#0078D4" },
  enterprise: { label: "Enterprise", color: "#5C2D91" },
  trial: { label: "Trial", color: "#D83B01" },
};
