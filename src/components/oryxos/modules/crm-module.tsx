"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  Contact,
  UserPlus,
  TrendingUp,
  DollarSign,
  KanbanSquare,
  Phone,
  Mail,
  Building2,
  Search,
  MoreHorizontal,
  Plus,
  Phone as PhoneIcon,
  Mail as MailIcon,
  Calendar as CalendarIcon,
  StickyNote,
  CheckSquare,
  Filter,
  Download,
  Target,
  Award,
  ArrowUpRight,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  Circle,
  ChevronDown,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const CRM_ACCENT = "#0078D4";

const CUSTOMER_STATUS: Record<string, { bg: string; text: string; label: string }> = {
  lead: { bg: "#FFF4CE", text: "#806700", label: "Lead" },
  active: { bg: "#DFF6DD", text: "#107C10", label: "Active" },
  prospect: { bg: "#DEECF9", text: "#0078D4", label: "Prospect" },
  churned: { bg: "#FDE7E9", text: "#A4262C", label: "Churned" },
};

const LEAD_STAGES = [
  { id: "new", label: "New", color: "#605E5C" },
  { id: "contacted", label: "Contacted", color: "#0078D4" },
  { id: "qualified", label: "Qualified", color: "#5C2D91" },
  { id: "proposal", label: "Proposal", color: "#FFB900" },
  { id: "negotiation", label: "Negotiation", color: "#107C10" },
];

const DEAL_STAGES = [
  { id: "prospecting", label: "Prospecting", color: "#605E5C", probability: 20 },
  { id: "qualification", label: "Qualification", color: "#0078D4", probability: 40 },
  { id: "proposal", label: "Proposal", color: "#5C2D91", probability: 60 },
  { id: "negotiation", label: "Negotiation", color: "#FFB900", probability: 80 },
  { id: "closed-won", label: "Closed Won", color: "#107C10", probability: 100 },
  { id: "closed-lost", label: "Closed Lost", color: "#A4262C", probability: 0 },
];

const ACTIVITY_TYPE: Record<string, { icon: any; color: string; bg: string }> = {
  call: { icon: PhoneIcon, color: "#0078D4", bg: "#DEECF9" },
  email: { icon: MailIcon, color: "#107C10", bg: "#DFF6DD" },
  meeting: { icon: CalendarIcon, color: "#5C2D91", bg: "#EAE3F2" },
  note: { icon: StickyNote, color: "#D83B01", bg: "#FDE7E9" },
  task: { icon: CheckSquare, color: "#FFB900", bg: "#FFF4CE" },
};

