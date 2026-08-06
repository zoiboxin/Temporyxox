"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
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
  Legend,
} from "recharts";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ShoppingCart,
  Plus,
  Search,
  MoreHorizontal,
  Trash2,
  Pencil,
  Eye,
  LayoutDashboard,
  FileText,
  CreditCard,
  Users,
  BarChart3,
  DollarSign,
  TrendingUp,
  TrendingDown,
  X,
  Download,
  Printer,
  Send,
  CheckCircle2,
  Clock,
  AlertCircle,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { ModuleHeader, ModuleSubTabs, StatCard, OFFICE } from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";

type Tab = "dashboard" | "orders" | "invoices" | "payments" | "customers" | "reports";

interface OrderLine {
  id: string;
  productName: string;
  qty: number;
  price: number;
}

interface Order {
  id: string;
  number: string;
  customer: string;
  customerId: string;
  date: string;
  status: "draft" | "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
  lines: OrderLine[];
  notes: string;
}

interface Invoice {
  id: string;
  number: string;
  orderId: string;
  customer: string;
  date: string;
  dueDate: string;
  amount: number;
  tax: number;
  status: "draft" | "sent" | "paid" | "overdue" | "void";
}

interface Payment {
  id: string;
  number: string;
  invoiceId: string;
  customer: string;
  amount: number;
  method: "card" | "bank" | "cash" | "cheque";
  date: string;
  status: "pending" | "completed" | "failed";
}

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalOrders: number;
  totalSpent: number;
  lastOrder: string;
  segment: "vip" | "regular" | "new";
}

const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "orders", label: "Orders", icon: ShoppingCart },
  { id: "invoices", label: "Invoices", icon: FileText },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "customers", label: "Customers", icon: Users },
  { id: "reports", label: "Reports", icon: BarChart3 },
];

const ORDER_STATUS_META: Record<string, { bg: string; text: string; label: string; icon: any }> = {
  draft: { bg: "#EDEBE9", text: "#605E5C", label: "Draft", icon: FileText },
  pending: { bg: "#FFF4CE", text: "#806B00", label: "Pending", icon: Clock },
  confirmed: { bg: "#DEECF9", text: "#0078D4", label: "Confirmed", icon: CheckCircle2 },
  shipped: { bg: "#EAE3F2", text: "#5C2D91", label: "Shipped", icon: Send },
  delivered: { bg: "#DFF6DD", text: "#107C10", label: "Delivered", icon: CheckCircle2 },
  cancelled: { bg: "#FDE7E9", text: "#A4262C", label: "Cancelled", icon: X },
};

const INVOICE_STATUS_META: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: "#EDEBE9", text: "#605E5C", label: "Draft" },
  sent: { bg: "#DEECF9", text: "#0078D4", label: "Sent" },
  paid: { bg: "#DFF6DD", text: "#107C10", label: "Paid" },
  overdue: { bg: "#FDE7E9", text: "#A4262C", label: "Overdue" },
  void: { bg: "#EDEBE9", text: "#605E5C", label: "Void" },
};

const PAYMENT_STATUS_META: Record<string, { bg: string; text: string; label: string }> = {
  pending: { bg: "#FFF4CE", text: "#806B00", label: "Pending" },
  completed: { bg: "#DFF6DD", text: "#107C10", label: "Completed" },
  failed: { bg: "#FDE7E9", text: "#A4262C", label: "Failed" },
};

const mockCustomers: Customer[] = [
  { id: "c1", name: "Acme Corp", email: "billing@acme.com", phone: "+1 555 0100", totalOrders: 24, totalSpent: 145000, lastOrder: "2025-12-08", segment: "vip" },
  { id: "c2", name: "Globex Inc", email: "ap@globex.com", phone: "+1 555 0200", totalOrders: 12, totalSpent: 67000, lastOrder: "2025-12-05", segment: "regular" },
  { id: "c3", name: "Initech LLC", email: "pay@initech.com", phone: "+1 555 0300", totalOrders: 3, totalSpent: 12500, lastOrder: "2025-11-30", segment: "new" },
  { id: "c4", name: "Umbrella SA", email: "finance@umbrella.com", phone: "+1 555 0400", totalOrders: 45, totalSpent: 320000, lastOrder: "2025-12-09", segment: "vip" },
  { id: "c5", name: "Stark Industries", email: "ap@stark.com", phone: "+1 555 0500", totalOrders: 8, totalSpent: 45000, lastOrder: "2025-12-03", segment: "regular" },
];

