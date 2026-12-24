"use client";

// ============================================================
// Sales module — professional, API-backed (sales-service :3022)
// Dashboard · Orders (full CRUD pipeline) · Customers · Reports
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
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
  ShoppingCart,
  Plus,
  Search,
  Trash2,
  Pencil,
  Eye,
  LayoutDashboard,
  Users,
  BarChart3,
  DollarSign,
  TrendingUp,
  TrendingDown,
  X,
  CheckCircle2,
  Clock,
  Package,
  Truck,
  Send,
  FileText,
  Ban,
  ArrowRight,
} from "lucide-react";
import {
  ModuleHeader,
  ModuleSubTabs,
  StatCard,
  EmptyState,
  OFFICE,
} from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api-client";

// ============================================================
// Types & constants
// ============================================================
type Tab = "dashboard" | "orders" | "customers" | "reports";

interface OrderLine { desc: string; qty: number; price: number; }

interface Order {
  id: string;
  orderNo: string;
  customerId: string | null;
  customerName: string | null;
  status: "draft" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
  items: OrderLine[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discount: number;
  total: number;
  currency: string;
  orderDate: string;
  expectedDelivery: string | null;
  channel: string;
  notes: string | null;
}

interface SalesStats {
  revenueThisMonth: number;
  revenueLastMonth: number;
  revenueAll: number;
  collectedThisMonth: number;
  ordersThisMonth: number;
  avgOrderValue: number;
  openOrders: number;
  monthly: { month: string; revenue: number; orders: number }[];
  byStatus: Record<string, number>;
  byChannel: Record<string, number>;
  topCustomers: { name: string; total: number }[];
  mrr: number;
}

const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "orders", label: "Orders", icon: ShoppingCart },
  { id: "customers", label: "Customers", icon: Users },
  { id: "reports", label: "Reports", icon: BarChart3 },
];

const ORDER_STATUS_META: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: "#EDEBE9", text: "#605E5C", label: "Draft" },
  confirmed: { bg: "#DEECF9", text: "#0078D4", label: "Confirmed" },
  processing: { bg: "#FFF4CE", text: "#806B00", label: "Processing" },
  shipped: { bg: "#EAE3F2", text: "#5C2D91", label: "Shipped" },
  delivered: { bg: "#DFF6DD", text: "#107C10", label: "Delivered" },
  cancelled: { bg: "#FDE7E9", text: "#A4262C", label: "Cancelled" },
};

const ORDER_FLOW: Record<string, { next: string; label: string; icon: any } | null> = {
  draft: { next: "confirmed", label: "Confirm order", icon: CheckCircle2 },
  confirmed: { next: "processing", label: "Start processing", icon: Package },
  processing: { next: "shipped", label: "Mark shipped", icon: Truck },
  shipped: { next: "delivered", label: "Mark delivered", icon: CheckCircle2 },
  delivered: null,
  cancelled: null,
};

const CHANNELS = ["online", "retail", "wholesale"];
const PIE_COLORS = ["#0078D4", "#107C10", "#FFB900", "#5C2D91", "#008575", "#A4262C", "#605E5C"];

