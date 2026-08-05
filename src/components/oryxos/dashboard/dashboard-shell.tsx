"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import { OryxLogo } from "@/components/oryxos/shared/oryx-logo";
import { Icon } from "@/components/oryxos/shared/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
} from "@/components/ui/sheet";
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
  LogOut,
  User as UserIcon,
  UserPlus,
  Building2,
  Moon,
  Sun,
  HelpCircle,
  ChevronDown,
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
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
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
import { RightSidebar } from "@/components/oryxos/dashboard/right-sidebar";
import { QuickDropFloatingPanel } from "@/components/oryxos/modules/quickdrop/quickdrop-floating-panel";
import { CommandPalette } from "@/components/oryxos/dashboard/command-palette";
import { OnboardingWizard } from "@/components/oryxos/onboarding/onboarding-wizard";
import { useEnabledModules } from "@/hooks/use-enabled-modules";
import { Wallet, CalendarDays, BarChart3, BookOpen, Activity } from "lucide-react";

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
};

// ── Dock quick-access modules (leftmost 48px vertical strip) ──
const DOCK_QUICK_MODULES = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, color: "#0078D4" },
  { id: "collaboration", label: "Collaboration", icon: MessagesSquare, color: "#6264A7" },
  { id: "projects", label: "Projects", icon: KanbanSquare, color: "#5C2D91" },
  { id: "calendar", label: "Calendar", icon: CalendarDays, color: "#0078D4" },
  { id: "ai-assistant", label: "AI Assistant", icon: Sparkles, color: "#0078D4" },
  { id: "reports", label: "Reports", icon: BarChart3, color: "#008575" },
] as const;

// ── Module toolbar: primary context action per module ──
const MODULE_PRIMARY_ACTION: Record<
  string,
  { label: string; icon: any; color: string }
> = {
  overview: { label: "Refresh", icon: RefreshCw, color: "#0078D4" },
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
};

