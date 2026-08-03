"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Package,
  PackageSearch,
  ShoppingCart,
  AlertTriangle,
  DollarSign,
  Plus,
  Search,
  Star,
  Truck,
  Mail,
  Phone,
  MapPin,
  User,
  TrendingUp,
  Boxes,
  Filter,
  Eye,
  Edit3,
  Minus,
  CheckCircle2,
  XCircle,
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
} from "recharts";

// ---------- Constants ----------
const ERP_ORANGE = "#D83B01";
const SUCCESS = "#107C10";
const WARNING = "#FFB900";
const DANGER = "#A4262C";

const PRODUCT_CATEGORIES = [
  "Software",
  "Hardware",
  "Service",
  "Subscription",
  "Accessory",
  "Other",
];

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

const STATUS_META: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  pending: { label: "Pending", bg: "#FFF4CE", text: "#806B00", border: "#FFB900" },
  confirmed: { label: "Confirmed", bg: "#DEECF9", text: "#0F5A99", border: "#0078D4" },
  shipped: { label: "Shipped", bg: "#EAE3F2", text: "#5C2D91", border: "#5C2D91" },
  delivered: { label: "Delivered", bg: "#DFF6DD", text: "#0B6A0B", border: "#107C10" },
  cancelled: { label: "Cancelled", bg: "#FDE7E9", text: "#A4262C", border: "#A4262C" },
};

// ---------- Helpers ----------
function stockLevel(p: any) {
  if (p.stockQty <= 0) return "out";
  if (p.stockQty <= p.reorderLevel) return "low";
  return "ok";
}