const mockOrders: Order[] = [
  { id: "o1", number: "ORD-001", customer: "Acme Corp", customerId: "c1", date: "2025-12-08", status: "confirmed", lines: [{ id: "l1", productName: "Enterprise License", qty: 1, price: 12000 }, { id: "l2", productName: "Onboarding", qty: 1, price: 3000 }], notes: "Renewal" },
  { id: "o2", number: "ORD-002", customer: "Globex Inc", customerId: "c2", date: "2025-12-05", status: "shipped", lines: [{ id: "l3", productName: "Hardware Kit", qty: 5, price: 1500 }], notes: "" },
  { id: "o3", number: "ORD-003", customer: "Umbrella SA", customerId: "c4", date: "2025-12-09", status: "pending", lines: [{ id: "l4", productName: "Cloud Storage 1TB", qty: 10, price: 200 }], notes: "Bulk order" },
  { id: "o4", number: "ORD-004", customer: "Stark Industries", customerId: "c5", date: "2025-12-03", status: "delivered", lines: [{ id: "l5", productName: "Consulting Hours", qty: 40, price: 250 }], notes: "" },
  { id: "o5", number: "ORD-005", customer: "Initech LLC", customerId: "c3", date: "2025-11-30", status: "delivered", lines: [{ id: "l6", productName: "Starter Plan", qty: 1, price: 2500 }], notes: "" },
  { id: "o6", number: "ORD-006", customer: "Acme Corp", customerId: "c1", date: "2025-12-07", status: "draft", lines: [{ id: "l7", productName: "Add-on Module", qty: 2, price: 800 }], notes: "" },
];

const mockInvoices: Invoice[] = [
  { id: "i1", number: "INV-001", orderId: "o1", customer: "Acme Corp", date: "2025-12-08", dueDate: "2026-01-07", amount: 15000, tax: 750, status: "sent" },
  { id: "i2", number: "INV-002", orderId: "o2", customer: "Globex Inc", date: "2025-12-05", dueDate: "2026-01-04", amount: 7500, tax: 375, status: "paid" },
  { id: "i3", number: "INV-003", orderId: "o4", customer: "Stark Industries", date: "2025-12-03", dueDate: "2025-12-18", amount: 10000, tax: 500, status: "paid" },
  { id: "i4", number: "INV-004", orderId: "o5", customer: "Initech LLC", date: "2025-11-30", dueDate: "2025-12-15", amount: 2500, tax: 125, status: "overdue" },
  { id: "i5", number: "INV-005", orderId: "o3", customer: "Umbrella SA", date: "2025-12-09", dueDate: "2026-01-08", amount: 2000, tax: 100, status: "draft" },
];

const mockPayments: Payment[] = [
  { id: "p1", number: "PAY-001", invoiceId: "i2", customer: "Globex Inc", amount: 7875, method: "card", date: "2025-12-06", status: "completed" },
  { id: "p2", number: "PAY-002", invoiceId: "i3", customer: "Stark Industries", amount: 10500, method: "bank", date: "2025-12-10", status: "completed" },
  { id: "p3", number: "PAY-003", invoiceId: "i1", customer: "Acme Corp", amount: 15750, method: "bank", date: "2025-12-09", status: "pending" },
  { id: "p4", number: "PAY-004", invoiceId: "i4", customer: "Initech LLC", amount: 2625, method: "cheque", date: "2025-12-01", status: "failed" },
];

const PIE_COLORS = ["#0078D4", "#107C10", "#A4262C", "#FFB900", "#5C2D91", "#008575"];

