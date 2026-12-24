"use client";

// ============================================================
// Billing module — professional, API-backed
// Invoices (finance-service :3014) · Payments & Subscriptions (sales-service :3022)
// Dashboard · Invoices (full CRUD) · Payments · Subscriptions
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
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
  LayoutDashboard,
  FileText,
  CreditCard,
  RefreshCcw,
  Plus,
  Search,
  Trash2,
  Pencil,
  Eye,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Ban,
  Printer,
  Send,
  TrendingUp,
  Receipt,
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
type Tab = "dashboard" | "invoices" | "payments" | "subscriptions";

interface InvoiceItem { name: string; quantity: number; unitPrice: number; }

interface Invoice {
  id: string;
  invoiceNo: string;
  type: string; // sales | purchase
  customerId: string | null;
  supplierId: string | null;
  status: string; // draft | sent | paid | overdue | void
  issueDate: string;
  dueDate: string | null;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discount: number;
  total: number;
  paidAmount: number;
  currency: string;
  notes: string | null;
  items: InvoiceItem[];
}

interface Payment {
  id: string;
  paymentNo: string;
  method: string;
  status: string;
  amount: number;
  currency: string;
  reference: string | null;
  payer: string | null;
  paidAt: string | null;
  notes: string | null;
}

interface Subscription {
  id: string;
  name: string;
  plan: string;
  status: string;
  amount: number;
  currency: string;
  cycle: string;
  seats: number;
  customerName: string | null;
  nextBilling: string | null;
}

const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "invoices", label: "Invoices", icon: FileText },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "subscriptions", label: "Subscriptions", icon: RefreshCcw },
];

const INV_STATUS_META: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: "#EDEBE9", text: "#605E5C", label: "Draft" },
  sent: { bg: "#DEECF9", text: "#0078D4", label: "Sent" },
  paid: { bg: "#DFF6DD", text: "#107C10", label: "Paid" },
  overdue: { bg: "#FDE7E9", text: "#A4262C", label: "Overdue" },
  void: { bg: "#F3F2F1", text: "#A19F9D", label: "Void" },
};

const PAY_STATUS_META: Record<string, { bg: string; text: string; label: string }> = {
  pending: { bg: "#FFF4CE", text: "#806B00", label: "Pending" },
  completed: { bg: "#DFF6DD", text: "#107C10", label: "Completed" },
  failed: { bg: "#FDE7E9", text: "#A4262C", label: "Failed" },
  refunded: { bg: "#EAE3F2", text: "#5C2D91", label: "Refunded" },
};

const SUB_STATUS_META: Record<string, { bg: string; text: string; label: string }> = {
  active: { bg: "#DFF6DD", text: "#107C10", label: "Active" },
  trialing: { bg: "#DEECF9", text: "#0078D4", label: "Trialing" },
  "past-due": { bg: "#FFF4CE", text: "#806B00", label: "Past due" },
  cancelled: { bg: "#FDE7E9", text: "#A4262C", label: "Cancelled" },
};

const METHODS = ["card", "bank", "cash", "online"];
const PLANS = ["starter", "pro", "enterprise"];
const CYCLES = ["monthly", "yearly"];
const PIE_COLORS = ["#0078D4", "#107C10", "#A4262C", "#FFB900", "#5C2D91", "#605E5C"];