function fmtMoney(n: number, currency = "USD") {
  const sign = currency === "USD" ? "$" : currency + " ";
  return `${sign}${(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function fmtDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// ---------- Status badge ----------
function StatusBadge({ status }: { status: string }) {
  const m = STATUS_META[status] || {
    label: status,
    bg: "#F3F2F1",
    text: "#605E5C",
    border: "#EDEBE9",
  };
  return (
    <span
      className="inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[10px] font-semibold capitalize"
      style={{ backgroundColor: m.bg, color: m.text, borderColor: m.border }}
    >
      {m.label}
    </span>
  );
}

// ---------- Stock dot ----------
function StockDot({ level }: { level: "ok" | "low" | "out" }) {
  const color =
    level === "ok" ? SUCCESS : level === "low" ? WARNING : DANGER;
  return (
    <span
      className="inline-flex h-2 w-2 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
    />
  );
}

// ---------- Skeleton grid ----------
function StatSkeleton() {
  return (
    <Card className="rounded-[4px]">
      <CardContent className="p-4">
        <Skeleton className="h-9 w-9 rounded-[4px]" />
        <Skeleton className="mt-3 h-7 w-20" />
        <Skeleton className="mt-1 h-3 w-16" />
      </CardContent>
    </Card>
  );
}

// ============================================================
// ERP MODULE
// ============================================================
export function ErpModule() {
  const qc = useQueryClient();
  const [tab, setTab] = useState("overview");

  // ---- Queries ----
  const productsQ = useQuery({
    queryKey: ["erp-products"],
    queryFn: () => api.get<{ items: any[] }>("/api/erp/products"),
  });
  const ordersQ = useQuery({
    queryKey: ["erp-orders"],
    queryFn: () => api.get<{ items: any[] }>("/api/erp/orders"),
  });
  const suppliersQ = useQuery({
    queryKey: ["erp-suppliers"],
    queryFn: () => api.get<{ items: any[] }>("/api/erp/suppliers"),
  });

  const products = productsQ.data?.items || [];
  const orders = ordersQ.data?.items || [];
  const suppliers = suppliersQ.data?.items || [];

  // ---- Stats ----
  const stats = useMemo(() => {
    const lowStock = products.filter(
      (p) => p.stockQty > 0 && p.stockQty <= p.reorderLevel
    ).length;
    const outStock = products.filter((p) => p.stockQty <= 0).length;
    const openOrders = orders.filter(
      (o) => !["delivered", "cancelled"].includes(o.status)
    ).length;
    const invValue = products.reduce((s, p) => s + p.cost * p.stockQty, 0);
    const retailValue = products.reduce((s, p) => s + p.price * p.stockQty, 0);
    return { lowStock, outStock, openOrders, invValue, retailValue };
  }, [products, orders]);

  const kpis = [
    {
      label: "Total Products",
      value: products.length,
      icon: Package,
      color: ERP_ORANGE,
      sub: `${PRODUCT_CATEGORIES.length} categories`,
    },
    {
      label: "Low Stock Items",
      value: stats.lowStock,
      icon: AlertTriangle,
      color: WARNING,
      sub: `${stats.outStock} out of stock`,
    },
    {
      label: "Open Orders",
      value: stats.openOrders,
      icon: ShoppingCart,
      color: "#0078D4",
      sub: `${orders.length} total orders`,
    },
    {
      label: "Inventory Value",
      value: fmtMoney(stats.invValue),
      icon: DollarSign,
      color: SUCCESS,
      sub: `Retail: ${fmtMoney(stats.retailValue)}`,
    },
  ];

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-[4px]"
            style={{ backgroundColor: `${ERP_ORANGE}15` }}
          >
            <Boxes className="h-5 w-5" style={{ color: ERP_ORANGE }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">ERP & Inventory</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Products, stock levels, orders & suppliers — all in one place.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-[4px]"
            onClick={() => setTab("products")}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            New Product
          </Button>
          <Button
            size="sm"
            className="rounded-[4px]"
            style={{ backgroundColor: ERP_ORANGE }}
            onClick={() => setTab("orders")}
          >
            <ShoppingCart className="mr-1.5 h-4 w-4" />
            New Order
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((kpi) => (
          <Card
            key={kpi.label}
            className="overflow-hidden rounded-[4px] border-border transition-all hover:shadow-md"
          >
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${kpi.color}15` }}
                >
                  <kpi.icon className="h-4 w-4" style={{ color: kpi.color }} />
                </div>
                <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight">
                {productsQ.isLoading ? (
                  <Skeleton className="h-7 w-16 rounded-[4px]" />
                ) : (
                  kpi.value
                )}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">{kpi.label}</div>
              <div className="mt-1 text-[10px] text-muted-foreground/80">{kpi.sub}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="mt-5">
        <TabsList className="rounded-[4px] bg-muted/60 p-[3px]">
          <TabsTrigger value="overview" className="rounded-[3px]">
            Overview
          </TabsTrigger>
          <TabsTrigger value="products" className="rounded-[3px]">
            Products
          </TabsTrigger>
          <TabsTrigger value="inventory" className="rounded-[3px]">
            Inventory
          </TabsTrigger>
          <TabsTrigger value="orders" className="rounded-[3px]">
            Orders
          </TabsTrigger>
          <TabsTrigger value="suppliers" className="rounded-[3px]">
            Suppliers
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <OverviewTab products={products} orders={orders} loading={productsQ.isLoading} />
        </TabsContent>

        <TabsContent value="products" className="mt-4">
          <ProductsTab products={products} loading={productsQ.isLoading} />
        </TabsContent>

        <TabsContent value="inventory" className="mt-4">
          <InventoryTab products={products} loading={productsQ.isLoading} />
        </TabsContent>

        <TabsContent value="orders" className="mt-4">
          <OrdersTab orders={orders} loading={ordersQ.isLoading} />
        </TabsContent>

        <TabsContent value="suppliers" className="mt-4">
          <SuppliersTab suppliers={suppliers} loading={suppliersQ.isLoading} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============================================================
