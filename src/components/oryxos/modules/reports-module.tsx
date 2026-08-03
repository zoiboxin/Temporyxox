"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  BarChart3,
  TrendingUp,
  Users,
  DollarSign,
  Target,
  Package,
  CheckCircle2,
  Download,
  Calendar,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  FileBarChart,
  PieChart as PieIcon,
  Building2,
  Award,
  AlertTriangle,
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
  CartesianGrid,
  Legend,
  LineChart,
  Line,
  Area,
  AreaChart,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
} from "recharts";
import { useAppStore } from "@/stores/app-store";

const fmtMoney = (v: number) =>
  Math.abs(v) >= 1000 ? `$${(v / 1000).toFixed(1)}K` : `$${v.toFixed(0)}`;
const fmtMoneyFull = (v: number) =>
  `$${Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

const STAGE_COLORS: Record<string, string> = {
  new: "#605E5C",
  contacted: "#0078D4",
  qualified: "#5C2D91",
  proposal: "#FFB900",
  negotiation: "#D83B01",
  prospecting: "#605E5C",
  qualification: "#0078D4",
  "closed-won": "#107C10",
  "closed-lost": "#A4262C",
  active: "#107C10",
  lead: "#0078D4",
  prospect: "#FFB900",
  churned: "#A4262C",
  todo: "#605E5C",
  "in-progress": "#0078D4",
  review: "#FFB900",
  done: "#107C10",
  blocked: "#A4262C",
  pending: "#FFB900",
  confirmed: "#0078D4",
  shipped: "#5C2D91",
  delivered: "#107C10",
  cancelled: "#A4262C",
  planning: "#605E5C",
  "on-hold": "#FFB900",
  completed: "#107C10",
  archived: "#605E5C",
};

const RANGES = [
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "90d", label: "90 Days" },
  { id: "12m", label: "12 Months" },
];

export function ReportsModule() {
  const setModule = useAppStore((s) => s.setModule);
  const [range, setRange] = useState("30d");

  const { data, isLoading } = useQuery({
    queryKey: ["reports", range],
    queryFn: () => api.get<any>(`/api/reports?range=${range}`),
  });

  const k = data?.kpis;
  const revenueTrend = data?.revenueTrend || [];
  const heatmap = data?.heatmap || [];

  const summaryKpis = [
    { label: "Total Revenue", value: k ? fmtMoneyFull(k.revenue) : "—", icon: DollarSign, color: "#107C10", change: "+12.5%", up: true, module: "crm" as const },
    { label: "Net Income", value: k ? fmtMoneyFull(k.netIncome) : "—", icon: TrendingUp, color: k?.netIncome >= 0 ? "#107C10" : "#A4262C", change: "+8.3%", up: true, module: "finance" as const },
    { label: "Pipeline Value", value: k ? fmtMoneyFull(k.pipelineValue) : "—", icon: Target, color: "#0078D4", change: "+15.2%", up: true, module: "crm" as const },
    { label: "Win Rate", value: k ? `${k.winRate}%` : "—", icon: Award, color: "#5C2D91", change: "+4%", up: true, module: "crm" as const },
    { label: "Employees", value: k ? `${k.totalEmployees}` : "—", icon: Users, color: "#107C10", change: "+3", up: true, module: "hr" as const },
    { label: "Attendance Rate", value: k ? `${k.attendanceRate}%` : "—", icon: CheckCircle2, color: "#008575", change: "+2%", up: true, module: "hr" as const },
    { label: "Inventory Value", value: k ? fmtMoneyFull(k.inventoryValue) : "—", icon: Package, color: "#D83B01", change: "+5.1%", up: true, module: "erp" as const },
    { label: "Project Completion", value: k ? `${k.completionRate}%` : "—", icon: Activity, color: "#5C2D91", change: "+7%", up: true, module: "projects" as const },
  ];

  const handleExport = () => {
    if (!data) return;
    const csv = [
      ["OryxOS Analytics Report"],
      [`Generated: ${new Date().toISOString()}`],
      [`Range: ${range}`],
      [],
      ["Key Metrics"],
      ["Metric", "Value"],
      ...Object.entries(k || {}).map(([key, val]) => [key, String(val)]),
      [],
      ["Revenue Trend"],
      ["Month", "Revenue", "Expense", "Profit"],
      ...revenueTrend.map((m: any) => [m.label, m.revenue, m.expense, m.profit]),
    ]
      .map((row) => row.join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `oryxos-report-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report exported as CSV");
  };

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#008575]">
              <BarChart3 className="h-4 w-4 text-white" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Cross-module insights and exportable dashboards
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-[4px] border border-border p-0.5">
            {RANGES.map((r) => (
              <button
                key={r.id}
                onClick={() => setRange(r.id)}
                className={`rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors ${
                  range === r.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={handleExport}>
            <Download className="mr-1.5 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {summaryKpis.map((kpi) => (
          <Card
            key={kpi.label}
            className="cursor-pointer rounded-[4px] transition-all hover:shadow-md"
            onClick={() => setModule(kpi.module)}
          >
            <CardContent className="p-3">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-[4px]"
                style={{ backgroundColor: `${kpi.color}15` }}
              >
                <kpi.icon className="h-4 w-4" style={{ color: kpi.color }} />
              </div>
              <div className="mt-2 text-lg font-bold tracking-tight">
                {isLoading ? (
                  <div className="h-5 w-12 animate-pulse rounded-[4px] bg-muted" />
                ) : (
                  kpi.value
                )}
              </div>
              <div className="text-[10px] font-medium text-muted-foreground">
                {kpi.label}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Revenue + Profit trend */}
      <Card className="mt-4 rounded-[4px]">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base font-semibold">
            Revenue, Expense & Profit Trend
          </CardTitle>
          <Badge variant="secondary" className="rounded-[4px]">
            {RANGES.find((r) => r.id === range)?.label}
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrend} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#107C10" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#107C10" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A4262C" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#A4262C" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0078D4" stopOpacity={0.2} />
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
                  contentStyle={{ borderRadius: "4px", border: "1px solid #EDEBE9", fontSize: "12px" }}
                  formatter={(v: any) => fmtMoneyFull(v)}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#107C10" strokeWidth={2} fill="url(#revGrad)" />
                <Area type="monotone" dataKey="expense" name="Expense" stroke="#A4262C" strokeWidth={2} fill="url(#expGrad)" />
                <Area type="monotone" dataKey="profit" name="Profit" stroke="#0078D4" strokeWidth={2} fill="url(#profitGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for module breakdowns */}
      <Tabs defaultValue="crm" className="mt-4">
        <TabsList className="rounded-[4px]">
          <TabsTrigger value="crm" className="rounded-[4px]">CRM</TabsTrigger>
          <TabsTrigger value="hr" className="rounded-[4px]">HR</TabsTrigger>
          <TabsTrigger value="erp" className="rounded-[4px]">ERP</TabsTrigger>
          <TabsTrigger value="projects" className="rounded-[4px]">Projects</TabsTrigger>
          <TabsTrigger value="finance" className="rounded-[4px]">Finance</TabsTrigger>
        </TabsList>

        {/* CRM Tab */}
        <TabsContent value="crm" className="mt-3">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Sales Pipeline (Deals by Stage)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.crm?.dealsByStage || []} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                      <XAxis dataKey="stage" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} angle={-20} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
                      <Tooltip contentStyle={{ borderRadius: "4px", border: "1px solid #EDEBE9", fontSize: "12px" }} formatter={(v: any) => fmtMoneyFull(v)} />
                      <Bar dataKey="value" name="Value" radius={[4, 4, 0, 0]}>
                        {(data?.crm?.dealsByStage || []).map((d: any, i: number) => (
                          <Cell key={i} fill={STAGE_COLORS[d.stage] || "#0078D4"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Leads Funnel</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.crm?.leadsByStage || []} layout="vertical" margin={{ left: 20, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="stage" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} width={70} />
                      <Tooltip contentStyle={{ borderRadius: "4px", border: "1px solid #EDEBE9", fontSize: "12px" }} />
                      <Bar dataKey="count" name="Leads" radius={[0, 4, 4, 0]}>
                        {(data?.crm?.leadsByStage || []).map((d: any, i: number) => (
                          <Cell key={i} fill={STAGE_COLORS[d.stage] || "#0078D4"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Customers by Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div className="h-40 w-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={data?.crm?.customersByStatus || []} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={2}>
                          {(data?.crm?.customersByStatus || []).map((c: any, i: number) => (
                            <Cell key={i} fill={STAGE_COLORS[c.status] || "#605E5C"} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: "4px", border: "1px solid #EDEBE9", fontSize: "12px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-2">
                    {(data?.crm?.customersByStatus || []).map((c: any) => (
                      <div key={c.status} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: STAGE_COLORS[c.status] || "#605E5C" }} />
                          <span className="capitalize text-muted-foreground">{c.status}</span>
                        </div>
                        <span className="font-semibold">{c.count}</span>
                      </div>
                    ))}
                    <div className="mt-3 rounded-[4px] bg-[#107C10]/10 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#107C10]">Win Rate</span>
                        <span className="text-lg font-bold text-[#107C10]">{data?.crm?.winRate || 0}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Revenue vs Pipeline</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-muted-foreground">Closed Revenue</span>
                      <span className="font-semibold text-[#107C10]">{fmtMoneyFull(data?.crm?.revenue || 0)}</span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-[4px] bg-muted">
                      <div className="h-full rounded-[4px] bg-[#107C10]" style={{ width: "60%" }} />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-muted-foreground">Open Pipeline</span>
                      <span className="font-semibold text-[#0078D4]">{fmtMoneyFull(data?.crm?.pipelineValue || 0)}</span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-[4px] bg-muted">
                      <div className="h-full rounded-[4px] bg-[#0078D4]" style={{ width: "85%" }} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="rounded-[4px] border border-border p-3">
                      <Award className="h-5 w-5 text-[#5C2D91]" />
                      <div className="mt-1 text-lg font-bold">{data?.crm?.winRate || 0}%</div>
                      <div className="text-[10px] text-muted-foreground">Win Rate</div>
                    </div>
                    <div className="rounded-[4px] border border-border p-3">
                      <Target className="h-5 w-5 text-[#0078D4]" />
                      <div className="mt-1 text-lg font-bold">{(data?.crm?.dealsByStage || []).reduce((s: number, d: any) => s + d.count, 0)}</div>
                      <div className="text-[10px] text-muted-foreground">Total Deals</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* HR Tab */}
        <TabsContent value="hr" className="mt-3">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="rounded-[4px] lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Department Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.hr?.deptDist || []} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} angle={-15} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: "4px", border: "1px solid #EDEBE9", fontSize: "12px" }} />
                      <Bar dataKey="count" name="Employees" radius={[4, 4, 0, 0]}>
                        {(data?.hr?.deptDist || []).map((d: any, i: number) => (
                          <Cell key={i} fill={d.color || "#0078D4"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Employee Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart innerRadius="40%" outerRadius="100%" data={[
                      { name: "Active", value: data?.hr?.empStatus?.active || 0, fill: "#107C10" },
                    ]} startAngle={90} endAngle={90 - ((data?.hr?.attendanceRate || 0) / 100) * 360}>
                      <PolarAngleAxis type="number" domain={[0, (data?.hr?.empStatus?.active || 1)]} tick={false} />
                      <RadialBar background dataKey="value" cornerRadius={4} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                </div>
                <div className="-mt-24 text-center">
                  <div className="text-2xl font-bold text-[#107C10]">{data?.hr?.attendanceRate || 0}%</div>
                  <div className="text-[10px] text-muted-foreground">Attendance Rate</div>
                </div>
                <div className="mt-16 space-y-2">
                  {Object.entries(data?.hr?.empStatus || {}).map(([status, count]: [string, any]) => (
                    <div key={status} className="flex items-center justify-between rounded-[4px] border border-border p-2">
                      <span className="flex items-center gap-2 text-xs capitalize">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: status === "active" ? "#107C10" : status === "on-leave" ? "#FFB900" : "#A4262C" }} />
                        {status}
                      </span>
                      <span className="text-sm font-semibold">{count}</span>
                    </div>
                  ))}
                  {data?.hr?.pendingLeaves > 0 && (
                    <div className="flex items-center gap-2 rounded-[4px] bg-[#FFB900]/10 p-2 text-xs text-[#926800]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {data.hr.pendingLeaves} pending leave request{(data.hr.pendingLeaves > 1 ? "s" : "")}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ERP Tab */}
        <TabsContent value="erp" className="mt-3">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Orders by Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.erp?.ordersByStatus || []} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                      <XAxis dataKey="status" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} angle={-15} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: "4px", border: "1px solid #EDEBE9", fontSize: "12px" }} />
                      <Bar dataKey="count" name="Orders" radius={[4, 4, 0, 0]}>
                        {(data?.erp?.ordersByStatus || []).map((o: any, i: number) => (
                          <Cell key={i} fill={STAGE_COLORS[o.status] || "#0078D4"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Inventory Alerts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-3 grid grid-cols-2 gap-3">
                  <div className="rounded-[4px] border border-border p-3">
                    <Package className="h-5 w-5 text-[#D83B01]" />
                    <div className="mt-1 text-lg font-bold">{fmtMoneyFull(data?.erp?.inventoryValue || 0)}</div>
                    <div className="text-[10px] text-muted-foreground">Inventory Value</div>
                  </div>
                  <div className="rounded-[4px] border border-border p-3">
                    <AlertTriangle className="h-5 w-5 text-[#FFB900]" />
                    <div className="mt-1 text-lg font-bold">{(data?.erp?.lowStock || []).length}</div>
                    <div className="text-[10px] text-muted-foreground">Low Stock Items</div>
                  </div>
                </div>
                <div className="max-h-40 overflow-y-auto scrollbar-thin">
                  {(data?.erp?.lowStock || []).length === 0 ? (
                    <div className="py-4 text-center text-xs text-muted-foreground">
                      All products are well-stocked ✓
                    </div>
                  ) : (
                    (data?.erp?.lowStock || []).map((p: any) => (
                      <div key={p.id} className="flex items-center justify-between border-b border-border/50 py-1.5 last:border-0">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium">{p.name}</div>
                          <div className="text-[10px] text-muted-foreground">{p.sku}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-[#D83B01]">{p.stockQty}</div>
                          <div className="text-[10px] text-muted-foreground">/ {p.reorderLevel}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Projects Tab */}
        <TabsContent value="projects" className="mt-3">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Tasks by Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.projects?.tasksByStatus || []} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                      <XAxis dataKey="status" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} angle={-15} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: "4px", border: "1px solid #EDEBE9", fontSize: "12px" }} />
                      <Bar dataKey="count" name="Tasks" radius={[4, 4, 0, 0]}>
                        {(data?.projects?.tasksByStatus || []).map((t: any, i: number) => (
                          <Cell key={i} fill={STAGE_COLORS[t.status] || "#0078D4"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Projects by Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data?.projects?.projectsByStatus || []}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        label={(e: any) => `${e.status}: ${e.count}`}
                        labelLine={false}
                      >
                        {(data?.projects?.projectsByStatus || []).map((p: any, i: number) => (
                          <Cell key={i} fill={STAGE_COLORS[p.status] || "#605E5C"} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: "4px", border: "1px solid #EDEBE9", fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 rounded-[4px] bg-[#5C2D91]/10 p-3 text-center">
                  <span className="text-xs font-medium text-[#5C2D91]">Overall Completion Rate</span>
                  <div className="text-2xl font-bold text-[#5C2D91]">{data?.projects?.completionRate || 0}%</div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Finance Tab */}
        <TabsContent value="finance" className="mt-3">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Expense by Category</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={Object.entries(data?.finance?.expenseByCategory || {}).map(([name, value]) => ({
                          name,
                          value: value as number,
                        }))}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={65}
                        paddingAngle={2}
                      >
                        {Object.entries(data?.finance?.expenseByCategory || {}).map(([name], i) => {
                          const colors: Record<string, string> = {
                            software: "#0078D4",
                            marketing: "#D83B01",
                            travel: "#5C2D91",
                            office: "#107C10",
                            utilities: "#008575",
                            payroll: "#FFB900",
                            other: "#605E5C",
                          };
                          return <Cell key={i} fill={colors[name] || "#605E5C"} />;
                        })}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: "4px", border: "1px solid #EDEBE9", fontSize: "12px" }} formatter={(v: any) => fmtMoneyFull(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 space-y-1">
                  {Object.entries(data?.finance?.expenseByCategory || {})
                    .sort((a, b) => (b[1] as number) - (a[1] as number))
                    .slice(0, 5)
                    .map(([name, value]) => (
                      <div key={name} className="flex justify-between text-xs">
                        <span className="capitalize text-muted-foreground">{name}</span>
                        <span className="font-semibold">{fmtMoneyFull(value as number)}</span>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Financial Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { label: "Total Income", value: data?.finance?.totalIncome || 0, color: "#107C10", icon: ArrowUpRight },
                    { label: "Total Expenses", value: data?.finance?.totalExpense || 0, color: "#A4262C", icon: ArrowDownRight },
                    { label: "Net Income", value: data?.finance?.netIncome || 0, color: (data?.finance?.netIncome || 0) >= 0 ? "#107C10" : "#A4262C", icon: DollarSign },
                    { label: "Outstanding A/R", value: data?.finance?.outstandingInvoices || 0, color: "#FFB900", icon: FileBarChart },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between rounded-[4px] border border-border p-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${item.color}15` }}>
                          <item.icon className="h-4 w-4" style={{ color: item.color }} />
                        </div>
                        <span className="text-sm font-medium text-muted-foreground">{item.label}</span>
                      </div>
                      <span className="text-base font-bold" style={{ color: item.color }}>
                        {fmtMoneyFull(item.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Activity Heatmap */}
      <Card className="mt-4 rounded-[4px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Activity Heatmap (Last 14 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {heatmap.map((d: any) => {
              const intensity = Math.min(d.count / 8, 1);
              const bg = intensity === 0
                ? "#F3F2F1"
                : intensity < 0.25
                ? "#DEECF9"
                : intensity < 0.5
                ? "#9CC8E5"
                : intensity < 0.75
                ? "#4F95D4"
                : "#0078D4";
              return (
                <div
                  key={d.date}
                  className="group relative h-9 w-9 rounded-[4px] transition-transform hover:scale-110"
                  style={{ backgroundColor: bg }}
                  title={`${d.date}: ${d.count} activities`}
                >
                  <div className="absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-[4px] border border-border bg-popover px-2 py-1 text-[10px] shadow-md group-hover:block">
                    {d.count} on {new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-end gap-2 text-[10px] text-muted-foreground">
            <span>Less</span>
            {["#F3F2F1", "#DEECF9", "#9CC8E5", "#4F95D4", "#0078D4"].map((c) => (
              <div key={c} className="h-3 w-3 rounded-[2px]" style={{ backgroundColor: c }} />
            ))}
            <span>More</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
