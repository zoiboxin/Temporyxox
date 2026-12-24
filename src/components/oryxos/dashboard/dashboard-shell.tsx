"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import { OryxLogo } from "@/components/oryxos/shared/oryx-logo";
import { Icon } from "@/components/oryxos/shared/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  MODULES,
  OFFICE_ACCENTS,
  PLAN_LABELS,
} from "@/lib/modules";
import { useEnabledModules } from "@/hooks/use-enabled-modules";
import { useUserPreferences } from "@/hooks/use-user-preferences";
import { useTheme } from "next-themes";
import { toast } from "sonner";

// ── Module imports (all 33 modules) ──────────────────────────
import { OverviewModule } from "@/components/oryxos/modules/overview-module";
import { HrModule } from "@/components/oryxos/modules/hr-module";
import { CrmModule } from "@/components/oryxos/modules/crm-module";
import { ErpModule } from "@/components/oryxos/modules/erp-module";
import { ProjectsModule } from "@/components/oryxos/modules/projects-module";
import { CollaborationModule } from "@/components/oryxos/modules/collaboration-module";
import { AiAssistantModule } from "@/components/oryxos/modules/ai-assistant-module";
import { SettingsModule } from "@/components/oryxos/modules/settings-module";
import { FinanceModule } from "@/components/oryxos/modules/finance-module";
import { CalendarModule } from "@/components/oryxos/modules/calendar-module";
import { ReportsModule } from "@/components/oryxos/modules/reports-module";
import { GoalsModule } from "@/components/oryxos/modules/goals-module";
import { KnowledgeModule } from "@/components/oryxos/modules/knowledge-module";
import { ActivityModule } from "@/components/oryxos/modules/activity-module";
import { PulseModule } from "@/components/oryxos/modules/pulse-module";
import { AutomationModule } from "@/components/oryxos/modules/automation-module";
import { DirectoryModule } from "@/components/oryxos/modules/directory-module";
import { WorkspaceModule } from "@/components/oryxos/modules/workspace-module";
import { ExpensesModule } from "@/components/oryxos/modules/expenses-module";
import { InventoryModule } from "@/components/oryxos/modules/inventory-module";
import { ProcurementModule } from "@/components/oryxos/modules/procurement-module";
import { QuickDropModule } from "@/components/oryxos/modules/quickdrop-module";
import { StickyNotesModule } from "@/components/oryxos/modules/sticky-notes-module";
import { TasksModule } from "@/components/oryxos/modules/tasks-module";
import { DocumentsModule } from "@/components/oryxos/modules/documents-module";
import { AssetsModule } from "@/components/oryxos/modules/assets-module";
import { SecurityCenterModule } from "@/components/oryxos/modules/security-center-module";
import { ContactsModule } from "@/components/oryxos/modules/contacts-module";
import { VisitorsModule } from "@/components/oryxos/modules/visitors-module";
import { FormsModule } from "@/components/oryxos/modules/forms-module";
import { SalesModule } from "@/components/oryxos/modules/sales-module";
import { BillingModule } from "@/components/oryxos/modules/billing-module";
import { VendorManagementModule } from "@/components/oryxos/modules/vendor-management-module";
import { PathologyLabModule } from "@/components/oryxos/modules/pathology-lab-module";
import { ProfileModule } from "@/components/oryxos/modules/profile-module";

// ── Dashboard chrome imports ────────────────────────────────
import { RightSidebar } from "@/components/oryxos/dashboard/right-sidebar";
import { QuickDropFloatingPanel } from "@/components/oryxos/modules/quickdrop/quickdrop-floating-panel";
import { StickyNotesFloatingLayer } from "@/components/oryxos/modules/sticky-notes/floating-layer";
import { CommandPalette } from "@/components/oryxos/dashboard/command-palette";
import { OnboardingWizard } from "@/components/oryxos/onboarding/onboarding-wizard";

// ── Lucide icons ────────────────────────────────────────────
import {
  LayoutDashboard,
  Users,
  Contact,
  Package,
  KanbanSquare,
  MessagesSquare,
  Sparkles,
  Settings,
  Search,
  Bell,
  Menu,
  PanelLeftClose,
  PanelLeft,
  PanelLeftOpen,
  LogOut,
  User as UserIcon,
  UserPlus,
  Building2,
  Moon,
  Sun,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Command,
  Shield,
  Crown,
  Plus,
  Zap,
  Filter,
  MoreHorizontal,
  RefreshCw,
  Download,
  Hash,
  FileText,
  Target,
  Workflow,
  Gauge,
  Save,
  Bug,
  Paperclip,
  Send,
  Wallet,
  CalendarDays,
  BarChart3,
  BookOpen,
  Activity,
  Layers,
  CheckSquare,
  Boxes,
  ShieldCheck,
  UserCheck,
  FileInput,
  ShoppingCart,
  Truck,
  Receipt,
  UserCircle,
  StickyNote,
  Server,
  Database,
  Palette,
  Image as ImageIcon,
  Camera,
  CircleDot,
  ExternalLink,
  Briefcase,
  BellOff,
  KeyRound,
  Mail,
  IdCard,
  AlertTriangle,
  CheckCircle2,
  X,
} from "lucide-react";

// ============================================================
// ICON MAP — map module.icon string → lucide component
// ============================================================
const ICON_MAP: Record<string, any> = {
  LayoutDashboard,
  Users,
  Contact,
  Package,
  KanbanSquare,
  MessagesSquare,
  Sparkles,
  Wallet,
  CalendarDays,
  BarChart3,
  Target,
  BookOpen,
  Activity,
  Gauge,
  Workflow,
  Layers,
  CheckSquare,
  FileText,
  Shield,
  UserCheck,
  FileInput,
  ShoppingCart,
  Truck,
  Receipt,
  Boxes,
  UserCircle,
  Zap,
  StickyNote,
  Settings,
};

// ============================================================
// DOCK_QUICK_MODULES — left dock quick-access icons
// ============================================================
const DOCK_QUICK_MODULES = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, color: "#0078D4" },
  { id: "calendar", label: "Calendar", icon: CalendarDays, color: "#0078D4" },
  { id: "tasks", label: "Tasks", icon: CheckSquare, color: "#107C10" },
  { id: "documents", label: "Documents", icon: FileText, color: "#64748b" },
  { id: "ai-assistant", label: "AI Assistant", icon: Sparkles, color: "#0078D4" },
  { id: "reports", label: "Reports", icon: BarChart3, color: "#008575" },
  { id: "quickdrop", label: "QuickDrop", icon: Zap, color: "#10B981" },
  { id: "sticky-notes", label: "Sticky Notes", icon: StickyNote, color: "#eab308" },
] as const;

// ============================================================
// MODULE_GROUPS — sidebar grouping (5 groups)
// ============================================================
const MODULE_GROUPS: { label: string; moduleIds: string[] }[] = [
  { label: "Workspace", moduleIds: ["workspace"] },
  { label: "Modules", moduleIds: ["overview", "hr", "crm", "erp", "projects", "finance"] },
  { label: "Business", moduleIds: ["inventory", "assets", "procurement", "sales", "billing", "vendor-management", "expenses", "pathology-lab", "contacts", "visitors", "forms"] },
  { label: "Productivity", moduleIds: ["calendar", "tasks", "documents", "quickdrop", "sticky-notes"] },
  { label: "Insights & Tools", moduleIds: ["reports", "goals", "knowledge", "activity", "pulse", "automation", "directory", "ai-assistant", "security-center", "profile", "settings"] },
];