// OVERVIEW TAB
// ============================================================
function OverviewTab({
  products,
  orders,
  loading,
}: {
  products: any[];
  orders: any[];
  loading: boolean;
}) {
  // Inventory value by category (cost basis)
  const valueByCat = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of products) {
      const cat = p.category || "Uncategorized";
      map[cat] = (map[cat] || 0) + p.cost * p.stockQty;
    }
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [products]);

  // Stock status distribution
  const stockDist = useMemo(() => {
    let ok = 0,
      low = 0,
      out = 0;
    for (const p of products) {
      const l = stockLevel(p);
      if (l === "ok") ok++;
      else if (l === "low") low++;
      else out++;
    }
    return [
      { name: "In Stock", value: ok, color: SUCCESS },
      { name: "Low Stock", value: low, color: WARNING },
      { name: "Out of Stock", value: out, color: DANGER },
    ];
  }, [products]);

  const lowStockItems = useMemo(
    () =>
      products
        .filter((p) => p.stockQty <= p.reorderLevel)
        .sort((a, b) => a.stockQty - b.stockQty)
        .slice(0, 6),
    [products]
  );

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort(
          (a, b) =>
            new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()
        )
        .slice(0, 6),
    [orders]
  );

  if (loading) {
    return (
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-[4px] lg:col-span-2" />
        <Skeleton className="h-72 rounded-[4px]" />
        <Skeleton className="h-72 rounded-[4px]" />
        <Skeleton className="h-72 rounded-[4px] lg:col-span-2" />
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Inventory value by category */}
      <Card className="rounded-[4px] lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base font-semibold">
            Inventory Value by Category
          </CardTitle>
          <Badge variant="secondary" className="rounded-[4px] text-[10px]">
            Cost basis
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={valueByCat} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#605E5C" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#605E5C" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "4px",
                    border: "1px solid #EDEBE9",
                    fontSize: "12px",
                  }}
                  formatter={(v: any) => [fmtMoney(v), "Value"]}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} fill={ERP_ORANGE} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Stock status pie */}
      <Card className="rounded-[4px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Stock Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stockDist}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={64}
                  paddingAngle={2}
                >
                  {stockDist.map((entry, i) => (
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
            {stockDist.map((d) => (
              <div
                key={d.name}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{ backgroundColor: d.color }}
                  />
                  <span className="text-muted-foreground">{d.name}</span>
                </div>
                <span className="font-semibold">{d.value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Low stock alerts */}
      <Card className="rounded-[4px]">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base font-semibold">Low Stock Alerts</CardTitle>
          <AlertTriangle className="h-4 w-4" style={{ color: WARNING }} />
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-56 pr-3">
            {lowStockItems.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                All products well stocked ✓
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockItems.map((p) => {
                  const lvl = stockLevel(p);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 rounded-[4px] border border-border bg-card p-2.5"
                    >
                      <StockDot level={lvl} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{p.name}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {p.sku} · {p.category || "Uncategorized"}
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className="text-sm font-bold"
                          style={{
                            color:
                              lvl === "out"
                                ? DANGER
                                : lvl === "low"
                                ? WARNING
                                : SUCCESS,
                          }}
                        >
                          {p.stockQty} {p.unit}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          reorder: {p.reorderLevel}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Recent orders */}
      <Card className="rounded-[4px] lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base font-semibold">Recent Orders</CardTitle>
          <Badge variant="secondary" className="rounded-[4px] text-[10px]">
            {orders.length} total
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2 pr-3 font-medium">Order</th>
                  <th className="pb-2 pr-3 font-medium">Type</th>
                  <th className="pb-2 pr-3 font-medium">Status</th>
                  <th className="pb-2 pr-3 font-medium">Total</th>
                  <th className="pb-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-sm text-muted-foreground">
                      No orders yet
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((o) => (
                    <tr
                      key={o.id}
                      className="border-b border-border/60 last:border-0"
                    >
                      <td className="py-2.5 pr-3 font-mono text-xs font-medium">
                        {o.orderNo}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge
                          variant="secondary"
                          className="rounded-[4px] text-[10px] capitalize"
                        >
                          {o.type}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">
                        {fmtMoney(o.total, o.currency)}
                      </td>
                      <td className="py-2.5 text-xs text-muted-foreground">
                        {fmtDate(o.orderDate)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================
// PRODUCTS TAB
// ============================================================
function ProductsTab({ products, loading }: { products: any[]; loading: boolean }) {
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState<any | null>(null);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (cat !== "all" && p.category !== cat) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.description || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, search, cat]);

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, SKU, description…"
              className="rounded-[4px] pl-8"
            />
          </div>
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger className="w-full rounded-[4px] sm:w-44">
              <Filter className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All categories</SelectItem>
              {PRODUCT_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          size="sm"
          className="rounded-[4px]"
          style={{ backgroundColor: ERP_ORANGE }}
          onClick={() => setAddOpen(true)}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add Product
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-[4px]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <PackageSearch className="mx-auto h-8 w-8 text-muted-foreground/50" />
            <p className="mt-2 text-sm font-medium">No products found</p>
            <p className="text-xs text-muted-foreground">
              Try adjusting filters or add a new product.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2 pr-3 font-medium">SKU</th>
                  <th className="pb-2 pr-3 font-medium">Name</th>
                  <th className="pb-2 pr-3 font-medium">Category</th>
                  <th className="pb-2 pr-3 text-right font-medium">Price</th>
                  <th className="pb-2 pr-3 text-right font-medium">Stock</th>
                  <th className="pb-2 pr-3 font-medium">Status</th>
                  <th className="pb-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="max-h-96 overflow-y-auto">
                {filtered.map((p) => {
                  const lvl = stockLevel(p);
                  return (
                    <tr
                      key={p.id}
                      className="border-b border-border/60 transition-colors last:border-0 hover:bg-muted/40"
                    >
                      <td className="py-2.5 pr-3 font-mono text-xs font-medium">
                        {p.sku}
                      </td>
                      <td className="py-2.5 pr-3 font-medium">{p.name}</td>
                      <td className="py-2.5 pr-3">
                        {p.category ? (
                          <Badge
                            variant="secondary"
                            className="rounded-[4px] text-[10px]"
                          >
                            {p.category}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold">
                        {fmtMoney(p.price)}
                      </td>
                      <td className="py-2.5 pr-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <StockDot level={lvl} />
                          <span
                            className="font-semibold"
                            style={{
                              color:
                                lvl === "out"
                                  ? DANGER
                                  : lvl === "low"
                                  ? WARNING
                                  : "inherit",
                            }}
                          >
                            {p.stockQty}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            /{p.reorderLevel}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className="inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[10px] font-medium"
                          style={
                            p.status === "active"
                              ? {
                                  backgroundColor: "#DFF6DD",
                                  color: "#0B6A0B",
                                  borderColor: SUCCESS,
                                }
                              : {
                                  backgroundColor: "#F3F2F1",
                                  color: "#605E5C",
                                  borderColor: "#EDEBE9",
                                }
                          }
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 rounded-[4px] px-2"
                          onClick={() => setEditItem(p)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <ProductFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        mode="create"
      />
      <ProductFormDialog
        open={!!editItem}
        onOpenChange={(o) => !o && setEditItem(null)}
        mode="edit"
        product={editItem}
      />
    </Card>
  );
}

// ============================================================
// INVENTORY TAB
// ============================================================
function InventoryTab({ products, loading }: { products: any[]; loading: boolean }) {
  const qc = useQueryClient();
  const [adjust, setAdjust] = useState<any | null>(null);

  const adjustMut = useMutation({
    mutationFn: (body: any) =>
      api.patch(`/api/erp/products/${body.id}`, { stockQty: body.stockQty }),
    onSuccess: () => {
      toast.success("Stock updated");
      qc.invalidateQueries({ queryKey: ["erp-products"] });
      setAdjust(null);
    },
    onError: (e: any) => toast.error(e.message || "Failed to update stock"),
  });

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Inventory Grid</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-[4px]" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No products in inventory
          </div>
        ) : (
          <div className="grid max-h-[28rem] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => {
              const lvl = stockLevel(p);
              const pct = Math.min(
                100,
                p.reorderLevel > 0
                  ? (p.stockQty / (p.reorderLevel * 3)) * 100
                  : 100
              );
              return (
                <div
                  key={p.id}
                  className="rounded-[4px] border border-border bg-card p-3 transition-all hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {p.sku}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[9px] font-semibold capitalize"
                      style={{
                        backgroundColor:
                          lvl === "ok"
                            ? "#DFF6DD"
                            : lvl === "low"
                            ? "#FFF4CE"
                            : "#FDE7E9",
                        color:
                          lvl === "ok"
                            ? "#0B6A0B"
                            : lvl === "low"
                            ? "#806B00"
                            : "#A4262C",
                      }}
                    >
                      {lvl === "ok" ? "In stock" : lvl === "low" ? "Low" : "Out"}
                    </span>
                  </div>
                  <div className="mt-1 line-clamp-2 text-sm font-semibold">
                    {p.name}
                  </div>
                  <div className="mt-0.5 text-[10px] text-muted-foreground">
                    {p.category || "Uncategorized"}
                  </div>
                  <div className="mt-2">
                    <div className="mb-1 flex justify-between text-[10px]">
                      <span className="text-muted-foreground">Stock</span>
                      <span className="font-semibold">
                        {p.stockQty} {p.unit}
                      </span>
                    </div>
                    <Progress
                      value={pct}
                      className="h-1.5 rounded-[4px]"
                      style={
                        {
                          "--progress-color":
                            lvl === "ok"
                              ? SUCCESS
                              : lvl === "low"
                              ? WARNING
                              : DANGER,
                        } as React.CSSProperties
                      }
                    />
                    <div className="mt-1 text-[10px] text-muted-foreground">
                      Reorder at {p.reorderLevel} · Cost {fmtMoney(p.cost)}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 h-7 w-full rounded-[4px] text-xs"
                    onClick={() => setAdjust(p)}
                  >
                    Adjust stock
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <AdjustStockDialog
        product={adjust}
        open={!!adjust}
        onOpenChange={(o) => !o && setAdjust(null)}
        onSubmit={(qty) =>
          adjust && adjustMut.mutate({ id: adjust.id, stockQty: qty })
        }
        loading={adjustMut.isPending}
      />
    </Card>
  );
}

// ============================================================
// ORDERS TAB
// ============================================================
function OrdersTab({ orders, loading }: { orders: any[]; loading: boolean }) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [view, setView] = useState<any | null>(null);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base font-semibold">Orders</CardTitle>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full rounded-[4px] sm:w-48">
            <Filter className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All statuses</SelectItem>
            {ORDER_STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-[4px]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <ShoppingCart className="mx-auto h-8 w-8 text-muted-foreground/50" />
            <p className="mt-2 text-sm font-medium">No orders found</p>
            <p className="text-xs text-muted-foreground">
              Try changing the filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2 pr-3 font-medium">Order No</th>
                  <th className="pb-2 pr-3 font-medium">Type</th>
                  <th className="pb-2 pr-3 font-medium">Counterparty</th>
                  <th className="pb-2 pr-3 font-medium">Status</th>
                  <th className="pb-2 pr-3 text-right font-medium">Total</th>
                  <th className="pb-2 pr-3 font-medium">Date</th>
                  <th className="pb-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr
                    key={o.id}
                    className="border-b border-border/60 last:border-0 hover:bg-muted/40"
                  >
                    <td className="py-2.5 pr-3 font-mono text-xs font-medium">
                      {o.orderNo}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge
                        variant="secondary"
                        className="rounded-[4px] text-[10px] capitalize"
                      >
                        {o.type}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                      {o.customerId
                        ? `Customer ${o.customerId.slice(-6)}`
                        : o.supplierId
                        ? `Supplier ${o.supplierId.slice(-6)}`
                        : "—"}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold">
                      {fmtMoney(o.total, o.currency)}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                      {fmtDate(o.orderDate)}
                    </td>
                    <td className="py-2.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 rounded-[4px] px-2"
                        onClick={() => setView(o)}
                      >
                        <Eye className="mr-1 h-3.5 w-3.5" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <OrderDetailDialog
        order={view}
        open={!!view}
        onOpenChange={(o) => !o && setView(null)}
      />
    </Card>
  );
}

// ============================================================
// SUPPLIERS TAB
// ============================================================
function SuppliersTab({
  suppliers,
  loading,
}: {
  suppliers: any[];
  loading: boolean;
}) {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);

  const addMut = useMutation({
    mutationFn: (body: any) => api.post("/api/erp/suppliers", body),
    onSuccess: () => {
      toast.success("Supplier added");
      qc.invalidateQueries({ queryKey: ["erp-suppliers"] });
      setAddOpen(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed to add supplier"),
  });

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base font-semibold">Suppliers</CardTitle>
        <Button
          size="sm"
          className="rounded-[4px]"
          style={{ backgroundColor: ERP_ORANGE }}
          onClick={() => setAddOpen(true)}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add Supplier
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-[4px]" />
            ))}
          </div>
        ) : suppliers.length === 0 ? (
          <div className="py-12 text-center">
            <Truck className="mx-auto h-8 w-8 text-muted-foreground/50" />
            <p className="mt-2 text-sm font-medium">No suppliers yet</p>
            <p className="text-xs text-muted-foreground">Add your first supplier.</p>
          </div>
        ) : (
          <div className="grid max-h-[28rem] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {suppliers.map((s) => (
              <div
                key={s.id}
                className="rounded-[4px] border border-border bg-card p-4 transition-all hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-[4px] text-xs font-bold text-white"
                      style={{ backgroundColor: ERP_ORANGE }}
                    >
                      {s.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{s.name}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {s.contactPerson || "No contact"}
                      </div>
                    </div>
                  </div>
                  <span
                    className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[9px] font-semibold capitalize"
                    style={
                      s.status === "active"
                        ? {
                            backgroundColor: "#DFF6DD",
                            color: "#0B6A0B",
                          }
                        : {
                            backgroundColor: "#F3F2F1",
                            color: "#605E5C",
                          }
                    }
                  >
                    {s.status}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < s.rating
                          ? "fill-current"
                          : "text-muted-foreground/30"
                      }`}
                      style={{ color: i < s.rating ? WARNING : undefined }}
                    />
                  ))}
                  <span className="ml-1 text-[10px] text-muted-foreground">
                    {s.rating}.0
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  {s.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-3 w-3 shrink-0" />
                      <span className="truncate">{s.email}</span>
                    </div>
                  )}
                  {s.phone && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3 w-3 shrink-0" />
                      <span>{s.phone}</span>
                    </div>
                  )}
                  {s.address && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{s.address}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <SupplierFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onSubmit={(body) => addMut.mutate(body)}
        loading={addMut.isPending}
      />
    </Card>
  );
}

// ============================================================
// PRODUCT FORM DIALOG
// ============================================================
function ProductFormDialog({
  open,
  onOpenChange,
  mode,
  product,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  mode: "create" | "edit";
  product?: any | null;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<any>({
    sku: "",
    name: "",
    description: "",
    category: "",
    price: 0,
    cost: 0,
    unit: "pcs",
    stockQty: 0,
    reorderLevel: 10,
    status: "active",
  });

  // Sync when dialog opens
  useEffect(() => {
    if (open) {
      if (mode === "edit" && product) {
        setForm({
          sku: product.sku || "",
          name: product.name || "",
          description: product.description || "",
          category: product.category || "",
          price: product.price || 0,
          cost: product.cost || 0,
          unit: product.unit || "pcs",
          stockQty: product.stockQty || 0,
          reorderLevel: product.reorderLevel || 0,
          status: product.status || "active",
        });
      } else {
        setForm({
          sku: "",
          name: "",
          description: "",
          category: "",
          price: 0,
          cost: 0,
          unit: "pcs",
          stockQty: 0,
          reorderLevel: 10,
          status: "active",
        });
      }
    }
  }, [open, mode, product]);

  const mut = useMutation({
    mutationFn: (body: any) =>
      mode === "create"
        ? api.post("/api/erp/products", body)
        : api.patch(`/api/erp/products/${product.id}`, body),
    onSuccess: () => {
      toast.success(mode === "create" ? "Product created" : "Product updated");
      qc.invalidateQueries({ queryKey: ["erp-products"] });
      onOpenChange(false);
    },
    onError: (e: any) =>
      toast.error(e.message || "Failed to save product"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-[4px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Add Product" : "Edit Product"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Create a new product or stock item."
              : "Update the product details below."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">SKU *</Label>
              <Input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="ORYX-XXX-001"
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Category</Label>
              <Select
                value={form.category || "none"}
                onValueChange={(v) =>
                  setForm({ ...form, category: v === "none" ? "" : v })
                }
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue placeholder="Select…" />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="none">— None —</SelectItem>
                  {PRODUCT_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Name *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Product name"
              className="rounded-[4px]"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              rows={2}
              placeholder="Short description"
              className="rounded-[4px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Price ($)</Label>
              <Input
                type="number"
                value={form.price}
                onChange={(e) =>
                  setForm({ ...form, price: Number(e.target.value) })
                }
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Cost ($)</Label>
              <Input
                type="number"
                value={form.cost}
                onChange={(e) =>
                  setForm({ ...form, cost: Number(e.target.value) })
                }
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Stock Qty</Label>
              <Input
                type="number"
                value={form.stockQty}
                onChange={(e) =>
                  setForm({ ...form, stockQty: Number(e.target.value) })
                }
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Reorder Level</Label>
              <Input
                type="number"
                value={form.reorderLevel}
                onChange={(e) =>
                  setForm({ ...form, reorderLevel: Number(e.target.value) })
                }
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Unit</Label>
              <Input
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Status</Label>
            <Select
              value={form.status}
              onValueChange={(v) => setForm({ ...form, status: v })}
            >
              <SelectTrigger className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="discontinued">Discontinued</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-[4px]"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="rounded-[4px]"
            style={{ backgroundColor: ERP_ORANGE }}
            disabled={!form.name || !form.sku || mut.isPending}
            onClick={() => mut.mutate(form)}
          >
            {mut.isPending
              ? "Saving…"
              : mode === "create"
              ? "Create product"
              : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// ADJUST STOCK DIALOG
// ============================================================
function AdjustStockDialog({
  product,
  open,
  onOpenChange,
  onSubmit,
  loading,
}: {
  product: any | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSubmit: (qty: number) => void;
  loading: boolean;
}) {
  const [qty, setQty] = useState(0);
  useEffect(() => {
    if (product) setQty(product.stockQty || 0);
  }, [product]);
  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-[4px]">
        <DialogHeader>
          <DialogTitle>Adjust Stock</DialogTitle>
          <DialogDescription>
            Set the new stock quantity for <b>{product.name}</b>.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-1">
          <Label className="text-xs">Current: {product.stockQty} {product.unit}</Label>
          <Input
            type="number"
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="rounded-[4px]"
          />
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 rounded-[4px]"
              onClick={() => setQty(Math.max(0, qty - 1))}
            >
              <Minus className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 rounded-[4px]"
              onClick={() => setQty(qty + 1)}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 rounded-[4px]"
              onClick={() => setQty(product.reorderLevel)}
            >
              Reorder
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-[4px]"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="rounded-[4px]"
            style={{ backgroundColor: ERP_ORANGE }}
            disabled={loading}
            onClick={() => onSubmit(qty)}
          >
            {loading ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// ORDER DETAIL DIALOG
// ============================================================
function OrderDetailDialog({
  order,
  open,
  onOpenChange,
}: {
  order: any | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<string>("");

  useEffect(() => {
    if (order) setStatus(order.status);
  }, [order]);

  const statusMut = useMutation({
    mutationFn: (s: string) =>
      api.patch(`/api/erp/orders/${order.id}`, { status: s }),
    onSuccess: () => {
      toast.success("Order status updated");
      qc.invalidateQueries({ queryKey: ["erp-orders"] });
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed to update"),
  });

  if (!order) return null;
  const items = order.items || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl rounded-[4px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="font-mono text-sm">{order.orderNo}</span>
            <Badge variant="secondary" className="rounded-[4px] text-[10px] capitalize">
              {order.type}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Placed {fmtDate(order.orderDate)} · {order.currency}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {/* Items */}
          <div className="rounded-[4px] border border-border">
            <div className="border-b border-border bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Line items ({items.length})
            </div>
            <div className="max-h-56 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-background">
                  <tr className="border-b border-border text-left text-[10px] uppercase text-muted-foreground">
                    <th className="px-3 py-1.5 font-medium">Product</th>
                    <th className="px-3 py-1.5 text-right font-medium">Qty</th>
                    <th className="px-3 py-1.5 text-right font-medium">Unit</th>
                    <th className="px-3 py-1.5 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-4 text-center text-xs text-muted-foreground">
                        No items
                      </td>
                    </tr>
                  ) : (
                    items.map((it: any) => (
                      <tr key={it.id} className="border-b border-border/60 last:border-0">
                        <td className="px-3 py-2">
                          <div className="text-sm font-medium">
                            {it.product?.name || "—"}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            {it.product?.sku}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right text-sm">{it.quantity}</td>
                        <td className="px-3 py-2 text-right text-sm">{fmtMoney(it.unitPrice)}</td>
                        <td className="px-3 py-2 text-right text-sm font-semibold">
                          {fmtMoney(it.total)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border bg-muted/30">
                    <td colSpan={3} className="px-3 py-2 text-right text-xs font-medium">
                      Grand total
                    </td>
                    <td className="px-3 py-2 text-right text-sm font-bold">
                      {fmtMoney(order.total, order.currency)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Status update */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Label className="text-xs">Status:</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-8 w-40 rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {ORDER_STATUSES.map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <StatusBadge status={status} />
            </div>
            <Button
              size="sm"
              className="rounded-[4px]"
              style={{ backgroundColor: ERP_ORANGE }}
              disabled={status === order.status || statusMut.isPending}
              onClick={() => statusMut.mutate(status)}
            >
              {statusMut.isPending ? "Updating…" : "Update status"}
            </Button>
          </div>

          {order.notes && (
            <div className="rounded-[4px] border border-border bg-muted/30 p-2 text-xs">
              <span className="font-semibold">Notes: </span>
              {order.notes}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// SUPPLIER FORM DIALOG
// ============================================================
function SupplierFormDialog({
  open,
  onOpenChange,
  onSubmit,
  loading,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSubmit: (body: any) => void;
  loading: boolean;
}) {
  const [form, setForm] = useState<any>({
    name: "",
    email: "",
    phone: "",
    contactPerson: "",
    address: "",
    rating: 3,
    status: "active",
  });

  useEffect(() => {
    if (open) {
      setForm({
        name: "",
        email: "",
        phone: "",
        contactPerson: "",
        address: "",
        rating: 3,
        status: "active",
      });
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-[4px]">
        <DialogHeader>
          <DialogTitle>Add Supplier</DialogTitle>
          <DialogDescription>Register a new vendor or supplier.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Supplier name"
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Contact person</Label>
              <Input
                value={form.contactPerson}
                onChange={(e) =>
                  setForm({ ...form, contactPerson: e.target.value })
                }
                placeholder="Contact person"
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Email</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="sales@supplier.com"
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 555 0100"
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Address</Label>
            <Textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              rows={2}
              className="rounded-[4px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Rating</Label>
              <Select
                value={String(form.rating)}
                onValueChange={(v) => setForm({ ...form, rating: Number(v) })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {[5, 4, 3, 2, 1].map((r) => (
                    <SelectItem key={r} value={String(r)}>
                      {"★".repeat(r)} ({r}.0)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-[4px]"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="rounded-[4px]"
            style={{ backgroundColor: ERP_ORANGE }}
            disabled={!form.name || loading}
            onClick={() => onSubmit(form)}
          >
            {loading ? "Adding…" : "Add supplier"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
