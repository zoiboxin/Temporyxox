"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useAppStore } from "@/stores/app-store";
import { OryxLogo } from "@/components/oryxos/shared/oryx-logo";
import { Icon } from "@/components/oryxos/shared/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LayoutDashboard,
  Building2,
  Users as UsersIcon,
  Boxes,
  CreditCard,
  ShieldCheck,
  ScrollText,
  Activity as ActivityIcon,
  Settings as SettingsIcon,
  ArrowLeft,
  Menu,
  Moon,
  Sun,
  LogOut,
  ChevronDown,
  MoreHorizontal,
  Pause,
  Play,
  Search,
  TrendingUp,
  DollarSign,
  Server,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Key,
  Globe,
  Mail,
  Bell,
  RefreshCw,
  Zap,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
} from "recharts";

// =================================================================
// Types
// =================================================================
type SectionId =
  | "overview"
  | "tenants"
  | "users"
  | "modules"
  | "billing"
  | "security"
  | "audit-logs"
  | "health"
  | "settings";

const NAV: { id: SectionId; label: string; icon: any }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "tenants", label: "Tenants", icon: Building2 },
  { id: "users", label: "Users", icon: UsersIcon },
  { id: "modules", label: "Modules", icon: Boxes },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "audit-logs", label: "Audit Logs", icon: ScrollText },
  { id: "health", label: "System Health", icon: ActivityIcon },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

const PLAN_META: Record<string, { label: string; color: string }> = {
  starter: { label: "Starter", color: "#605E5C" },
  growth: { label: "Growth", color: "#0078D4" },
  enterprise: { label: "Enterprise", color: "#5C2D91" },
  trial: { label: "Trial", color: "#D83B01" },
};

const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  active: { label: "Active", color: "#107C10", bg: "#DFF6DD" },
  suspended: { label: "Suspended", color: "#A4262C", bg: "#FDE7E9" },
  trial: { label: "Trial", color: "#D83B01", bg: "#FFF4CE" },
  invited: { label: "Invited", color: "#0078D4", bg: "#DEECF9" },
};

