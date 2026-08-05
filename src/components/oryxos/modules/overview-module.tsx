"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AnimatedCounter, parseDisplayValue } from "@/components/oryxos/shared/animated-counter";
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
  Lightbulb,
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
import { useAppStore } from "@/stores/app-store";

export function OverviewModule() {
  const setModule = useAppStore((s) => s.setModule);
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
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back 👋</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Here's what's happening across your workspace today.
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

// ===== AI Insights Panel =====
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

// ===== Quick Actions Widget =====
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