function money(n: number, opts: { compact?: boolean } = {}) {
  if (opts.compact && Math.abs(n) >= 1000) {
    return `$${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtDate(d?: string | null) {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function StatusBadge({ status }: { status: string }) {
  const meta = ORDER_STATUS_META[status] || { bg: "#EDEBE9", text: "#605E5C", label: status };
  return (
    <Badge variant="secondary" className="rounded-[3px] text-[10px] font-medium" style={{ backgroundColor: meta.bg, color: meta.text }}>
      {meta.label}
    </Badge>
  );
}

// ============================================================
// Main module
// ============================================================
export function SalesModule() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const qc = useQueryClient();

  const statsQ = useQuery({
    queryKey: ["sales-stats"],
    queryFn: () => api.get<SalesStats>("/api/ms/sales/stats"),
  });
  const ordersQ = useQuery({
    queryKey: ["sales-orders"],
    queryFn: () => api.get<{ items: Order[] }>("/api/ms/sales/orders"),
  });

  const stats = statsQ.data;
  const orders = useMemo(
    () => (ordersQ.data?.items || []).slice().sort((a, b) => (b.orderDate || "").localeCompare(a.orderDate || "")),
    [ordersQ.data]
  );

  // ── New Order dialog (toolbar "New Order" + header button) ──
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Order | null>(null);
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "sales") {
        setEditing(null);
        setFormOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["sales-orders"] });
    qc.invalidateQueries({ queryKey: ["sales-stats"] });
  };

  const createMut = useMutation({
    mutationFn: (body: any) => api.post("/api/ms/sales/orders", body),
    onSuccess: () => { invalidate(); toast.success("Order created"); setFormOpen(false); },
    onError: (e: any) => toast.error(e.message || "Failed to create order"),
  });
  const updateMut = useMutation({
    mutationFn: ({ id, ...body }: any) => api.patch(`/api/ms/sales/orders/${id}`, body),
    onSuccess: () => { invalidate(); toast.success("Order updated"); },
    onError: (e: any) => toast.error(e.message || "Failed to update order"),
  });
  const advanceMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/api/ms/sales/orders/${id}`, { status }),
    onSuccess: () => invalidate(),
    onError: (e: any) => toast.error(e.message || "Failed to update status"),
  });
  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/api/ms/sales/orders/${id}`),
    onSuccess: () => { invalidate(); toast.success("Order deleted"); },
    onError: (e: any) => toast.error(e.message || "Failed to delete order"),
  });

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={ShoppingCart}
        accent={OFFICE.success}
        title="Sales"
        description="Orders pipeline, customers & revenue performance"
        actions={
          <Button
            size="sm"
            className="rounded-[4px] bg-[#107C10] text-white hover:bg-[#0B600B]"
            onClick={() => { setEditing(null); setFormOpen(true); }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            New Order
          </Button>
        }
      />

      <ModuleSubTabs tabs={TABS} value={tab} onChange={setTab} layoutId="sales-tabs" />

      {/* ── Dashboard ── */}
      {tab === "dashboard" && (
        <SalesDashboard stats={stats} loading={statsQ.isLoading} orders={orders} ordersLoading={ordersQ.isLoading} onOpenTab={setTab} />
      )}

      {/* ── Orders ── */}
      {tab === "orders" && (
        <OrdersTab
          orders={orders}
          loading={ordersQ.isLoading}
          onEdit={(o) => { setEditing(o); setFormOpen(true); }}
          onDelete={(id) => deleteMut.mutate(id)}
          onAdvance={(o, next) => advanceMut.mutate({ id: o.id, status: next })}
        />
      )}

      {/* ── Customers ── */}
      {tab === "customers" && <CustomersTab orders={orders} />}

      {/* ── Reports ── */}
      {tab === "reports" && <SalesReports stats={stats} orders={orders} />}

      {/* New / Edit order dialog */}
      <OrderFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        saving={createMut.isPending || updateMut.isPending}
        onSave={(body) => {
          if (editing) updateMut.mutate({ id: editing.id, ...body });
          else createMut.mutate(body);
        }}
      />
    </div>
  );
}

// ============================================================
// Dashboard
// ============================================================
function SalesDashboard({
  stats, loading, orders, ordersLoading, onOpenTab,
}: {
  stats?: SalesStats;
  loading: boolean;
  orders: Order[];
  ordersLoading: boolean;
  onOpenTab: (t: Tab) => void;
}) {
  if (loading || !stats) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-[4px]" />)}
        </div>
        <Skeleton className="h-72 rounded-[4px]" />
      </div>
    );
  }

  const revDelta = stats.revenueLastMonth > 0
    ? Math.round(((stats.revenueThisMonth - stats.revenueLastMonth) / stats.revenueLastMonth) * 100)
    : null;
  const statusData = Object.entries(stats.byStatus).map(([k, v]) => ({
    name: ORDER_STATUS_META[k]?.label || k,
    key: k,
    value: v,
  }));
  const recent = orders.slice(0, 6);

  return (
    <div className="space-y-4">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Revenue this month"
          value={money(stats.revenueThisMonth)}
          icon={DollarSign}
          accent={OFFICE.success}
          hint={
            revDelta === null ? (
              "vs last month"
            ) : (
              <span className="inline-flex items-center gap-1">
                {revDelta >= 0 ? <TrendingUp className="h-3 w-3 text-[#107C10]" /> : <TrendingDown className="h-3 w-3 text-[#A4262C]" />}
                <span style={{ color: revDelta >= 0 ? OFFICE.success : OFFICE.danger }}>
                  {revDelta >= 0 ? "+" : ""}{revDelta}% vs last month
                </span>
              </span>
            )
          }
        />
        <StatCard label="Orders this month" value={stats.ordersThisMonth} icon={ShoppingCart} accent={OFFICE.primary} hint={`${stats.openOrders} open in pipeline`} />
        <StatCard label="Avg order value" value={money(stats.avgOrderValue)} icon={BarChart3} accent={OFFICE.purple} hint={`All-time ${money(stats.revenueAll, { compact: true })}`} />
        <StatCard label="Collected this month" value={money(stats.collectedThisMonth)} icon={CheckCircle2} accent={OFFICE.teal} hint="completed payments" />
      </div>

      {/* Revenue chart + status donut */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Revenue — last 6 months</CardTitle>
            <CardDescription className="text-xs">Excludes cancelled & draft orders</CardDescription>
          </CardHeader>
          <CardContent className="h-64 p-4 pt-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#107C10" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#107C10" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} tickFormatter={(v) => money(v, { compact: true })} width={48} />
                <Tooltip
                  formatter={(v: any) => [money(Number(v)), "Revenue"]}
                  contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#107C10" strokeWidth={2} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Orders by status</CardTitle>
          </CardHeader>
          <CardContent className="h-64 p-4 pt-0">
            {statusData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No orders yet</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={2} strokeWidth={0}>
                    {statusData.map((s, i) => (
                      <Cell key={s.key} fill={ORDER_STATUS_META[s.key]?.text || PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: any, n: any) => [`${v} orders`, n]}
                    contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1">
              {statusData.map((s) => (
                <span key={s.key} className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: ORDER_STATUS_META[s.key]?.text }} />
                  {s.name} ({s.value})
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent orders + top customers */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Recent orders</CardTitle>
            <Button variant="ghost" size="sm" className="h-7 rounded-[4px] px-2 text-xs" onClick={() => onOpenTab("orders")}>
              View all <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-1.5 p-4 pt-0">
            {ordersLoading ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-[4px]" />)
            ) : recent.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No orders yet — create your first order.</p>
            ) : (
              recent.map((o) => (
                <div key={o.id} className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] px-3 py-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#107C10]/10">
                    <ShoppingCart className="h-3.5 w-3.5 text-[#107C10]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium" style={{ color: OFFICE.text }}>
                      {o.customerName || "—"}
                    </div>
                    <div className="text-[10px] text-muted-foreground">{o.orderNo} · {fmtDate(o.orderDate)} · {o.items?.length || 0} items</div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold" style={{ color: OFFICE.text }}>{money(o.total)}</span>
                  <StatusBadge status={o.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Top customers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-4 pt-0">
            {stats.topCustomers.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No revenue recorded yet.</p>
            ) : (
              stats.topCustomers.map((c, i) => {
                const max = stats.topCustomers[0].total || 1;
                return (
                  <div key={c.name}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] bg-[#0078D4] text-[8px] font-bold text-white">{i + 1}</span>
                        <span className="truncate font-medium" style={{ color: OFFICE.text }}>{c.name}</span>
                      </span>
                      <span className="shrink-0 font-semibold" style={{ color: OFFICE.text }}>{money(c.total, { compact: true })}</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-[#F3F2F1]">
                      <div className="h-full rounded-full bg-[#0078D4]" style={{ width: `${Math.max(6, (c.total / max) * 100)}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ============================================================