// =================================================================
// Main CPanel App
// =================================================================
export function CPanelApp() {
  const { user, navigate, setUser } = useAppStore();
  const { theme, setTheme } = useTheme();
  const [section, setSection] = useState<SectionId>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const initials = (user?.name || "A")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleLogout = async () => {
    try {
      await api.post("/api/auth/signout");
    } catch {}
    setUser(null);
    navigate("landing");
    toast.success("Signed out");
  };

  const renderSection = () => {
    switch (section) {
      case "overview":
        return <OverviewSection />;
      case "tenants":
        return <TenantsSection />;
      case "users":
        return <UsersSection />;
      case "modules":
        return <ModulesSection />;
      case "billing":
        return <BillingSection />;
      case "security":
        return <SecuritySection />;
      case "audit-logs":
        return <AuditLogsSection />;
      case "health":
        return <HealthSection />;
      case "settings":
        return <SettingsSection />;
      default:
        return <OverviewSection />;
    }
  };

  const currentNav = NAV.find((n) => n.id === section) || NAV[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] dark:bg-background">
      {/* ===== Top Bar ===== */}
      <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b border-[#EDEBE9] bg-[#F3F2F1] px-3 dark:border-border dark:bg-card">
        {/* Mobile nav trigger */}
        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-[4px] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <Sidebar
              section={section}
              setSection={(s) => {
                setSection(s);
                setMobileNavOpen(false);
              }}
              user={user}
            />
          </SheetContent>
        </Sheet>

        <OryxLogo size={26} />

        <div className="ml-1 flex items-center gap-2">
          <span className="hidden text-[11px] font-medium uppercase tracking-wider text-[#605E5C] dark:text-muted-foreground sm:inline">
            Control Panel
          </span>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="hidden rounded-[4px] sm:inline-flex"
            onClick={() => navigate("dashboard")}
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to app
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-[4px]"
            onClick={() =>
              setTheme(theme === "dark" ? "light" : "dark")
            }
            aria-label="Toggle theme"
          >
            <Sun className="h-4 w-4 dark:hidden" />
            <Moon className="hidden h-4 w-4 dark:block" />
          </Button>

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-[4px] p-1 pr-2 hover:bg-black/5 dark:hover:bg-accent">
                <Avatar className="h-7 w-7 rounded-[4px]">
                  <AvatarFallback
                    className="rounded-[4px] text-[11px] font-semibold text-white"
                    style={{ backgroundColor: "#605E5C" }}
                  >
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden text-left lg:block">
                  <div className="text-xs font-semibold leading-tight">
                    {user?.name}
                  </div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground leading-tight">
                    Platform Admin
                  </div>
                </div>
                <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground lg:block" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60 rounded-[4px]">
              <DropdownMenuLabel>
                <div className="flex items-center gap-2">
                  <Avatar className="h-9 w-9 rounded-[4px]">
                    <AvatarFallback
                      className="rounded-[4px] text-xs font-semibold text-white"
                      style={{ backgroundColor: "#605E5C" }}
                    >
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">
                      {user?.name}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {user?.email}
                    </div>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="rounded-[4px]"
                onClick={() => navigate("dashboard")}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to app
              </DropdownMenuItem>
              <DropdownMenuItem
                className="rounded-[4px] text-destructive focus:text-destructive"
                onClick={handleLogout}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* ===== Body ===== */}
      <div className="flex flex-1">
        {/* Desktop sidebar */}
        <aside className="hidden w-60 shrink-0 border-r border-[#EDEBE9] bg-[#F3F2F1] dark:border-border dark:bg-sidebar lg:flex lg:flex-col">
          <Sidebar section={section} setSection={setSection} user={user} />
        </aside>

        {/* Main content */}
        <main className="flex min-w-0 flex-1 flex-col">
          {/* Section header */}
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-[#EDEBE9] bg-white px-4 dark:border-border dark:bg-card">
            <currentNav.icon className="h-4 w-4 text-[#605E5C] dark:text-muted-foreground" />
            <h1 className="text-sm font-semibold">{currentNav.label}</h1>
            <Badge
              variant="secondary"
              className="ml-1 rounded-[4px] text-[10px] uppercase tracking-wider"
            >
              Admin
            </Badge>
            <span className="ml-auto text-[11px] text-muted-foreground">
              {new Date().toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>

          {/* Section content */}
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            <div className="p-4 sm:p-6">{renderSection()}</div>
          </div>

          {/* Sticky footer */}
          <footer className="mt-auto flex h-9 shrink-0 items-center justify-between border-t border-[#EDEBE9] bg-white px-4 text-[11px] text-muted-foreground dark:border-border dark:bg-card">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#107C10]" />
                All systems operational
              </span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">OryxOS Control Panel</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">v2.4.0</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden md:inline">© 2025 OryxOS</span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" />
                Platform-grade
              </span>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}

// =================================================================
// Sidebar
// =================================================================
function Sidebar({
  section,
  setSection,
  user,
}: {
  section: SectionId;
  setSection: (s: SectionId) => void;
  user: any;
}) {
  return (
    <div className="flex h-full flex-col">
      {/* Section header */}
      <div className="flex h-12 items-center gap-2 border-b border-[#EDEBE9] px-4 dark:border-border">
        <ShieldCheck className="h-4 w-4 text-[#605E5C] dark:text-muted-foreground" />
        <span className="text-xs font-semibold uppercase tracking-wider text-[#605E5C] dark:text-muted-foreground">
          Platform Admin
        </span>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto scrollbar-thin p-2">
        <div className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Management
        </div>
        {NAV.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-[#605E5C] text-white shadow-sm"
                  : "text-foreground hover:bg-black/5 dark:hover:bg-sidebar-accent"
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Admin card */}
      <div className="border-t border-[#EDEBE9] p-3 dark:border-border">
        <div className="rounded-[4px] border border-[#EDEBE9] bg-white p-3 dark:bg-card dark:border-border">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#605E5C] text-[10px] font-bold text-white">
              {(user?.name || "A")
                .split(" ")
                .map((p: string) => p[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold">{user?.name}</div>
              <div className="truncate text-[10px] text-muted-foreground">
                {user?.email}
              </div>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <Badge
              variant="secondary"
              className="rounded-[4px] text-[9px] uppercase"
            >
              {user?.role}
            </Badge>
            <span className="text-[10px] text-muted-foreground">
              Full access
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// =================================================================
// Shared section header
// =================================================================
function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function StatusDot({ status }: { status: string }) {
  const meta = STATUS_META[status] || STATUS_META.active;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[10px] font-medium"
      style={{ backgroundColor: meta.bg, color: meta.color }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {meta.label}
    </span>
  );
}

function PlanBadge({ plan }: { plan: string }) {
  const meta = PLAN_META[plan] || PLAN_META.starter;
  return (
    <Badge
      className="rounded-[4px] text-[10px] capitalize"
      style={{
        backgroundColor: `${meta.color}1A`,
        color: meta.color,
      }}
    >
      {meta.label}
    </Badge>
  );
}

function KpiSkeleton() {
  return <div className="h-7 w-16 animate-pulse rounded-[4px] bg-muted" />;
}

// =================================================================
// 1. Overview Section
// =================================================================
function OverviewSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["cpanel-overview"],
    queryFn: () => api.get<any>("/api/cpanel/overview"),
  });

  const stats = data?.stats;
  const moduleUsage = data?.moduleUsage || [];
  const growthTrend = data?.growthTrend || [];
  const planDistribution = data?.planDistribution || [];
  const recentSignups = data?.recentSignups || [];

  const kpis = [
    {
      label: "Total Tenants",
      value: stats?.totalTenants,
      change: "+3",
      up: true,
      icon: Building2,
      color: "#605E5C",
    },
    {
      label: "Total Users",
      value: stats?.totalUsers,
      change: "+12",
      up: true,
      icon: UsersIcon,
      color: "#0078D4",
    },
    {
      label: "Active Sessions",
      value: stats?.activeSessions,
      change: "+5",
      up: true,
      icon: ActivityIcon,
      color: "#107C10",
    },
    {
      label: "MRR",
      value: stats?.mrr ? `$${Number(stats.mrr).toLocaleString()}` : "—",
      change: "+8.2%",
      up: true,
      icon: DollarSign,
      color: "#107C10",
    },
    {
      label: "ARR (proj.)",
      value: stats?.arr ? `$${(Number(stats.arr) / 1000).toFixed(0)}K` : "—",
      change: "+8.2%",
      up: true,
      icon: TrendingUp,
      color: "#5C2D91",
    },
    {
      label: "Total Seats",
      value: stats?.seatsTotal,
      change: "+18",
      up: true,
      icon: Boxes,
      color: "#D83B01",
    },
  ];

  const healthSummary = [
    {
      label: "Operational",
      value: 9,
      total: 9,
      color: "#107C10",
    },
    {
      label: "Degraded",
      value: 0,
      total: 9,
      color: "#FFB900",
    },
    {
      label: "Down",
      value: 0,
      total: 9,
      color: "#A4262C",
    },
  ];

  return (
    <div>
      <SectionHeader
        title="Platform Overview"
        subtitle="Real-time snapshot of all tenants, users, and system health"
        action={
          <Button
            variant="outline"
            size="sm"
            className="rounded-[4px]"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map((kpi) => (
          <Card
            key={kpi.label}
            className="rounded-[4px] border-[#EDEBE9] dark:border-border"
          >
            <CardContent className="p-3">
              <div className="flex items-start justify-between">
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${kpi.color}15` }}
                >
                  <kpi.icon className="h-3.5 w-3.5" style={{ color: kpi.color }} />
                </div>
                <span className="text-[10px] font-medium text-[#107C10]">
                  +{kpi.change}
                </span>
              </div>
              <div className="mt-2 text-xl font-bold tracking-tight">
                {isLoading ? <KpiSkeleton /> : kpi.value}
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {kpi.label}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Growth trend */}
        <Card className="rounded-[4px] lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Platform Growth
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={growthTrend}
                  margin={{ top: 5, right: 10, left: -15, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="tGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#605E5C" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#605E5C" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="uGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0078D4" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0078D4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#EDEBE9"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#605E5C" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#605E5C" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "4px",
                      border: "1px solid #EDEBE9",
                      fontSize: "12px",
                    }}
                  />
                  <Legend
                    iconType="square"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 11 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="tenants"
                    stroke="#605E5C"
                    strokeWidth={2}
                    fill="url(#tGrad)"
                    name="Tenants"
                  />
                  <Area
                    type="monotone"
                    dataKey="users"
                    stroke="#0078D4"
                    strokeWidth={2}
                    fill="url(#uGrad)"
                    name="Users"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Plan distribution */}
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Plan Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={planDistribution}
                    dataKey="count"
                    nameKey="plan"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={64}
                    paddingAngle={2}
                  >
                    {planDistribution.map((p: any, i: number) => (
                      <Cell
                        key={i}
                        fill={PLAN_META[p.plan]?.color || "#605E5C"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "4px",
                      border: "1px solid #EDEBE9",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 space-y-1.5">
              {planDistribution.map((p: any) => (
                <div
                  key={p.plan}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-[2px]"
                      style={{
                        backgroundColor:
                          PLAN_META[p.plan]?.color || "#605E5C",
                      }}
                    />
                    <span className="text-muted-foreground capitalize">
                      {PLAN_META[p.plan]?.label || p.plan}
                    </span>
                  </div>
                  <span className="font-semibold">{p.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Module usage */}
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Module Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={moduleUsage}
                  margin={{ left: -15, right: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#EDEBE9"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "#605E5C" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#605E5C" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "4px",
                      border: "1px solid #EDEBE9",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {moduleUsage.map((m: any, i: number) => (
                      <Cell key={i} fill={m.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* System health summary */}
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              System Health
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2.5">
              {healthSummary.map((h) => (
                <div key={h.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{h.label}</span>
                    <span className="font-semibold">
                      {h.value} / {h.total}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-[4px] bg-muted">
                    <div
                      className="h-full rounded-[4px]"
                      style={{
                        backgroundColor: h.color,
                        width: `${(h.value / h.total) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-[4px] border border-[#107C10]/20 bg-[#DFF6DD] p-2.5 text-xs text-[#107C10]">
              <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
              All microservices operational · 99.98% uptime (30d)
            </div>
          </CardContent>
        </Card>

        {/* Recent signups */}
        <Card className="rounded-[4px] lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Recent Signups
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-56 space-y-2 overflow-y-auto scrollbar-thin pr-1">
              {isLoading ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  Loading…
                </div>
              ) : recentSignups.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No recent signups
                </div>
              ) : (
                recentSignups.map((u: any) => (
                  <div
                    key={u.id}
                    className="flex items-center gap-2.5 rounded-[4px] border border-[#EDEBE9] p-2 dark:border-border"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[10px] font-bold text-[#0078D4]">
                      {(u.name || "U")
                        .split(" ")
                        .map((p: string) => p[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">
                        {u.name}
                      </div>
                      <div className="truncate text-[10px] text-muted-foreground">
                        {u.email}
                      </div>
                    </div>
                    <PlanBadge plan={u.plan} />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// =================================================================
// 2. Tenants Section
// =================================================================
function TenantsSection() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["cpanel-tenants", search, statusFilter, planFilter],
    queryFn: () =>
      api.get<any>(
        `/api/cpanel/tenants?q=${encodeURIComponent(
          search
        )}&status=${statusFilter}&plan=${planFilter}`
      ),
  });

  const updateMutation = useMutation({
    mutationFn: (vars: { id: string; status: string }) =>
      api.patch<any>("/api/cpanel/tenants", vars),
    onSuccess: (_data, vars) => {
      toast.success(
        `Tenant ${vars.status === "suspended" ? "suspended" : "activated"} successfully`
      );
      qc.invalidateQueries({ queryKey: ["cpanel-tenants"] });
      qc.invalidateQueries({ queryKey: ["cpanel-overview"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to update tenant"),
  });

  const items = data?.items || [];

  return (
    <div>
      <SectionHeader
        title="Tenants"
        subtitle={`${data?.total || 0} tenants across all plans`}
        action={
          <Button size="sm" className="rounded-[4px] bg-[#605E5C] hover:bg-[#4a4846]">
            <Building2 className="mr-1.5 h-4 w-4" />
            New tenant
          </Button>
        }
      />

      {/* Filters */}
      <Card className="mb-4 rounded-[4px]">
        <CardContent className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tenants by name or slug…"
              className="h-9 rounded-[4px] pl-9"
            />
          </div>
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-[140px] rounded-[4px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="all">All status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="trial">Trial</SelectItem>
              </SelectContent>
            </Select>
            <Select value={planFilter} onValueChange={setPlanFilter}>
              <SelectTrigger className="h-9 w-[140px] rounded-[4px]">
                <SelectValue placeholder="Plan" />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="all">All plans</SelectItem>
                <SelectItem value="starter">Starter</SelectItem>
                <SelectItem value="growth">Growth</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
                <SelectItem value="trial">Trial</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="rounded-[4px]">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#FAFAFA] dark:bg-muted/40">
                <TableHead className="text-xs">Tenant</TableHead>
                <TableHead className="text-xs">Plan</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs">Users</TableHead>
                <TableHead className="text-xs">Seats</TableHead>
                <TableHead className="text-xs">Created</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={7}>
                      <div className="h-6 animate-pulse rounded-[4px] bg-muted" />
                    </TableCell>
                  </TableRow>
                ))
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-xs text-muted-foreground">
                    No tenants found matching the filters
                  </TableCell>
                </TableRow>
              ) : (
                items.map((t: any) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#605E5C]/10 text-[10px] font-bold text-[#605E5C]">
                          {t.name
                            .split(" ")
                            .map((p: string) => p[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-semibold">{t.name}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {t.slug} · {t.industry || "—"}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <PlanBadge plan={t.plan} />
                    </TableCell>
                    <TableCell>
                      <StatusDot status={t.status} />
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {t.userCount}
                    </TableCell>
                    <TableCell className="text-sm">
                      {t.seats}
                      <span className="ml-1 text-[10px] text-muted-foreground">
                        seats
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(t.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-[4px]"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="rounded-[4px]"
                        >
                          <DropdownMenuLabel className="text-xs">
                            Actions
                          </DropdownMenuLabel>
                          <DropdownMenuItem
                            className="rounded-[4px]"
                            onClick={() =>
                              updateMutation.mutate({
                                id: t.id,
                                status:
                                  t.status === "suspended" ? "active" : "suspended",
                              })
                            }
                            disabled={updateMutation.isPending}
                          >
                            {t.status === "suspended" ? (
                              <>
                                <Play className="mr-2 h-3.5 w-3.5" />
                                Activate
                              </>
                            ) : (
                              <>
                                <Pause className="mr-2 h-3.5 w-3.5" />
                                Suspend
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="rounded-[4px]"
                            onClick={() => toast.info(`Viewing ${t.name}`)}
                          >
                            <Building2 className="mr-2 h-3.5 w-3.5" />
                            View details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="rounded-[4px]"
                            onClick={() =>
                              toast.info(`Impersonate tenant ${t.slug}`)
                            }
                          >
                            <UsersIcon className="mr-2 h-3.5 w-3.5" />
                            Impersonate
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// =================================================================
// 3. Users Section
// =================================================================
function UsersSection() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["cpanel-users", search, roleFilter],
    queryFn: () =>
      api.get<any>(
        `/api/cpanel/users?q=${encodeURIComponent(search)}&role=${roleFilter}`
      ),
  });

  const items = data?.items || [];

  const roleColor: Record<string, string> = {
    owner: "#A4262C",
    admin: "#5C2D91",
    manager: "#0078D4",
    member: "#107C10",
    viewer: "#605E5C",
  };

  return (
    <div>
      <SectionHeader
        title="Users"
        subtitle={`${data?.total || 0} users across all tenants`}
        action={
          <Button size="sm" className="rounded-[4px] bg-[#605E5C] hover:bg-[#4a4846]">
            <UsersIcon className="mr-1.5 h-4 w-4" />
            Invite user
          </Button>
        }
      />

      <Card className="mb-4 rounded-[4px]">
        <CardContent className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name or email…"
              className="h-9 rounded-[4px] pl-9"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="h-9 w-[160px] rounded-[4px]">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value="owner">Owner</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="manager">Manager</SelectItem>
              <SelectItem value="member">Member</SelectItem>
              <SelectItem value="viewer">Viewer</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardContent className="p-0">
          <div className="max-h-[70vh] overflow-y-auto scrollbar-thin">
            <Table>
              <TableHeader className="sticky top-0 bg-[#FAFAFA] dark:bg-muted/40">
                <TableRow>
                  <TableHead className="text-xs">User</TableHead>
                  <TableHead className="text-xs">Role</TableHead>
                  <TableHead className="text-xs">Tenant</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs">Last login</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={5}>
                        <div className="h-6 animate-pulse rounded-[4px] bg-muted" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                      No users found
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((u: any) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[10px] font-bold text-[#0078D4]">
                            {(u.name || "U")
                              .split(" ")
                              .map((p: string) => p[0])
                              .slice(0, 2)
                              .join("")
                              .toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-semibold">{u.name}</div>
                            <div className="text-[10px] text-muted-foreground">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className="rounded-[4px] text-[10px] capitalize"
                          style={{
                            backgroundColor: `${roleColor[u.role] || "#605E5C"}1A`,
                            color: roleColor[u.role] || "#605E5C",
                          }}
                        >
                          {u.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs font-medium">
                          {u.tenantName}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {u.tenantSlug}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusDot status={u.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {u.lastLoginAt
                          ? new Date(u.lastLoginAt).toLocaleString("en-US", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// =================================================================
// 4. Modules Section
// =================================================================
function ModulesSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["cpanel-overview"],
    queryFn: () => api.get<any>("/api/cpanel/overview"),
  });

  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    hr: true,
    crm: true,
    erp: true,
    projects: true,
    collaboration: true,
    ai: true,
  });

  const usageMap: Record<string, number> = (data?.moduleUsage || []).reduce(
    (acc: any, m: any) => {
      const key = m.label.toLowerCase();
      acc[key] = m.value;
      return acc;
    },
    {}
  );

  const modules = [
    {
      id: "hr",
      name: "Human Resources",
      icon: "Users",
      color: "#107C10",
      desc: "Employees, attendance, leave & payroll",
    },
    {
      id: "crm",
      name: "CRM",
      icon: "Contact",
      color: "#0078D4",
      desc: "Customers, leads, deals & activities",
    },
    {
      id: "erp",
      name: "ERP & Inventory",
      icon: "Package",
      color: "#D83B01",
      desc: "Products, orders, suppliers & stock",
    },
    {
      id: "projects",
      name: "Projects",
      icon: "KanbanSquare",
      color: "#5C2D91",
      desc: "Projects, tasks, kanban & milestones",
    },
    {
      id: "collaboration",
      name: "Collaboration",
      icon: "MessagesSquare",
      color: "#6264A7",
      desc: "Channels, messaging & files",
    },
    {
      id: "ai",
      name: "AI Assistant",
      icon: "Sparkles",
      color: "#0078D4",
      desc: "LLM-powered copilot & automations",
    },
  ];

  return (
    <div>
      <SectionHeader
        title="Modules"
        subtitle="Enable, disable and monitor each module across the platform"
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((m) => {
          const isOn = enabled[m.id];
          return (
            <Card
              key={m.id}
              className="rounded-[4px] border-[#EDEBE9] dark:border-border"
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-[4px]"
                    style={{ backgroundColor: `${m.color}15` }}
                  >
                    <Icon
                      name={m.icon}
                      className="h-4 w-4"
                      style={{ color: m.color }}
                    />
                  </div>
                  <Switch
                    checked={isOn}
                    onCheckedChange={(v) => {
                      setEnabled((s) => ({ ...s, [m.id]: v }));
                      toast.success(
                        `${m.name} ${v ? "enabled" : "disabled"}`
                      );
                    }}
                  />
                </div>
                <div className="mt-3">
                  <div
                    className="text-sm font-semibold"
                    style={{ color: isOn ? m.color : "#605E5C" }}
                  >
                    {m.name}
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {m.desc}
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#EDEBE9] pt-3 dark:border-border">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Records
                    </div>
                    <div className="text-sm font-bold">
                      {isLoading ? (
                        <span className="inline-block h-4 w-8 animate-pulse rounded-[4px] bg-muted" />
                      ) : (
                        (usageMap[m.id] || 0).toLocaleString()
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Status
                    </div>
                    <div className="text-sm font-bold">
                      {isOn ? (
                        <span className="text-[#107C10]">Active</span>
                      ) : (
                        <span className="text-[#A4262C]">Disabled</span>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// =================================================================
// 5. Billing Section
// =================================================================
function BillingSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["cpanel-overview"],
    queryFn: () => api.get<any>("/api/cpanel/overview"),
  });

  const stats = data?.stats;
  const planDistribution = data?.planDistribution || [];

  const revenueTrend = [
    { label: "Jan", value: 42500 },
    { label: "Feb", value: 48200 },
    { label: "Mar", value: 51800 },
    { label: "Apr", value: 59300 },
    { label: "May", value: 64100 },
    { label: "Jun", value: stats?.mrr || 67500 },
  ];

  const transactions = [
    { id: 1, tenant: "Acme Corp", amount: 499, plan: "Enterprise", status: "paid", date: "2h ago" },
    { id: 2, tenant: "Globex Inc", amount: 99, plan: "Growth", status: "paid", date: "5h ago" },
    { id: 3, tenant: "Initech LLC", amount: 29, plan: "Starter", status: "paid", date: "1d ago" },
    { id: 4, tenant: "Umbrella SA", amount: 499, plan: "Enterprise", status: "paid", date: "2d ago" },
    { id: 5, tenant: "Stark Industries", amount: 99, plan: "Growth", status: "pending", date: "2d ago" },
    { id: 6, tenant: "Wayne Enterprises", amount: 499, plan: "Enterprise", status: "paid", date: "3d ago" },
  ];

  return (
    <div>
      <SectionHeader
        title="Billing & Revenue"
        subtitle="Track MRR, ARR, plan distribution and transactions"
        action={
          <Button size="sm" variant="outline" className="rounded-[4px]">
            <CreditCard className="mr-1.5 h-4 w-4" />
            Export
          </Button>
        }
      />

      {/* Top KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="rounded-[4px]">
          <CardContent className="p-4">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              MRR
            </div>
            <div className="mt-1 text-2xl font-bold text-[#107C10]">
              {isLoading ? (
                <KpiSkeleton />
              ) : (
                `$${(stats?.mrr || 0).toLocaleString()}`
              )}
            </div>
            <div className="mt-1 text-[11px] text-[#107C10]">+8.2% MoM</div>
          </CardContent>
        </Card>
        <Card className="rounded-[4px]">
          <CardContent className="p-4">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              ARR (proj.)
            </div>
            <div className="mt-1 text-2xl font-bold text-[#5C2D91]">
              {isLoading ? (
                <KpiSkeleton />
              ) : (
                `$${((stats?.arr || 0) / 1000).toFixed(0)}K`
              )}
            </div>
            <div className="mt-1 text-[11px] text-[#107C10]">+12.4% YoY</div>
          </CardContent>
        </Card>
        <Card className="rounded-[4px]">
          <CardContent className="p-4">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Avg. ACV
            </div>
            <div className="mt-1 text-2xl font-bold">
              {isLoading ? (
                <KpiSkeleton />
              ) : (
                `$${Math.round(
                  (stats?.arr || 0) / Math.max(1, stats?.totalTenants || 1)
                ).toLocaleString()}`
              )}
            </div>
            <div className="mt-1 text-[11px] text-muted-foreground">
              per tenant / year
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-[4px]">
          <CardContent className="p-4">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Total Seats
            </div>
            <div className="mt-1 text-2xl font-bold">
              {isLoading ? <KpiSkeleton /> : stats?.seatsTotal || 0}
            </div>
            <div className="mt-1 text-[11px] text-[#0078D4]">
              across {stats?.totalTenants || 0} tenants
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="rounded-[4px] lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Revenue Trend (6 months)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={revenueTrend}
                  margin={{ top: 5, right: 10, left: -10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="revG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#107C10" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#107C10" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#EDEBE9"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#605E5C" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#605E5C" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${v / 1000}K`}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "4px",
                      border: "1px solid #EDEBE9",
                      fontSize: "12px",
                    }}
                    formatter={(v: any) => [`$${v.toLocaleString()}`, "MRR"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#107C10"
                    strokeWidth={2}
                    fill="url(#revG)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Revenue by Plan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {planDistribution.map((p: any) => {
                const meta = PLAN_META[p.plan] || PLAN_META.starter;
                const price =
                  p.plan === "enterprise"
                    ? 499
                    : p.plan === "growth"
                    ? 99
                    : p.plan === "starter"
                    ? 29
                    : 0;
                const rev = price * p.count;
                return (
                  <div key={p.plan}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-[2px]"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span className="font-medium">{meta.label}</span>
                        <span className="text-muted-foreground">
                          · {p.count} tenants
                        </span>
                      </span>
                      <span className="font-bold">
                        ${(rev || 0).toLocaleString()}/mo
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-[4px] bg-muted">
                      <div
                        className="h-full rounded-[4px]"
                        style={{
                          backgroundColor: meta.color,
                          width: `${Math.min(100, (p.count / Math.max(...planDistribution.map((d: any) => d.count))) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent transactions */}
      <Card className="mt-4 rounded-[4px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">
            Recent Transactions
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#FAFAFA] dark:bg-muted/40">
                <TableHead className="text-xs">Tenant</TableHead>
                <TableHead className="text-xs">Plan</TableHead>
                <TableHead className="text-xs">Amount</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="text-sm font-medium">
                    {t.tenant}
                  </TableCell>
                  <TableCell>
                    <PlanBadge plan={t.plan} />
                  </TableCell>
                  <TableCell className="text-sm font-bold">
                    ${t.amount}
                  </TableCell>
                  <TableCell>
                    {t.status === "paid" ? (
                      <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#DFF6DD] px-1.5 py-0.5 text-[10px] font-medium text-[#107C10]">
                        <CheckCircle2 className="h-3 w-3" />
                        Paid
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#FFF4CE] px-1.5 py-0.5 text-[10px] font-medium text-[#D83B01]">
                        <AlertTriangle className="h-3 w-3" />
                        Pending
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {t.date}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// =================================================================
// 6. Security Section
// =================================================================
function SecuritySection() {
  const { data } = useQuery({
    queryKey: ["cpanel-overview"],
    queryFn: () => api.get<any>("/api/cpanel/overview"),
  });

  const stats = data?.stats;

  const cards = [
    {
      label: "Active Sessions",
      value: stats?.activeSessions || 0,
      icon: ActivityIcon,
      color: "#0078D4",
      desc: "Across all tenants",
    },
    {
      label: "Failed Logins (24h)",
      value: 14,
      icon: AlertTriangle,
      color: "#D83B01",
      desc: "Threshold: 10 / hour",
    },
    {
      label: "2FA Adoption",
      value: "73%",
      icon: Lock,
      color: "#107C10",
      desc: "4 of 5 critical accounts",
    },
    {
      label: "IP Allowlist",
      value: 8,
      icon: Globe,
      color: "#5C2D91",
      desc: "Active ranges",
    },
  ];

  const sessions = [
    { id: 1, user: "admin@oryxos.com", ip: "192.168.1.10", location: "San Francisco, US", device: "Chrome · macOS", current: true },
    { id: 2, user: "manager@oryxos.com", ip: "10.0.0.42", location: "New York, US", device: "Firefox · Windows", current: false },
    { id: 3, user: "user@oryxos.com", ip: "172.16.0.8", location: "London, UK", device: "Safari · iOS", current: false },
  ];

  return (
    <div>
      <SectionHeader
        title="Security"
        subtitle="Active sessions, login attempts, 2FA adoption & access controls"
        action={
          <Button size="sm" variant="outline" className="rounded-[4px]">
            <Key className="mr-1.5 h-4 w-4" />
            Rotate keys
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="rounded-[4px]">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${c.color}15` }}
                >
                  <c.icon className="h-4 w-4" style={{ color: c.color }} />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold">{c.value}</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {c.label}
              </div>
              <div className="mt-1 text-[10px] text-muted-foreground/80">
                {c.desc}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Active Sessions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2.5 dark:border-border"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#0078D4]/10">
                    <Globe className="h-4 w-4 text-[#0078D4]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-semibold">
                        {s.user}
                      </span>
                      {s.current && (
                        <Badge className="rounded-[4px] bg-[#107C10]/10 px-1.5 py-0 text-[9px] text-[#107C10]">
                          Current
                        </Badge>
                      )}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {s.ip} · {s.location}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {s.device}
                    </div>
                  </div>
                  {!s.current && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 rounded-[4px] text-[10px] text-[#A4262C]"
                      onClick={() => toast.success("Session revoked")}
                    >
                      Revoke
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              IP Allowlist
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {[
                { ip: "192.168.1.0/24", label: "Office HQ" },
                { ip: "10.0.0.0/16", label: "VPN Range" },
                { ip: "172.16.0.0/12", label: "Internal" },
              ].map((r) => (
                <div
                  key={r.ip}
                  className="flex items-center justify-between rounded-[4px] border border-[#EDEBE9] px-2.5 py-2 text-xs dark:border-border"
                >
                  <div className="flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-mono font-medium">{r.ip}</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {r.label}
                  </span>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-full rounded-[4px]"
              onClick={() => toast.info("Add IP allowlist entry (demo)")}
            >
              + Add IP range
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// =================================================================
// 7. Audit Logs Section
// =================================================================
function AuditLogsSection() {
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["cpanel-audit-logs", search],
    queryFn: () =>
      api.get<any>(
        `/api/cpanel/audit-logs?q=${encodeURIComponent(search)}&limit=200`
      ),
  });

  const items = data?.items || [];

  const actionColor: Record<string, string> = {
    create: "#107C10",
    update: "#0078D4",
    delete: "#A4262C",
    suspend: "#D83B01",
    activate: "#107C10",
    login: "#605E5C",
    logout: "#605E5C",
  };

  return (
    <div>
      <SectionHeader
        title="Audit Logs"
        subtitle={`${data?.total || 0} events recorded across the platform`}
        action={
          <Button size="sm" variant="outline" className="rounded-[4px]">
            <ScrollText className="mr-1.5 h-4 w-4" />
            Export CSV
          </Button>
        }
      />

      <Card className="mb-4 rounded-[4px]">
        <CardContent className="p-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by action or resource…"
              className="h-9 rounded-[4px] pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardContent className="p-0">
          <div className="max-h-[70vh] overflow-y-auto scrollbar-thin">
            <Table>
              <TableHeader className="sticky top-0 bg-[#FAFAFA] dark:bg-muted/40">
                <TableRow>
                  <TableHead className="text-xs">Action</TableHead>
                  <TableHead className="text-xs">Resource</TableHead>
                  <TableHead className="text-xs">User</TableHead>
                  <TableHead className="text-xs">Tenant</TableHead>
                  <TableHead className="text-xs">IP</TableHead>
                  <TableHead className="text-xs">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={6}>
                        <div className="h-6 animate-pulse rounded-[4px] bg-muted" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                      No audit log entries found
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((l: any) => {
                    const action = (l.action || "").split(".")[1] || l.action;
                    const color = actionColor[action] || "#605E5C";
                    return (
                      <TableRow key={l.id}>
                        <TableCell>
                          <span
                            className="inline-flex items-center rounded-[4px] px-1.5 py-0.5 text-[10px] font-medium capitalize"
                            style={{
                              backgroundColor: `${color}15`,
                              color,
                            }}
                          >
                            {action}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="font-medium">{l.resource || "—"}</span>
                          {l.resourceId && (
                            <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                              #{l.resourceId.slice(-6)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          {l.userName || (
                            <span className="text-muted-foreground">system</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {l.tenantName || "—"}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">
                          {l.ip || "—"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(l.createdAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// =================================================================
// 8. System Health Section
// =================================================================
function HealthSection() {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["cpanel-health"],
    queryFn: () => api.get<any>("/api/cpanel/health"),
    refetchInterval: 30000,
  });

  const services = data?.services || [];
  const overallStatus = data?.overallStatus;

  return (
    <div>
      <SectionHeader
        title="System Health"
        subtitle="Microservice status, latency and uptime across the OryxOS platform"
        action={
          <Button
            size="sm"
            variant="outline"
            className="rounded-[4px]"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`mr-1.5 h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        }
      />

      {/* Overall status banner */}
      <div
        className="mb-4 flex items-center gap-3 rounded-[4px] border p-3"
        style={{
          backgroundColor:
            overallStatus === "operational" ? "#DFF6DD" : "#FFF4CE",
          borderColor:
            overallStatus === "operational"
              ? "#107C10"
              : "#FFB900",
        }}
      >
        <div
          className="flex h-9 w-9 items-center justify-center rounded-[4px]"
          style={{
            backgroundColor:
              overallStatus === "operational" ? "#107C10" : "#FFB900",
          }}
        >
          <CheckCircle2 className="h-5 w-5 text-white" />
        </div>
        <div className="flex-1">
          <div className="text-sm font-semibold capitalize">
            All systems {overallStatus || "operational"}
          </div>
          <div className="text-xs text-muted-foreground">
            Last checked:{" "}
            {data?.checkedAt
              ? new Date(data.checkedAt).toLocaleTimeString()
              : "—"}{" "}
            · Auto-refresh every 30s
          </div>
        </div>
        <Badge
          className="rounded-[4px] bg-white/50 text-[10px] dark:bg-card"
          style={{ color: "#107C10" }}
        >
          {data?.operational || 0} / {data?.total || 9}
        </Badge>
      </div>

      {/* Services grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 9 }).map((_, i) => (
              <Card key={i} className="rounded-[4px]">
                <CardContent className="p-4">
                  <div className="h-16 animate-pulse rounded-[4px] bg-muted" />
                </CardContent>
              </Card>
            ))
          : services.map((s: any) => {
              const operational = s.status === "operational";
              return (
                <Card
                  key={s.id}
                  className="rounded-[4px] border-[#EDEBE9] dark:border-border"
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-[4px]"
                        style={{ backgroundColor: `${s.color}15` }}
                      >
                        <Server
                          className="h-4 w-4"
                          style={{ color: s.color }}
                        />
                      </div>
                      <span
                        className="flex h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: operational ? "#107C10" : "#FFB900",
                          boxShadow: `0 0 0 3px ${
                            operational ? "#107C1020" : "#FFB90020"
                          }`,
                        }}
                      />
                    </div>
                    <div className="mt-3 text-sm font-semibold">{s.name}</div>
                    <div className="text-[10px] text-muted-foreground">
                      :{s.port}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#EDEBE9] pt-3 dark:border-border">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          Latency
                        </div>
                        <div className="text-sm font-bold">
                          {(s.latencyMs || 0).toFixed(0)}ms
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          Uptime
                        </div>
                        <div className="text-sm font-bold text-[#107C10]">
                          {(s.uptimePct || 0).toFixed(2)}%
                        </div>
                      </div>
                    </div>
                    <div
                      className="mt-2 rounded-[4px] px-2 py-1 text-[10px] font-medium capitalize"
                      style={{
                        backgroundColor: operational
                          ? "#DFF6DD"
                          : "#FFF4CE",
                        color: operational ? "#107C10" : "#D83B01",
                      }}
                    >
                      {s.status}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
      </div>
    </div>
  );
}

// =================================================================
// 9. Settings Section
// =================================================================
function SettingsSection() {
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [featureFlags, setFeatureFlags] = useState({
    aiAssistant: true,
    webhooks: true,
    sso: false,
    auditExports: true,
    publicApi: false,
  });
  const [smtpConfig, setSmtpConfig] = useState({
    host: "smtp.oryxos.com",
    port: "587",
    user: "no-reply@oryxos.com",
    from: "OryxOS <no-reply@oryxos.com>",
  });

  const featureList = [
    { id: "aiAssistant", label: "AI Assistant", desc: "Enable LLM copilot across modules" },
    { id: "webhooks", label: "Webhooks", desc: "Allow tenants to register outgoing webhooks" },
    { id: "sso", label: "SSO (SAML/OIDC)", desc: "Single sign-on for enterprise tenants" },
    { id: "auditExports", label: "Audit Exports", desc: "Allow CSV export of audit logs" },
    { id: "publicApi", label: "Public API", desc: "Issue API keys for tenant integrations" },
  ];

  return (
    <div>
      <SectionHeader
        title="Platform Settings"
        subtitle="Global configuration, feature flags and integrations"
        action={
          <Button
            size="sm"
            className="rounded-[4px] bg-[#605E5C] hover:bg-[#4a4846]"
            onClick={() => toast.success("Settings saved")}
          >
            Save changes
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Maintenance mode */}
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Maintenance Mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  When enabled, all tenant workspaces display a maintenance
                  banner. Admins retain full access.
                </p>
              </div>
              <Switch
                checked={maintenanceMode}
                onCheckedChange={(v) => {
                  setMaintenanceMode(v);
                  toast.warning(
                    v
                      ? "Maintenance mode enabled"
                      : "Maintenance mode disabled"
                  );
                }}
              />
            </div>
            {maintenanceMode && (
              <div className="mt-3 rounded-[4px] border border-[#FFB900] bg-[#FFF4CE] p-2.5 text-xs text-[#D83B01]">
                <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                Tenants will see a maintenance banner within 60 seconds.
              </div>
            )}
          </CardContent>
        </Card>

        {/* SMTP */}
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              SMTP Configuration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2.5">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Host
                </label>
                <Input
                  value={smtpConfig.host}
                  onChange={(e) =>
                    setSmtpConfig((s) => ({ ...s, host: e.target.value }))
                  }
                  className="mt-0.5 h-9 rounded-[4px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Port
                  </label>
                  <Input
                    value={smtpConfig.port}
                    onChange={(e) =>
                      setSmtpConfig((s) => ({ ...s, port: e.target.value }))
                    }
                    className="mt-0.5 h-9 rounded-[4px]"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Username
                  </label>
                  <Input
                    value={smtpConfig.user}
                    onChange={(e) =>
                      setSmtpConfig((s) => ({ ...s, user: e.target.value }))
                    }
                    className="mt-0.5 h-9 rounded-[4px]"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  From address
                </label>
                <Input
                  value={smtpConfig.from}
                  onChange={(e) =>
                    setSmtpConfig((s) => ({ ...s, from: e.target.value }))
                  }
                  className="mt-0.5 h-9 rounded-[4px]"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full rounded-[4px]"
                onClick={() => toast.success("Test email sent to admin@oryxos.com")}
              >
                <Mail className="mr-1.5 h-3.5 w-3.5" />
                Send test email
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Feature flags */}
        <Card className="rounded-[4px] lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">
              Feature Flags
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {featureList.map((f) => (
                <div
                  key={f.id}
                  className="flex items-start justify-between gap-3 rounded-[4px] border border-[#EDEBE9] p-3 dark:border-border"
                >
                  <div>
                    <div className="text-sm font-semibold">{f.label}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {f.desc}
                    </div>
                  </div>
                  <Switch
                    checked={featureFlags[f.id as keyof typeof featureFlags]}
                    onCheckedChange={(v) => {
                      setFeatureFlags((s) => ({ ...s, [f.id]: v }));
                      toast.success(`${f.label} ${v ? "enabled" : "disabled"}`);
                    }}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
