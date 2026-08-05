"use client";

import * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AnimatedCounter, parseDisplayValue } from "@/components/oryxos/shared/animated-counter";
import { useAppStore } from "@/stores/app-store";
import { useEnabledModules } from "@/hooks/use-enabled-modules";
import { MODULES, type ModuleDef } from "@/lib/modules";
import { cn } from "@/lib/utils";
import {
  Users,
  Contact,
  KanbanSquare,
  Package,
  DollarSign,
  TrendingUp,
  CheckSquare,
  Activity as ActivityIcon,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Sparkles,
  Building2,
  MessageSquare,
  Briefcase,
  AlertTriangle,
  AlertOctagon,
  Clock,
  Receipt,
  Trophy,
  Target,
  UserPlus,
  Zap,
  Plus,
  FileText,
  Phone,
  Mail,
  ChevronRight,
  ChevronLeft,
  Lightbulb,
  Layers,
  LayoutGrid,
  List as ListIcon,
  Monitor,
  Settings as SettingsIcon,
  Check,
  NotebookPen,
  Trash2,
  ShoppingCart,
  ArrowRight,
  LayoutDashboard,
  CalendarDays,
  BarChart3,
  BookOpen,
  Gauge,
  Workflow,
  MessagesSquare,
  Wallet,
  Shield,
  UserCheck,
  FileInput,
  Truck,
  Boxes,
  UserCircle,
  StickyNote,
  type LucideIcon,
} from "lucide-react";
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
} from "recharts";

// ============================================================
// MODULE_ICON_MAP — resolves module catalog string icon names
// to their Lucide component implementations.
// ============================================================
const MODULE_ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  Users,
  Contact,
  Package,
  KanbanSquare,
  MessagesSquare,
  Wallet,
  CalendarDays,
  BarChart3,
  Target,
  BookOpen,
  Activity: ActivityIcon,
  Gauge,
  Workflow,
  Sparkles,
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
  Settings: SettingsIcon,
};

function resolveModuleIcon(name: string): LucideIcon {
  return MODULE_ICON_MAP[name] ?? LayoutDashboard;
}