// Orders tab — searchable list + status pipeline actions
// ============================================================
function OrdersTab({
  orders, loading, onEdit, onDelete, onAdvance,
}: {
  orders: Order[];
  loading: boolean;
  onEdit: (o: Order) => void;
  onDelete: (id: string) => void;
  onAdvance: (o: Order, next: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [detail, setDetail] = useState<Order | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          (o.customerName || "").toLowerCase().includes(q) ||
          (o.orderNo || "").toLowerCase().includes(q) ||
          (o.notes || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, search, statusFilter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const o of orders) c[o.status] = (c[o.status] || 0) + 1;
    return c;
  }, [orders]);

  const pipeline = ["draft", "confirmed", "processing", "shipped", "delivered", "cancelled"];

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer…"
            className="h-8 rounded-[4px] pl-8 text-xs"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-full rounded-[4px] text-xs sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All statuses ({orders.length})</SelectItem>
            {pipeline.map((s) => (
              <SelectItem key={s} value={s}>
                {ORDER_STATUS_META[s].label} ({counts[s] || 0})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">
          {filtered.length} shown
        </Badge>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-[4px]" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No orders found"
          description={search || statusFilter !== "all" ? "Try clearing the search or filters." : "Create your first sales order to get started."}
        />
      ) : (
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="divide-y divide-[#EDEBE9] p-0">
            {filtered.map((o) => {
              const flow = ORDER_FLOW[o.status];
              return (
                <div key={o.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-3">
                  <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setDetail(o)}>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[#107C10]/10">
                      <FileText className="h-4 w-4 text-[#107C10]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold" style={{ color: OFFICE.text }}>{o.customerName || "—"}</span>
                        <StatusBadge status={o.status} />
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {o.orderNo} · {fmtDate(o.orderDate)} · {(o.items || []).length} items
                        {o.expectedDelivery ? ` · due ${fmtDate(o.expectedDelivery)}` : ""}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-bold" style={{ color: OFFICE.text }}>{money(o.total)}</div>
                      <div className="text-[10px] capitalize text-muted-foreground">{o.channel}</div>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    {flow && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 rounded-[4px] px-2 text-[11px]"
                        onClick={() => onAdvance(o, flow.next)}
                        title={flow.label}
                      >
                        <flow.icon className="mr-1 h-3 w-3" />
                        {flow.label}
                      </Button>
                    )}
                    {o.status !== "cancelled" && o.status !== "delivered" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground hover:text-[#A4262C]"
                        title="Cancel order"
                        onClick={() => onAdvance(o, "cancelled")}
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground" title="View" onClick={() => setDetail(o)}>
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground" title="Edit" onClick={() => onEdit(o)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className={cn(
                        "h-7 rounded-[4px] px-2 text-[11px]",
                        confirmDelete === o.id
                          ? "bg-[#A4262C] text-white hover:bg-[#8A2030]"
                          : "w-7 p-0 text-muted-foreground hover:text-[#A4262C]"
                      )}
                      title={confirmDelete === o.id ? "Click again to confirm" : "Delete"}
                      onClick={() => {
                        if (confirmDelete === o.id) {
                          onDelete(o.id);
                          setConfirmDelete(null);
                        } else {
                          setConfirmDelete(o.id);
                          // Generous window so users have time to confirm
                          setTimeout(() => setConfirmDelete(null), 5000);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {confirmDelete === o.id && <span className="ml-1">Confirm?</span>}
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Detail dialog */}
      <OrderDetailDialog order={detail} onOpenChange={(o) => !o && setDetail(null)} />
    </div>
  );
}

// ============================================================
// Order detail dialog
// ============================================================
function OrderDetailDialog({ order, onOpenChange }: { order: Order | null; onOpenChange: (o: boolean) => void }) {
  if (!order) return null;
  const steps = ["draft", "confirmed", "processing", "shipped", "delivered"];
  const stepIdx = steps.indexOf(order.status);

  return (
    <Dialog open={!!order} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[4px] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#107C10]/10">
              <FileText className="h-4 w-4 text-[#107C10]" />
            </span>
            {order.orderNo}
            <StatusBadge status={order.status} />
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Pipeline progress */}
          {order.status !== "cancelled" && (
            <div className="flex items-center">
              {steps.map((s, i) => (
                <div key={s} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center gap-1">
                    <span
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold",
                        i <= stepIdx ? "text-white" : "border border-[#EDEBE9] bg-[#F3F2F1] text-[#605E5C]"
                      )}
                      style={i <= stepIdx ? { backgroundColor: OFFICE.success } : undefined}
                    >
                      {i < stepIdx ? "✓" : i + 1}
                    </span>
                    <span className={cn("text-[9px] capitalize", i <= stepIdx ? "font-semibold text-[#323130]" : "text-[#605E5C]")}>
                      {ORDER_STATUS_META[s].label}
                    </span>
                  </div>
                  {i < steps.length - 1 && (
                    <div className="mx-1 mb-4 h-0.5 flex-1 rounded" style={{ backgroundColor: i < stepIdx ? OFFICE.success : "#EDEBE9" }} />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Meta grid */}
          <div className="grid grid-cols-2 gap-3 rounded-[4px] border border-[#EDEBE9] p-3 sm:grid-cols-4">
            {[
              { label: "Customer", value: order.customerName || "—" },
              { label: "Order date", value: fmtDate(order.orderDate) },
              { label: "Expected delivery", value: fmtDate(order.expectedDelivery) },
              { label: "Channel", value: order.channel },
            ].map((m) => (
              <div key={m.label}>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">{m.label}</div>
                <div className="mt-0.5 truncate text-sm font-medium" style={{ color: OFFICE.text }}>{m.value}</div>
              </div>
            ))}
          </div>

          {/* Line items */}
          <div className="overflow-hidden rounded-[4px] border border-[#EDEBE9]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EDEBE9] bg-[#F8F8F8]">
                  <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Item</th>
                  <th className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Qty</th>
                  <th className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Price</th>
                  <th className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Amount</th>
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((it, i) => (
                  <tr key={i} className="border-b border-[#EDEBE9]/60 last:border-0">
                    <td className="px-3 py-2" style={{ color: OFFICE.text }}>{it.desc}</td>
                    <td className="px-3 py-2 text-right text-muted-foreground">{it.qty}</td>
                    <td className="px-3 py-2 text-right text-muted-foreground">{money(it.price)}</td>
                    <td className="px-3 py-2 text-right font-medium" style={{ color: OFFICE.text }}>{money(it.qty * it.price)}</td>
                  </tr>
                ))}
                {(order.items || []).length === 0 && (
                  <tr><td colSpan={4} className="px-3 py-4 text-center text-xs text-muted-foreground">No line items</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="ml-auto w-full max-w-xs space-y-1.5">
            {[
              { label: "Subtotal", value: money(order.subtotal) },
              ...(order.discount > 0 ? [{ label: "Discount", value: `− ${money(order.discount)}` }] : []),
              ...(order.taxAmount > 0 ? [{ label: `Tax (${order.taxRate}%)`, value: money(order.taxAmount) }] : []),
            ].map((r) => (
              <div key={r.label} className="flex justify-between text-xs text-muted-foreground">
                <span>{r.label}</span>
                <span className="font-medium text-[#323130]">{r.value}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-[#EDEBE9] pt-1.5 text-sm font-bold" style={{ color: OFFICE.text }}>
              <span>Total</span>
              <span>{money(order.total)}</span>
            </div>
          </div>

          {order.notes && (
            <div className="rounded-[4px] bg-[#F8F8F8] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Notes</div>
              <p className="mt-1 text-sm" style={{ color: OFFICE.text }}>{order.notes}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// New / Edit order dialog
// ============================================================
function OrderFormDialog({
  open, onOpenChange, editing, saving, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Order | null;
  saving: boolean;
  onSave: (body: any) => void;
}) {
  const [form, setForm] = useState({
    customerName: "",
    status: "draft",
    channel: "online",
    orderDate: new Date().toISOString().slice(0, 10),
    expectedDelivery: "",
    taxRate: 5,
    discount: 0,
    notes: "",
    items: [{ desc: "", qty: 1, price: 0 }] as OrderLine[],
  });

  useEffect(() => {
    if (open) {
      setForm(
        editing
          ? {
              customerName: editing.customerName || "",
              status: editing.status,
              channel: editing.channel || "online",
              orderDate: (editing.orderDate || "").slice(0, 10),
              expectedDelivery: (editing.expectedDelivery || "").slice(0, 10),
              taxRate: editing.taxRate ?? 0,
              discount: editing.discount ?? 0,
              notes: editing.notes || "",
              items: (editing.items || []).length > 0 ? editing.items.map((i) => ({ ...i })) : [{ desc: "", qty: 1, price: 0 }],
            }
          : {
              customerName: "",
              status: "draft",
              channel: "online",
              orderDate: new Date().toISOString().slice(0, 10),
              expectedDelivery: "",
              taxRate: 5,
              discount: 0,
              notes: "",
              items: [{ desc: "", qty: 1, price: 0 }],
            }
      );
    }
  }, [open, editing]);

  const subtotal = form.items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
  const afterDiscount = Math.max(0, subtotal - (Number(form.discount) || 0));
  const taxAmount = Math.round(afterDiscount * (Number(form.taxRate) || 0)) / 100;
  const total = afterDiscount + taxAmount;

  const setLine = (i: number, patch: Partial<OrderLine>) =>
    setForm((f) => ({ ...f, items: f.items.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) }));

  const submit = () => {
    const validItems = form.items.filter((it) => it.desc.trim() && Number(it.qty) > 0);
    if (!form.customerName.trim()) { toast.error("Customer name is required"); return; }
    if (validItems.length === 0) { toast.error("Add at least one line item"); return; }
    onSave({
      customerName: form.customerName.trim(),
      status: form.status,
      channel: form.channel,
      orderDate: form.orderDate,
      expectedDelivery: form.expectedDelivery || null,
      taxRate: Number(form.taxRate) || 0,
      discount: Number(form.discount) || 0,
      notes: form.notes || null,
      items: validItems.map((it) => ({ desc: it.desc.trim(), qty: Number(it.qty), price: Number(it.price) })),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[4px] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${editing.orderNo}` : "New sales order"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Customer *</Label>
              <Input
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                placeholder="Customer or company name"
                className="rounded-[4px]"
                autoFocus={!editing}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    {Object.keys(ORDER_STATUS_META).map((s) => (
                      <SelectItem key={s} value={s}>{ORDER_STATUS_META[s].label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Channel</Label>
                <Select value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v })}>
                  <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    {CHANNELS.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Order date</Label>
              <Input type="date" value={form.orderDate} onChange={(e) => setForm({ ...form, orderDate: e.target.value })} className="rounded-[4px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Expected delivery</Label>
              <Input type="date" value={form.expectedDelivery} onChange={(e) => setForm({ ...form, expectedDelivery: e.target.value })} className="rounded-[4px]" />
            </div>
          </div>

          {/* Line items */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>Line items *</Label>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 rounded-[4px] px-2 text-xs"
                onClick={() => setForm((f) => ({ ...f, items: [...f.items, { desc: "", qty: 1, price: 0 }] }))}
              >
                <Plus className="mr-1 h-3 w-3" /> Add item
              </Button>
            </div>
            <div className="space-y-2">
              {form.items.map((it, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={it.desc}
                    onChange={(e) => setLine(i, { desc: e.target.value })}
                    placeholder="Item description"
                    className="h-8 flex-1 rounded-[4px] text-xs"
                  />
                  <Input
                    type="number"
                    min={1}
                    value={it.qty}
                    onChange={(e) => setLine(i, { qty: Number(e.target.value) })}
                    className="h-8 w-16 rounded-[4px] text-xs"
                    title="Quantity"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={it.price}
                    onChange={(e) => setLine(i, { price: Number(e.target.value) })}
                    className="h-8 w-24 rounded-[4px] text-xs"
                    title="Unit price"
                  />
                  <span className="w-20 shrink-0 text-right text-xs font-medium" style={{ color: OFFICE.text }}>
                    {money((Number(it.qty) || 0) * (Number(it.price) || 0))}
                  </span>
                  {form.items.length > 1 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 shrink-0 rounded-[4px] p-0 text-muted-foreground hover:text-[#A4262C]"
                      onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }))}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Totals editor */}
          <div className="grid grid-cols-3 gap-3 rounded-[4px] border border-[#EDEBE9] p-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Tax rate %</Label>
              <Input type="number" min={0} value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} className="h-8 rounded-[4px] text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Discount</Label>
              <Input type="number" min={0} value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} className="h-8 rounded-[4px] text-xs" />
            </div>
            <div className="space-y-1 text-right">
              <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Subtotal</div>
              <div className="text-sm font-medium">{money(subtotal)}</div>
              <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Total</div>
              <div className="text-base font-bold" style={{ color: OFFICE.success }}>{money(total)}</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Internal notes, PO references, delivery instructions…"
              className="min-h-[60px] rounded-[4px] text-xs"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" className="rounded-[4px] bg-[#107C10] text-white hover:bg-[#0B600B]" onClick={submit} disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Create order"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// Customers tab — CRM customers enriched with order stats
// ============================================================
function CustomersTab({ orders }: { orders: Order[] }) {
  const [search, setSearch] = useState("");
  const customersQ = useQuery({
    queryKey: ["crm-customers-sales"],
    queryFn: () => api.get<{ items: any[] }>("/api/crm/customers"),
  });

  const rows = useMemo(() => {
    const items = customersQ.data?.items || [];
    const byName: Record<string, { count: number; spent: number; last: string }> = {};
    for (const o of orders) {
      if (!o.customerName || o.status === "cancelled") continue;
      const k = o.customerName;
      if (!byName[k]) byName[k] = { count: 0, spent: 0, last: "" };
      byName[k].count += 1;
      byName[k].spent += Number(o.total) || 0;
      if (o.orderDate > byName[k].last) byName[k].last = o.orderDate;
    }
    const enriched = items.map((c: any) => {
      const agg = byName[c.name] || byName[c.company] || { count: 0, spent: 0, last: "" };
      const segment = agg.spent >= 100000 ? "vip" : agg.count > 0 ? "regular" : "new";
      return { ...c, orderCount: agg.count, spent: agg.spent, lastOrder: agg.last, segment };
    });
    // Also include order customers not in CRM
    for (const [name, agg] of Object.entries(byName)) {
      if (!enriched.some((c: any) => c.name === name || c.company === name)) {
        enriched.push({
          id: `order-only-${name}`,
          name,
          email: null,
          phone: null,
          company: null,
          status: "customer",
          orderCount: agg.count,
          spent: agg.spent,
          lastOrder: agg.last,
          segment: agg.spent >= 100000 ? "vip" : "regular",
        });
      }
    }
    const q = search.toLowerCase();
    return enriched.filter(
      (c: any) =>
        !search ||
        (c.name || "").toLowerCase().includes(q) ||
        (c.company || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q)
    );
  }, [customersQ.data, orders, search]);

  const SEG_META: Record<string, { bg: string; text: string }> = {
    vip: { bg: "#EAE3F2", text: "#5C2D91" },
    regular: { bg: "#DEECF9", text: "#0078D4" },
    new: { bg: "#DFF6DD", text: "#107C10" },
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customers…" className="h-8 rounded-[4px] pl-8 text-xs" />
        </div>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">{rows.length} customers</Badge>
      </div>

      {customersQ.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-[4px]" />)}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon={Users} title="No customers found" description="Customers come from the CRM module." />
      ) : (
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="divide-y divide-[#EDEBE9] p-0">
            {rows.map((c: any) => (
              <div key={c.id} className="flex items-center gap-3 p-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] text-xs font-bold text-white"
                  style={{ backgroundColor: SEG_META[c.segment]?.text || OFFICE.muted }}
                >
                  {(c.name || "?").slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold" style={{ color: OFFICE.text }}>{c.name}</span>
                    <Badge variant="secondary" className="rounded-[3px] text-[9px] uppercase" style={{ backgroundColor: SEG_META[c.segment]?.bg, color: SEG_META[c.segment]?.text }}>
                      {c.segment}
                    </Badge>
                  </div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {[c.email, c.phone, c.company].filter(Boolean).join(" · ") || "—"}
                  </div>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Orders</div>
                  <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{c.orderCount}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Spent</div>
                  <div className="text-sm font-bold" style={{ color: OFFICE.success }}>{money(c.spent, { compact: c.spent >= 10000 })}</div>
                </div>
                <div className="hidden shrink-0 text-right md:block">
                  <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Last order</div>
                  <div className="text-xs text-muted-foreground">{c.lastOrder ? fmtDate(c.lastOrder) : "—"}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// Reports tab
// ============================================================
function SalesReports({ stats, orders }: { stats?: SalesStats; orders: Order[] }) {
  if (!stats) return <Skeleton className="h-96 w-full rounded-[4px]" />;

  const channelData = Object.entries(stats.byChannel)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value: Math.round(value) }));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Monthly revenue & orders</CardTitle>
          </CardHeader>
          <CardContent className="h-64 p-4 pt-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} tickFormatter={(v) => money(v, { compact: true })} width={48} />
                <Tooltip formatter={(v: any, n: any) => [n === "revenue" ? money(Number(v)) : v, n === "revenue" ? "Revenue" : "Orders"]} contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Bar dataKey="revenue" fill="#107C10" radius={[3, 3, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Revenue by channel</CardTitle>
          </CardHeader>
          <CardContent className="h-64 p-4 pt-0">
            {channelData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No revenue recorded yet</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={channelData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2} strokeWidth={0}>
                    {channelData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: any, n: any) => [money(Number(v)), n]} contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1">
              {channelData.map((c, i) => (
                <span key={c.name} className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                  {c.name}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Top customers by revenue</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#F8F8F8]">
                <th className="px-4 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Customer</th>
                <th className="px-4 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Revenue</th>
                <th className="px-4 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Share</th>
              </tr>
            </thead>
            <tbody>
              {stats.topCustomers.map((c) => {
                const share = stats.revenueAll > 0 ? Math.round((c.total / stats.revenueAll) * 100) : 0;
                return (
                  <tr key={c.name} className="border-b border-[#EDEBE9]/60 last:border-0">
                    <td className="px-4 py-2.5 font-medium" style={{ color: OFFICE.text }}>{c.name}</td>
                    <td className="px-4 py-2.5 text-right font-semibold" style={{ color: OFFICE.success }}>{money(c.total)}</td>
                    <td className="px-4 py-2.5 text-right text-muted-foreground">{share}%</td>
                  </tr>
                );
              })}
              {stats.topCustomers.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-6 text-center text-xs text-muted-foreground">No revenue recorded yet</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