// ============================================================
// SUB_ITEMS — inline submenu definitions for each module
// ============================================================
type SubItem = { id: string; label: string };

const WORKSPACE_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "conversations", label: "Conversations" },
  { id: "documents", label: "Documents" },
  { id: "workflow", label: "Workflow" },
  { id: "settings", label: "Settings" },
];

const HRM_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "employees", label: "Employees" },
  { id: "attendance", label: "Attendance" },
  { id: "leave", label: "Leave" },
  { id: "payroll", label: "Payroll" },
  { id: "performance", label: "Performance" },
  { id: "loans", label: "Loans" },
  { id: "recruitment-vacancies", label: "Vacancies" },
  { id: "recruitment-candidates", label: "Candidates" },
  { id: "recruitment-interviews", label: "Interviews" },
  { id: "recruitment-offers", label: "Offers" },
  { id: "documents", label: "Documents" },
  { id: "reminders", label: "Reminders" },
  { id: "amenities-sim-cards", label: "SIM Cards" },
  { id: "amenities-vehicles", label: "Vehicles" },
  { id: "amenities-accommodation", label: "Accommodation" },
  { id: "amenities-inventory", label: "Amenity Inventory" },
  { id: "amenities-requests", label: "Amenity Requests" },
  { id: "amenities-approvals", label: "Approvals" },
  { id: "amenities-returns", label: "Returns" },
  { id: "amenities-incidents", label: "Incidents" },
  { id: "amenities-vendors", label: "Vendors" },
  { id: "amenities-analytics", label: "Analytics" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

const CRM_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "contacts", label: "Contacts" },
  { id: "leads", label: "Leads" },
  { id: "deals", label: "Deals" },
  { id: "activities", label: "Activities" },
  { id: "quotations", label: "Quotations" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

const ERP_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "products", label: "Products" },
  { id: "inventory", label: "Inventory" },
  { id: "orders", label: "Orders" },
  { id: "suppliers", label: "Suppliers" },
  { id: "warehouses", label: "Warehouses" },
  { id: "categories", label: "Categories" },
  { id: "movements", label: "Movements" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

const PROJECTS_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "list", label: "Projects" },
  { id: "board", label: "Board" },
  { id: "tasks", label: "Tasks" },
  { id: "milestones", label: "Milestones" },
  { id: "timeline", label: "Timeline" },
  { id: "gantt", label: "Gantt" },
  { id: "calendar", label: "Calendar" },
  { id: "discussions", label: "Discussions" },
  { id: "wiki", label: "Wiki" },
  { id: "announcements", label: "Announcements" },
  { id: "me", label: "Me" },
  { id: "timesheets", label: "Timesheets" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

const FINANCE_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "invoices", label: "Invoices" },
  { id: "expenses", label: "Expenses" },
  { id: "transactions", label: "Transactions" },
  { id: "payments", label: "Payments" },
  { id: "recurring", label: "Recurring" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

const ASSETS_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "assets", label: "Assets" },
  { id: "lifecycle", label: "Lifecycle" },
  { id: "maintenance", label: "Maintenance" },
  { id: "master", label: "Master Data" },
  { id: "reports", label: "Reports" },
  { id: "import", label: "Import" },
  { id: "labels", label: "QR Labels" },
  { id: "audit", label: "Audit Log" },
];

const PROCUREMENT_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "requests", label: "Requests" },
  { id: "suppliers", label: "Suppliers" },
  { id: "purchase-orders", label: "Purchase Orders" },
  { id: "goods-receipts", label: "Goods Receipts" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

const INVENTORY_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "products", label: "Products" },
  { id: "movements", label: "Movements" },
  { id: "warehouses", label: "Warehouses" },
  { id: "categories", label: "Categories" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

const VENDOR_MANAGEMENT_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "directory", label: "Directory" },
  { id: "contacts", label: "Contacts" },
  { id: "contracts", label: "Contracts" },
  { id: "compliance", label: "Compliance" },
  { id: "payments", label: "Payments" },
  { id: "performance", label: "Performance" },
  { id: "documents", label: "Documents" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" },
];

const EXPENSES_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "expenses", label: "Expenses" },
  { id: "approvals", label: "Approvals" },
  { id: "recurring", label: "Recurring" },
  { id: "budgets", label: "Budgets" },
  { id: "reports", label: "Reports" },
  { id: "attachments", label: "Attachments" },
  { id: "settings", label: "Settings" },
];

const PATHOLOGY_LAB_SUB_ITEMS: SubItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "tests", label: "Test Catalog" },
  { id: "samples", label: "Samples" },
  { id: "reports", label: "Lab Reports" },
  { id: "patients", label: "Patients" },
  { id: "equipment", label: "Equipment" },
  { id: "reagents", label: "Reagents" },
  { id: "settings", label: "Settings" },
];

const SETTINGS_SUB_ITEMS: SubItem[] = [
  { id: "system", label: "System" },
  { id: "configuration", label: "Configuration" },
  { id: "users", label: "Users" },
  { id: "roles", label: "Roles" },
  { id: "appearance", label: "Appearance" },
  { id: "backup", label: "Backup" },
  { id: "upgrade", label: "Upgrade" },
];

// ============================================================
// MODULE_PRIMARY_ACTION — toolbar primary action per module
// ============================================================
const MODULE_PRIMARY_ACTION: Record<string, { label: string; icon: any; color: string }> = {
  overview: { label: "Refresh", icon: RefreshCw, color: "#0078D4" },
  workspace: { label: "New Item", icon: Plus, color: "#6264A7" },
  hr: { label: "Add Employee", icon: UserPlus, color: "#107C10" },
  crm: { label: "New Lead", icon: UserPlus, color: "#0078D4" },
  erp: { label: "New Product", icon: Package, color: "#D83B01" },
  projects: { label: "New Project", icon: Plus, color: "#5C2D91" },
  collaboration: { label: "New Channel", icon: Hash, color: "#6264A7" },
  finance: { label: "New Invoice", icon: FileText, color: "#008575" },
  calendar: { label: "New Event", icon: Plus, color: "#0078D4" },
  reports: { label: "New Report", icon: BarChart3, color: "#008575" },
  goals: { label: "New Goal", icon: Target, color: "#D83B01" },
  knowledge: { label: "New Article", icon: FileText, color: "#107C10" },
  activity: { label: "Filter Feed", icon: Filter, color: "#0078D4" },
  pulse: { label: "New Poll", icon: Gauge, color: "#6264A7" },
  automation: { label: "New Flow", icon: Workflow, color: "#008575" },
  directory: { label: "Add Member", icon: UserPlus, color: "#107C10" },
  "ai-assistant": { label: "New Chat", icon: Plus, color: "#0078D4" },
  settings: { label: "Save Changes", icon: Save, color: "#0078D4" },
  tasks: { label: "New Task", icon: CheckSquare, color: "#107C10" },
  documents: { label: "Upload", icon: FileText, color: "#0078D4" },
  assets: { label: "New Asset", icon: Package, color: "#D83B01" },
  "security-center": { label: "Scan Now", icon: ShieldCheck, color: "#5C2D91" },
  contacts: { label: "New Contact", icon: UserPlus, color: "#0078D4" },
  visitors: { label: "Check In", icon: UserCheck, color: "#107C10" },
  forms: { label: "New Form", icon: FileInput, color: "#5C2D91" },
  sales: { label: "New Order", icon: ShoppingCart, color: "#107C10" },
  billing: { label: "New Invoice", icon: Receipt, color: "#0078D4" },
  "vendor-management": { label: "New Vendor", icon: Truck, color: "#D83B01" },
  expenses: { label: "New Expense", icon: Receipt, color: "#D83B01" },
  inventory: { label: "New Item", icon: Boxes, color: "#D83B01" },
  procurement: { label: "New Request", icon: ShoppingCart, color: "#008575" },
  profile: { label: "Edit Profile", icon: UserIcon, color: "#0078D4" },
  quickdrop: { label: "New Drop", icon: Zap, color: "#10B981" },
  "sticky-notes": { label: "New Note", icon: StickyNote, color: "#eab308" },
};