// ModuleIcon — render-once wrapper that resolves a string icon name to a
// Lucide component. Uses React.createElement (rather than a capitalized
// intermediate variable) so it does not trip react-hooks/static-components.
function ModuleIcon({
  name,
  className,
  style,
}: {
  name: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const Comp = resolveModuleIcon(name) as unknown as React.ComponentType<{
    className?: string;
    style?: React.CSSProperties;
  }>;
  if (!Comp) return null;
  return React.createElement(Comp, { className, style });
}

// ============================================================
// Helper: time-of-day greeting
// ============================================================
function getTimeGreeting(now: Date): { greeting: string; emoji: string } {
  const h = now.getHours();
  if (h < 5) return { greeting: "Burning the midnight oil", emoji: "🌙" };
  if (h < 12) return { greeting: "Good morning", emoji: "🌅" };
  if (h < 17) return { greeting: "Good afternoon", emoji: "☀️" };
  if (h < 21) return { greeting: "Good evening", emoji: "🌆" };
  return { greeting: "Working late", emoji: "🌙" };
}

function formatToday(now: Date): string {
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function OverviewModule() {
  const setModule = useAppStore((s) => s.setModule);
  const setSettingsSubTab = useAppStore((s) => s.setSettingsSubTab);
  const { isModuleEnabled } = useEnabledModules();

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.get<any>("/api/dashboard"),
  });

  const stats = data?.stats;
  const trend = data?.revenueTrend || [];
  const distribution = data?.moduleDistribution || [];
  const taskBreakdown = data?.taskBreakdown || [];
  const recentActivity = data?.recentActivity || [];
  const upcomingProjects = data?.upcomingProjects || [];

  // Time-of-day greeting (re-render every minute so it stays current)
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const { greeting, emoji } = getTimeGreeting(now);

  const kpis = [
    {
      label: "Total Revenue",
      value: stats ? `$${(stats.revenue / 1000).toFixed(0)}K` : "—",
      change: "+12.5%",
      up: true,
      icon: DollarSign,
      color: "#107C10",
      module: "erp" as const,
      spark: [40, 55, 45, 70, 65, 80, 95],
    },
    {
      label: "Pipeline Value",
      value: stats ? `$${(stats.pipelineValue / 1000).toFixed(0)}K` : "—",
      change: "+8.2%",
      up: true,
      icon: TrendingUp,
      color: "#0078D4",
      module: "crm" as const,
      spark: [30, 42, 38, 55, 60, 72, 85],
    },
    {
      label: "Active Projects",
      value: stats ? `${stats.activeProjects}` : "—",
      change: "+2",
      up: true,
      icon: KanbanSquare,
      color: "#5C2D91",
      module: "projects" as const,
      spark: [8, 10, 9, 12, 14, 13, 16],
    },
    {
      label: "Open Tasks",
      value: stats ? `${stats.openTasks}` : "—",
      change: "-5",
      up: false,
      icon: CheckSquare,
      color: "#D83B01",
      module: "projects" as const,
      spark: [25, 22, 28, 20, 18, 15, 12],
    },
    {
      label: "Employees",
      value: stats ? `${stats.employees}` : "—",
      change: "+3",
      up: true,
      icon: Users,
      color: "#107C10",
      module: "hr" as const,
      spark: [200, 205, 210, 215, 220, 225, 228],
    },
    {
      label: "Customers",
      value: stats ? `${stats.customers}` : "—",
      change: "+4",
      up: true,
      icon: Contact,
      color: "#0078D4",
      module: "crm" as const,
      spark: [120, 128, 135, 140, 148, 155, 162],
    },
    {
      label: "Products",
      value: stats ? `${stats.products}` : "—",
      change: "0",
      up: true,
      icon: Package,
      color: "#D83B01",
      module: "erp" as const,
      spark: [60, 60, 60, 60, 60, 60, 60],
    },
    {
      label: "Pending Leaves",
      value: stats ? `${stats.pendingLeaves}` : "—",
      change: stats?.pendingLeaves > 0 ? "needs action" : "all clear",
      up: stats?.pendingLeaves > 0,
      icon: Calendar,
      color: "#FFB900",
      module: "hr" as const,
      spark: [2, 1, 3, 2, 4, 3, 5],
    },
  ];

  return (
    <div className="p-4 sm:p-6">
      {/* Header — enhanced with time-of-day greeting */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {greeting} {emoji}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatToday(now)} · Here&apos;s what&apos;s happening across your workspace today.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            className="rounded-[4px] border border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
            onClick={() => setModule("ai-assistant")}
          >
            <Sparkles className="mr-1.5 h-4 w-4" />
            Ask AI
          </Button>
          <Button size="sm" className="rounded-[4px] bg-primary shadow-sm hover:bg-primary/90">
            <Briefcase className="mr-1.5 h-4 w-4" />
            New project
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const max = Math.max(...kpi.spark);
          const min = Math.min(...kpi.spark);
          const range = max - min || 1;
          const pts = kpi.spark
            .map((v, i) => `${(i / (kpi.spark.length - 1)) * 100},${30 - ((v - min) / range) * 26 - 2}`)
            .join(" ");
          return (
            <Card
              key={kpi.label}
              className="group relative cursor-pointer overflow-hidden rounded-[4px] border-border transition-all hover:-translate-y-1 hover:shadow-lg"
              onClick={() => setModule(kpi.module)}
            >
              {/* Colored top accent that grows on hover */}
              <div
                className="absolute inset-x-0 top-0 h-0.5 transition-all duration-300 group-hover:h-1"
                style={{ backgroundColor: kpi.color }}
              />
              {/* Subtle gradient glow on hover */}
              <div
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                  background: `radial-gradient(circle at 50% 0%, ${kpi.color}08 0%, transparent 70%)`,
                }}
              />
              <CardContent className="relative p-5">
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-[4px] transition-transform group-hover:scale-110"
                    style={{ backgroundColor: `${kpi.color}15` }}
                  >
                    <kpi.icon className="h-5 w-5" style={{ color: kpi.color }} />
                  </div>
                  <div
                    className={`flex items-center gap-0.5 rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold ${
                      kpi.up ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#D83B01]/10 text-[#D83B01]"
                    }`}
                  >
                    {kpi.up ? (
                      <ArrowUpRight className="h-3 w-3" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3" />
                    )}
                    {kpi.change}
                  </div>
                </div>
                <div className="mt-4 text-2xl font-bold tracking-tight">
                  {isLoading ? (
                    <div className="h-7 w-16 animate-pulse rounded-[4px] bg-muted" />
                  ) : (
                    <AnimatedValue display={kpi.value} color={kpi.color} />
                  )}
                </div>
                <div className="mt-1 text-xs font-medium text-muted-foreground">
                  {kpi.label}
                </div>
                {/* Sparkline */}
                <div className="mt-2.5 h-6 w-full">
                  <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-full w-full">
                    <defs>
                      <linearGradient id={`spark-${kpi.label}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={kpi.color} stopOpacity="0.3" />
                        <stop offset="100%" stopColor={kpi.color} stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <polyline
                      points={`0,30 ${pts} 100,30`}
                      fill={`url(#spark-${kpi.label})`}
                      stroke="none"
                    />
                    <polyline
                      points={pts}
                      fill="none"
                      stroke={kpi.color}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Active Workspaces Grid */}
      <ActiveWorkspacesGrid
        isModuleEnabled={isModuleEnabled}
        onOpenModule={(id) => setModule(id as any)}
        onExtendEcosystem={() => {
          setSettingsSubTab("upgrade");
          setModule("settings");
        }}
      />

      {/* Three-Column Widget Row */}
      <div className="mt-4 grid gap-4 grid-cols-1 lg:grid-cols-[280px_1fr_1.5fr]">
        <MiniCalendar />
        <TodoListWidget />
        <QuickNotesWidget />
      </div>

      {/* AI Insights + Quick Actions row */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <AiInsightsPanel />
        <QuickActionsWidget />
      </div>

      {/* Charts row */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Revenue trend */}
        <Card className="rounded-[4px] lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base font-semibold">Revenue Overview</CardTitle>
            <div className="flex gap-1.5">
              <Badge variant="secondary" className="rounded-[4px] text-[10px]">
                Last 6 months
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0078D4" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0078D4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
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
                    formatter={(v: any) => [`$${v.toLocaleString()}`, "Revenue"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#0078D4"
                    strokeWidth={2}
                    fill="url(#revGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Module distribution */}
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Workspace Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distribution}
                    dataKey="value"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={64}
                    paddingAngle={2}
                  >
                    {distribution.map((entry: any, i: number) => (
                      <Cell key={i} fill={entry.color} />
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
              {distribution.map((d: any) => (
                <div key={d.label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-[2px]"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="text-muted-foreground">{d.label}</span>
                  </div>
                  <span className="font-semibold">{d.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Task breakdown */}
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Task Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={taskBreakdown} layout="vertical" margin={{ left: 10, right: 10 }}>
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="status"
                    tick={{ fontSize: 11, fill: "#605E5C" }}
                    axisLine={false}
                    tickLine={false}
                    width={80}
                    tickFormatter={(v) =>
                      v.replace("-", " ").replace(/\b\w/g, (c) => c.toUpperCase())
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "4px",
                      border: "1px solid #EDEBE9",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {taskBreakdown.map((t: any, i: number) => (
                      <Cell key={i} fill={t.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="rounded-[4px] lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
            <Button variant="ghost" size="sm" className="rounded-[4px] text-xs">
              View all
            </Button>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-48 pr-4">
              <div className="space-y-3">
                {recentActivity.length === 0 ? (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    No recent activity
                  </div>
                ) : (
                  recentActivity.map((a: any) => (
                    <div key={a.id} className="flex gap-3">
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px]"
                        style={{
                          backgroundColor:
                            a.type === "call"
                              ? "#DEECF9"
                              : a.type === "email"
                              ? "#DFF6DD"
                              : a.type === "meeting"
                              ? "#EAE3F2"
                              : "#FFF4CE",
                        }}
                      >
                        <ActivityIcon
                          className="h-4 w-4"
                          style={{
                            color:
                              a.type === "call"
                                ? "#0078D4"
                                : a.type === "email"
                                ? "#107C10"
                                : a.type === "meeting"
                                ? "#5C2D91"
                                : "#D83B01",
                          }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium">{a.title}</span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {new Date(a.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Badge
                            variant="secondary"
                            className="rounded-[4px] px-1.5 py-0 text-[9px] capitalize"
                          >
                            {a.type}
                          </Badge>
                          {a.userName && <span>by {a.userName}</span>}
                          {a.customerName && <span>· {a.customerName}</span>}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming projects */}
      <Card className="mt-4 rounded-[4px]">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base font-semibold">Active Projects</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-[4px] text-xs"
            onClick={() => setModule("projects")}
          >
            View all
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {upcomingProjects.length === 0 ? (
              <div className="col-span-full py-8 text-center text-sm text-muted-foreground">
                No active projects
              </div>
            ) : (
              upcomingProjects.map((p: any) => (
                <div
                  key={p.id}
                  className="cursor-pointer rounded-[4px] border border-border bg-card p-3 transition-all hover:shadow-md"
                  onClick={() => setModule("projects")}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-[4px] text-[10px] font-bold text-white"
                      style={{ backgroundColor: p.color }}
                    >
                      {p.key}
                    </span>
                    <span className="truncate text-sm font-semibold">{p.name}</span>
                  </div>
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[10px] text-muted-foreground">
                      <span>Progress</span>
                      <span className="font-medium">{p.progress}%</span>
                    </div>
                    <Progress
                      value={p.progress}
                      className="h-1.5 rounded-[4px]"
                      style={
                        { "--progress-color": p.color } as React.CSSProperties
                      }
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <Badge
                      variant="secondary"
                      className="rounded-[4px] px-1.5 py-0 text-[9px] capitalize"
                    >
                      {p.priority}
                    </Badge>
                    {p.dueDate && (
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(p.dueDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Helper: renders either an AnimatedCounter or plain text depending on parseability
function AnimatedValue({ display, color }: { display: string; color: string }) {
  const parsed = parseDisplayValue(display);
  if (parsed) {
    return (
      <AnimatedCounter
        value={parsed.value}
        prefix={parsed.prefix}
        suffix={parsed.suffix}
        decimals={parsed.decimals}
        style={{ color }}
      />
    );
  }
  return <span style={{ color }}>{display}</span>;
}

// =====================================================================
// ActiveWorkspacesGrid — view-mode toggle (Grid / List / Desktop) of
// every module the tenant has enabled, clickable to navigate.
// =====================================================================
type WorkspaceViewMode = "grid" | "list" | "desktop";

function ActiveWorkspacesGrid({
  isModuleEnabled,
  onOpenModule,
  onExtendEcosystem,
}: {
  isModuleEnabled: (id: string) => boolean;
  onOpenModule: (id: string) => void;
  onExtendEcosystem: () => void;
}) {
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>("grid");

  const enabledModules = useMemo<ModuleDef[]>(
    () => MODULES.filter((m) => m.id !== "overview" && isModuleEnabled(m.id)),
    [isModuleEnabled]
  );

  return (
    <Card className="mt-4 rounded-[4px]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#6264A7]">
            <Layers className="h-4 w-4 text-white" />
          </span>
          <div>
            <CardTitle className="text-base font-semibold">Active Workspaces</CardTitle>
            <p className="text-[11px] text-muted-foreground">
              {enabledModules.length} modules enabled · click any tile to open
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ToggleGroup
            type="single"
            value={viewMode}
            onValueChange={(v) => {
              if (v) setViewMode(v as WorkspaceViewMode);
            }}
            variant="outline"
            size="sm"
            className="rounded-[4px] border-border"
            aria-label="Workspace view mode"
          >
            <ToggleGroupItem value="grid" aria-label="Grid view" className="px-2">
              <LayoutGrid className="h-4 w-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label="List view" className="px-2">
              <ListIcon className="h-4 w-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="desktop" aria-label="Desktop view" className="px-2">
              <Monitor className="h-4 w-4" />
            </ToggleGroupItem>
          </ToggleGroup>
          <Button
            size="sm"
            variant="outline"
            className="rounded-[4px] border-primary/30 text-primary hover:bg-primary/10"
            onClick={onExtendEcosystem}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Extend Ecosystem
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {enabledModules.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Layers className="h-6 w-6 text-muted-foreground" />
            </span>
            <p className="mt-3 text-sm font-medium">No modules enabled yet</p>
            <p className="text-xs text-muted-foreground">
              Extend your ecosystem to unlock more workspaces.
            </p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {enabledModules.map((m, idx) => (
              <WorkspaceTile key={m.id} module={m} index={idx} onOpen={onOpenModule} />
            ))}
          </div>
        ) : viewMode === "list" ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {enabledModules.map((m, idx) => (
              <WorkspaceRow key={m.id} module={m} index={idx} onOpen={onOpenModule} />
            ))}
          </div>
        ) : (
          <WorkspaceDesktopView modules={enabledModules} onOpen={onOpenModule} />
        )}
      </CardContent>
    </Card>
  );
}

function WorkspaceTile({
  module: m,
  index,
  onOpen,
}: {
  module: ModuleDef;
  index: number;
  onOpen: (id: string) => void;
}) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.02, 0.25) }}
      onClick={() => onOpen(m.id)}
      className="group relative flex flex-col items-start gap-2 overflow-hidden rounded-[4px] border border-border/60 bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 opacity-70 transition-opacity group-hover:opacity-100"
        style={{ backgroundColor: m.color }}
      />
      <span
        className="flex h-9 w-9 items-center justify-center rounded-[4px] transition-transform group-hover:scale-110"
        style={{ backgroundColor: `${m.color}15` }}
      >
        <ModuleIcon name={m.icon} className="h-4 w-4" style={{ color: m.color }} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-semibold">{m.shortLabel}</div>
        <div className="truncate text-[10px] text-muted-foreground">{m.label}</div>
      </div>
      <ChevronRight className="h-3 w-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </motion.button>
  );
}

function WorkspaceRow({
  module: m,
  index,
  onOpen,
}: {
  module: ModuleDef;
  index: number;
  onOpen: (id: string) => void;
}) {
  return (
    <motion.button
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: Math.min(index * 0.02, 0.25) }}
      onClick={() => onOpen(m.id)}
      className="group flex w-full items-center gap-3 rounded-[4px] border border-border/60 bg-card p-2.5 text-left transition-all hover:border-primary/40 hover:bg-accent/30"
    >
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] transition-transform group-hover:scale-110"
        style={{ backgroundColor: `${m.color}15` }}
      >
        <ModuleIcon name={m.icon} className="h-4 w-4" style={{ color: m.color }} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold">{m.label}</div>
        <div className="truncate text-[11px] text-muted-foreground">{m.description}</div>
      </div>
      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </motion.button>
  );
}

function WorkspaceDesktopView({
  modules,
  onOpen,
}: {
  modules: ModuleDef[];
  onOpen: (id: string) => void;
}) {
  // "Desktop" view: larger icon-first tiles in a denser 6-col responsive grid
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8 xl:grid-cols-10">
      {modules.map((m, idx) => {
        return (
          <motion.button
            key={m.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: Math.min(idx * 0.015, 0.2) }}
            onClick={() => onOpen(m.id)}
            className="group flex flex-col items-center gap-1.5 rounded-[4px] border border-transparent p-2.5 transition-all hover:border-border hover:bg-accent/30 hover:shadow-sm"
            title={m.label}
          >
            <span
              className="flex h-11 w-11 items-center justify-center rounded-[6px] shadow-sm transition-transform group-hover:scale-110"
              style={{ backgroundColor: m.color }}
            >
              <ModuleIcon name={m.icon} className="h-5 w-5 text-white" />
            </span>
            <span className="truncate text-[10px] font-medium text-muted-foreground group-hover:text-foreground">
              {m.shortLabel}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

// =====================================================================
// MiniCalendar — month grid with event dots + Upcoming list.
// =====================================================================
const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}
function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

function MiniCalendar() {
  const setModule = useAppStore((s) => s.setModule);
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState<Date>(() => startOfMonth(today));

  // Mock upcoming events tied to the todo due dates below for visual cohesion
  const upcomingEvents = useMemo(
    () => [
      {
        id: "e1",
        title: "Quarterly review with leadership",
        date: addDays(today, 1),
        time: "10:00",
        color: "#0078D4",
      },
      {
        id: "e2",
        title: "Sprint planning — Apollo release",
        date: addDays(today, 2),
        time: "14:30",
        color: "#5C2D91",
      },
      {
        id: "e3",
        title: "Customer onboarding — BrightWave",
        date: addDays(today, 4),
        time: "09:15",
        color: "#107C10",
      },
      {
        id: "e4",
        title: "Finance close — Q3 books",
        date: addDays(today, 7),
        time: "16:00",
        color: "#008575",
      },
      {
        id: "e5",
        title: "Vendor compliance audit",
        date: addDays(today, 10),
        time: "11:30",
        color: "#D83B01",
      },
    ],
    [today]
  );

  // Map yyyy-mm-dd → hasEvent for quick lookup
  const eventDateKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const e of upcomingEvents) {
      const k = `${e.date.getFullYear()}-${e.date.getMonth()}-${e.date.getDate()}`;
      keys.add(k);
    }
    return keys;
  }, [upcomingEvents]);

  // Build a 6-week calendar grid starting from the Sunday before the 1st
  const grid = useMemo(() => {
    const firstOfMonth = startOfMonth(cursor);
    const startDay = firstOfMonth.getDay(); // 0=Sun
    const start = addDays(firstOfMonth, -startDay);
    const days: Date[] = [];
    for (let i = 0; i < 42; i++) days.push(addDays(start, i));
    return days;
  }, [cursor]);

  return (
    <Card className="flex flex-col rounded-[4px]">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">
            {MONTH_NAMES[cursor.getMonth()]} {cursor.getFullYear()}
          </CardTitle>
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-[4px]"
              onClick={() => setCursor((c) => addMonths(c, -1))}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-[4px] px-2 text-[11px]"
              onClick={() => setCursor(startOfMonth(today))}
            >
              Today
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-[4px]"
              onClick={() => setCursor((c) => addMonths(c, 1))}
              aria-label="Next month"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 pt-0">
        <div>
          <div className="grid grid-cols-7 gap-0.5">
            {WEEKDAY_LABELS.map((d) => (
              <div
                key={d}
                className="py-1 text-center text-[9px] font-semibold uppercase text-muted-foreground"
              >
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {grid.map((day, i) => {
              const inMonth = day.getMonth() === cursor.getMonth();
              const isToday = isSameDay(day, today);
              const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
              const hasEvent = eventDateKeys.has(key);
              return (
                <div
                  key={i}
                  className={cn(
                    "relative flex h-7 items-center justify-center rounded-[4px] text-[11px] transition-colors",
                    inMonth ? "text-foreground" : "text-muted-foreground/40",
                    isToday
                      ? "bg-primary font-bold text-primary-foreground"
                      : "hover:bg-accent/50"
                  )}
                >
                  {day.getDate()}
                  {hasEvent && !isToday && (
                    <span
                      className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[#D83B01]"
                      aria-label="Has event"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-1 border-t border-border pt-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Upcoming
            </span>
            <Button
              variant="link"
              size="sm"
              className="h-auto p-0 text-[11px] text-primary"
              onClick={() => setModule("calendar")}
            >
              Open calendar
            </Button>
          </div>
          <ScrollArea className="max-h-44 pr-2">
            <div className="space-y-2">
              {upcomingEvents.map((e) => (
                <button
                  key={e.id}
                  onClick={() => setModule("calendar")}
                  className="flex w-full items-center gap-2 rounded-[4px] border border-border/50 p-1.5 text-left transition-colors hover:bg-accent/30"
                >
                  <div
                    className="flex h-7 w-7 shrink-0 flex-col items-center justify-center rounded-[4px] text-[9px] font-semibold text-white"
                    style={{ backgroundColor: e.color }}
                  >
                    <span className="uppercase leading-none">
                      {e.date.toLocaleDateString("en-US", { month: "short" }).slice(0, 3)}
                    </span>
                    <span className="text-[11px] font-bold leading-none">
                      {e.date.getDate()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-medium">{e.title}</div>
                    <div className="text-[9px] text-muted-foreground">{e.time}</div>
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  );
}

// =====================================================================
// TodoListWidget — 8 mock todos with checkboxes, priorities & due dates.
// =====================================================================
type Priority = "low" | "medium" | "high" | "critical";
interface Todo {
  id: string;
  title: string;
  completed: boolean;
  priority: Priority;
  due: Date;
}

const PRIORITY_COLOR: Record<Priority, string> = {
  low: "#605E5C",
  medium: "#0078D4",
  high: "#FFB900",
  critical: "#A4262C",
};

function makeInitialTodos(today: Date): Todo[] {
  return [
    {
      id: "t1",
      title: "Approve Q3 marketing budget",
      completed: false,
      priority: "high",
      due: addDays(today, 1),
    },
    {
      id: "t2",
      title: "Review pull request #482",
      completed: false,
      priority: "medium",
      due: addDays(today, 0),
    },
    {
      id: "t3",
      title: "Sync with procurement on PO-1184",
      completed: true,
      priority: "medium",
      due: addDays(today, -1),
    },
    {
      id: "t4",
      title: "Prepare board deck for Friday",
      completed: false,
      priority: "critical",
      due: addDays(today, 3),
    },
    {
      id: "t5",
      title: "Interview candidate — Senior DevOps",
      completed: false,
      priority: "high",
      due: addDays(today, 2),
    },
    {
      id: "t6",
      title: "Update security policy doc",
      completed: true,
      priority: "low",
      due: addDays(today, -2),
    },
    {
      id: "t7",
      title: "Reconcile August bank statements",
      completed: false,
      priority: "medium",
      due: addDays(today, 5),
    },
    {
      id: "t8",
      title: "Onboard new vendor — Gulf Logistics",
      completed: false,
      priority: "low",
      due: addDays(today, 7),
    },
  ];
}

function formatDue(d: Date, today: Date): string {
  const diff = Math.round(
    (d.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) /
      86_400_000
  );
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < 0) return `${Math.abs(diff)}d overdue`;
  if (diff < 7) return `In ${diff}d`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function TodoListWidget() {
  const today = useMemo(() => new Date(), []);
  const [todos, setTodos] = useState<Todo[]>(() => makeInitialTodos(today));
  const [newTask, setNewTask] = useState("");

  const toggle = (id: string) =>
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );

  const addTask = () => {
    const title = newTask.trim();
    if (!title) return;
    setTodos((prev) => [
      {
        id: `t${Date.now()}`,
        title,
        completed: false,
        priority: "medium",
        due: addDays(new Date(), 2),
      },
      ...prev,
    ]);
    setNewTask("");
    toast.success("Task added", { description: title });
  };

  const remaining = todos.filter((t) => !t.completed).length;

  return (
    <Card className="flex flex-col rounded-[4px]">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#107C10]">
              <CheckSquare className="h-4 w-4 text-white" />
            </span>
            <div>
              <CardTitle className="text-sm font-semibold">My Tasks</CardTitle>
              <p className="text-[11px] text-muted-foreground">
                {remaining} open · {todos.length - remaining} done
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="rounded-[4px] text-[10px]">
            {todos.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2 pt-0">
        <div className="flex items-center gap-2">
          <Input
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTask();
              }
            }}
            placeholder="Add a task…"
            className="h-8 rounded-[4px] text-xs"
          />
          <Button
            size="sm"
            className="h-8 shrink-0 rounded-[4px] bg-[#107C10] hover:bg-[#107C10]/90"
            onClick={addTask}
            aria-label="Add task"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>

        <ScrollArea className="flex-1 pr-2">
          <div className="space-y-1.5">
            {todos.map((t) => {
              const overdue = !t.completed && t.due.getTime() < today.getTime();
              return (
                <div
                  key={t.id}
                  className={cn(
                    "group flex items-start gap-2 rounded-[4px] border border-border/50 p-2 transition-colors hover:bg-accent/30",
                    t.completed && "opacity-60"
                  )}
                >
                  <Checkbox
                    checked={t.completed}
                    onCheckedChange={() => toggle(t.id)}
                    className="mt-0.5 h-4 w-4 rounded-[3px]"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={cn(
                        "truncate text-xs font-medium",
                        t.completed && "line-through"
                      )}
                    >
                      {t.title}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: PRIORITY_COLOR[t.priority] }}
                        title={`${t.priority} priority`}
                      />
                      <span
                        className={cn(
                          "text-[10px]",
                          overdue ? "font-semibold text-[#A4262C]" : "text-muted-foreground"
                        )}
                      >
                        {formatDue(t.due, today)}
                      </span>
                      <span className="text-[9px] uppercase tracking-wide text-muted-foreground">
                        · {t.priority}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

// =====================================================================
// QuickNotesWidget — 4 mock notes with colors, inline editor + autosave.
// =====================================================================
interface Note {
  id: string;
  title: string;
  body: string;
  color: string;
  updatedAt: number;
}

const NOTE_COLORS = [
  { id: "yellow", bg: "#FFF4CE", border: "#FFB900", accent: "#806B00" },
  { id: "green", bg: "#DFF6DD", border: "#107C10", accent: "#0B5A0B" },
  { id: "blue", bg: "#DEECF9", border: "#0078D4", accent: "#0A4A82" },
  { id: "purple", bg: "#EAE3F2", border: "#5C2D91", accent: "#3E1F66" },
];

function makeInitialNotes(): Note[] {
  return [
    {
      id: "n1",
      title: "Sprint goals",
      body: "Ship the Active Workspaces grid, ship the company profile page, and prep the Q3 review deck.",
      color: "yellow",
      updatedAt: Date.now() - 1000 * 60 * 12,
    },
    {
      id: "n2",
      title: "Customer wins this week",
      body: "BrightWave signed 180 seats. Zenith Capital renewed for 3 years. Apex Industries moved from trial → growth.",
      color: "green",
      updatedAt: Date.now() - 1000 * 60 * 60 * 3,
    },
    {
      id: "n3",
      title: "Vendor follow-ups",
      body: "Gulf Logistics — pending ISO recert. Office World — renegotiate paper contract by month end.",
      color: "blue",
      updatedAt: Date.now() - 1000 * 60 * 60 * 26,
    },
    {
      id: "n4",
      title: "Ideas for AI assistant",
      body: "Add proactive insights on the overview. Draft smart replies in collaboration. Auto-tag CRM leads by source.",
      color: "purple",
      updatedAt: Date.now() - 1000 * 60 * 60 * 48,
    },
  ];
}

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function QuickNotesWidget() {
  const [notes, setNotes] = useState<Note[]>(() => makeInitialNotes());
  const [activeId, setActiveId] = useState<string>(notes[0]?.id ?? "");
  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved">("idle");

  const activeNote = notes.find((n) => n.id === activeId) ?? notes[0];
  const activeColor =
    NOTE_COLORS.find((c) => c.id === activeNote?.color) ?? NOTE_COLORS[0];

  // Auto-save with debounce — flips to "saving" then "saved" after a pause.
  useEffect(() => {
    if (savingState !== "saving") return;
    const t = setTimeout(() => setSavingState("saved"), 700);
    return () => clearTimeout(t);
  }, [savingState, activeNote?.body, activeNote?.title]);

  const update = (patch: Partial<Note>) => {
    if (!activeNote) return;
    setNotes((prev) =>
      prev.map((n) =>
        n.id === activeNote.id ? { ...n, ...patch, updatedAt: Date.now() } : n
      )
    );
    setSavingState("saving");
  };

  const addNote = () => {
    const id = `n${Date.now()}`;
    const color = NOTE_COLORS[notes.length % NOTE_COLORS.length].id;
    setNotes((prev) => [
      {
        id,
        title: "New note",
        body: "",
        color,
        updatedAt: Date.now(),
      },
      ...prev,
    ]);
    setActiveId(id);
    setSavingState("saving");
    toast.success("Note created");
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      if (id === activeId && next.length) setActiveId(next[0].id);
      return next;
    });
    toast.success("Note deleted");
  };

  if (!activeNote) {
    return (
      <Card className="flex flex-col rounded-[4px]">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#5C2D91]">
                <NotebookPen className="h-4 w-4 text-white" />
              </span>
              <CardTitle className="text-sm font-semibold">Quick Notes</CardTitle>
            </div>
            <Button size="sm" className="rounded-[4px]" onClick={addNote}>
              <Plus className="mr-1 h-3.5 w-3.5" /> New
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center py-10 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <NotebookPen className="h-5 w-5 text-muted-foreground" />
            </span>
            <p className="mt-2 text-sm">No notes yet</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col rounded-[4px]">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#5C2D91]">
              <NotebookPen className="h-4 w-4 text-white" />
            </span>
            <div>
              <CardTitle className="text-sm font-semibold">Quick Notes</CardTitle>
              <p className="text-[11px] text-muted-foreground">
                {notes.length} notes ·{" "}
                <span
                  className={cn(
                    "font-medium",
                    savingState === "saving"
                      ? "text-[#FFB900]"
                      : savingState === "saved"
                      ? "text-[#107C10]"
                      : "text-muted-foreground"
                  )}
                >
                  {savingState === "saving"
                    ? "Saving…"
                    : savingState === "saved"
                    ? "All changes saved"
                    : "Idle"}
                </span>
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="rounded-[4px] border-primary/30 text-primary hover:bg-primary/10"
            onClick={addNote}
          >
            <Plus className="mr-1 h-3.5 w-3.5" /> New Note
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 pt-0">
        {/* Notes palette */}
        <div className="flex flex-wrap gap-1.5">
          {notes.map((n) => {
            const c = NOTE_COLORS.find((x) => x.id === n.color) ?? NOTE_COLORS[0];
            const isActive = n.id === activeNote.id;
            return (
              <button
                key={n.id}
                onClick={() => setActiveId(n.id)}
                className={cn(
                  "group relative flex h-9 w-12 items-start overflow-hidden rounded-[4px] border p-1 text-left transition-all",
                  isActive
                    ? "border-foreground shadow-sm"
                    : "border-border/60 hover:border-foreground/40"
                )}
                style={{ backgroundColor: c.bg }}
                title={n.title}
              >
                <span
                  className="absolute inset-x-0 top-0 h-0.5"
                  style={{ backgroundColor: c.border }}
                />
                <span
                  className="line-clamp-2 text-[8px] font-medium leading-tight"
                  style={{ color: c.accent }}
                >
                  {n.title || "Untitled"}
                </span>
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNote(n.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      deleteNote(n.id);
                    }
                  }}
                  className="absolute right-0.5 top-0.5 hidden h-4 w-4 items-center justify-center rounded-[3px] bg-black/10 text-foreground/70 hover:bg-black/20 group-hover:flex"
                  aria-label="Delete note"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Inline editor */}
        <div
          className="flex flex-1 flex-col gap-2 rounded-[4px] border p-3"
          style={{
            backgroundColor: activeColor.bg,
            borderColor: `${activeColor.border}55`,
          }}
        >
          <input
            value={activeNote.title}
            onChange={(e) => update({ title: e.target.value })}
            placeholder="Note title"
            className="w-full border-none bg-transparent p-0 text-sm font-semibold outline-none placeholder:text-muted-foreground/60"
            style={{ color: activeColor.accent }}
          />
          <textarea
            value={activeNote.body}
            onChange={(e) => update({ body: e.target.value })}
            placeholder="Type your note…"
            rows={5}
            className="w-full resize-none border-none bg-transparent p-0 text-xs leading-relaxed outline-none placeholder:text-muted-foreground/60"
            style={{ color: activeColor.accent }}
          />
          <div className="flex items-center justify-between border-t pt-2" style={{ borderColor: `${activeColor.border}33` }}>
            <div className="flex items-center gap-1">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => update({ color: c.id })}
                  className={cn(
                    "h-4 w-4 rounded-full border transition-transform hover:scale-110",
                    activeNote.color === c.id ? "border-foreground" : "border-transparent"
                  )}
                  style={{ backgroundColor: c.border }}
                  aria-label={`Set note color ${c.id}`}
                />
              ))}
            </div>
            <span className="text-[9px]" style={{ color: activeColor.accent }}>
              Updated {relativeTime(activeNote.updatedAt)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// =====================================================================
// AI Insights Panel (preserved from prior implementation)
// =====================================================================
const INSIGHT_ICONS: Record<string, any> = {
  AlertTriangle,
  AlertOctagon,
  Clock,
  Receipt,
  Trophy,
  Target,
  UserPlus,
  Package,
  TrendingUp,
  Calendar,
  Lightbulb,
};

function AiInsightsPanel() {
  const setModule = useAppStore((s) => s.setModule);
  const { data, isLoading } = useQuery({
    queryKey: ["ai-insights"],
    queryFn: () => api.get<any>("/api/ai/insights"),
    refetchInterval: 60000, // refresh every 60s
  });

  const insights = data?.insights || [];
  const summary = data?.summary;

  return (
    <Card className="overflow-hidden rounded-[4px] lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border bg-gradient-to-r from-primary/5 to-transparent pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-primary">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <CardTitle className="text-base font-semibold">AI Insights</CardTitle>
            <p className="text-[10px] text-muted-foreground">Smart recommendations from your data</p>
          </div>
        </div>
        {summary && summary.total > 0 && (
          <div className="flex items-center gap-1.5">
            {summary.high > 0 && (
              <Badge className="rounded-[4px] bg-[#A4262C]/10 text-[10px] text-[#A4262C]">
                {summary.high} urgent
              </Badge>
            )}
            {summary.medium > 0 && (
              <Badge className="rounded-[4px] bg-[#FFB900]/10 text-[10px] text-[#926800]">
                {summary.medium} medium
              </Badge>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent className="p-3">
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-[4px] bg-muted/40" />
            ))}
          </div>
        ) : insights.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#107C10]/10">
              <CheckSquare className="h-6 w-6 text-[#107C10]" />
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">All clear!</p>
            <p className="text-xs text-muted-foreground">No urgent items need your attention</p>
          </div>
        ) : (
          <ScrollArea className="max-h-[280px]">
            <div className="space-y-1.5 pr-2">
              {insights.map((insight: any) => {
                const Icon = INSIGHT_ICONS[insight.icon] || Lightbulb;
                return (
                  <div
                    key={insight.id}
                    className="group flex cursor-pointer items-start gap-3 rounded-[4px] border border-border/60 p-2.5 transition-all hover:border-primary/30 hover:bg-accent/30"
                    onClick={() => setModule(insight.module)}
                  >
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] transition-transform group-hover:scale-110"
                      style={{ backgroundColor: `${insight.color}15` }}
                    >
                      <Icon className="h-4 w-4" style={{ color: insight.color }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold">{insight.title}</span>
                        <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                        {insight.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

// =====================================================================
// Quick Actions Widget (preserved from prior implementation)
// =====================================================================
function QuickActionsWidget() {
  const setModule = useAppStore((s) => s.setModule);

  const actions = [
    { label: "New Invoice", icon: FileText, color: "#008575", module: "finance" as const },
    { label: "Add Task", icon: CheckSquare, color: "#5C2D91", module: "projects" as const },
    { label: "Log Expense", icon: Receipt, color: "#D83B01", module: "finance" as const },
    { label: "Schedule", icon: Calendar, color: "#0078D4", module: "calendar" as const },
    { label: "Add Employee", icon: UserPlus, color: "#107C10", module: "hr" as const },
    { label: "Send Message", icon: Mail, color: "#6264A7", module: "collaboration" as const },
  ];

  return (
    <Card className="overflow-hidden rounded-[4px]">
      <CardHeader className="border-b border-border bg-gradient-to-r from-[#5C2D91]/5 to-transparent pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#5C2D91]">
            <Zap className="h-4 w-4 text-white" />
          </div>
          <div>
            <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
            <p className="text-[10px] text-muted-foreground">Jump to common tasks</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-3">
        <div className="grid grid-cols-2 gap-2">
          {actions.map((action) => (
            <button
              key={action.label}
              onClick={() => setModule(action.module)}
              className="group flex items-center gap-2.5 rounded-[4px] border border-border/60 p-2.5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm"
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] transition-transform group-hover:scale-110"
                style={{ backgroundColor: `${action.color}15` }}
              >
                <action.icon className="h-4 w-4" style={{ color: action.color }} />
              </div>
              <span className="text-xs font-medium">{action.label}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 rounded-[4px] border border-dashed border-border bg-muted/20 p-2.5">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[#FFB900]" />
            <p className="text-[10px] text-muted-foreground">
              Press <kbd className="rounded-[4px] border border-border bg-background px-1 py-0.5 text-[9px] font-semibold">⌘K</kbd> to open the command palette
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Re-exported for callers that need to consume Building2 / MessageSquare / Phone
// icons elsewhere (kept for backward-compat with the prior module surface).
export const _LEGACY_ICON_EXPORTS = { Building2, MessageSquare, Phone, Check };