export function DashboardShell() {
  const {
    user,
    module,
    setModule,
    navigate,
    sidebarCollapsed,
    toggleSidebar,
    setUser,
    commandOpen,
    setCommandOpen,
  } = useAppStore();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(false);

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

  const { isModuleEnabled } = useEnabledModules();
  const navItems = MODULES.filter((m) => isModuleEnabled(m.id));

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
  const primaryAction = MODULE_PRIMARY_ACTION[module] || MODULE_PRIMARY_ACTION.overview;

  const handlePrimaryAction = () => {
    // Dispatch a custom event so individual modules can react if they wish.
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("oryxos:toolbar-action", { detail: { module, action: "primary" } })
      );
    }
    toast(`[${currentModule.label}] ${primaryAction.label}`, {
      description: "Module action triggered from the universal toolbar.",
    });
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ─── Dock Panel (48px wide, leftmost) ─── */}
      <TooltipProvider delayDuration={200}>
        <div className="w-[48px] hidden lg:flex flex-col items-center border-r border-border bg-muted/30 shrink-0 z-40">
          {/* App icon at top */}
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

          {/* Bottom: Settings + Logout */}
          <div className="flex flex-col items-center gap-1 py-2 border-t border-border w-full">
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.button
                  onClick={() => setModule("settings" as any)}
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
              </TooltipTrigger>
              <TooltipContent side="right" className="rounded-[4px] text-xs">
                Settings
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.button
                  onClick={handleLogout}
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

      {/* ─── Right of dock: topbar + toolbar + sidebar + main ─── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* ===== Topbar (48px high) ===== */}
        <header className="flex items-center justify-between h-12 px-3 sm:px-4 border-b border-border bg-background shrink-0 z-20 gap-2">
          {/* Left: mobile menu + App name + company name */}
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
            <span className="hidden sm:block text-xs font-medium text-muted-foreground truncate max-w-[180px] md:max-w-[240px]">
              {companyName}
            </span>
          </div>

          {/* Right: Search trigger, Notifications, Theme, Help, User avatar */}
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
                  <div className="hidden text-left lg:block">
                    <div className="text-xs font-semibold leading-tight">
                      {user?.name}
                    </div>
                    <div className="text-[10px] text-muted-foreground leading-tight">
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
                <DropdownMenuItem className="rounded-[4px]" onClick={() => setModule("settings" as any)}>
                  <UserIcon className="mr-2 h-4 w-4" />
                  Profile & settings
                </DropdownMenuItem>
                <DropdownMenuItem className="rounded-[4px]" onClick={() => navigate("cpanel")}>
                  <Shield className="mr-2 h-4 w-4" />
                  Control Panel
                </DropdownMenuItem>
                <DropdownMenuItem className="rounded-[4px]" onClick={() => toast.info("Billing portal coming soon")}>
                  <Crown className="mr-2 h-4 w-4" />
                  Billing & plans
                </DropdownMenuItem>
                <DropdownMenuItem className="rounded-[4px]" onClick={() => toast.info("Invite teammates (demo)")}>
                  <Plus className="mr-2 h-4 w-4" />
                  Invite teammates
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="rounded-[4px] text-destructive focus:text-destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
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
          {/* Sidebar toggle + breadcrumb */}
          <div className="flex items-center gap-1.5 pr-3 border-r border-border/60 shrink-0">
            <button
              onClick={toggleSidebar}
              className="hidden lg:flex rounded-[4px] p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              aria-label="Toggle sidebar"
              title="Toggle sidebar"
            >
              {sidebarCollapsed ? (
                <PanelLeft className="size-3.5" />
              ) : (
                <PanelLeftClose className="size-3.5" />
              )}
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

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-[11px]"
            >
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

          {/* Secondary toolbar actions (filter / refresh / export / more) */}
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

          {/* Right: module chip + commands shortcut */}
          <div className="ml-auto flex items-center gap-2 shrink-0">
            <span className="hidden md:flex items-center gap-1 rounded-[4px] border border-border px-2 h-6 text-[11px] font-medium text-muted-foreground">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: currentModule.color }}
              />
              {currentModule.shortLabel}
            </span>
            <button
              onClick={() => setCommandOpen(true)}
              className="hidden md:inline-flex items-center gap-1 rounded-[4px] border border-border px-2 h-6 text-[11px] font-medium text-muted-foreground hover:bg-accent transition-colors"
              title="Open command palette"
            >
              <Command className="size-3" />
              Commands
            </button>
          </div>
        </motion.div>

        {/* ===== Body: sidebar + content ===== */}
        <div className="flex flex-1 overflow-hidden">
          {/* Desktop sidebar */}
          <aside
            className={`hidden shrink-0 flex-col border-r border-border bg-sidebar transition-all duration-200 lg:flex ${
              sidebarCollapsed ? "w-16" : "w-60"
            }`}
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
    </div>
  );
}

/** Darken/lighten a hex color by amt (-1..1). Used for hover states on dynamic module colors. */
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

function SidebarContent({
  navItems,
  module,
  setModule,
  user,
  plan,
  collapsed = false,
  onNavigateCpanel,
}: {
  navItems: typeof MODULES;
  module: string;
  setModule: (m: any) => void;
  user: any;
  plan: { label: string; color: string };
  collapsed?: boolean;
  onNavigateCpanel: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className={`flex h-14 items-center border-b border-border ${collapsed ? "justify-center px-2" : "px-4"}`}>
        {collapsed ? <OryxLogo showText={false} size={28} /> : <OryxLogo size={26} />}
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto scrollbar-thin p-2">
        {!collapsed && (
          <div className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Workspace
          </div>
        )}
        {navItems.map((m) => {
          const Ic = ICON_MAP[m.icon] || LayoutDashboard;
          const active = module === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setModule(m.id)}
              className={`group flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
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