export function SalesModule() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [orders, setOrders] = useState<Order[]>(mockOrders);
  const [invoices, setInvoices] = useState<Invoice[]>(mockInvoices);
  const [payments, setPayments] = useState<Payment[]>(mockPayments);
  const [customers] = useState<Customer[]>(mockCustomers);
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [viewOrder, setViewOrder] = useState<Order | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "sales") {
        setEditingOrder(null);
        setOrderDialogOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const stats = useMemo(() => {
    const totalRevenue = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.amount + i.tax, 0);
    const outstanding = invoices.filter((i) => i.status === "sent" || i.status === "overdue").reduce((s, i) => s + i.amount + i.tax, 0);
    return {
      totalOrders: orders.length,
      totalRevenue,
      outstanding,
      paidInvoices: invoices.filter((i) => i.status === "paid").length,
      pendingPayments: payments.filter((p) => p.status === "pending").length,
      totalCustomers: customers.length,
    };
  }, [orders, invoices, payments, customers]);

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={ShoppingCart}
        accent={OFFICE.success}
        title="Sales"
        description="Orders, invoices, payments and customer management."
        actions={
          <Button
            onClick={() => {
              setEditingOrder(null);
              setOrderDialogOpen(true);
            }}
            className="rounded-[4px] bg-[#107C10] hover:bg-[#0B5A0B]"
          >
            <Plus className="h-4 w-4" /> New Order
          </Button>
        }
      />

      <ModuleSubTabs tabs={TABS} value={tab} onChange={(t: Tab) => setTab(t)} layoutId="sales-tab-active" />

      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {tab === "dashboard" && <SalesDashboard stats={stats} orders={orders} invoices={invoices} payments={payments} />}
        {tab === "orders" && (
          <OrdersTab
            orders={orders}
            onEdit={(o) => { setEditingOrder(o); setOrderDialogOpen(true); }}
            onDelete={(id) => { setOrders((prev) => prev.filter((o) => o.id !== id)); toast.success("Order deleted"); }}
            onView={setViewOrder}
          />
        )}
        {tab === "invoices" && (
          <InvoicesTab
            invoices={invoices}
            onMarkPaid={(id) => {
              setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status: "paid" } : i)));
              toast.success("Invoice marked as paid");
            }}
            onSend={(id) => {
              setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status: "sent" } : i)));
              toast.success("Invoice sent");
            }}
            onVoid={(id) => {
              setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status: "void" } : i)));
              toast.success("Invoice voided");
            }}
          />
        )}
        {tab === "payments" && (
          <PaymentsTab
            payments={payments}
            invoices={invoices}
            onMarkCompleted={(id) => {
              setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, status: "completed" } : p)));
              toast.success("Payment completed");
            }}
          />
        )}
        {tab === "customers" && <CustomersTab customers={customers} />}
        {tab === "reports" && <SalesReports orders={orders} invoices={invoices} customers={customers} />}
      </motion.div>

      <OrderDialog
        open={orderDialogOpen}
        onOpenChange={setOrderDialogOpen}
        editing={editingOrder}
        customers={customers}
        onSave={(data) => {
          if (editingOrder) {
            setOrders((prev) => prev.map((o) => (o.id === editingOrder.id ? (data as Order) : o)));
            toast.success("Order updated");
          } else {
            setOrders((prev) => [{ ...data, id: `o${Date.now()}`, number: `ORD-${String(prev.length + 1).padStart(3, "0")}` } as Order, ...prev]);
            toast.success("Order created");
          }
          setOrderDialogOpen(false);
          setEditingOrder(null);
        }}
      />

      <Dialog open={!!viewOrder} onOpenChange={(o) => !o && setViewOrder(null)}>
        <DialogContent className="rounded-[4px] sm:max-w-[640px]">
          {viewOrder ? <OrderDetail order={viewOrder} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Dashboard
// ────────────────────────────────────────────────────────────────────────────
function SalesDashboard({ stats, orders, invoices, payments }: any) {
  const monthly = [
    { month: "Aug", revenue: 42000 },
    { month: "Sep", revenue: 51000 },
    { month: "Oct", revenue: 47000 },
    { month: "Nov", revenue: 63000 },
    { month: "Dec", revenue: 78000 },
  ];
  const statusBreakdown = Object.entries(ORDER_STATUS_META).map(([k, v]) => ({
    name: v.label,
    value: orders.filter((o: Order) => o.status === k).length,
  })).filter((s: any) => s.value > 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={DollarSign} label="Revenue" value={`$${(stats.totalRevenue / 1000).toFixed(1)}k`} accent={OFFICE.success} hint="paid invoices" />
        <StatCard icon={Clock} label="Outstanding" value={`$${(stats.outstanding / 1000).toFixed(1)}k`} accent={OFFICE.warning} hint="awaiting payment" />
        <StatCard icon={ShoppingCart} label="Orders" value={stats.totalOrders} accent={OFFICE.primary} />
        <StatCard icon={Users} label="Customers" value={stats.totalCustomers} accent={OFFICE.purple} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Revenue Trend</CardTitle></CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={monthly}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#107C10" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#107C10" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#605E5C" }} />
                <YAxis tick={{ fontSize: 11, fill: "#605E5C" }} />
                <Tooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Area type="monotone" dataKey="revenue" stroke="#107C10" fill="url(#rev)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Order Status</CardTitle></CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={statusBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {statusBreakdown.map((_: any, i: number) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Recent Payments</CardTitle></CardHeader>
        <CardContent className="space-y-2 p-3">
          {payments.slice(0, 5).map((p: Payment) => (
            <div key={p.id} className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${PAYMENT_STATUS_META[p.status].text}15` }}>
                <CreditCard className="h-4 w-4" style={{ color: PAYMENT_STATUS_META[p.status].text }} />
              </span>
              <div className="flex-1">
                <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{p.customer}</div>
                <div className="text-xs text-muted-foreground">{p.number} • {p.method}</div>
              </div>
              <div className="text-sm font-bold" style={{ color: OFFICE.success }}>${p.amount.toLocaleString()}</div>
              <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: PAYMENT_STATUS_META[p.status].bg, color: PAYMENT_STATUS_META[p.status].text }}>
                {PAYMENT_STATUS_META[p.status].label}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Orders tab
// ────────────────────────────────────────────────────────────────────────────
function OrdersTab({ orders, onEdit, onDelete, onView }: { orders: Order[]; onEdit: (o: Order) => void; onDelete: (id: string) => void; onView: (o: Order) => void; }) {
  const [search, setSearch] = useState("");
  const filtered = orders.filter((o) =>
    o.number.toLowerCase().includes(search.toLowerCase()) ||
    o.customer.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <div className="mb-3 flex items-center gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search orders..." value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-[4px] border-[#EDEBE9] pl-8" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Order #</th>
                <th className="px-3 py-2 font-medium">Customer</th>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium">Items</th>
                <th className="px-3 py-2 font-medium">Total</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const total = o.lines.reduce((s, l) => s + l.qty * l.price, 0);
                return (
                  <tr key={o.id} className="cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]" onClick={() => onView(o)}>
                    <td className="px-3 py-2.5 font-mono text-xs">{o.number}</td>
                    <td className="px-3 py-2.5"><div className="font-medium" style={{ color: OFFICE.text }}>{o.customer}</div></td>
                    <td className="px-3 py-2.5 text-xs">{new Date(o.date).toLocaleDateString()}</td>
                    <td className="px-3 py-2.5 text-xs">{o.lines.reduce((s, l) => s + l.qty, 0)}</td>
                    <td className="px-3 py-2.5 font-semibold" style={{ color: OFFICE.success }}>${total.toLocaleString()}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: ORDER_STATUS_META[o.status].bg, color: ORDER_STATUS_META[o.status].text }}>
                        {ORDER_STATUS_META[o.status].label}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="text-[#605E5C] hover:text-[#323130]"><MoreHorizontal className="h-4 w-4" /></button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-[4px]">
                          <DropdownMenuItem onClick={() => onView(o)}><Eye className="mr-2 h-3.5 w-3.5" /> View</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onEdit(o)}><Pencil className="mr-2 h-3.5 w-3.5" /> Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onDelete(o.id)} className="text-[#A4262C]"><Trash2 className="mr-2 h-3.5 w-3.5" /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Invoices tab
// ────────────────────────────────────────────────────────────────────────────
function InvoicesTab({ invoices, onMarkPaid, onSend, onVoid }: any) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Invoice #</th>
                <th className="px-3 py-2 font-medium">Customer</th>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium">Due</th>
                <th className="px-3 py-2 font-medium">Amount</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((i: Invoice) => (
                <tr key={i.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                  <td className="px-3 py-2.5 font-mono text-xs">{i.number}</td>
                  <td className="px-3 py-2.5"><div className="font-medium" style={{ color: OFFICE.text }}>{i.customer}</div></td>
                  <td className="px-3 py-2.5 text-xs">{new Date(i.date).toLocaleDateString()}</td>
                  <td className="px-3 py-2.5 text-xs">{new Date(i.dueDate).toLocaleDateString()}</td>
                  <td className="px-3 py-2.5 font-semibold">${(i.amount + i.tax).toLocaleString()}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: INVOICE_STATUS_META[i.status].bg, color: INVOICE_STATUS_META[i.status].text }}>
                      {INVOICE_STATUS_META[i.status].label}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="text-[#605E5C] hover:text-[#323130]"><MoreHorizontal className="h-4 w-4" /></button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-[4px]">
                        <DropdownMenuItem onClick={() => onSend(i.id)}><Send className="mr-2 h-3.5 w-3.5" /> Send</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onMarkPaid(i.id)}><CheckCircle2 className="mr-2 h-3.5 w-3.5" /> Mark Paid</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toast.success("Downloading PDF...")}><Download className="mr-2 h-3.5 w-3.5" /> PDF</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onVoid(i.id)} className="text-[#A4262C]"><X className="mr-2 h-3.5 w-3.5" /> Void</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Payments tab
// ────────────────────────────────────────────────────────────────────────────
function PaymentsTab({ payments, invoices, onMarkCompleted }: any) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Payment #</th>
                <th className="px-3 py-2 font-medium">Customer</th>
                <th className="px-3 py-2 font-medium">Invoice</th>
                <th className="px-3 py-2 font-medium">Amount</th>
                <th className="px-3 py-2 font-medium">Method</th>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p: Payment) => {
                const inv = invoices.find((i: Invoice) => i.id === p.invoiceId);
                return (
                  <tr key={p.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                    <td className="px-3 py-2.5 font-mono text-xs">{p.number}</td>
                    <td className="px-3 py-2.5"><div className="font-medium" style={{ color: OFFICE.text }}>{p.customer}</div></td>
                    <td className="px-3 py-2.5 text-xs font-mono">{inv?.number || "—"}</td>
                    <td className="px-3 py-2.5 font-semibold" style={{ color: OFFICE.success }}>${p.amount.toLocaleString()}</td>
                    <td className="px-3 py-2.5 text-xs capitalize">{p.method}</td>
                    <td className="px-3 py-2.5 text-xs">{new Date(p.date).toLocaleDateString()}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: PAYMENT_STATUS_META[p.status].bg, color: PAYMENT_STATUS_META[p.status].text }}>
                        {PAYMENT_STATUS_META[p.status].label}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {p.status === "pending" ? (
                        <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => onMarkCompleted(p.id)}>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Customers tab
// ────────────────────────────────────────────────────────────────────────────
function CustomersTab({ customers }: { customers: Customer[] }) {
  const [search, setSearch] = useState("");
  const filtered = customers.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));
  const SEGMENT_META: Record<string, { bg: string; text: string }> = {
    vip: { bg: "#FFF4CE", text: "#806B00" },
    regular: { bg: "#DEECF9", text: "#0078D4" },
    new: { bg: "#DFF6DD", text: "#107C10" },
  };
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <div className="mb-3 flex items-center gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search customers..." value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-[4px] border-[#EDEBE9] pl-8" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Customer</th>
                <th className="px-3 py-2 font-medium">Email</th>
                <th className="px-3 py-2 font-medium">Orders</th>
                <th className="px-3 py-2 font-medium">Total Spent</th>
                <th className="px-3 py-2 font-medium">Last Order</th>
                <th className="px-3 py-2 font-medium">Segment</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                  <td className="px-3 py-2.5"><div className="font-medium" style={{ color: OFFICE.text }}>{c.name}</div></td>
                  <td className="px-3 py-2.5 text-xs"><a href={`mailto:${c.email}`} className="text-[#0078D4] hover:underline">{c.email}</a></td>
                  <td className="px-3 py-2.5 text-xs">{c.totalOrders}</td>
                  <td className="px-3 py-2.5 font-semibold" style={{ color: OFFICE.success }}>${c.totalSpent.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-xs">{new Date(c.lastOrder).toLocaleDateString()}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px] uppercase" style={{ backgroundColor: SEGMENT_META[c.segment].bg, color: SEGMENT_META[c.segment].text }}>
                      {c.segment}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Reports
// ────────────────────────────────────────────────────────────────────────────
function SalesReports({ orders, invoices, customers }: any) {
  const topCustomers = [...customers].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 5);
  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Top Customers</CardTitle></CardHeader>
        <CardContent className="p-3">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={topCustomers} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" />
              <XAxis type="number" tick={{ fontSize: 10, fill: "#605E5C" }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: "#605E5C" }} width={120} />
              <Tooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
              <Bar dataKey="totalSpent" fill="#107C10" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="flex flex-row items-center justify-between p-3">
          <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Sales Summary</CardTitle>
          <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => toast.success("Report exported")}><Download className="h-3.5 w-3.5" /> Export</Button>
        </CardHeader>
        <CardContent className="p-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
              <div className="text-2xl font-bold" style={{ color: OFFICE.primary }}>{orders.length}</div>
              <div className="text-xs text-muted-foreground">Total orders</div>
            </div>
            <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
              <div className="text-2xl font-bold" style={{ color: OFFICE.success }}>{invoices.filter((i: Invoice) => i.status === "paid").length}</div>
              <div className="text-xs text-muted-foreground">Paid invoices</div>
            </div>
            <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
              <div className="text-2xl font-bold" style={{ color: OFFICE.warning }}>{invoices.filter((i: Invoice) => i.status === "sent").length}</div>
              <div className="text-xs text-muted-foreground">Pending invoices</div>
            </div>
            <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
              <div className="text-2xl font-bold" style={{ color: OFFICE.danger }}>{invoices.filter((i: Invoice) => i.status === "overdue").length}</div>
              <div className="text-xs text-muted-foreground">Overdue</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Order Dialog (with line items)
// ────────────────────────────────────────────────────────────────────────────
function OrderDialog({ open, onOpenChange, editing, customers, onSave }: any) {
  const [form, setForm] = useState<Partial<Order>>({});
  useEffect(() => {
    if (open) {
      setForm(
        editing || {
          number: "",
          customer: customers[0]?.name || "",
          customerId: customers[0]?.id || "",
          date: new Date().toISOString().slice(0, 10),
          status: "draft",
          lines: [{ id: `l${Date.now()}`, productName: "", qty: 1, price: 0 }],
          notes: "",
        }
      );
    }
  }, [open, editing]);

  const updateLine = (id: string, patch: Partial<OrderLine>) => {
    setForm({ ...form, lines: (form.lines || []).map((l) => (l.id === id ? { ...l, ...patch } : l)) });
  };
  const addLine = () => setForm({ ...form, lines: [...(form.lines || []), { id: `l${Date.now()}`, productName: "", qty: 1, price: 0 }] });
  const removeLine = (id: string) => setForm({ ...form, lines: (form.lines || []).filter((l) => l.id !== id) });

  const total = (form.lines || []).reduce((s, l) => s + l.qty * l.price, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[4px] sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Order" : "New Order"}</DialogTitle>
          <DialogDescription>{editing ? "Update order details and line items." : "Create a new sales order."}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Customer</Label>
              <Select value={form.customerId} onValueChange={(v) => {
                const c = customers.find((x: Customer) => x.id === v);
                setForm({ ...form, customerId: v, customer: c?.name || "" });
              }}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {customers.map((c: Customer) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Date</Label>
              <Input type="date" value={form.date || ""} onChange={(e) => setForm({ ...form, date: e.target.value })} className="rounded-[4px]" />
            </div>
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v: any) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(ORDER_STATUS_META).map(([k, v]) => (<SelectItem key={k} value={k}>{v.label}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label className="text-xs">Line Items</Label>
              <Button size="sm" variant="outline" className="rounded-[4px]" onClick={addLine}><Plus className="h-3 w-3" /> Add Line</Button>
            </div>
            <div className="space-y-2">
              {(form.lines || []).map((l) => (
                <div key={l.id} className="grid grid-cols-[1fr_60px_100px_32px] gap-2">
                  <Input placeholder="Product name" value={l.productName} onChange={(e) => updateLine(l.id, { productName: e.target.value })} className="rounded-[4px]" />
                  <Input type="number" placeholder="Qty" value={l.qty} onChange={(e) => updateLine(l.id, { qty: Number(e.target.value) })} className="rounded-[4px]" />
                  <Input type="number" placeholder="Price" value={l.price} onChange={(e) => updateLine(l.id, { price: Number(e.target.value) })} className="rounded-[4px]" />
                  <Button size="sm" variant="ghost" onClick={() => removeLine(l.id)}><X className="h-3.5 w-3.5" /></Button>
                </div>
              ))}
            </div>
            <div className="mt-2 text-right text-sm">
              <span className="text-muted-foreground">Total: </span>
              <span className="text-lg font-bold" style={{ color: OFFICE.success }}>${total.toLocaleString()}</span>
            </div>
          </div>
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="rounded-[4px]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">Cancel</Button>
          <Button
            onClick={() => {
              if (!form.customerId) {
                toast.error("Customer is required");
                return;
              }
              onSave({ ...form, id: editing?.id || "" });
            }}
            className="rounded-[4px] bg-[#107C10] hover:bg-[#0B5A0B]"
          >
            {editing ? "Save Changes" : "Create Order"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Order detail
// ────────────────────────────────────────────────────────────────────────────
function OrderDetail({ order }: { order: Order }) {
  const total = order.lines.reduce((s, l) => s + l.qty * l.price, 0);
  return (
    <div>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <span className="font-mono text-base">{order.number}</span>
          <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: ORDER_STATUS_META[order.status].bg, color: ORDER_STATUS_META[order.status].text }}>
            {ORDER_STATUS_META[order.status].label}
          </Badge>
        </DialogTitle>
        <DialogDescription>
          {order.customer} • {new Date(order.date).toLocaleDateString()}
        </DialogDescription>
      </DialogHeader>
      <div className="mt-4 space-y-3">
        <div className="rounded-[4px] border border-[#EDEBE9]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Product</th>
                <th className="px-3 py-2 font-medium">Qty</th>
                <th className="px-3 py-2 font-medium">Price</th>
                <th className="px-3 py-2 font-medium text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.lines.map((l) => (
                <tr key={l.id} className="border-b border-[#EDEBE9] last:border-0">
                  <td className="px-3 py-2">{l.productName}</td>
                  <td className="px-3 py-2">{l.qty}</td>
                  <td className="px-3 py-2">${l.price.toLocaleString()}</td>
                  <td className="px-3 py-2 text-right font-medium">${(l.qty * l.price).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#FAF9F8]">
                <td colSpan={3} className="px-3 py-2 text-right font-medium">Total:</td>
                <td className="px-3 py-2 text-right text-lg font-bold" style={{ color: OFFICE.success }}>${total.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        {order.notes ? (
          <div className="rounded-[4px] border border-[#EDEBE9] p-3">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Notes</div>
            <p className="mt-1 text-sm" style={{ color: OFFICE.text }}>{order.notes}</p>
          </div>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="rounded-[4px]" onClick={() => toast.success("Printing...")}><Printer className="h-4 w-4" /> Print</Button>
          <Button className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]" onClick={() => toast.success("Invoice generated")}><FileText className="h-4 w-4" /> Generate Invoice</Button>
        </div>
      </div>
    </div>
  );
}