// ============================================================
// DOCK_SETTINGS_PAGES — 7 sub-pages for settings popover
// ============================================================
const DOCK_SETTINGS_PAGES: { id: string; label: string; icon: any }[] = [
  { id: "system", label: "System", icon: Server },
  { id: "configuration", label: "Configuration", icon: Settings },
  { id: "users", label: "Users", icon: Users },
  { id: "roles", label: "Roles", icon: Shield },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "backup", label: "Backup", icon: Database },
  { id: "upgrade", label: "Upgrade", icon: Crown },
];

// ============================================================
// USER_STATUS_OPTIONS — for user panel sheet
// ============================================================
const USER_STATUS_OPTIONS: { id: string; label: string; color: string }[] = [
  { id: "active", label: "Active", color: "#107C10" },
  { id: "away", label: "Away", color: "#FFB900" },
  { id: "busy", label: "Do Not Disturb", color: "#A4262C" },
  { id: "offline", label: "Appear Offline", color: "#605E5C" },
];

// ============================================================
// Main DashboardShell component
// ============================================================
export function DashboardShell() {
  const {
    user,
    module,
    setModule,
    navigate,
    sidebarCollapsed,
    sidebarHidden,
    toggleSidebar,
    setUser,
    commandOpen,
    setCommandOpen,
  } = useAppStore();
  const { theme, setTheme } = useTheme();
  const { isModuleEnabled } = useEnabledModules();

  // Sync user preferences across devices (QuickDrop pos, sticky notes,
  // sidebar state, sub-tabs, theme — stored in DB, loaded on login)
  useUserPreferences();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [userPanelOpen, setUserPanelOpen] = useState(false);
  const [settingsPopoverOpen, setSettingsPopoverOpen] = useState(false);

  // Show onboarding wizard for new users (not yet onboarded)
  useEffect(() => {
    if (user && !(user as any).onboarded) {
      const dismissed = typeof window !== "undefined" && localStorage.getItem("oryxos-onboarded");
      if (!dismissed) {
        setShowOnboarding(true);
      }
    }
  }, [user]);

  // Cmd/Ctrl+K to open command palette
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setCommandOpen]);

  useEffect(() => {
    api.get("/api/notifications").then((d) => setNotifications(d.items || [])).catch(() => {});
  }, []);

  const unread = notifications.filter((n) => !n.read).length;
  const plan = PLAN_LABELS[(user as any)?.plan || "starter"] || PLAN_LABELS.starter;

  const handleLogout = async () => {
    try {
      await api.post("/api/auth/signout");
    } catch {}
    setUser(null);
    navigate("landing");
    toast.success("Signed out successfully");
  };

  // Filter navItems by enabled modules
  const navItems = MODULES.filter((m) => isModuleEnabled(m.id));

  // ── Render the active module ──
  const renderModule = () => {
    switch (module) {
      case "overview":
        return <OverviewModule />;
      case "hr":
        return <HrModule />;
      case "crm":
        return <CrmModule />;
      case "erp":
        return <ErpModule />;
      case "projects":
        return <ProjectsModule />;
      case "collaboration":
        return <CollaborationModule />;
      case "finance":
        return <FinanceModule />;
      case "calendar":
        return <CalendarModule />;
      case "reports":
        return <ReportsModule />;
      case "goals":
        return <GoalsModule />;
      case "knowledge":
        return <KnowledgeModule />;
      case "activity":
        return <ActivityModule />;
      case "pulse":
        return <PulseModule />;
      case "automation":
        return <AutomationModule />;
      case "directory":
        return <DirectoryModule />;
      case "workspace":
        return <WorkspaceModule />;
      case "expenses":
        return <ExpensesModule />;
      case "inventory":
        return <InventoryModule />;
      case "procurement":
        return <ProcurementModule />;
      case "quickdrop":
        return <QuickDropModule />;
      case "sticky-notes":
        return <StickyNotesModule />;
      case "ai-assistant":
        return <AiAssistantModule />;
      case "settings":
        return <SettingsModule />;
      case "tasks":
        return <TasksModule />;
      case "documents":
        return <DocumentsModule />;
      case "assets":
        return <AssetsModule />;
      case "security-center":
        return <SecurityCenterModule />;
      case "contacts":
        return <ContactsModule />;
      case "visitors":
        return <VisitorsModule />;
      case "forms":
        return <FormsModule />;
      case "sales":
        return <SalesModule />;
      case "billing":
        return <BillingModule />;
      case "vendor-management":
        return <VendorManagementModule />;
      case "pathology-lab":
        return <PathologyLabModule />;
      case "profile":
        return <ProfileModule />;
      default:
        return <OverviewModule />;
    }
  };

  const currentModule = MODULES.find((m) => m.id === module) || MODULES[0];

  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const companyName = user?.tenantName || "OryxOS Workspace";
  const companySlug = user?.tenantSlug || "oryxos";
  const primaryAction = MODULE_PRIMARY_ACTION[module] || MODULE_PRIMARY_ACTION.overview;

  // Modules whose components listen for "oryxos:toolbar-action"
  // (action: "primary") and open their own full-page forms —
  // no generic toast needed for these.
  const PRIMARY_HANDLED_MODULES = new Set(["projects"]);

  const handlePrimaryAction = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("oryxos:toolbar-action", { detail: { module, action: "primary" } })
      );
    }
    if (!PRIMARY_HANDLED_MODULES.has(module)) {
      toast(`[${currentModule.label}] ${primaryAction.label}`, {
        description: "Module action triggered from the universal toolbar.",
      });
    }
  };

  // Compute sidebar width class based on 3-state
  const sidebarWidthClass = sidebarHidden
    ? "w-0 overflow-hidden"
    : sidebarCollapsed
      ? "w-16"
      : "w-60";

  // Toggle button icon based on state
  const ToggleIcon = sidebarHidden
    ? PanelLeftOpen
    : sidebarCollapsed
      ? PanelLeft
      : PanelLeftClose;

  const toggleTitle = sidebarHidden
    ? "Show sidebar"
    : sidebarCollapsed
      ? "Expand sidebar"
      : "Collapse sidebar";

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ─── Left Dock Panel (48px wide) ─── */}
      <TooltipProvider delayDuration={200}>
        <div className="w-[48px] hidden lg:flex flex-col items-center border-r border-border bg-muted/30 shrink-0 z-40">
          {/* App logo at top */}
          <div className="h-12 flex items-center justify-center border-b border-border w-full">
            <motion.button
              onClick={() => setModule("overview" as any)}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              title="OryxOS — Home"
              className="w-7 h-7 rounded-[4px] gradient-brand flex items-center justify-center text-white font-bold text-xs shadow-sm"
            >
              O
            </motion.button>
          </div>

          {/* Quick module icons (middle, scrollable) */}
          <div className="flex-1 flex flex-col items-center gap-1.5 py-3 overflow-y-auto scrollbar-hide w-full">
            {DOCK_QUICK_MODULES.filter((mod) => isModuleEnabled(mod.id)).map((mod) => {
              const Icon = mod.icon;
              const isActive = module === mod.id;
              return (
                <Tooltip key={mod.id}>
                  <TooltipTrigger asChild>
                    <motion.button
                      onClick={() => setModule(mod.id as any)}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="relative w-9 h-9 rounded-[4px] flex items-center justify-center transition-colors"
                      style={{
                        backgroundColor: isActive ? `${mod.color}26` : "transparent",
                        color: isActive ? mod.color : `${mod.color}B3`,
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) e.currentTarget.style.backgroundColor = `${mod.color}1A`;
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      <Icon className="size-[18px]" />
                      {isActive && (
                        <motion.span
                          layoutId="dock-active-indicator"
                          className="absolute -left-2 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full"
                          style={{ backgroundColor: mod.color }}
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        />
                      )}
                    </motion.button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="rounded-[4px] text-xs">
                    {mod.label}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>

          {/* Bottom: Settings popover + Report Issue + Logout */}
          <div className="flex flex-col items-center gap-1 py-2 border-t border-border w-full">
            {/* Settings gear → floating popover with 7 sub-pages */}
            <Popover open={settingsPopoverOpen} onOpenChange={setSettingsPopoverOpen}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <PopoverTrigger asChild>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className={`w-9 h-9 rounded-[4px] flex items-center justify-center transition-colors ${
                        module === "settings"
                          ? "bg-primary/15 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Settings className="size-[18px]" />
                    </motion.button>
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent side="right" className="rounded-[4px] text-xs">
                  Settings
                </TooltipContent>
              </Tooltip>
              <PopoverContent side="right" align="end" className="w-56 p-2 rounded-[4px]">
                <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Settings
                </div>
                <div className="space-y-0.5">
                  {DOCK_SETTINGS_PAGES.map((p) => {
                    const PI = p.icon;
                    const active = module === "settings" && (useAppStore.getState() as any).settingsSubTab === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          setModule("settings" as any);
                          (useAppStore.getState() as any).setSettingsSubTab(p.id);
                          setSettingsPopoverOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-[4px] px-2 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "bg-primary/10 text-[#0078D4]"
                            : "text-foreground hover:bg-accent"
                        }`}
                      >
                        <PI className="size-3.5 shrink-0" />
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>

            {/* Report Issue (Bug icon, amber) */}
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.button
                  onClick={() => setReportOpen(true)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="w-9 h-9 rounded-[4px] flex items-center justify-center transition-colors text-[#D83B01] hover:bg-[#D83B01]/10"
                  title="Report an issue"
                >
                  <Bug className="size-[18px]" />
                </motion.button>
              </TooltipTrigger>
              <TooltipContent side="right" className="rounded-[4px] text-xs">
                Report an issue
              </TooltipContent>
            </Tooltip>

            {/* Logout (red) */}
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.button
                  onClick={() => setLogoutOpen(true)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="w-9 h-9 rounded-[4px] flex items-center justify-center transition-colors text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <LogOut className="size-[18px]" />
                </motion.button>
              </TooltipTrigger>
              <TooltipContent side="right" className="rounded-[4px] text-xs">
                Sign out
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </TooltipProvider>

      {/* ─── Center column: topbar + toolbar + sidebar + main ─── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* ===== Topbar (48px high) ===== */}
        <header className="flex items-center justify-between h-12 px-3 sm:px-4 border-b border-border bg-background shrink-0 z-20 gap-2">
          {/* Left: mobile menu + App name + company name (clickable) */}
          <div className="flex items-center gap-3 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-[4px] lg:hidden h-8 w-8"
                  aria-label="Open menu"
                >
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SidebarContent
                  navItems={navItems}
                  module={module}
                  setModule={(m) => {
                    setModule(m);
                    setMobileOpen(false);
                  }}
                  onSubNavigate={() => setMobileOpen(false)}
                  user={user}
                  plan={plan}
                  onNavigateCpanel={() => {
                    navigate("cpanel");
                    setMobileOpen(false);
                  }}
                />
              </SheetContent>
            </Sheet>

            <span className="text-sm font-bold tracking-tight whitespace-nowrap">
              ORYX<span className="text-[#0f79ea]">OS</span>
            </span>
            <div className="hidden sm:block h-4 w-px bg-border" />
            <a
              href={`/company/${companySlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors truncate max-w-[180px] md:max-w-[240px]"
              title={`Open ${companyName} public page`}
            >
              <Building2 className="size-3 shrink-0" />
              <span className="truncate">{companyName}</span>
              <ExternalLink className="size-3 shrink-0 opacity-50" />
            </a>
          </div>

          {/* Right: Search, Notifications, Theme, User avatar */}
          <div className="flex items-center gap-1 md:gap-2">
            {/* Search / Command Palette trigger (desktop) */}
            <button
              onClick={() => setCommandOpen(true)}
              className="relative hidden h-8 w-full max-w-xs items-center rounded-[4px] border border-border bg-muted/40 px-3 text-sm text-muted-foreground transition-colors hover:bg-muted md:flex"
            >
              <Search className="mr-2 h-3.5 w-3.5 shrink-0" />
              <span className="flex-1 text-left text-xs">Search or jump to…</span>
              <kbd className="rounded-[4px] border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium">
                ⌘K
              </kbd>
            </button>

            <Button
              variant="ghost"
              size="icon"
              className="rounded-[4px] h-8 w-8 md:hidden"
              onClick={() => setCommandOpen(true)}
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="rounded-[4px] h-8 w-8"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle theme"
            >
              <Sun className="h-4 w-4 dark:hidden" />
              <Moon className="hidden h-4 w-4 dark:block" />
            </Button>

            {/* Notifications */}
            <DropdownMenu open={notifOpen} onOpenChange={setNotifOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative rounded-[4px] h-8 w-8">
                  <Bell className="h-4 w-4" />
                  {unread > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white ring-2 ring-card">
                      {unread}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-96 rounded-[4px] p-0">
                <div className="flex items-center justify-between border-b border-border bg-gradient-to-r from-primary/5 to-transparent px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold">Notifications</span>
                    {unread > 0 && (
                      <Badge className="rounded-[4px] bg-primary/10 px-1.5 py-0 text-[10px] text-primary">
                        {unread} new
                      </Badge>
                    )}
                  </div>
                  {unread > 0 && (
                    <button
                      onClick={async () => {
                        try {
                          await api.patch("/api/notifications", { id: "all", read: true });
                          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                          toast.success("All notifications marked as read");
                        } catch {}
                      }}
                      className="text-[11px] font-medium text-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-96 overflow-y-auto scrollbar-thin">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <Bell className="mx-auto h-8 w-8 text-muted-foreground/30" />
                      <p className="mt-2 text-sm text-muted-foreground">No notifications yet</p>
                      <p className="text-xs text-muted-foreground/60">You're all caught up!</p>
                    </div>
                  ) : (
                    notifications.slice(0, 10).map((n) => {
                      const iconColor =
                        n.type === "success" ? "#107C10" :
                        n.type === "warning" ? "#D83B01" :
                        n.type === "error" ? "#A4262C" :
                        n.type === "message" ? "#6264A7" :
                        n.type === "task" ? "#5C2D91" : "#0078D4";
                      const iconBg =
                        n.type === "success" ? "#DFF6DD" :
                        n.type === "warning" ? "#FFF4CE" :
                        n.type === "error" ? "#FDE7E9" :
                        n.type === "message" ? "#E5E6F7" :
                        n.type === "task" ? "#EAE3F2" : "#DEECF9";
                      return (
                        <div
                          key={n.id}
                          className={`group flex gap-3 border-b border-border px-4 py-3 transition-colors last:border-0 hover:bg-accent/50 ${
                            !n.read ? "bg-primary/[0.02]" : ""
                          }`}
                        >
                          <div
                            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]"
                            style={{ backgroundColor: iconBg }}
                          >
                            <Icon
                              name={
                                n.type === "success" ? "CheckCircle2" :
                                n.type === "warning" ? "AlertTriangle" :
                                n.type === "error" ? "XCircle" :
                                n.type === "message" ? "MessageSquare" :
                                n.type === "task" ? "CheckSquare" : "Info"
                              }
                              className="h-4 w-4"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold">
                                {n.title}
                              </span>
                              {!n.read && (
                                <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                              )}
                            </div>
                            {n.body && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                {n.body}
                              </p>
                            )}
                            <div className="mt-1 flex items-center gap-2">
                              <span className="text-[10px] text-muted-foreground/60">
                                {timeAgo(n.createdAt)}
                              </span>
                              {!n.read && (
                                <button
                                  onClick={async () => {
                                    try {
                                      await api.patch("/api/notifications", { id: n.id, read: true });
                                      setNotifications((prev) =>
                                        prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
                                      );
                                    } catch {}
                                  }}
                                  className="text-[10px] font-medium text-primary opacity-0 transition-opacity hover:underline group-hover:opacity-100"
                                >
                                  Mark read
                                </button>
                              )}
                            </div>
                            <span className="sr-only" style={{ color: iconColor }}>
                              notification type {n.type}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                <DropdownMenuSeparator className="m-0" />
                <button className="w-full rounded-b-[4px] px-4 py-2.5 text-center text-xs font-semibold text-primary transition-colors hover:bg-accent">
                  View all notifications →
                </button>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="ghost"
              size="icon"
              className="rounded-[4px] h-8 w-8 hidden sm:inline-flex"
              onClick={() => toast.info("Help center coming soon")}
              aria-label="Help"
            >
              <HelpCircle className="h-4 w-4" />
            </Button>

            {/* User menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-[4px] p-1 pl-1 pr-1 sm:pr-2 hover:bg-accent">
                  <Avatar className="h-7 w-7 rounded-[4px]">
                    <AvatarFallback className="rounded-[4px] bg-primary text-[11px] font-semibold text-primary-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden text-left lg:block max-w-[160px]">
                    <div className="truncate text-xs font-semibold leading-tight">
                      {user?.name}
                    </div>
                    <div className="truncate text-[10px] text-muted-foreground leading-tight">
                      {user?.jobTitle || user?.role}
                    </div>
                  </div>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground lg:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 rounded-[4px]">
                <DropdownMenuLabel className="pb-2">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-9 w-9 rounded-[4px]">
                      <AvatarFallback className="rounded-[4px] bg-primary text-xs font-semibold text-primary-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{user?.name}</div>
                      <div className="truncate text-xs text-muted-foreground">{user?.email}</div>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="px-2 py-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Workspace</span>
                    <Badge className="rounded-[4px]" variant="secondary">
                      {plan.label}
                    </Badge>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs font-medium">
                    <Building2 className="h-3 w-3" />
                    {user?.tenantName}
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="rounded-[4px]" onClick={() => setUserPanelOpen(true)}>
                  <UserIcon className="mr-2 h-4 w-4" />
                  My Account
                </DropdownMenuItem>
                <DropdownMenuItem className="rounded-[4px]" onClick={() => setModule("profile" as any)}>
                  <IdCard className="mr-2 h-4 w-4" />
                  My Profile
                </DropdownMenuItem>
                <DropdownMenuItem className="rounded-[4px]" onClick={() => setModule("settings" as any)}>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem className="rounded-[4px]" onClick={() => navigate("cpanel")}>
                  <Shield className="mr-2 h-4 w-4" />
                  Control Panel
                </DropdownMenuItem>
                <DropdownMenuItem className="rounded-[4px]" onClick={() => toast.info("Billing portal coming soon")}>
                  <Crown className="mr-2 h-4 w-4" />
                  Subscription
                </DropdownMenuItem>
                <DropdownMenuItem className="rounded-[4px]" onClick={() => toast.info("Invite teammates (demo)")}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Invite
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="rounded-[4px] text-destructive focus:text-destructive" onClick={() => setLogoutOpen(true)}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* ===== Universal Module Toolbar (36px high) ===== */}
        <motion.div
          key={`toolbar-${module}`}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="flex items-center h-9 px-3 sm:px-4 border-b border-border bg-background shrink-0 z-20 gap-2 overflow-x-auto scrollbar-hide"
        >
          {/* Sidebar toggle (3-state) + breadcrumb */}
          <div className="flex items-center gap-1.5 pr-3 border-r border-border/60 shrink-0">
            <button
              onClick={toggleSidebar}
              className="hidden lg:flex rounded-[4px] p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              aria-label={toggleTitle}
              title={toggleTitle}
            >
              <ToggleIcon className="size-3.5" />
            </button>

            {/* Mobile sidebar toggle via Sheet */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button
                  className="lg:hidden rounded-[4px] p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                  aria-label="Open menu"
                >
                  <Menu className="size-3.5" />
                </button>
              </SheetTrigger>
            </Sheet>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px]">
              <button
                onClick={() => setModule("overview" as any)}
                className="text-muted-foreground transition-colors hover:text-foreground font-medium"
              >
                Home
              </button>
              <span className="text-muted-foreground/40">/</span>
              <span
                className="font-semibold whitespace-nowrap"
                style={{ color: currentModule.color }}
              >
                {currentModule.label}
              </span>
            </nav>
          </div>

          {/* Module-specific primary action */}
          <button
            onClick={handlePrimaryAction}
            className="h-6 px-2.5 text-[11px] font-semibold text-white rounded-[4px] flex items-center gap-1 shrink-0 transition-colors shadow-sm"
            style={{ backgroundColor: primaryAction.color }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = shade(primaryAction.color, -0.18);
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = primaryAction.color;
            }}
          >
            <primaryAction.icon className="size-3" />
            <span className="hidden sm:inline">{primaryAction.label}</span>
          </button>

          {/* Secondary toolbar actions */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              onClick={() => toast.info(`Filter options for ${currentModule.label}`)}
              className="h-6 w-6 rounded-[4px] flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              title="Filter"
              aria-label="Filter"
            >
              <Filter className="size-3" />
            </button>
            <button
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(
                    new CustomEvent("oryxos:toolbar-action", {
                      detail: { module, action: "refresh" },
                    })
                  );
                }
                toast.success(`${currentModule.label} refreshed`);
              }}
              className="h-6 w-6 rounded-[4px] flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              title="Refresh"
              aria-label="Refresh"
            >
              <RefreshCw className="size-3" />
            </button>
            <button
              onClick={() => toast.info(`Exporting ${currentModule.label} data…`)}
              className="hidden sm:flex h-6 w-6 rounded-[4px] items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              title="Export"
              aria-label="Export"
            >
              <Download className="size-3" />
            </button>
            <button
              onClick={() => toast.info(`More actions for ${currentModule.label}`)}
              className="h-6 w-6 rounded-[4px] flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              title="More actions"
              aria-label="More actions"
            >
              <MoreHorizontal className="size-3" />
            </button>
          </div>

          {/* Right side: removed (Home + Commands buttons deleted per user request) */}
          <div className="ml-auto" />
        </motion.div>

        {/* ===== Body: sidebar + content ===== */}
        <div className="flex flex-1 overflow-hidden">
          {/* Desktop sidebar (3-state) */}
          {!sidebarHidden && (
            <aside
              className={`hidden shrink-0 flex-col border-r border-border bg-sidebar transition-all duration-200 lg:flex ${sidebarWidthClass}`}
            >
              <SidebarContent
                navItems={navItems}
                module={module}
                setModule={setModule}
                user={user}
                plan={plan}
                collapsed={sidebarCollapsed}
                onNavigateCpanel={() => navigate("cpanel")}
              />
            </aside>
          )}

          {/* Main content */}
          <main className="flex flex-1 flex-col overflow-hidden">
            {/* Module gradient accent bar */}
            <div
              className="h-0.5 shrink-0"
              style={{
                background: `linear-gradient(90deg, ${currentModule.color} 0%, ${currentModule.color}40 50%, transparent 100%)`,
              }}
            />
            <div className="flex-1 overflow-y-auto scrollbar-thin">
              {renderModule()}
            </div>
            {/* Sticky footer */}
            <footer className="flex h-9 shrink-0 items-center justify-between border-t border-border bg-card px-4 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#107C10]" />
                  All systems operational
                </span>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">v2.4.0</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden md:inline">© 2025 OryxOS</span>
                <span className="flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Powered by AI
                </span>
              </div>
            </footer>
          </main>
        </div>

        <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
        {showOnboarding && (
          <OnboardingWizard
            onComplete={() => {
              setShowOnboarding(false);
              if (typeof window !== "undefined") {
                localStorage.setItem("oryxos-onboarded", "1");
              }
            }}
          />
        )}
      </div>

      {/* ─── Right Sidebar Dock (40px) ─── */}
      <div className="hidden lg:block relative w-[40px] shrink-0">
        <RightSidebar />
      </div>

      {/* ─── Modals ─── */}
      <ReportIssueModal
        open={reportOpen}
        onOpenChange={setReportOpen}
        defaultModule={module}
      />
      <LogoutConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        onConfirm={handleLogout}
      />
      <UserPanelSheet
        open={userPanelOpen}
        onOpenChange={setUserPanelOpen}
        user={user}
        plan={plan}
        onSignOut={() => {
          setUserPanelOpen(false);
          setLogoutOpen(true);
        }}
      />

      {/* ─── Floating QuickDrop Panel ─── */}
      {isModuleEnabled("quickdrop") && <QuickDropFloatingPanel />}

      {/* ─── Floating Sticky Notes Layer ─── */}
      {/* Mounted at shell level so pinned notes persist across module switches */}
      {isModuleEnabled("sticky-notes") && <StickyNotesFloatingLayer />}
    </div>
  );
}

// ============================================================
// SidebarContent — sidebar with 5 groups + inline submenus
// ============================================================
function SidebarContent({
  navItems,
  module,
  setModule,
  user,
  plan,
  collapsed = false,
  onNavigateCpanel,
  onSubNavigate,
}: {
  navItems: typeof MODULES;
  module: string;
  setModule: (m: any) => void;
  user: any;
  plan: { label: string; color: string };
  collapsed?: boolean;
  onNavigateCpanel: () => void;
  /** Called after a submenu item is picked (used to close the mobile Sheet) */
  onSubNavigate?: () => void;
}) {
  // Get sub-tab state from store
  const {
    workspaceSubTab, setWorkspaceSubTab,
    hrmSubTab, setHRMSubTab,
    crmSubTab, setCRMSubTab,
    erpSubTab, setERPSubTab,
    projectsSubTab, setProjectsSubTab,
    financeSubTab, setFinanceSubTab,
    assetsSubTab, setAssetsSubTab,
    procurementSubTab, setProcurementSubTab,
    inventorySubTab, setInventorySubTab,
    vendorManagementSubTab, setVendorManagementSubTab,
    expensesSubTab, setExpensesSubTab,
    pathologyLabSubTab, setPathologyLabSubTab,
    settingsSubTab, setSettingsSubTab,
  } = useAppStore();

  // Build a quick lookup of nav items by id
  const navMap: Record<string, typeof MODULES[number]> = {};
  for (const m of navItems) navMap[m.id] = m;

  // Helper to render inline submenu for a module
  const renderSubmenu = (moduleId: string): { items: SubItem[]; activeId: string; onPick: (id: string) => void } | null => {
    let items: SubItem[] | null = null;
    let activeId = "";
    let onPick: (id: string) => void = () => {};
    switch (moduleId) {
      case "workspace":
        items = WORKSPACE_SUB_ITEMS; activeId = workspaceSubTab; onPick = (id) => setWorkspaceSubTab(id as any); break;
      case "hr":
        items = HRM_SUB_ITEMS; activeId = hrmSubTab; onPick = (id) => setHRMSubTab(id as any); break;
      case "crm":
        items = CRM_SUB_ITEMS; activeId = crmSubTab; onPick = (id) => setCRMSubTab(id as any); break;
      case "erp":
        items = ERP_SUB_ITEMS; activeId = erpSubTab; onPick = (id) => setERPSubTab(id as any); break;
      case "projects":
        items = PROJECTS_SUB_ITEMS; activeId = projectsSubTab; onPick = (id) => setProjectsSubTab(id as any); break;
      case "finance":
        items = FINANCE_SUB_ITEMS; activeId = financeSubTab; onPick = (id) => setFinanceSubTab(id as any); break;
      case "assets":
        items = ASSETS_SUB_ITEMS; activeId = assetsSubTab; onPick = (id) => setAssetsSubTab(id as any); break;
      case "procurement":
        items = PROCUREMENT_SUB_ITEMS; activeId = procurementSubTab; onPick = (id) => setProcurementSubTab(id as any); break;
      case "inventory":
        items = INVENTORY_SUB_ITEMS; activeId = inventorySubTab; onPick = (id) => setInventorySubTab(id as any); break;
      case "vendor-management":
        items = VENDOR_MANAGEMENT_SUB_ITEMS; activeId = vendorManagementSubTab; onPick = (id) => setVendorManagementSubTab(id as any); break;
      case "expenses":
        items = EXPENSES_SUB_ITEMS; activeId = expensesSubTab; onPick = (id) => setExpensesSubTab(id as any); break;
      case "pathology-lab":
        items = PATHOLOGY_LAB_SUB_ITEMS; activeId = pathologyLabSubTab; onPick = (id) => setPathologyLabSubTab(id as any); break;
      case "settings":
        items = SETTINGS_SUB_ITEMS; activeId = settingsSubTab; onPick = (id) => setSettingsSubTab(id as any); break;
      default:
        return null;
    }
    return { items, activeId, onPick };
  };

  return (
    <div className="flex h-full flex-col">
      {/* Logo removed — sidebar starts directly from the Workspace group */}

      {/* Nav with groups */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto scrollbar-thin p-2">
        {MODULE_GROUPS.map((group) => {
          // Filter group modules that are enabled (in navItems)
          const groupModules = group.moduleIds
            .map((id) => navMap[id])
            .filter(Boolean);
          if (groupModules.length === 0) return null;

          return (
            <div key={group.label} className="mb-1">
              {!collapsed && (
                <div className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </div>
              )}
              {groupModules.map((m) => {
                const Ic = ICON_MAP[m.icon] || LayoutDashboard;
                const active = module === m.id;
                const submenu = active ? renderSubmenu(m.id) : null;
                return (
                  <div key={m.id}>
                    <button
                      onClick={() => setModule(m.id)}
                      className={`group flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-sm font-medium transition-colors ${
                        active
                          ? "bg-primary/10 text-[#0078D4]"
                          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      } ${collapsed ? "justify-center px-0" : ""}`}
                      title={collapsed ? m.label : undefined}
                    >
                      <Ic className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{m.shortLabel}</span>}
                      {!collapsed && m.id === "collaboration" && (
                        <Badge className="ml-auto rounded-[4px] bg-[#6264A7]/20 px-1.5 py-0 text-[9px] text-[#6264A7]">
                          3
                        </Badge>
                      )}
                      {!collapsed && m.id === "ai-assistant" && (
                        <Sparkles className="ml-auto h-3 w-3 opacity-60" />
                      )}
                    </button>
                    {/* Inline submenu when this module is active */}
                    {!collapsed && submenu && (
                      <div className="ml-3 mt-0.5 mb-1 border-l border-border pl-2 space-y-0">
                        {submenu.items.map((it) => {
                          const subActive = submenu.activeId === it.id;
                          return (
                            <button
                              key={it.id}
                              onClick={() => {
                                submenu.onPick(it.id);
                                onSubNavigate?.();
                              }}
                              className={`flex w-full items-center gap-1.5 rounded-[4px] px-2 py-1.5 text-xs font-medium transition-colors ${
                                subActive
                                  ? "bg-primary/10 text-[#0078D4]"
                                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                              }`}
                            >
                              <ChevronRight className="size-3 opacity-50" />
                              <span className="truncate">{it.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* CPanel shortcut */}
      <div className="border-t border-border p-2">
        <button
          onClick={onNavigateCpanel}
          className={`flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent ${
            collapsed ? "justify-center px-0" : ""
          }`}
          title={collapsed ? "Control Panel" : undefined}
        >
          <Shield className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Control Panel</span>}
        </button>
      </div>

      {/* Plan card */}
      {!collapsed && (
        <div className="border-t border-border p-3">
          <div className="rounded-[4px] border border-border bg-card p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">{plan.label} plan</span>
              <Badge
                className="rounded-[4px] px-1.5 py-0 text-[9px]"
                style={{ backgroundColor: `${plan.color}20`, color: plan.color }}
              >
                {user?.role || "member"}
              </Badge>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-[4px] bg-muted">
              <div className="h-full w-2/3 rounded-[4px] bg-primary" />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
              <span>7 / 10 seats</span>
              <button className="font-medium text-primary hover:underline">Upgrade</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// ReportIssueModal — submit a bug/issue report (enhanced from old app)
// ============================================================
function ReportIssueModal({
  open,
  onOpenChange,
  defaultModule,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultModule: string;
}) {
  const { user } = useAppStore();
  const [title, setTitle] = useState("");
  const [mod, setMod] = useState<string>(defaultModule);
  const [priority, setPriority] = useState<string>("medium");
  const [description, setDescription] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  // Sync module when opened with current module
  useEffect(() => {
    if (open) {
      setMod(defaultModule);
      setSubmitStatus("idle");
    }
  }, [open, defaultModule]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachment(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      toast.error("Please fill in title and description");
      return;
    }
    setSubmitting(true);
    setSubmitStatus("idle");
    try {
      // Build form data (supports file attachment like old app)
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("module", mod);
      formData.append("priority", priority);
      formData.append("description", description.trim());
      formData.append("sender_name", user?.name || "Unknown User");
      formData.append("sender_email", user?.email || "Unknown Email");
      if (attachment) {
        formData.append("attachment", attachment);
      }

      const res = await fetch("/api/cpanel/issues", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit issue");
      }

      setSubmitStatus("success");
      toast.success("Issue reported — thank you!");
      setTitle("");
      setDescription("");
      setAttachment(null);
      setPriority("medium");
      // Close after showing success banner briefly
      setTimeout(() => {
        onOpenChange(false);
        setSubmitStatus("idle");
      }, 1500);
    } catch (e: any) {
      setSubmitStatus("error");
      setErrorMessage(e.message || "Failed to submit issue. Please try again.");
      toast.error("Failed to submit issue");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] rounded-[4px] p-0 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-red-500/20 bg-red-500/10 text-red-500">
              <Bug className="h-[18px] w-[18px]" />
            </div>
            <div>
              <DialogTitle className="text-[15px] font-semibold text-foreground">Report a Bug</DialogTitle>
              <p className="text-[11px] text-muted-foreground">Provide details so our team can resolve it</p>
            </div>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="flex h-8 w-8 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <AnimatePresence>
            {submitStatus === "success" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-5 flex items-start gap-3 rounded-[4px] border border-emerald-500/20 bg-emerald-500/10 p-3"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <div className="flex-1">
                  <h3 className="text-[13px] font-semibold text-emerald-700 dark:text-emerald-400">Bug Report Submitted</h3>
                  <p className="mt-0.5 text-[11px] text-emerald-600 dark:text-emerald-500">Thank you! Your issue has been recorded in the system.</p>
                </div>
              </motion.div>
            )}
            {submitStatus === "error" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-5 flex items-start gap-3 rounded-[4px] border border-red-500/20 bg-red-500/10 p-3"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                <div>
                  <h3 className="text-[13px] font-semibold text-red-700 dark:text-red-400">Submission Failed</h3>
                  <p className="mt-0.5 text-[11px] text-red-600 dark:text-red-500">{errorMessage}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-4">
            {/* Title + Priority Row */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Issue Title <span className="text-red-500">*</span>
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Brief summary of the issue"
                  className="rounded-[4px] h-9 text-[13px]"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Priority
                </label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger className="h-9 rounded-[4px] text-[13px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    <SelectItem value="low" className="text-sm rounded-[4px]">Low</SelectItem>
                    <SelectItem value="medium" className="text-sm rounded-[4px]">Medium</SelectItem>
                    <SelectItem value="high" className="text-sm rounded-[4px]">High</SelectItem>
                    <SelectItem value="critical" className="text-sm rounded-[4px]">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Module */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Module
              </label>
              <Select value={mod} onValueChange={setMod}>
                <SelectTrigger className="h-9 rounded-[4px] text-[13px]">
                  <SelectValue placeholder="Select module" />
                </SelectTrigger>
                <SelectContent className="max-h-72 rounded-[4px]">
                  {MODULES.map((m) => (
                    <SelectItem key={m.id} value={m.id} className="text-sm rounded-[4px]">
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Detail Description <span className="text-red-500">*</span>
              </label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Please provide steps to reproduce the issue, expected behavior, and what actually happened..."
                className="resize-y rounded-[4px] text-[13px] placeholder:text-muted-foreground/50"
                required
              />
            </div>

            {/* File Attachment */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Attachment (Image/Screenshot)
              </label>
              <div className="relative">
                <input
                  type="file"
                  id="bug-attachment"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <label
                  htmlFor="bug-attachment"
                  className="group flex w-full cursor-pointer items-center justify-center gap-3 rounded-[4px] border border-dashed border-border px-4 py-5 transition-all hover:border-[#0078D4] hover:bg-secondary/50"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-border bg-secondary text-muted-foreground transition-colors group-hover:border-[#0078D4]/20 group-hover:bg-[#0078D4]/10 group-hover:text-[#0078D4]">
                    <Paperclip className="h-4 w-4" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[13px] font-medium text-foreground transition-colors group-hover:text-[#0078D4]">
                      {attachment ? attachment.name : "Click to upload a screenshot"}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {attachment ? `${(attachment.size / 1024).toFixed(1)} KB` : "JPEG, PNG, GIF up to 5MB"}
                    </span>
                  </div>
                </label>
                {attachment && (
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    className="absolute right-2 top-2 rounded-[4px] border border-red-500/20 bg-red-500/10 p-1.5 text-red-500 transition-colors hover:bg-red-500/20"
                    title="Remove attachment"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Info Note */}
            <div className="flex gap-2.5 rounded-[4px] border border-border bg-secondary/50 p-3 text-[12px] text-muted-foreground">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
              <p>
                Your name (<span className="font-semibold text-foreground">{user?.name || "Unknown"}</span>) and email (<span className="font-semibold text-foreground">{user?.email || "Unknown"}</span>) will be attached to this report.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-border bg-secondary/30 px-6 py-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-9 rounded-[4px] text-[13px] font-medium"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !title.trim() || !description.trim()}
            className="h-9 gap-2 rounded-[4px] bg-[#0078D4] text-[13px] font-semibold text-white shadow-sm shadow-[#0078D4]/20 transition-all hover:bg-[#0060A9] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                Submit Report
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// LogoutConfirmDialog — confirm before signing out
// ============================================================
function LogoutConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px] rounded-[4px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <LogOut className="size-4 text-destructive" />
            Confirm Logout
          </DialogTitle>
          <DialogDescription className="text-xs">
            Are you sure you want to sign out of your OryxOS workspace? You will need to sign in again to access your modules.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-[4px] h-8 text-sm"
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onOpenChange(false);
              onConfirm();
            }}
            className="rounded-[4px] h-8 text-sm"
          >
            <LogOut className="size-3.5 mr-1.5" />
            Logout
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// UserPanelSheet — slides in from right with user info
// ============================================================
function UserPanelSheet({
  open,
  onOpenChange,
  user,
  plan,
  onSignOut,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  user: any;
  plan: { label: string; color: string };
  onSignOut: () => void;
}) {
  const [status, setStatus] = useState<string>("active");
  const [quietMode, setQuietMode] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const initials = (user?.name || "U")
    .split(" ")
    .map((p: string) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be smaller than 2MB");
      return;
    }
    toast.success("Avatar uploaded (demo)");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:w-[420px] p-0 rounded-[4px]">
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border">
          <SheetTitle className="text-base">Account</SheetTitle>
          <SheetDescription className="text-xs">
            Manage your profile, status, and preferences.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-4 space-y-5">
          {/* Avatar + upload */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar className="h-16 w-16 rounded-[4px]">
                <AvatarFallback className="rounded-[4px] bg-primary text-base font-semibold text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <button
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-background border border-border flex items-center justify-center hover:bg-accent transition-colors"
                title="Upload avatar"
                aria-label="Upload avatar"
              >
                <Camera className="size-3" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">{user?.name}</div>
              <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
              <div className="mt-1 flex items-center gap-1.5">
                <Badge
                  className="rounded-[4px] px-1.5 py-0 text-[9px]"
                  style={{ backgroundColor: `${plan.color}20`, color: plan.color }}
                >
                  {user?.role || "member"}
                </Badge>
                <Badge
                  variant="secondary"
                  className="rounded-[4px] px-1.5 py-0 text-[9px]"
                >
                  {plan.label}
                </Badge>
              </div>
            </div>
          </div>

          {/* Status selector */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Status
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {USER_STATUS_OPTIONS.map((opt) => {
                const active = status === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setStatus(opt.id)}
                    className={`flex items-center gap-2 rounded-[4px] border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "border-primary/40 bg-primary/5 text-foreground"
                        : "border-border text-muted-foreground hover:bg-accent"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: opt.color }}
                    />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Profile info */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Profile
            </Label>
            <div className="rounded-[4px] border border-border divide-y divide-border">
              <div className="flex items-center gap-2 px-3 py-2 text-xs">
                <Mail className="size-3.5 text-muted-foreground" />
                <span className="text-muted-foreground w-16">Email</span>
                <span className="font-medium truncate">{user?.email}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 text-xs">
                <Briefcase className="size-3.5 text-muted-foreground" />
                <span className="text-muted-foreground w-16">Role</span>
                <span className="font-medium truncate">{user?.jobTitle || user?.role || "—"}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 text-xs">
                <KeyRound className="size-3.5 text-muted-foreground" />
                <span className="text-muted-foreground w-16">User ID</span>
                <span className="font-mono text-[10px] truncate">{user?.id}</span>
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Quick Actions
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  onOpenChange(false);
                  useAppStore.getState().setModule("profile" as any);
                }}
                className="flex items-center gap-2 rounded-[4px] border border-border px-3 py-2 text-xs font-medium hover:bg-accent transition-colors"
              >
                <IdCard className="size-3.5" />
                My Profile
              </button>
              <button
                onClick={() => {
                  onOpenChange(false);
                  useAppStore.getState().setModule("settings" as any);
                }}
                className="flex items-center gap-2 rounded-[4px] border border-border px-3 py-2 text-xs font-medium hover:bg-accent transition-colors"
              >
                <Settings className="size-3.5" />
                Settings
              </button>
              <button
                onClick={() => {
                  onOpenChange(false);
                  useAppStore.getState().navigate("cpanel");
                }}
                className="flex items-center gap-2 rounded-[4px] border border-border px-3 py-2 text-xs font-medium hover:bg-accent transition-colors"
              >
                <Shield className="size-3.5" />
                Control Panel
              </button>
              <button
                onClick={() => toast.info("Invite teammates (demo)")}
                className="flex items-center gap-2 rounded-[4px] border border-border px-3 py-2 text-xs font-medium hover:bg-accent transition-colors"
              >
                <UserPlus className="size-3.5" />
                Invite
              </button>
            </div>
          </div>

          {/* Quiet mode */}
          <div className="flex items-center justify-between rounded-[4px] border border-border px-3 py-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-muted">
                <BellOff className="size-4 text-muted-foreground" />
              </div>
              <div>
                <div className="text-xs font-semibold">Quiet Mode</div>
                <div className="text-[10px] text-muted-foreground">Mute non-essential notifications</div>
              </div>
            </div>
            <Switch checked={quietMode} onCheckedChange={setQuietMode} />
          </div>

          {/* Workspace info */}
          <div className="rounded-[4px] border border-border bg-muted/30 p-3 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Workspace
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Building2 className="size-3.5 text-muted-foreground" />
              <span className="font-medium truncate">{user?.tenantName}</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <CircleDot className="size-3.5 text-muted-foreground" />
              <span className="font-mono text-[10px] truncate">{user?.tenantId}</span>
            </div>
            <a
              href={`/company/${user?.tenantSlug || "oryxos"}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs text-primary hover:underline mt-1"
            >
              <ExternalLink className="size-3" />
              View public workspace page
            </a>
          </div>

          {/* Sign out */}
          <button
            onClick={onSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="size-3.5" />
            Sign Out
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ============================================================
// Helpers
// ============================================================

/** Darken/lighten a hex color by amt (-1..1). */
function shade(hex: string, amt: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const num = parseInt(h, 16);
  let r = (num >> 16) & 0xff;
  let g = (num >> 8) & 0xff;
  let b = num & 0xff;
  r = Math.max(0, Math.min(255, Math.round(r + r * amt)));
  g = Math.max(0, Math.min(255, Math.round(g + g * amt)));
  b = Math.max(0, Math.min(255, Math.round(b + b * amt)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function timeAgo(date: string | Date): string {
  const d = new Date(date);
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