function money(n: number, opts: { compact?: boolean } = {}) {
  if (opts.compact && Math.abs(n) >= 1000) {
    return `$${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);
}

function fmtDate(d?: string | null) {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function isOverdue(inv: Invoice) {
  if (!inv.dueDate || inv.status === "paid" || inv.status === "void" || inv.status === "draft") return false;
  const d = new Date(inv.dueDate);
  d.setHours(23, 59, 59, 999);
  return d.getTime() < Date.now();
}

function statusOf(inv: Invoice) {
  // surface overdue dynamically even if the record still says "sent"
  if (inv.status === "sent" && isOverdue(inv)) return "overdue";
  return inv.status;
}

// ============================================================
// Main module
// ============================================================
export function BillingModule() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const qc = useQueryClient();

  const invoicesQ = useQuery({
    queryKey: ["billing-invoices"],
    queryFn: () => api.get<{ items: Invoice[] }>("/api/fin/invoices"),
  });
  const paymentsQ = useQuery({
    queryKey: ["billing-payments"],
    queryFn: () => api.get<{ items: Payment[] }>("/api/ms/sales/payments"),
  });
  const subsQ = useQuery({
    queryKey: ["billing-subscriptions"],
    queryFn: () => api.get<{ items: Subscription[] }>("/api/ms/sales/subscriptions"),
  });
  // CRM customers for resolving invoice customer names
  const customersQ = useQuery({
    queryKey: ["billing-crm-customers"],
    queryFn: () => api.get<{ items: any[] }>("/api/crm/customers"),
  });

  const invoices = invoicesQ.data?.items || [];
  const payments = paymentsQ.data?.items || [];
  const subs = subsQ.data?.items || [];
  const crmCustomers = customersQ.data?.items || [];

  const customerNameOf = (id: string | null) => {
    if (!id) return null;
    const c = crmCustomers.find((x) => x.id === id);
    return c?.name || c?.company || null;
  };

  const invalidateInvoices = () => {
    qc.invalidateQueries({ queryKey: ["billing-invoices"] });
    qc.invalidateQueries({ queryKey: ["billing-payments"] });
    qc.invalidateQueries({ queryKey: ["fin-overview"] });
    qc.invalidateQueries({ queryKey: ["finance-invoices"] });
  };
  const invalidateSales = () => {
    qc.invalidateQueries({ queryKey: ["billing-payments"] });
    qc.invalidateQueries({ queryKey: ["billing-subscriptions"] });
    qc.invalidateQueries({ queryKey: ["sales-stats"] });
  };

  // ── Invoice mutations (finance-service) ──
  const createInvMut = useMutation({
    mutationFn: (body: any) => api.post("/api/fin/invoices", body),
    onSuccess: () => { invalidateInvoices(); toast.success("Invoice created"); setInvFormOpen(false); },
    onError: (e: any) => toast.error(e.message || "Failed to create invoice"),
  });
  const patchInvMut = useMutation({
    mutationFn: ({ id, ...body }: any) => api.patch(`/api/fin/invoices/${id}`, body),
    onSuccess: () => invalidateInvoices(),
    onError: (e: any) => toast.error(e.message || "Failed to update invoice"),
  });

  // ── Payment mutations (sales-service) ──
  const createPayMut = useMutation({
    mutationFn: (body: any) => api.post("/api/ms/sales/payments", body),
    onSuccess: () => { invalidateSales(); toast.success("Payment recorded"); setPayFormOpen(false); },
    onError: (e: any) => toast.error(e.message || "Failed to record payment"),
  });
  const patchPayMut = useMutation({
    mutationFn: ({ id, ...body }: any) => api.patch(`/api/ms/sales/payments/${id}`, body),
    onSuccess: () => invalidateSales(),
    onError: (e: any) => toast.error(e.message || "Failed to update payment"),
  });
  const deletePayMut = useMutation({
    mutationFn: (id: string) => api.delete(`/api/ms/sales/payments/${id}`),
    onSuccess: () => { invalidateSales(); toast.success("Payment deleted"); },
    onError: (e: any) => toast.error(e.message || "Failed to delete payment"),
  });

  // ── Subscription mutations (sales-service) ──
  const createSubMut = useMutation({
    mutationFn: (body: any) => api.post("/api/ms/sales/subscriptions", body),
    onSuccess: () => { invalidateSales(); toast.success("Subscription created"); setSubFormOpen(false); },
    onError: (e: any) => toast.error(e.message || "Failed to create subscription"),
  });
  const patchSubMut = useMutation({
    mutationFn: ({ id, ...body }: any) => api.patch(`/api/ms/sales/subscriptions/${id}`, body),
    onSuccess: () => invalidateSales(),
    onError: (e: any) => toast.error(e.message || "Failed to update subscription"),
  });
  const deleteSubMut = useMutation({
    mutationFn: (id: string) => api.delete(`/api/ms/sales/subscriptions/${id}`),
    onSuccess: () => { invalidateSales(); toast.success("Subscription deleted"); },
    onError: (e: any) => toast.error(e.message || "Failed to delete subscription"),
  });

  // ── Dialog state ──
  const [invFormOpen, setInvFormOpen] = useState(false);
  const [editingInv, setEditingInv] = useState<Invoice | null>(null);
  const [viewInv, setViewInv] = useState<Invoice | null>(null);
  const [payFormOpen, setPayFormOpen] = useState(false);
  const [editingPay, setEditingPay] = useState<Payment | null>(null);
  const [subFormOpen, setSubFormOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);

  // Toolbar "New Invoice" action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "billing") {
        setEditingInv(null);
        setInvFormOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  /** Record a payment for an invoice: creates payment + marks invoice paid */
  const recordInvoicePayment = (inv: Invoice) => {
    createPayMut.mutate(
      {
        method: "bank",
        status: "completed",
        amount: Math.max(0, (Number(inv.total) || 0) - (Number(inv.paidAmount) || 0)),
        reference: inv.invoiceNo,
        payer:
          customerNameOf(inv.customerId) ||
          inv.customerId ||
          inv.supplierId ||
          "Customer",
        paidAt: new Date().toISOString().slice(0, 10),
        notes: `Payment for ${inv.invoiceNo}`,
      },
      {
        onSuccess: () => {
          patchInvMut.mutate({ id: inv.id, status: "paid", paidAmount: inv.total });
          toast.success(`Payment recorded for ${inv.invoiceNo}`);
        },
      }
    );
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={Receipt}
        accent={OFFICE.primary}
        title="Billing"
        description="Invoices, payments & recurring subscriptions"
        actions={
          tab === "invoices" || tab === "dashboard" ? (
            <Button
              size="sm"
              className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]"
              onClick={() => { setEditingInv(null); setInvFormOpen(true); }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              New Invoice
            </Button>
          ) : tab === "payments" ? (
            <Button
              size="sm"
              className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]"
              onClick={() => { setEditingPay(null); setPayFormOpen(true); }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Record Payment
            </Button>
          ) : (
            <Button
              size="sm"
              className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]"
              onClick={() => { setEditingSub(null); setSubFormOpen(true); }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              New Subscription
            </Button>
          )
        }
      />

      <ModuleSubTabs tabs={TABS} value={tab} onChange={setTab} layoutId="billing-tabs" />

      {tab === "dashboard" && (
        <BillingDashboard
          invoices={invoices}
          payments={payments}
          subs={subs}
          loading={invoicesQ.isLoading || paymentsQ.isLoading || subsQ.isLoading}
          customerNameOf={customerNameOf}
          onViewInvoice={setViewInv}
          onGoTab={setTab}
        />
      )}

      {tab === "invoices" && (
        <InvoicesTab
          invoices={invoices}
          loading={invoicesQ.isLoading}
          customerNameOf={customerNameOf}
          onView={(inv) => setViewInv(inv)}
          onEdit={(inv) => { setEditingInv(inv); setInvFormOpen(true); }}
          onMarkSent={(inv) => patchInvMut.mutate({ id: inv.id, status: "sent" })}
          onRecordPayment={recordInvoicePayment}
          onVoid={(inv) => patchInvMut.mutate({ id: inv.id, status: "void" })}
        />
      )}

      {tab === "payments" && (
        <PaymentsTab
          payments={payments}
          loading={paymentsQ.isLoading}
          onEdit={(p) => { setEditingPay(p); setPayFormOpen(true); }}
          onDelete={(id) => deletePayMut.mutate(id)}
          onSetStatus={(p, status) => patchPayMut.mutate({ id: p.id, status })}
        />
      )}

      {tab === "subscriptions" && (
        <SubscriptionsTab
          subs={subs}
          loading={subsQ.isLoading}
          onEdit={(s) => { setEditingSub(s); setSubFormOpen(true); }}
          onDelete={(id) => deleteSubMut.mutate(id)}
          onSetStatus={(s, status) => patchSubMut.mutate({ id: s.id, status })}
        />
      )}

      {/* Dialogs */}
      <InvoiceFormDialog
        open={invFormOpen}
        onOpenChange={setInvFormOpen}
        editing={editingInv}
        saving={createInvMut.isPending}
        customers={crmCustomers}
        onSave={(body) => createInvMut.mutate(body)}
        onPatch={(body) => patchInvMut.mutate(body)}
      />
      <InvoiceDetailDialog
        invoice={viewInv}
        customerNameOf={customerNameOf}
        onOpenChange={(o) => !o && setViewInv(null)}
        onRecordPayment={(inv) => { recordInvoicePayment(inv); setViewInv(null); }}
      />
      <PaymentFormDialog
        open={payFormOpen}
        onOpenChange={setPayFormOpen}
        editing={editingPay}
        saving={createPayMut.isPending}
        invoices={invoices}
        onSave={(body) => {
          if (editingPay) patchPayMut.mutate({ id: editingPay.id, ...body });
          else createPayMut.mutate(body);
        }}
        onPatch={(body) => patchPayMut.mutate(body)}
      />
      <SubscriptionFormDialog
        open={subFormOpen}
        onOpenChange={setSubFormOpen}
        editing={editingSub}
        saving={createSubMut.isPending}
        onSave={(body) => {
          if (editingSub) patchSubMut.mutate({ id: editingSub.id, ...body });
          else createSubMut.mutate(body);
        }}
        onPatch={(body) => patchSubMut.mutate(body)}
      />
    </div>
  );
}

// ============================================================
// Dashboard
// ============================================================
function BillingDashboard({
  invoices, payments, subs, loading, customerNameOf, onViewInvoice, onGoTab,
}: {
  invoices: Invoice[];
  payments: Payment[];
  subs: Subscription[];
  loading: boolean;
  customerNameOf: (id: string | null) => string | null;
  onViewInvoice: (inv: Invoice) => void;
  onGoTab: (t: Tab) => void;
}) {
  const derived = useMemo(() => {
    const live = invoices.filter((i) => statusOf(i) !== "void");
    const outstanding = live
      .filter((i) => ["sent", "overdue"].includes(statusOf(i)))
      .reduce((s, i) => s + Math.max(0, (Number(i.total) || 0) - (Number(i.paidAmount) || 0)), 0);
    const overdueItems = live.filter((i) => statusOf(i) === "overdue");
    const overdueAmount = overdueItems.reduce(
      (s, i) => s + Math.max(0, (Number(i.total) || 0) - (Number(i.paidAmount) || 0)), 0
    );
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const collected = payments
      .filter((p) => p.status === "completed" && (p.paidAt || "").slice(0, 7) === monthKey)
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const activeSubs = subs.filter((s) => s.status === "active" || s.status === "trialing");
    const mrr = activeSubs.reduce(
      (s, x) => s + (x.cycle === "yearly" ? (Number(x.amount) || 0) / 12 : Number(x.amount) || 0), 0
    );
    const byStatus: Record<string, number> = {};
    for (const i of live) {
      const st = statusOf(i);
      byStatus[st] = (byStatus[st] || 0) + 1;
    }
    const statusData = Object.entries(byStatus).map(([k, v]) => ({ key: k, name: INV_STATUS_META[k]?.label || k, value: v }));
    return { outstanding, overdueItems, overdueAmount, collected, mrr, activeSubs: activeSubs.length, pastDue: subs.filter((s) => s.status === "past-due").length, statusData };
  }, [invoices, payments, subs]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-[4px]" />)}
        </div>
        <Skeleton className="h-72 rounded-[4px]" />
      </div>
    );
  }

  const recentPayments = payments.slice(0, 6);
  const upcomingSubs = subs
    .filter((s) => s.status === "active" || s.status === "trialing" || s.status === "past-due")
    .sort((a, b) => (a.nextBilling || "9999").localeCompare(b.nextBilling || "9999"))
    .slice(0, 5);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Outstanding"
          value={money(derived.outstanding)}
          icon={Clock}
          accent={OFFICE.warning}
          hint="sent & overdue invoices"
        />
        <StatCard
          label="Overdue"
          value={money(derived.overdueAmount)}
          icon={AlertTriangle}
          accent={OFFICE.danger}
          hint={`${derived.overdueItems.length} invoice${derived.overdueItems.length === 1 ? "" : "s"} past due`}
        />
        <StatCard
          label="Collected this month"
          value={money(derived.collected)}
          icon={DollarSign}
          accent={OFFICE.success}
          hint="completed payments"
        />
        <StatCard
          label="Recurring revenue (MRR)"
          value={money(derived.mrr)}
          icon={TrendingUp}
          accent={OFFICE.primary}
          hint={`${derived.activeSubs} active · ${derived.pastDue} past due`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Invoices by status</CardTitle>
          </CardHeader>
          <CardContent className="h-56 p-4 pt-0">
            {derived.statusData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No invoices yet</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={derived.statusData} dataKey="value" nameKey="name" innerRadius={42} outerRadius={66} paddingAngle={2} strokeWidth={0}>
                      {derived.statusData.map((s, i) => (
                        <Cell key={s.key} fill={INV_STATUS_META[s.key]?.text || PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: any, n: any) => [`${v} invoices`, n]} contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1">
                  {derived.statusData.map((s) => (
                    <span key={s.key} className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: INV_STATUS_META[s.key]?.text }} />
                      {s.name} ({s.value})
                    </span>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Unpaid invoices</CardTitle>
            <Button variant="ghost" size="sm" className="h-7 rounded-[4px] px-2 text-xs" onClick={() => onGoTab("invoices")}>
              View all
            </Button>
          </CardHeader>
          <CardContent className="space-y-1.5 p-4 pt-0">
            {invoices.filter((i) => ["sent", "overdue"].includes(statusOf(i))).length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">All invoices are settled.</p>
            ) : (
              invoices
                .filter((i) => ["sent", "overdue"].includes(statusOf(i)))
                .slice(0, 6)
                .map((inv) => {
                  const st = statusOf(inv);
                  const overdue = st === "overdue";
                  return (
                    <button
                      key={inv.id}
                      className="flex w-full items-center gap-3 rounded-[4px] border border-[#EDEBE9] px-3 py-2 text-left transition-colors hover:bg-[#F8F8F8]"
                      onClick={() => onViewInvoice(inv)}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: overdue ? "#FDE7E9" : "#DEECF9" }}>
                        <FileText className="h-3.5 w-3.5" style={{ color: overdue ? OFFICE.danger : OFFICE.primary }} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium" style={{ color: OFFICE.text }}>
                          {customerNameOf(inv.customerId) || inv.customerId || inv.supplierId || "—"}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {inv.invoiceNo} · due {fmtDate(inv.dueDate)}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-sm font-bold" style={{ color: OFFICE.text }}>
                          {money(Math.max(0, (Number(inv.total) || 0) - (Number(inv.paidAmount) || 0)))}
                        </div>
                        <Badge variant="secondary" className="rounded-[3px] text-[9px]" style={{ backgroundColor: INV_STATUS_META[st]?.bg || "#EDEBE9", color: INV_STATUS_META[st]?.text || "#605E5C" }}>
                          {INV_STATUS_META[st]?.label || st}
                        </Badge>
                      </div>
                    </button>
                  );
                })
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Recent payments</CardTitle>
            <Button variant="ghost" size="sm" className="h-7 rounded-[4px] px-2 text-xs" onClick={() => onGoTab("payments")}>
              View all
            </Button>
          </CardHeader>
          <CardContent className="space-y-1.5 p-4 pt-0">
            {recentPayments.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No payments recorded yet.</p>
            ) : (
              recentPayments.map((p) => {
                const meta = PAY_STATUS_META[p.status] || PAY_STATUS_META.pending;
                return (
                  <div key={p.id} className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] px-3 py-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${meta.text}15` }}>
                      <CreditCard className="h-3.5 w-3.5" style={{ color: meta.text }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium" style={{ color: OFFICE.text }}>{p.payer || "—"}</div>
                      <div className="text-[10px] text-muted-foreground">{p.paymentNo} · {fmtDate(p.paidAt)} · {p.method}</div>
                    </div>
                    <span className="shrink-0 text-sm font-semibold" style={{ color: p.status === "refunded" ? OFFICE.muted : OFFICE.text }}>
                      {p.status === "refunded" ? "− " : ""}{money(p.amount)}
                    </span>
                    <Badge variant="secondary" className="rounded-[3px] text-[9px]" style={{ backgroundColor: meta.bg, color: meta.text }}>
                      {meta.label}
                    </Badge>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Upcoming renewals</CardTitle>
            <Button variant="ghost" size="sm" className="h-7 rounded-[4px] px-2 text-xs" onClick={() => onGoTab("subscriptions")}>
              View all
            </Button>
          </CardHeader>
          <CardContent className="space-y-1.5 p-4 pt-0">
            {upcomingSubs.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No active subscriptions.</p>
            ) : (
              upcomingSubs.map((s) => {
                const meta = SUB_STATUS_META[s.status] || SUB_STATUS_META.active;
                return (
                  <div key={s.id} className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] px-3 py-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#0078D4]/10">
                      <RefreshCcw className="h-3.5 w-3.5 text-[#0078D4]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium" style={{ color: OFFICE.text }}>{s.name}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {s.cycle} · {s.seats} seats · next {fmtDate(s.nextBilling)}
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-semibold" style={{ color: OFFICE.text }}>
                      {s.amount > 0 ? money(s.amount) : "Free"}
                    </span>
                    <Badge variant="secondary" className="rounded-[3px] text-[9px]" style={{ backgroundColor: meta.bg, color: meta.text }}>
                      {meta.label}
                    </Badge>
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
// Invoices tab
// ============================================================
function InvoicesTab({
  invoices, loading, customerNameOf, onView, onEdit, onMarkSent, onRecordPayment, onVoid,
}: {
  invoices: Invoice[];
  loading: boolean;
  customerNameOf: (id: string | null) => string | null;
  onView: (inv: Invoice) => void;
  onEdit: (inv: Invoice) => void;
  onMarkSent: (inv: Invoice) => void;
  onRecordPayment: (inv: Invoice) => void;
  onVoid: (inv: Invoice) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const filtered = useMemo(() => {
    return invoices
      .map((inv) => ({ ...inv, _status: statusOf(inv) }))
      .filter((inv) => {
        if (statusFilter !== "all" && inv._status !== statusFilter) return false;
        if (typeFilter !== "all" && inv.type !== typeFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          return (
            (inv.invoiceNo || "").toLowerCase().includes(q) ||
            (customerNameOf(inv.customerId) || "").toLowerCase().includes(q) ||
            (inv.notes || "").toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (b.issueDate || "").localeCompare(a.issueDate || ""));
  }, [invoices, search, statusFilter, typeFilter, customerNameOf]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoice #, customer…" className="h-8 rounded-[4px] pl-8 text-xs" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-full rounded-[4px] text-xs sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All statuses</SelectItem>
            {Object.keys(INV_STATUS_META).map((s) => (
              <SelectItem key={s} value={s}>{INV_STATUS_META[s].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="h-8 w-full rounded-[4px] text-xs sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="sales">Sales</SelectItem>
            <SelectItem value="purchase">Purchase</SelectItem>
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">{filtered.length} shown</Badge>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-[4px]" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={FileText} title="No invoices found" description="Create your first invoice to start billing customers." />
      ) : (
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="divide-y divide-[#EDEBE9] p-0">
            {filtered.map((inv) => {
              const st = inv._status;
              const remaining = Math.max(0, (Number(inv.total) || 0) - (Number(inv.paidAmount) || 0));
              return (
                <div key={inv.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-3">
                  <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onView(inv)}>
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]"
                      style={{ backgroundColor: `${INV_STATUS_META[st]?.text || OFFICE.muted}15` }}
                    >
                      <FileText className="h-4 w-4" style={{ color: INV_STATUS_META[st]?.text }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold" style={{ color: OFFICE.text }}>
                          {customerNameOf(inv.customerId) || inv.customerId || inv.supplierId || "—"}
                        </span>
                        <Badge variant="secondary" className="rounded-[3px] text-[9px] capitalize">{inv.type}</Badge>
                        {st === "overdue" && (
                          <Badge variant="secondary" className="rounded-[3px] text-[9px]" style={{ backgroundColor: "#FDE7E9", color: OFFICE.danger }}>
                            Overdue
                          </Badge>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {inv.invoiceNo} · issued {fmtDate(inv.issueDate)} · due {fmtDate(inv.dueDate)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-bold" style={{ color: OFFICE.text }}>{money(inv.total)}</div>
                      {Number(inv.paidAmount) > 0 && Number(inv.paidAmount) < Number(inv.total) && (
                        <div className="text-[10px] text-muted-foreground">{money(remaining)} remaining</div>
                      )}
                    </div>
                  </button>

                  <div className="flex shrink-0 flex-wrap items-center gap-1">
                    {inv.status === "draft" && (
                      <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onMarkSent(inv)}>
                        <Send className="mr-1 h-3 w-3" /> Send
                      </Button>
                    )}
                    {["sent", "overdue"].includes(st) && (
                      <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onRecordPayment(inv)}>
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Mark paid
                      </Button>
                    )}
                    {st !== "paid" && st !== "void" && (
                      <Button size="sm" variant="ghost" className="h-7 rounded-[4px] px-2 text-[11px] text-muted-foreground hover:text-[#A4262C]" onClick={() => onVoid(inv)} title="Void invoice">
                        <Ban className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground" title="View" onClick={() => onView(inv)}>
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground" title="Edit" onClick={() => onEdit(inv)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// Invoice detail dialog (printable layout)
// ============================================================
function InvoiceDetailDialog({
  invoice, customerNameOf, onOpenChange, onRecordPayment,
}: {
  invoice: Invoice | null;
  customerNameOf: (id: string | null) => string | null;
  onOpenChange: (o: boolean) => void;
  onRecordPayment: (inv: Invoice) => void;
}) {
  if (!invoice) return null;
  const st = statusOf(invoice);
  const meta = INV_STATUS_META[st];

  return (
    <Dialog open={!!invoice} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[4px] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${meta?.text || OFFICE.muted}15` }}>
              <FileText className="h-4 w-4" style={{ color: meta?.text }} />
            </span>
            {invoice.invoiceNo}
            <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: meta?.bg, color: meta?.text }}>
              {meta?.label || invoice.status}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Bill-to / dates */}
          <div className="grid gap-3 rounded-[4px] border border-[#EDEBE9] p-3 sm:grid-cols-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">
                {invoice.type === "purchase" ? "Supplier" : "Customer"}
              </div>
              <div className="mt-0.5 truncate text-sm font-semibold" style={{ color: OFFICE.text }}>
                {invoice.type === "purchase" ? invoice.supplierId || "—" : customerNameOf(invoice.customerId) || invoice.customerId || "—"}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Issued</div>
              <div className="mt-0.5 text-sm" style={{ color: OFFICE.text }}>{fmtDate(invoice.issueDate)}</div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Due</div>
              <div className="mt-0.5 text-sm" style={{ color: st === "overdue" ? OFFICE.danger : OFFICE.text }}>
                {fmtDate(invoice.dueDate)}
                {st === "overdue" && <span className="ml-1 font-semibold">(overdue)</span>}
              </div>
            </div>
          </div>

          {/* Line items */}
          <div className="overflow-hidden rounded-[4px] border border-[#EDEBE9]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EDEBE9] bg-[#F8F8F8]">
                  <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Description</th>
                  <th className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Qty</th>
                  <th className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Unit price</th>
                  <th className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Amount</th>
                </tr>
              </thead>
              <tbody>
                {(invoice.items || []).map((it, i) => (
                  <tr key={i} className="border-b border-[#EDEBE9]/60 last:border-0">
                    <td className="px-3 py-2" style={{ color: OFFICE.text }}>{it.name}</td>
                    <td className="px-3 py-2 text-right text-muted-foreground">{it.quantity}</td>
                    <td className="px-3 py-2 text-right text-muted-foreground">{money(it.unitPrice)}</td>
                    <td className="px-3 py-2 text-right font-medium" style={{ color: OFFICE.text }}>
                      {money((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0))}
                    </td>
                  </tr>
                ))}
                {(invoice.items || []).length === 0 && (
                  <tr><td colSpan={4} className="px-3 py-4 text-center text-xs text-muted-foreground">No line items</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="ml-auto w-full max-w-xs space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Subtotal</span>
              <span className="font-medium text-[#323130]">{money(invoice.subtotal)}</span>
            </div>
            {Number(invoice.discount) > 0 && (
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Discount</span>
                <span className="font-medium text-[#323130]">− {money(invoice.discount)}</span>
              </div>
            )}
            {Number(invoice.taxAmount) > 0 && (
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Tax ({invoice.taxRate}%)</span>
                <span className="font-medium text-[#323130]">{money(invoice.taxAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#EDEBE9] pt-1.5 text-sm font-bold" style={{ color: OFFICE.text }}>
              <span>Total</span>
              <span>{money(invoice.total)}</span>
            </div>
            {Number(invoice.paidAmount) > 0 && (
              <div className="flex justify-between text-xs" style={{ color: OFFICE.success }}>
                <span>Paid</span>
                <span className="font-semibold">− {money(invoice.paidAmount)}</span>
              </div>
            )}
            {["sent", "overdue"].includes(st) && (
              <div className="flex justify-between text-sm font-bold" style={{ color: OFFICE.danger }}>
                <span>Balance due</span>
                <span>{money(Math.max(0, (Number(invoice.total) || 0) - (Number(invoice.paidAmount) || 0)))}</span>
              </div>
            )}
          </div>

          {invoice.notes && (
            <div className="rounded-[4px] bg-[#F8F8F8] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#605E5C]">Notes</div>
              <p className="mt-1 text-sm" style={{ color: OFFICE.text }}>{invoice.notes}</p>
            </div>
          )}
        </div>

        <DialogFooter className="flex-wrap gap-2 sm:justify-between">
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => window.print()}>
            <Printer className="mr-1.5 h-3.5 w-3.5" /> Print
          </Button>
          <div className="flex gap-2">
            {["sent", "overdue"].includes(st) && (
              <Button size="sm" className="rounded-[4px] bg-[#107C10] text-white hover:bg-[#0B600B]" onClick={() => onRecordPayment(invoice)}>
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Record payment
              </Button>
            )}
            <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// New / Edit invoice dialog
// ============================================================
function InvoiceFormDialog({
  open, onOpenChange, editing, saving, customers, onSave, onPatch,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Invoice | null;
  saving: boolean;
  customers: any[];
  onSave: (body: any) => void;
  onPatch: (body: any) => void;
}) {
  const [form, setForm] = useState({
    type: "sales",
    customerId: "",
    supplierName: "",
    status: "draft",
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
    taxRate: 5,
    discount: 0,
    currency: "USD",
    notes: "",
    items: [{ name: "", quantity: 1, unitPrice: 0 }] as InvoiceItem[],
  });

  useEffect(() => {
    if (open) {
      setForm(
        editing
          ? {
              type: editing.type || "sales",
              customerId: editing.customerId || "",
              supplierName: editing.supplierId || "",
              status: editing.status || "draft",
              issueDate: (editing.issueDate || "").slice(0, 10),
              dueDate: (editing.dueDate || "").slice(0, 10),
              taxRate: editing.taxRate ?? 0,
              discount: editing.discount ?? 0,
              currency: editing.currency || "USD",
              notes: editing.notes || "",
              items: (editing.items || []).length > 0 ? editing.items.map((i) => ({ ...i })) : [{ name: "", quantity: 1, unitPrice: 0 }],
            }
          : {
              type: "sales",
              customerId: "",
              supplierName: "",
              status: "draft",
              issueDate: new Date().toISOString().slice(0, 10),
              dueDate: "",
              taxRate: 5,
              discount: 0,
              currency: "USD",
              notes: "",
              items: [{ name: "", quantity: 1, unitPrice: 0 }],
            }
      );
    }
  }, [open, editing]);

  const subtotal = form.items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
  const taxAmount = Math.round(subtotal * (Number(form.taxRate) || 0)) / 100;
  const total = subtotal + taxAmount - (Number(form.discount) || 0);

  const setLine = (i: number, patch: Partial<InvoiceItem>) =>
    setForm((f) => ({ ...f, items: f.items.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) }));

  const submit = () => {
    const validItems = form.items.filter((it) => it.name.trim() && Number(it.quantity) > 0);
    if (form.type === "sales" && !form.customerId) { toast.error("Select a customer"); return; }
    if (form.type === "purchase" && !form.supplierName.trim()) { toast.error("Supplier name is required"); return; }
    if (validItems.length === 0) { toast.error("Add at least one line item"); return; }

    const body: any = {
      type: form.type,
      customerId: form.type === "sales" ? form.customerId : null,
      supplierId: form.type === "purchase" ? form.supplierName.trim() : null,
      status: form.status,
      issueDate: form.issueDate,
      dueDate: form.dueDate || null,
      taxRate: Number(form.taxRate) || 0,
      discount: Number(form.discount) || 0,
      currency: form.currency,
      notes: form.notes || null,
      items: validItems.map((it) => ({ name: it.name.trim(), quantity: Number(it.quantity), unitPrice: Number(it.unitPrice) })),
    };

    if (editing) {
      onPatch({ id: editing.id, ...body });
      toast.success("Invoice updated");
      onOpenChange(false);
    } else {
      onSave(body);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[4px] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${editing.invoiceNo}` : "New invoice"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })} disabled={!!editing}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="sales">Sales invoice</SelectItem>
                  <SelectItem value="purchase">Purchase invoice</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.type === "sales" ? (
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Customer *</Label>
                <Select value={form.customerId} onValueChange={(v) => setForm({ ...form, customerId: v })}>
                  <SelectTrigger className="rounded-[4px]"><SelectValue placeholder="Select customer" /></SelectTrigger>
                  <SelectContent className="rounded-[4px] max-h-56">
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}{c.company ? ` — ${c.company}` : ""}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Supplier *</Label>
                <Input value={form.supplierName} onChange={(e) => setForm({ ...form, supplierName: e.target.value })} placeholder="Supplier name" className="rounded-[4px]" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {["draft", "sent", "paid", "void"].map((s) => (
                    <SelectItem key={s} value={s}>{INV_STATUS_META[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Issue date</Label>
              <Input type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} className="rounded-[4px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Due date</Label>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="rounded-[4px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Tax rate %</Label>
              <Input type="number" min={0} value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} className="rounded-[4px]" />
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
                onClick={() => setForm((f) => ({ ...f, items: [...f.items, { name: "", quantity: 1, unitPrice: 0 }] }))}
              >
                <Plus className="mr-1 h-3 w-3" /> Add item
              </Button>
            </div>
            <div className="space-y-2">
              {form.items.map((it, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={it.name}
                    onChange={(e) => setLine(i, { name: e.target.value })}
                    placeholder="Item description"
                    className="h-8 flex-1 rounded-[4px] text-xs"
                  />
                  <Input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) => setLine(i, { quantity: Number(e.target.value) })}
                    className="h-8 w-16 rounded-[4px] text-xs"
                    title="Quantity"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={it.unitPrice}
                    onChange={(e) => setLine(i, { unitPrice: Number(e.target.value) })}
                    className="h-8 w-24 rounded-[4px] text-xs"
                    title="Unit price"
                  />
                  <span className="w-20 shrink-0 text-right text-xs font-medium" style={{ color: OFFICE.text }}>
                    {money((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0))}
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
              <Label className="text-xs">Discount</Label>
              <Input type="number" min={0} value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} className="h-8 rounded-[4px] text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Currency</Label>
              <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="h-8 rounded-[4px] text-xs" />
            </div>
            <div className="space-y-1 text-right">
              <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Subtotal</div>
              <div className="text-sm font-medium">{money(subtotal)}</div>
              <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Total</div>
              <div className="text-base font-bold" style={{ color: OFFICE.primary }}>{money(total)}</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Payment terms, PO references…"
              className="min-h-[60px] rounded-[4px] text-xs"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]" onClick={submit} disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Create invoice"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// Payments tab
// ============================================================
function PaymentsTab({
  payments, loading, onEdit, onDelete, onSetStatus,
}: {
  payments: Payment[];
  loading: boolean;
  onEdit: (p: Payment) => void;
  onDelete: (id: string) => void;
  onSetStatus: (p: Payment, status: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return payments.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          (p.paymentNo || "").toLowerCase().includes(q) ||
          (p.payer || "").toLowerCase().includes(q) ||
          (p.reference || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [payments, search, statusFilter]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search payment #, payer, reference…" className="h-8 rounded-[4px] pl-8 text-xs" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-full rounded-[4px] text-xs sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All statuses</SelectItem>
            {Object.keys(PAY_STATUS_META).map((s) => (
              <SelectItem key={s} value={s}>{PAY_STATUS_META[s].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">{filtered.length} shown</Badge>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-[4px]" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={CreditCard} title="No payments found" description="Record a payment to track collections." />
      ) : (
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="divide-y divide-[#EDEBE9] p-0">
            {filtered.map((p) => {
              const meta = PAY_STATUS_META[p.status] || PAY_STATUS_META.pending;
              return (
                <div key={p.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${meta.text}15` }}>
                      <CreditCard className="h-4 w-4" style={{ color: meta.text }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold" style={{ color: OFFICE.text }}>{p.payer || "—"}</span>
                        <Badge variant="secondary" className="rounded-[3px] text-[9px] capitalize">{p.method}</Badge>
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {p.paymentNo} · {fmtDate(p.paidAt)}
                        {p.reference ? ` · ref ${p.reference}` : ""}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-bold" style={{ color: p.status === "refunded" ? OFFICE.muted : OFFICE.text }}>
                        {p.status === "refunded" ? "− " : ""}{money(p.amount)}
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0 rounded-[3px] text-[9px]" style={{ backgroundColor: meta.bg, color: meta.text }}>
                      {meta.label}
                    </Badge>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {p.status === "pending" && (
                      <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onSetStatus(p, "completed")}>
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Mark completed
                      </Button>
                    )}
                    {p.status === "completed" && (
                      <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onSetStatus(p, "refunded")}>
                        <RefreshCcw className="mr-1 h-3 w-3" /> Refund
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground" title="Edit" onClick={() => onEdit(p)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className={cn(
                        "h-7 rounded-[4px] px-2 text-[11px]",
                        confirmDelete === p.id
                          ? "bg-[#A4262C] text-white hover:bg-[#8A2030]"
                          : "w-7 p-0 text-muted-foreground hover:text-[#A4262C]"
                      )}
                      title={confirmDelete === p.id ? "Click again to confirm" : "Delete"}
                      onClick={() => {
                        if (confirmDelete === p.id) {
                          onDelete(p.id);
                          setConfirmDelete(null);
                        } else {
                          setConfirmDelete(p.id);
                          setTimeout(() => setConfirmDelete(null), 5000);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {confirmDelete === p.id && <span className="ml-1">Confirm?</span>}
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// Payment form dialog
// ============================================================
function PaymentFormDialog({
  open, onOpenChange, editing, saving, invoices, onSave, onPatch,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Payment | null;
  saving: boolean;
  invoices: Invoice[];
  onSave: (body: any) => void;
  onPatch: (body: any) => void;
}) {
  const unpaid = useMemo(
    () => invoices.filter((i) => ["sent", "overdue"].includes(statusOf(i))),
    [invoices]
  );

  const [form, setForm] = useState({
    payer: "",
    amount: 0,
    method: "bank",
    status: "completed",
    reference: "",
    paidAt: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  useEffect(() => {
    if (open) {
      setForm(
        editing
          ? {
              payer: editing.payer || "",
              amount: Number(editing.amount) || 0,
              method: editing.method || "bank",
              status: editing.status || "completed",
              reference: editing.reference || "",
              paidAt: (editing.paidAt || "").slice(0, 10) || new Date().toISOString().slice(0, 10),
              notes: editing.notes || "",
            }
          : { payer: "", amount: 0, method: "bank", status: "completed", reference: "", paidAt: new Date().toISOString().slice(0, 10), notes: "" }
      );
    }
  }, [open, editing]);

  const applyInvoice = (invoiceId: string) => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    setForm((f) => ({
      ...f,
      payer: inv.customerId || f.payer,
      amount: Math.max(0, (Number(inv.total) || 0) - (Number(inv.paidAmount) || 0)),
      reference: inv.invoiceNo,
      notes: `Payment for ${inv.invoiceNo}`,
    }));
  };

  const submit = () => {
    if (!form.payer.trim()) { toast.error("Payer is required"); return; }
    if (!(Number(form.amount) > 0)) { toast.error("Amount must be greater than zero"); return; }
    const body = {
      payer: form.payer.trim(),
      amount: Number(form.amount),
      method: form.method,
      status: form.status,
      reference: form.reference || null,
      paidAt: form.paidAt,
      notes: form.notes || null,
    };
    if (editing) {
      onPatch({ id: editing.id, ...body });
      toast.success("Payment updated");
      onOpenChange(false);
    } else {
      onSave(body);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${editing.paymentNo}` : "Record payment"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {!editing && unpaid.length > 0 && (
            <div className="space-y-1.5">
              <Label>Apply to unpaid invoice (optional)</Label>
              <Select onValueChange={applyInvoice}>
                <SelectTrigger className="rounded-[4px]"><SelectValue placeholder="Select an invoice…" /></SelectTrigger>
                <SelectContent className="rounded-[4px] max-h-48">
                  {unpaid.map((inv) => (
                    <SelectItem key={inv.id} value={inv.id}>
                      {inv.invoiceNo} — {money(Math.max(0, (Number(inv.total) || 0) - (Number(inv.paidAmount) || 0)))} due
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Payer *</Label>
              <Input value={form.payer} onChange={(e) => setForm({ ...form, payer: e.target.value })} placeholder="Customer / company" className="rounded-[4px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Amount *</Label>
              <Input type="number" min={0} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="rounded-[4px]" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Method</Label>
              <Select value={form.method} onValueChange={(v) => setForm({ ...form, method: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {METHODS.map((m) => (
                    <SelectItem key={m} value={m} className="capitalize">{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {Object.keys(PAY_STATUS_META).map((s) => (
                    <SelectItem key={s} value={s}>{PAY_STATUS_META[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={form.paidAt} onChange={(e) => setForm({ ...form, paidAt: e.target.value })} className="rounded-[4px]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Reference</Label>
              <Input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Invoice / order #" className="rounded-[4px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional note" className="rounded-[4px]" />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]" onClick={submit} disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Record payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// Subscriptions tab
// ============================================================
function SubscriptionsTab({
  subs, loading, onEdit, onDelete, onSetStatus,
}: {
  subs: Subscription[];
  loading: boolean;
  onEdit: (s: Subscription) => void;
  onDelete: (id: string) => void;
  onSetStatus: (s: Subscription, status: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return subs.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (s.name || "").toLowerCase().includes(q) || (s.customerName || "").toLowerCase().includes(q);
      }
      return true;
    });
  }, [subs, search, statusFilter]);

  const mrr = subs
    .filter((s) => s.status === "active" || s.status === "trialing")
    .reduce((s, x) => s + (x.cycle === "yearly" ? (Number(x.amount) || 0) / 12 : Number(x.amount) || 0), 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search subscriptions…" className="h-8 rounded-[4px] pl-8 text-xs" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-full rounded-[4px] text-xs sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All statuses</SelectItem>
            {Object.keys(SUB_STATUS_META).map((s) => (
              <SelectItem key={s} value={s}>{SUB_STATUS_META[s].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">MRR {money(mrr)}</Badge>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">{filtered.length} shown</Badge>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-[4px]" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={RefreshCcw} title="No subscriptions found" description="Add recurring subscriptions to track MRR." />
      ) : (
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="divide-y divide-[#EDEBE9] p-0">
            {filtered.map((s) => {
              const meta = SUB_STATUS_META[s.status] || SUB_STATUS_META.active;
              return (
                <div key={s.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[#0078D4]/10">
                      <RefreshCcw className="h-4 w-4 text-[#0078D4]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold" style={{ color: OFFICE.text }}>{s.name}</span>
                        <Badge variant="secondary" className="rounded-[3px] text-[9px] capitalize">{s.plan}</Badge>
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {s.customerName || "—"} · {s.seats} seats · {s.cycle}
                        {s.nextBilling ? ` · renews ${fmtDate(s.nextBilling)}` : ""}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-bold" style={{ color: OFFICE.text }}>
                        {Number(s.amount) > 0 ? money(s.amount) : "Free"}
                      </div>
                      <div className="text-[9px] text-muted-foreground">per {s.cycle === "yearly" ? "year" : "month"}</div>
                    </div>
                    <Badge variant="secondary" className="shrink-0 rounded-[3px] text-[9px]" style={{ backgroundColor: meta.bg, color: meta.text }}>
                      {meta.label}
                    </Badge>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {s.status === "past-due" && (
                      <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onSetStatus(s, "active")}>
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Reactivate
                      </Button>
                    )}
                    {(s.status === "active" || s.status === "trialing") && (
                      <Button size="sm" variant="ghost" className="h-7 rounded-[4px] px-2 text-[11px] text-muted-foreground hover:text-[#A4262C]" onClick={() => onSetStatus(s, "cancelled")}>
                        <Ban className="mr-1 h-3 w-3" /> Cancel
                      </Button>
                    )}
                    {s.status === "cancelled" && (
                      <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onSetStatus(s, "active")}>
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Reactivate
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground" title="Edit" onClick={() => onEdit(s)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className={cn(
                        "h-7 rounded-[4px] px-2 text-[11px]",
                        confirmDelete === s.id
                          ? "bg-[#A4262C] text-white hover:bg-[#8A2030]"
                          : "w-7 p-0 text-muted-foreground hover:text-[#A4262C]"
                      )}
                      title={confirmDelete === s.id ? "Click again to confirm" : "Delete"}
                      onClick={() => {
                        if (confirmDelete === s.id) {
                          onDelete(s.id);
                          setConfirmDelete(null);
                        } else {
                          setConfirmDelete(s.id);
                          setTimeout(() => setConfirmDelete(null), 5000);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {confirmDelete === s.id && <span className="ml-1">Confirm?</span>}
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// Subscription form dialog
// ============================================================
function SubscriptionFormDialog({
  open, onOpenChange, editing, saving, onSave, onPatch,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Subscription | null;
  saving: boolean;
  onSave: (body: any) => void;
  onPatch: (body: any) => void;
}) {
  const [form, setForm] = useState({
    name: "",
    plan: "pro",
    status: "active",
    amount: 0,
    cycle: "monthly",
    seats: 1,
    customerName: "",
    nextBilling: "",
  });

  useEffect(() => {
    if (open) {
      setForm(
        editing
          ? {
              name: editing.name || "",
              plan: editing.plan || "pro",
              status: editing.status || "active",
              amount: Number(editing.amount) || 0,
              cycle: editing.cycle || "monthly",
              seats: Number(editing.seats) || 1,
              customerName: editing.customerName || "",
              nextBilling: (editing.nextBilling || "").slice(0, 10),
            }
          : { name: "", plan: "pro", status: "active", amount: 0, cycle: "monthly", seats: 1, customerName: "", nextBilling: "" }
      );
    }
  }, [open, editing]);

  const submit = () => {
    if (!form.name.trim()) { toast.error("Subscription name is required"); return; }
    const body = {
      name: form.name.trim(),
      plan: form.plan,
      status: form.status,
      amount: Number(form.amount),
      cycle: form.cycle,
      seats: Number(form.seats) || 1,
      customerName: form.customerName.trim() || null,
      nextBilling: form.nextBilling || null,
    };
    if (editing) {
      onPatch({ id: editing.id, ...body });
      toast.success("Subscription updated");
      onOpenChange(false);
    } else {
      onSave(body);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit subscription" : "New subscription"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Acme Corp — Enterprise" className="rounded-[4px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Plan</Label>
              <Select value={form.plan} onValueChange={(v) => setForm({ ...form, plan: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {PLANS.map((p) => (
                    <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {Object.keys(SUB_STATUS_META).map((s) => (
                    <SelectItem key={s} value={s}>{SUB_STATUS_META[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Amount</Label>
              <Input type="number" min={0} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="rounded-[4px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Cycle</Label>
              <Select value={form.cycle} onValueChange={(v) => setForm({ ...form, cycle: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {CYCLES.map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Seats</Label>
              <Input type="number" min={1} value={form.seats} onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })} className="rounded-[4px]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Customer</Label>
              <Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Customer name" className="rounded-[4px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Next billing</Label>
              <Input type="date" value={form.nextBilling} onChange={(e) => setForm({ ...form, nextBilling: e.target.value })} className="rounded-[4px]" />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]" onClick={submit} disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Create subscription"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