const ACTIVITY_STATUS: Record<string, { bg: string; text: string; label: string }> = {
  planned: { bg: "#DEECF9", text: "#0078D4", label: "Planned" },
  completed: { bg: "#DFF6DD", text: "#107C10", label: "Completed" },
  cancelled: { bg: "#FDE7E9", text: "#A4262C", label: "Cancelled" },
};

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatMoney(n: number) {
  if (!n) return "$0";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function formatDate(d?: string | Date | null) {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatRelative(d?: string | Date | null) {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "—";
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(d);
}

// ============ Main Module ============
export function CrmModule() {
  const [tab, setTab] = useState("dashboard");

  const { data: custData } = useQuery({
    queryKey: ["crm-customers"],
    queryFn: () => api.get<{ items: any[]; totalValue: number }>("/api/crm/customers"),
  });
  const { data: leadData } = useQuery({
    queryKey: ["crm-leads"],
    queryFn: () => api.get<{ items: any[] }>("/api/crm/leads"),
  });
  const { data: dealData } = useQuery({
    queryKey: ["crm-deals"],
    queryFn: () =>
      api.get<{ items: any[]; groups: Record<string, any[]> }>(
        "/api/crm/deals?grouped=true"
      ),
  });
  const { data: actData } = useQuery({
    queryKey: ["crm-activities"],
    queryFn: () => api.get<{ items: any[] }>("/api/crm/activities"),
  });

  const customers = custData?.items || [];
  const leads = leadData?.items || [];
  const dealGroups = dealData?.groups || {};
  const allDeals = dealData?.items || [];
  const activities = actData?.items || [];

  const totalCustomers = customers.length;
  const activeLeads = leads.filter((l) =>
    ["new", "contacted", "qualified", "proposal", "negotiation"].includes(l.stage)
  ).length;
  const openDeals = allDeals.filter((d) =>
    ["prospecting", "qualification", "proposal", "negotiation"].includes(d.stage)
  ).length;
  const pipelineValue = allDeals.reduce(
    (s, d) => s + (Number(d.value) || 0), 0
  );
  const wonValue = (dealGroups["closed-won"] || []).reduce(
    (s, d) => s + (Number(d.value) || 0), 0
  );

  const stats = [
    {
      label: "Total Customers",
      value: totalCustomers,
      icon: Contact,
      color: CRM_ACCENT,
      change: "+4 this month",
    },
    {
      label: "Active Leads",
      value: activeLeads,
      icon: Target,
      color: "#5C2D91",
      change: "+8 this week",
    },
    {
      label: "Open Deals",
      value: openDeals,
      icon: KanbanSquare,
      color: "#107C10",
      change: "needs follow-up",
    },
    {
      label: "Pipeline Value",
      value: formatMoney(pipelineValue),
      icon: DollarSign,
      color: "#D83B01",
      change: "weighted forecast",
    },
  ];

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-[4px]"
            style={{ backgroundColor: `${CRM_ACCENT}15` }}
          >
            <Contact className="h-5 w-5" style={{ color: CRM_ACCENT }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">CRM</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {totalCustomers} customers · {activeLeads} active leads · {openDeals} open
              deals · {formatMoney(pipelineValue)} pipeline
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="rounded-[4px]">
            <Download className="mr-1.5 h-4 w-4" />
            Export
          </Button>
          <Button size="sm" className="rounded-[4px] bg-primary">
            <UserPlus className="mr-1.5 h-4 w-4" />
            Add Customer
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="rounded-[4px]">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${s.color}15` }}
                >
                  <s.icon className="h-4 w-4" style={{ color: s.color }} />
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight">{s.value}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">{s.label}</div>
              <div className="mt-1.5 text-[10px] font-medium" style={{ color: s.color }}>
                {s.change}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="mt-6">
        <div className="overflow-x-auto scrollbar-thin">
          <TabsList className="w-fit rounded-[4px]">
            <TabsTrigger value="dashboard" className="rounded-[4px]">
              <TrendingUp className="mr-1.5 h-3.5 w-3.5" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="customers" className="rounded-[4px]">
              <Contact className="mr-1.5 h-3.5 w-3.5" />
              Customers
            </TabsTrigger>
            <TabsTrigger value="leads" className="rounded-[4px]">
              <Target className="mr-1.5 h-3.5 w-3.5" />
              Leads
            </TabsTrigger>
            <TabsTrigger value="deals" className="rounded-[4px]">
              <KanbanSquare className="mr-1.5 h-3.5 w-3.5" />
              Deals
            </TabsTrigger>
            <TabsTrigger value="activities" className="rounded-[4px]">
              <CheckSquare className="mr-1.5 h-3.5 w-3.5" />
              Activities
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="dashboard" className="mt-4">
          <DashboardTab
            dealGroups={dealGroups}
            allDeals={allDeals}
            customers={customers}
            activities={activities}
            totalValue={pipelineValue}
            wonValue={wonValue}
          />
        </TabsContent>
        <TabsContent value="customers" className="mt-4">
          <CustomersTab customers={customers} />
        </TabsContent>
        <TabsContent value="leads" className="mt-4">
          <LeadsTab leads={leads} />
        </TabsContent>
        <TabsContent value="deals" className="mt-4">
          <DealsTab dealGroups={dealGroups} />
        </TabsContent>
        <TabsContent value="activities" className="mt-4">
          <ActivitiesTab activities={activities} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============ Dashboard Tab ============
function DashboardTab({
  dealGroups,
  allDeals,
  customers,
  activities,
  totalValue,
  wonValue,
}: {
  dealGroups: Record<string, any[]>;
  allDeals: any[];
  customers: any[];
  activities: any[];
  totalValue: number;
  wonValue: number;
}) {
  // Pipeline funnel data
  const funnelData = DEAL_STAGES.map((s) => ({
    stage: s.label,
    value: (dealGroups[s.id] || []).reduce((sum, d) => sum + d.value, 0),
    count: (dealGroups[s.id] || []).length,
    color: s.color,
  })).filter((d) => d.value > 0 || d.count > 0);

  // Revenue by source (from customers)
  const sourceMap: Record<string, number> = {};
  customers.forEach((c) => {
    const src = c.source || "direct";
    sourceMap[src] = (sourceMap[src] || 0) + (c.value || 0);
  });
  const sourceData = Object.entries(sourceMap).map(([name, value], i) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
    color: ["#0078D4", "#107C10", "#D83B01", "#5C2D91", "#FFB900", "#6264A7"][i % 6],
  }));

  // Top customers
  const topCustomers = [...customers]
    .sort((a, b) => (b.value || 0) - (a.value || 0))
    .slice(0, 5);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Pipeline funnel */}
      <Card className="rounded-[4px] lg:col-span-2">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold">Sales Pipeline</CardTitle>
            <Badge variant="secondary" className="rounded-[4px] text-[10px]">
              {allDeals.length} deals · {formatMoney(totalValue)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                <XAxis
                  dataKey="stage"
                  tick={{ fontSize: 10, fill: "#605E5C" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#605E5C" }}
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
                  formatter={(v: any, _n: any, p: any) => [
                    `${formatMoney(v)} (${p.payload.count} deals)`,
                    "Value",
                  ]}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {funnelData.map((d, i) => (
                    <Cell key={i} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Revenue by source */}
      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Revenue by Source</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {sourceData.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-muted-foreground">
              No revenue data yet
            </div>
          ) : (
            <>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sourceData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={64}
                      paddingAngle={2}
                    >
                      {sourceData.map((d, i) => (
                        <Cell key={i} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: "4px",
                        border: "1px solid #EDEBE9",
                        fontSize: "12px",
                      }}
                      formatter={(v: any) => [formatMoney(v), "Revenue"]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-1.5">
                {sourceData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-[2px]"
                        style={{ backgroundColor: d.color }}
                      />
                      <span className="capitalize text-muted-foreground">{d.name}</span>
                    </div>
                    <span className="font-semibold">{formatMoney(d.value)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Top customers */}
      <Card className="rounded-[4px] lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Top Customers</CardTitle>
          <Award className="h-4 w-4 text-[#FFB900]" />
        </CardHeader>
        <CardContent className="p-0">
          {topCustomers.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No customers yet
            </div>
          ) : (
            <div className="divide-y divide-border">
              {topCustomers.map((c, i) => {
                const st = CUSTOMER_STATUS[c.status] || CUSTOMER_STATUS.lead;
                return (
                  <div
                    key={c.id}
                    className="flex items-center gap-3 p-3 hover:bg-muted/40"
                  >
                    <div
                      className="flex h-7 w-7 items-center justify-center rounded-[4px] text-xs font-bold text-white"
                      style={{
                        backgroundColor:
                          i === 0 ? "#FFB900" : i === 1 ? "#605E5C" : i === 2 ? "#D83B01" : "#0078D4",
                      }}
                    >
                      {i + 1}
                    </div>
                    <Avatar className="h-8 w-8 rounded-[4px]">
                      <AvatarFallback
                        className="rounded-[4px] text-[11px] font-semibold"
                        style={{ backgroundColor: `${CRM_ACCENT}20`, color: CRM_ACCENT }}
                      >
                        {initialsOf(c.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{c.name}</div>
                      <div className="truncate text-[11px] text-muted-foreground">
                        {c.company || c.email || "—"}
                      </div>
                    </div>
                    <Badge
                      className="rounded-[4px] text-[10px]"
                      style={{ backgroundColor: st.bg, color: st.text }}
                    >
                      {st.label}
                    </Badge>
                    <div className="text-right">
                      <div className="text-sm font-bold">{formatMoney(c.value || 0)}</div>
                      <div className="text-[10px] text-muted-foreground">lifetime</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Win/loss summary */}
      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Win/Loss Summary</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="space-y-3">
            <div className="rounded-[4px] border border-border p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#DFF6DD]">
                    <CheckCircle2 className="h-4 w-4 text-[#107C10]" />
                  </div>
                  <span className="text-xs font-medium">Won</span>
                </div>
                <span className="text-sm font-bold text-[#107C10]">
                  {formatMoney(wonValue)}
                </span>
              </div>
              <div className="mt-2 text-[10px] text-muted-foreground">
                {(dealGroups["closed-won"] || []).length} deals closed-won
              </div>
            </div>
            <div className="rounded-[4px] border border-border p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#FDE7E9]">
                    <XCircle className="h-4 w-4 text-[#A4262C]" />
                  </div>
                  <span className="text-xs font-medium">Lost</span>
                </div>
                <span className="text-sm font-bold text-[#A4262C]">
                  {formatMoney(
                    (dealGroups["closed-lost"] || []).reduce((s, d) => s + d.value, 0)
                  )}
                </span>
              </div>
              <div className="mt-2 text-[10px] text-muted-foreground">
                {(dealGroups["closed-lost"] || []).length} deals closed-lost
              </div>
            </div>
            <div className="rounded-[4px] border border-border p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#DEECF9]">
                    <Clock className="h-4 w-4 text-[#0078D4]" />
                  </div>
                  <span className="text-xs font-medium">Open</span>
                </div>
                <span className="text-sm font-bold text-[#0078D4]">
                  {formatMoney(
                    allDeals
                      .filter((d) =>
                        ["prospecting", "qualification", "proposal", "negotiation"].includes(
                          d.stage
                        )
                      )
                      .reduce((s, d) => s + d.value, 0)
                  )}
                </span>
              </div>
              <div className="mt-2 text-[10px] text-muted-foreground">
                {
                  allDeals.filter((d) =>
                    ["prospecting", "qualification", "proposal", "negotiation"].includes(
                      d.stage
                    )
                  ).length
                }{" "}
                deals in progress
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============ Customers Tab ============
function CustomersTab({ customers }: { customers: any[] }) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);

  const filtered = customers.filter((c) => {
    if (search) {
      const q = search.toLowerCase();
      const matches =
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.company?.toLowerCase().includes(q);
      if (!matches) return false;
    }
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    return true;
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/crm/customers/${id}`),
    onSuccess: () => {
      toast.success("Customer deleted");
      qc.invalidateQueries({ queryKey: ["crm-customers"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to delete"),
  });

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">Customers</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {filtered.length} of {customers.length} shown
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers…"
              className="h-8 w-full rounded-[4px] pl-8 text-xs sm:w-56"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger size="sm" className="h-8 w-[130px] rounded-[4px] text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="lead">Lead</SelectItem>
              <SelectItem value="prospect">Prospect</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="churned">Churned</SelectItem>
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="rounded-[4px] bg-primary"
            onClick={() => setAddOpen(true)}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Contact}
            title="No customers found"
            description="Try adjusting your search or add a new customer."
          />
        ) : (
          <div className="max-h-[600px] overflow-y-auto scrollbar-thin">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="pl-4 text-xs">Customer</TableHead>
                  <TableHead className="text-xs">Company</TableHead>
                  <TableHead className="text-xs">Contact</TableHead>
                  <TableHead className="text-xs">Source</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-right text-xs">Value</TableHead>
                  <TableHead className="pr-4 text-right text-xs">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => {
                  const st = CUSTOMER_STATUS[c.status] || CUSTOMER_STATUS.lead;
                  return (
                    <TableRow key={c.id} className="border-border">
                      <TableCell className="pl-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-8 w-8 rounded-[4px]">
                            <AvatarImage src={c.avatarUrl || undefined} />
                            <AvatarFallback
                              className="rounded-[4px] text-[11px] font-semibold"
                              style={{ backgroundColor: `${CRM_ACCENT}20`, color: CRM_ACCENT }}
                            >
                              {initialsOf(c.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-medium leading-tight">{c.name}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {c.position || "—"}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="h-3 w-3 text-muted-foreground" />
                          {c.company || "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-0.5 text-[11px] text-muted-foreground">
                          {c.email && (
                            <span className="flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {c.email}
                            </span>
                          )}
                          {c.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {c.phone}
                            </span>
                          )}
                          {!c.email && !c.phone && "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        {c.source ? (
                          <Badge variant="secondary" className="rounded-[4px] text-[10px] capitalize">
                            {c.source}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className="rounded-[4px] text-[10px] font-medium"
                          style={{ backgroundColor: st.bg, color: st.text }}
                        >
                          {st.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-sm font-bold">
                        {formatMoney(c.value || 0)}
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 rounded-[4px]"
                            >
                              <MoreHorizontal className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="rounded-[4px]">
                            <DropdownMenuItem
                              className="rounded-[4px]"
                              onClick={() => toast.info("View details (demo)")}
                            >
                              View profile
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="rounded-[4px]"
                              onClick={() => toast.info("Add deal (demo)")}
                            >
                              Create deal
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="rounded-[4px]"
                              onClick={() => toast.info("Log activity (demo)")}
                            >
                              Log activity
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="rounded-[4px] text-destructive focus:text-destructive"
                              onClick={() => deleteMutation.mutate(c.id)}
                            >
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <AddCustomerDialog open={addOpen} onOpenChange={setAddOpen} />
    </Card>
  );
}

function AddCustomerDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    position: "",
    address: "",
    status: "lead",
    value: "",
    source: "direct",
  });

  const mutation = useMutation({
    mutationFn: (data: any) => api.post("/api/crm/customers", data),
    onSuccess: () => {
      toast.success("Customer added");
      qc.invalidateQueries({ queryKey: ["crm-customers"] });
      onOpenChange(false);
      setForm({
        name: "",
        email: "",
        phone: "",
        company: "",
        position: "",
        address: "",
        status: "lead",
        value: "",
        source: "direct",
      });
    },
    onError: (e: any) => toast.error(e.message || "Failed to add customer"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto scrollbar-thin rounded-[4px] p-0">
        <DialogHeader className="border-b border-border p-4">
          <DialogTitle>Add new customer</DialogTitle>
          <DialogDescription>
            Create a new customer record in your CRM.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(form);
          }}
          className="space-y-3 p-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Full name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rounded-[4px]"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Company</Label>
              <Input
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Email</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Position</Label>
              <Input
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="lead">Lead</SelectItem>
                  <SelectItem value="prospect">Prospect</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="churned">Churned</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Source</Label>
              <Select
                value={form.source}
                onValueChange={(v) => setForm({ ...form, source: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="direct">Direct</SelectItem>
                  <SelectItem value="website">Website</SelectItem>
                  <SelectItem value="referral">Referral</SelectItem>
                  <SelectItem value="ads">Ads</SelectItem>
                  <SelectItem value="event">Event</SelectItem>
                  <SelectItem value="cold-outreach">Cold outreach</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Value (USD)</Label>
              <Input
                type="number"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                placeholder="0"
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Address</Label>
            <Textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="min-h-[60px] rounded-[4px]"
            />
          </div>
          <DialogFooter className="border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending} className="rounded-[4px] bg-primary">
              {mutation.isPending ? "Adding…" : "Add customer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============ Leads Tab — Kanban Board ============
function LeadsTab({ leads }: { leads: any[] }) {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);

  const grouped: Record<string, any[]> = {};
  LEAD_STAGES.forEach((s) => (grouped[s.id] = []));
  leads.forEach((l) => {
    if (grouped[l.stage]) grouped[l.stage].push(l);
    else grouped[l.stage] = [l];
  });

  const moveMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: string }) =>
      api.patch("/api/crm/leads", { id, stage }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["crm-leads"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to update lead"),
  });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Leads Pipeline</h3>
          <p className="text-xs text-muted-foreground">
            {leads.length} leads · drag-and-drop or use the menu to move between stages
          </p>
        </div>
        <Button size="sm" className="rounded-[4px] bg-primary" onClick={() => setAddOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          New lead
        </Button>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-thin">
        {LEAD_STAGES.map((stage) => {
          const items = grouped[stage.id] || [];
          const totalValue = items.reduce((s, l) => s + (l.value || 0), 0);
          return (
            <div
              key={stage.id}
              className="flex w-72 shrink-0 flex-col rounded-[4px] border border-border bg-card"
            >
              <div className="flex items-center justify-between border-b border-border p-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{ backgroundColor: stage.color }}
                  />
                  <span className="text-xs font-semibold">{stage.label}</span>
                  <Badge
                    variant="secondary"
                    className="rounded-[4px] px-1.5 py-0 text-[9px]"
                  >
                    {items.length}
                  </Badge>
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {formatMoney(totalValue)}
                </span>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-2 scrollbar-thin" style={{ maxHeight: "60vh" }}>
                {items.length === 0 ? (
                  <div className="flex h-20 items-center justify-center rounded-[4px] border border-dashed border-border text-[10px] text-muted-foreground">
                    Drop leads here
                  </div>
                ) : (
                  items.map((l) => (
                    <div
                      key={l.id}
                      className="cursor-pointer rounded-[4px] border border-border bg-background p-2.5 transition-all hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold">{l.name}</div>
                          {l.company && (
                            <div className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                              <Building2 className="h-2.5 w-2.5" />
                              {l.company}
                            </div>
                          )}
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="rounded-[4px] p-0.5 hover:bg-accent">
                              <MoreHorizontal className="h-3 w-3 text-muted-foreground" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="rounded-[4px]">
                            <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                              Move to
                            </div>
                            {LEAD_STAGES.filter((s) => s.id !== stage.id).map((s) => (
                              <DropdownMenuItem
                                key={s.id}
                                className="rounded-[4px] text-xs"
                                onClick={() =>
                                  moveMutation.mutate({ id: l.id, stage: s.id })
                                }
                              >
                                <span
                                  className="mr-2 h-2 w-2 rounded-[2px]"
                                  style={{ backgroundColor: s.color }}
                                />
                                {s.label}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          {l.email && (
                            <Mail className="h-2.5 w-2.5 text-muted-foreground" />
                          )}
                          {l.phone && (
                            <Phone className="h-2.5 w-2.5 text-muted-foreground" />
                          )}
                        </div>
                        {l.value > 0 && (
                          <span className="text-[10px] font-bold text-[#107C10]">
                            {formatMoney(l.value)}
                          </span>
                        )}
                      </div>
                      {l.score > 0 && (
                        <div className="mt-1.5">
                          <div className="mb-0.5 flex justify-between text-[9px] text-muted-foreground">
                            <span>Score</span>
                            <span>{l.score}/100</span>
                          </div>
                          <Progress
                            value={l.score}
                            className="h-1 rounded-[4px]"
                          />
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <AddLeadDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}

function AddLeadDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    source: "direct",
    stage: "new",
    score: "0",
    value: "",
    notes: "",
  });

  const mutation = useMutation({
    mutationFn: (data: any) => api.post("/api/crm/leads", data),
    onSuccess: () => {
      toast.success("Lead created");
      qc.invalidateQueries({ queryKey: ["crm-leads"] });
      onOpenChange(false);
      setForm({
        name: "",
        email: "",
        phone: "",
        company: "",
        source: "direct",
        stage: "new",
        score: "0",
        value: "",
        notes: "",
      });
    },
    onError: (e: any) => toast.error(e.message || "Failed to create lead"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] p-0">
        <DialogHeader className="border-b border-border p-4">
          <DialogTitle>New lead</DialogTitle>
          <DialogDescription>Capture a new lead in your pipeline.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(form);
          }}
          className="space-y-3 p-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rounded-[4px]"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Company</Label>
              <Input
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Email</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Source</Label>
              <Select
                value={form.source}
                onValueChange={(v) => setForm({ ...form, source: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="website">Website</SelectItem>
                  <SelectItem value="referral">Referral</SelectItem>
                  <SelectItem value="ads">Ads</SelectItem>
                  <SelectItem value="event">Event</SelectItem>
                  <SelectItem value="cold-outreach">Cold outreach</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Stage</Label>
              <Select
                value={form.stage}
                onValueChange={(v) => setForm({ ...form, stage: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {LEAD_STAGES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Score (0-100)</Label>
              <Input
                type="number"
                min="0"
                max="100"
                value={form.score}
                onChange={(e) => setForm({ ...form, score: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Estimated value</Label>
              <Input
                type="number"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Notes</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="min-h-[60px] rounded-[4px]"
            />
          </div>
          <DialogFooter className="border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending} className="rounded-[4px] bg-primary">
              {mutation.isPending ? "Creating…" : "Create lead"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============ Deals Tab — Kanban Board ============
function DealsTab({ dealGroups }: { dealGroups: Record<string, any[]> }) {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);

  const moveMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: string }) =>
      api.patch("/api/crm/deals", { id, stage }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["crm-deals"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to update deal"),
  });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Deals Pipeline</h3>
          <p className="text-xs text-muted-foreground">
            {Object.values(dealGroups).reduce((s, arr) => s + arr.length, 0)} deals ·
            use the menu to move between stages
          </p>
        </div>
        <Button size="sm" className="rounded-[4px] bg-primary" onClick={() => setAddOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          New deal
        </Button>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-thin">
        {DEAL_STAGES.map((stage) => {
          const items = dealGroups[stage.id] || [];
          const totalValue = items.reduce((s, d) => s + (d.value || 0), 0);
          return (
            <div
              key={stage.id}
              className="flex w-72 shrink-0 flex-col rounded-[4px] border border-border bg-card"
            >
              <div
                className="rounded-t-[4px] border-b border-border p-2.5"
                style={{ borderTop: `2px solid ${stage.color}` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">{stage.label}</span>
                    <Badge
                      variant="secondary"
                      className="rounded-[4px] px-1.5 py-0 text-[9px]"
                    >
                      {items.length}
                    </Badge>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {formatMoney(totalValue)}
                  </span>
                </div>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-2 scrollbar-thin" style={{ maxHeight: "60vh" }}>
                {items.length === 0 ? (
                  <div className="flex h-20 items-center justify-center rounded-[4px] border border-dashed border-border text-[10px] text-muted-foreground">
                    Drop deals here
                  </div>
                ) : (
                  items.map((d) => (
                    <div
                      key={d.id}
                      className="cursor-pointer rounded-[4px] border border-border bg-background p-2.5 transition-all hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold">{d.title}</div>
                          {d.customerName && (
                            <div className="mt-0.5 truncate text-[10px] text-muted-foreground">
                              {d.customerCompany || d.customerName}
                            </div>
                          )}
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="rounded-[4px] p-0.5 hover:bg-accent">
                              <MoreHorizontal className="h-3 w-3 text-muted-foreground" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="rounded-[4px]">
                            <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                              Move to
                            </div>
                            {DEAL_STAGES.filter((s) => s.id !== stage.id).map((s) => (
                              <DropdownMenuItem
                                key={s.id}
                                className="rounded-[4px] text-xs"
                                onClick={() =>
                                  moveMutation.mutate({ id: d.id, stage: s.id })
                                }
                              >
                                <span
                                  className="mr-2 h-2 w-2 rounded-[2px]"
                                  style={{ backgroundColor: s.color }}
                                />
                                {s.label}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm font-bold">{formatMoney(d.value || 0)}</span>
                        <Badge
                          variant="secondary"
                          className="rounded-[4px] text-[9px]"
                        >
                          {d.probability}%
                        </Badge>
                      </div>
                      {d.expectedClose && (
                        <div className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                          <CalendarIcon className="h-2.5 w-2.5" />
                          {formatDate(d.expectedClose)}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <AddDealDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}

function AddDealDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const { data: custData } = useQuery({
    queryKey: ["crm-customers"],
    queryFn: () => api.get<{ items: any[] }>("/api/crm/customers"),
  });
  const customers = custData?.items || [];

  const [form, setForm] = useState({
    title: "",
    customerId: "",
    value: "",
    stage: "prospecting",
    probability: "20",
    expectedClose: "",
  });

  const mutation = useMutation({
    mutationFn: (data: any) => api.post("/api/crm/deals", data),
    onSuccess: () => {
      toast.success("Deal created");
      qc.invalidateQueries({ queryKey: ["crm-deals"] });
      onOpenChange(false);
      setForm({
        title: "",
        customerId: "",
        value: "",
        stage: "prospecting",
        probability: "20",
        expectedClose: "",
      });
    },
    onError: (e: any) => toast.error(e.message || "Failed to create deal"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] p-0">
        <DialogHeader className="border-b border-border p-4">
          <DialogTitle>New deal</DialogTitle>
          <DialogDescription>Create a new deal in your pipeline.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(form);
          }}
          className="space-y-3 p-4"
        >
          <div className="space-y-1.5">
            <Label className="text-xs">Deal title *</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Enterprise SaaS subscription"
              className="rounded-[4px]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Customer</Label>
              <Select
                value={form.customerId}
                onValueChange={(v) => setForm({ ...form, customerId: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} {c.company ? `(${c.company})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Stage</Label>
              <Select
                value={form.stage}
                onValueChange={(v) => setForm({ ...form, stage: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {DEAL_STAGES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Value (USD)</Label>
              <Input
                type="number"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Probability (%)</Label>
              <Input
                type="number"
                min="0"
                max="100"
                value={form.probability}
                onChange={(e) => setForm({ ...form, probability: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Expected close date</Label>
            <Input
              type="date"
              value={form.expectedClose}
              onChange={(e) => setForm({ ...form, expectedClose: e.target.value })}
              className="rounded-[4px]"
            />
          </div>
          <DialogFooter className="border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending} className="rounded-[4px] bg-primary">
              {mutation.isPending ? "Creating…" : "Create deal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============ Activities Tab — Timeline ============
function ActivitiesTab({ activities }: { activities: any[] }) {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState("all");

  const filtered =
    typeFilter === "all"
      ? activities
      : activities.filter((a) => a.type === typeFilter);

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
        <div>
          <CardTitle className="text-base font-semibold">Activity Timeline</CardTitle>
          <p className="text-xs text-muted-foreground">
            {filtered.length} activities logged
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger size="sm" className="h-8 w-[120px] rounded-[4px] text-xs">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="call">Calls</SelectItem>
              <SelectItem value="email">Emails</SelectItem>
              <SelectItem value="meeting">Meetings</SelectItem>
              <SelectItem value="note">Notes</SelectItem>
              <SelectItem value="task">Tasks</SelectItem>
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="rounded-[4px] bg-primary"
            onClick={() => setAddOpen(true)}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Log activity
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {filtered.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="No activities yet"
            description="Log calls, emails, meetings and notes to track customer interactions."
          />
        ) : (
          <div className="max-h-[600px] overflow-y-auto scrollbar-thin p-4">
            <div className="relative">
              {/* Vertical timeline line */}
              <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
              <div className="space-y-3">
                {filtered.map((a) => {
                  const t = ACTIVITY_TYPE[a.type] || ACTIVITY_TYPE.note;
                  const TypeIcon = t.icon;
                  const st = ACTIVITY_STATUS[a.status] || ACTIVITY_STATUS.planned;
                  return (
                    <div key={a.id} className="relative flex gap-3">
                      <div
                        className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] ring-4 ring-card"
                        style={{ backgroundColor: t.bg }}
                      >
                        <TypeIcon className="h-4 w-4" style={{ color: t.color }} />
                      </div>
                      <div className="flex-1 pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{a.title}</span>
                              <Badge
                                className="rounded-[4px] text-[9px]"
                                style={{ backgroundColor: st.bg, color: st.text }}
                              >
                                {st.label}
                              </Badge>
                              <Badge
                                variant="secondary"
                                className="rounded-[4px] text-[9px] capitalize"
                              >
                                {a.type}
                              </Badge>
                            </div>
                            {a.description && (
                              <div className="mt-1 text-xs text-muted-foreground">
                                {a.description}
                              </div>
                            )}
                            <div className="mt-1.5 flex items-center gap-3 text-[10px] text-muted-foreground">
                              <span>{formatRelative(a.createdAt)}</span>
                              {a.user?.name && <span>by {a.user.name}</span>}
                              {a.customerName && (
                                <span className="flex items-center gap-1">
                                  <ArrowRight className="h-2.5 w-2.5" />
                                  {a.customerName}
                                </span>
                              )}
                              {a.dueDate && (
                                <span className="flex items-center gap-1">
                                  <CalendarIcon className="h-2.5 w-2.5" />
                                  due {formatDate(a.dueDate)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </CardContent>

      <AddActivityDialog open={addOpen} onOpenChange={setAddOpen} />
    </Card>
  );
}

function AddActivityDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const { data: custData } = useQuery({
    queryKey: ["crm-customers"],
    queryFn: () => api.get<{ items: any[] }>("/api/crm/customers"),
  });
  const customers = custData?.items || [];

  const [form, setForm] = useState({
    type: "call",
    title: "",
    description: "",
    status: "planned",
    dueDate: "",
    customerId: "",
  });

  const mutation = useMutation({
    mutationFn: (data: any) => api.post("/api/crm/activities", data),
    onSuccess: () => {
      toast.success("Activity logged");
      qc.invalidateQueries({ queryKey: ["crm-activities"] });
      onOpenChange(false);
      setForm({
        type: "call",
        title: "",
        description: "",
        status: "planned",
        dueDate: "",
        customerId: "",
      });
    },
    onError: (e: any) => toast.error(e.message || "Failed to log activity"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] p-0">
        <DialogHeader className="border-b border-border p-4">
          <DialogTitle>Log activity</DialogTitle>
          <DialogDescription>
            Record a call, email, meeting, note or task.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(form);
          }}
          className="space-y-3 p-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm({ ...form, type: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="call">Call</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="meeting">Meeting</SelectItem>
                  <SelectItem value="note">Note</SelectItem>
                  <SelectItem value="task">Task</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Title *</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Discovery call with Acme Corp"
              className="rounded-[4px]"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="min-h-[70px] rounded-[4px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Customer</Label>
              <Select
                value={form.customerId}
                onValueChange={(v) => setForm({ ...form, customerId: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Due date</Label>
              <Input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
          </div>
          <DialogFooter className="border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending} className="rounded-[4px] bg-primary">
              {mutation.isPending ? "Saving…" : "Log activity"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============ Empty State ============
function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: any;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-[4px] bg-muted/60">
        <Icon className="h-6 w-6 text-muted-foreground" />
      </div>
      <div className="mt-3 text-sm font-medium">{title}</div>
      <div className="mt-1 max-w-xs text-xs text-muted-foreground">{description}</div>
    </div>
  );
}
