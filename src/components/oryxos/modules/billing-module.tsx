"use client";

// ============================================================
// Billing module — professional, API-backed
// Invoices, Estimates & Settings (finance-service :3014)
// Payments & Subscriptions (sales-service :3022)
// Dashboard · Invoices · Estimates · Payments · Subscriptions · Settings
// Includes invoice customization (branding, logo, template, defaults)
// ============================================================
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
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
  Copy,
  Download,
  FileSignature,
  Settings2,
  Upload,
  Building2,
  Palette,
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
type Tab = "dashboard" | "invoices" | "estimates" | "payments" | "subscriptions" | "settings";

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

interface Estimate {
  id: string;
  estimateNo: string;
  customerId: string | null;
  customerName: string | null;
  status: string; // draft | sent | accepted | declined | converted
  issueDate: string;
  expiryDate: string | null;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discount: number;
  total: number;
  currency: string;
  notes: string | null;
  items: InvoiceItem[];
  convertedInvoiceId: string | null;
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

export interface BillingSettings {
  companyName: string;
  companyAddress: string;
  companyEmail: string;
  companyPhone: string;
  companyWebsite: string;
  taxId: string;
  logo: string | null;
  accentColor: string;
  template: "modern" | "classic" | "minimal";
  invoicePrefix: string;
  nextInvoiceNumber: number;
  paymentTermsDays: number;
  defaultTaxRate: number;
  defaultCurrency: string;
  defaultNotes: string;
  invoiceFooter: string;
}

const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "invoices", label: "Invoices", icon: FileText },
  { id: "estimates", label: "Estimates", icon: FileSignature },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "subscriptions", label: "Subscriptions", icon: RefreshCcw },
  { id: "settings", label: "Settings", icon: Settings2 },
];

const INV_STATUS_META: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: "#EDEBE9", text: "#605E5C", label: "Draft" },
  sent: { bg: "#DEECF9", text: "#0078D4", label: "Sent" },
  paid: { bg: "#DFF6DD", text: "#107C10", label: "Paid" },
  overdue: { bg: "#FDE7E9", text: "#A4262C", label: "Overdue" },
  void: { bg: "#F3F2F1", text: "#A19F9D", label: "Void" },
};

const EST_STATUS_META: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: "#EDEBE9", text: "#605E5C", label: "Draft" },
  sent: { bg: "#DEECF9", text: "#0078D4", label: "Sent" },
  accepted: { bg: "#DFF6DD", text: "#107C10", label: "Accepted" },
  declined: { bg: "#FDE7E9", text: "#A4262C", label: "Declined" },
  converted: { bg: "#EAE3F2", text: "#5C2D91", label: "Converted" },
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
const CURRENCIES = ["USD", "EUR", "GBP", "QAR", "AED", "SAR", "INR", "JPY", "CAD", "AUD"];
const TERMS_OPTIONS = [
  { days: 0, label: "Due on receipt" },
  { days: 7, label: "Net 7" },
  { days: 14, label: "Net 14" },
  { days: 15, label: "Net 15" },
  { days: 30, label: "Net 30" },
  { days: 45, label: "Net 45" },
  { days: 60, label: "Net 60" },
];
const ACCENT_SWATCHES = ["#0078D4", "#107C10", "#5C2D91", "#D83B01", "#008575", "#A4262C", "#8A8886", "#323130"];

function money(n: number, currency = "USD", opts: { compact?: boolean } = {}) {
  const cur = (currency || "USD").toUpperCase();
  const value = Number(n) || 0;
  if (opts.compact && Math.abs(value) >= 1000) {
    return `${value < 0 ? "-" : ""}${currencySymbol(cur)}${(Math.abs(value) / 1000).toFixed(Math.abs(value) >= 100000 ? 0 : 1)}k`;
  }
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: cur,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currencySymbol(cur)}${value.toFixed(2)}`;
  }
}

function currencySymbol(cur: string) {
  const map: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", QAR: "QAR ", AED: "AED ", SAR: "SAR ", INR: "₹", JPY: "¥", CAD: "C$", AUD: "A$" };
  return map[(cur || "USD").toUpperCase()] || "$";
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

function daysOverdue(inv: Invoice) {
  if (!inv.dueDate) return 0;
  const d = new Date(inv.dueDate);
  d.setHours(23, 59, 59, 999);
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));
}

function addDays(dateStr: string, days: number) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  d.setDate(d.getDate() + Math.max(0, days || 0));
  return d.toISOString().slice(0, 10);
}

/** Download a 2D array as CSV */
function downloadCsv(filename: string, rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((r) => r.map(escape).join(",")).join("\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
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
  const estimatesQ = useQuery({
    queryKey: ["billing-estimates"],
    queryFn: () => api.get<{ items: Estimate[] }>("/api/fin/estimates"),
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
  const settingsQ = useQuery({
    queryKey: ["billing-settings"],
    queryFn: () => api.get<{ settings: BillingSettings }>("/api/fin/billing-settings"),
  });

  const invoices = invoicesQ.data?.items || [];
  const estimates = estimatesQ.data?.items || [];
  const payments = paymentsQ.data?.items || [];
  const subs = subsQ.data?.items || [];
  const crmCustomers = customersQ.data?.items || [];
  const billingSettings = settingsQ.data?.settings || null;

  const customerNameOf = (id: string | null) => {
    if (!id) return null;
    const c = crmCustomers.find((x) => x.id === id);
    return c?.name || c?.company || null;
  };

  const invalidateFinance = () => {
    qc.invalidateQueries({ queryKey: ["billing-invoices"] });
    qc.invalidateQueries({ queryKey: ["billing-estimates"] });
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
    onSuccess: () => { invalidateFinance(); toast.success("Invoice created"); setInvFormOpen(false); },
    onError: (e: any) => toast.error(e.message || "Failed to create invoice"),
  });
  const patchInvMut = useMutation({
    mutationFn: ({ id, ...body }: any) => api.patch(`/api/fin/invoices/${id}`, body),
    onSuccess: () => invalidateFinance(),
    onError: (e: any) => toast.error(e.message || "Failed to update invoice"),
  });

  // ── Estimate mutations (finance-service) ──
  const createEstMut = useMutation({
    mutationFn: (body: any) => api.post("/api/fin/estimates", body),
    onSuccess: () => { invalidateFinance(); toast.success("Estimate created"); setEstFormOpen(false); },
    onError: (e: any) => toast.error(e.message || "Failed to create estimate"),
  });
  const patchEstMut = useMutation({
    mutationFn: ({ id, ...body }: any) => api.patch(`/api/fin/estimates/${id}`, body),
    onSuccess: () => invalidateFinance(),
    onError: (e: any) => toast.error(e.message || "Failed to update estimate"),
  });
  const convertEstMut = useMutation({
    mutationFn: (id: string) => api.post(`/api/fin/estimates/${id}/convert`),
    onSuccess: (data: any) => {
      invalidateFinance();
      toast.success(`Converted to invoice ${data?.invoice?.invoiceNo || ""}`.trim());
      setEstFormOpen(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed to convert estimate"),
  });
  const deleteEstMut = useMutation({
    mutationFn: (id: string) => api.delete(`/api/fin/estimates/${id}`),
    onSuccess: () => { invalidateFinance(); toast.success("Estimate deleted"); },
    onError: (e: any) => toast.error(e.message || "Failed to delete estimate"),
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

  // ── Settings mutation ──
  const saveSettingsMut = useMutation({
    mutationFn: (body: Partial<BillingSettings>) => api.put("/api/fin/billing-settings", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["billing-settings"] });
      toast.success("Billing settings saved");
    },
    onError: (e: any) => toast.error(e.message || "Failed to save settings"),
  });

  // ── Dialog state ──
  const [invFormOpen, setInvFormOpen] = useState(false);
  const [editingInv, setEditingInv] = useState<Invoice | null>(null);
  const [viewInv, setViewInv] = useState<Invoice | null>(null);
  const [partialPayInv, setPartialPayInv] = useState<Invoice | null>(null);
  const [estFormOpen, setEstFormOpen] = useState(false);
  const [editingEst, setEditingEst] = useState<Estimate | null>(null);
  const [payFormOpen, setPayFormOpen] = useState(false);
  const [editingPay, setEditingPay] = useState<Payment | null>(null);
  const [subFormOpen, setSubFormOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);

  // Toolbar "New Invoice" action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "billing") {
        if (detail?.action === "new-estimate") { setEditingEst(null); setEstFormOpen(true); }
        else { setEditingInv(null); setInvFormOpen(true); }
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  /** Record a full payment for an invoice: creates payment + marks invoice paid */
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

  /** Duplicate an invoice as a new draft */
  const duplicateInvoice = (inv: Invoice) => {
    createInvMut.mutate(
      {
        type: inv.type,
        customerId: inv.customerId,
        supplierId: inv.supplierId,
        status: "draft",
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: addDays(new Date().toISOString().slice(0, 10), billingSettings?.paymentTermsDays ?? 15) || null,
        taxRate: inv.taxRate,
        discount: inv.discount,
        currency: inv.currency,
        notes: inv.notes,
        items: inv.items,
      },
      { onSuccess: () => toast.success(`Duplicated from ${inv.invoiceNo}`) }
    );
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={Receipt}
        accent={OFFICE.primary}
        title="Billing"
        description="Invoices, estimates, payments & recurring subscriptions"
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
          ) : tab === "estimates" ? (
            <Button
              size="sm"
              className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]"
              onClick={() => { setEditingEst(null); setEstFormOpen(true); }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              New Estimate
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
          ) : tab === "subscriptions" ? (
            <Button
              size="sm"
              className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]"
              onClick={() => { setEditingSub(null); setSubFormOpen(true); }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              New Subscription
            </Button>
          ) : undefined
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
          saving={createInvMut.isPending || patchInvMut.isPending}
          customerNameOf={customerNameOf}
          onView={(inv) => setViewInv(inv)}
          onEdit={(inv) => { setEditingInv(inv); setInvFormOpen(true); }}
          onMarkSent={(inv) => patchInvMut.mutate({ id: inv.id, status: "sent" })}
          onRecordPayment={recordInvoicePayment}
          onPartialPayment={(inv) => setPartialPayInv(inv)}
          onVoid={(inv) => patchInvMut.mutate({ id: inv.id, status: "void" })}
          onDuplicate={duplicateInvoice}
        />
      )}

      {tab === "estimates" && (
        <EstimatesTab
          estimates={estimates}
          loading={estimatesQ.isLoading}
          saving={createEstMut.isPending || patchEstMut.isPending}
          customerNameOf={customerNameOf}
          onEdit={(est) => { setEditingEst(est); setEstFormOpen(true); }}
          onDelete={(id) => deleteEstMut.mutate(id)}
          onSetStatus={(est, status) => patchEstMut.mutate({ id: est.id, status })}
          onConvert={(est) => convertEstMut.mutate(est.id)}
          converting={convertEstMut.isPending}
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

      {tab === "settings" && (
        <BillingSettingsTab
          settings={billingSettings}
          saving={saveSettingsMut.isPending}
          onSave={(body) => saveSettingsMut.mutate(body)}
        />
      )}

      {/* Dialogs */}
      <InvoiceFormDialog
        open={invFormOpen}
        onOpenChange={setInvFormOpen}
        editing={editingInv}
        saving={createInvMut.isPending}
        customers={crmCustomers}
        settings={billingSettings}
        onSave={(body) => createInvMut.mutate(body)}
        onPatch={(body) => patchInvMut.mutate(body)}
      />
      <InvoiceDetailDialog
        invoice={viewInv}
        customerNameOf={customerNameOf}
        settings={billingSettings}
        onOpenChange={(o) => !o && setViewInv(null)}
        onRecordPayment={(inv) => { recordInvoicePayment(inv); setViewInv(null); }}
        onPartialPayment={(inv) => { setPartialPayInv(inv); setViewInv(null); }}
      />
      <PartialPaymentDialog
        invoice={partialPayInv}
        customerNameOf={customerNameOf}
        onOpenChange={(o) => !o && setPartialPayInv(null)}
        onSubmit={(inv, amount, method, reference) => {
          createPayMut.mutate(
            {
              method,
              status: "completed",
              amount,
              reference: reference || inv.invoiceNo,
              payer: customerNameOf(inv.customerId) || inv.customerId || inv.supplierId || "Customer",
              paidAt: new Date().toISOString().slice(0, 10),
              notes: `Partial payment for ${inv.invoiceNo}`,
            },
            {
              onSuccess: () => {
                const newPaid = Math.min(Number(inv.total) || 0, (Number(inv.paidAmount) || 0) + amount);
                const fullyPaid = newPaid >= (Number(inv.total) || 0) - 0.005;
                patchInvMut.mutate({ id: inv.id, paidAmount: Math.round(newPaid * 100) / 100, ...(fullyPaid ? { status: "paid" } : {}) });
                toast.success(`${money(amount, inv.currency)} recorded for ${inv.invoiceNo}`);
                setPartialPayInv(null);
              },
            }
          );
        }}
        submitting={createPayMut.isPending}
      />
      <EstimateFormDialog
        open={estFormOpen}
        onOpenChange={setEstFormOpen}
        editing={editingEst}
        saving={createEstMut.isPending}
        customers={crmCustomers}
        settings={billingSettings}
        onSave={(body) => createEstMut.mutate(body)}
        onPatch={(body) => patchEstMut.mutate(body)}
      />
      <PaymentFormDialog
        open={payFormOpen}
        onOpenChange={setPayFormOpen}
        editing={editingPay}
        saving={createPayMut.isPending}
        invoices={invoices}
        customerNameOf={customerNameOf}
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
    const unpaid = live.filter((i) => ["sent", "overdue"].includes(statusOf(i)));
    const outstanding = unpaid.reduce(
      (s, i) => s + Math.max(0, (Number(i.total) || 0) - (Number(i.paidAmount) || 0)), 0
    );
    const overdueItems = unpaid.filter((i) => statusOf(i) === "overdue");
    const overdueAmount = overdueItems.reduce(
      (s, i) => s + Math.max(0, (Number(i.total) || 0) - (Number(i.paidAmount) || 0)), 0
    );
    const draftCount = live.filter((i) => i.status === "draft").length;
    const paidCount = live.filter((i) => i.status === "paid").length;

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

    // AR aging buckets (based on due date of unpaid invoices)
    const agingBuckets = [
      { key: "current", label: "Current", min: -99999, max: 0, amount: 0, count: 0 },
      { key: "d1_30", label: "1–30", min: 1, max: 30, amount: 0, count: 0 },
      { key: "d31_60", label: "31–60", min: 31, max: 60, amount: 0, count: 0 },
      { key: "d61_90", label: "61–90", min: 61, max: 90, amount: 0, count: 0 },
      { key: "d90p", label: "90+", min: 91, max: 999999, amount: 0, count: 0 },
    ];
    for (const inv of unpaid) {
      const days = daysOverdue(inv);
      const bucket = agingBuckets.find((b) => days >= b.min && days <= b.max) || agingBuckets[0];
      bucket.amount += Math.max(0, (Number(inv.total) || 0) - (Number(inv.paidAmount) || 0));
      bucket.count += 1;
    }
    const agingData = agingBuckets.map((b) => ({ name: b.label, amount: Math.round(b.amount), count: b.count }));

    // Revenue trend — last 6 months: invoiced (issueDate) vs collected (completed payments)
    const months: { key: string; label: string }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleDateString("en-US", { month: "short" }) });
    }
    const trendData = months.map((m) => ({
      name: m.label,
      invoiced: live
        .filter((i) => (i.issueDate || "").slice(0, 7) === m.key)
        .reduce((s, i) => s + (Number(i.total) || 0), 0),
      collected: payments
        .filter((p) => p.status === "completed" && (p.paidAt || "").slice(0, 7) === m.key)
        .reduce((s, p) => s + (Number(p.amount) || 0), 0),
    }));

    const totalInvoiced = live.reduce((s, i) => s + (Number(i.total) || 0), 0);

    return { outstanding, overdueItems, overdueAmount, collected, mrr, activeSubs: activeSubs.length, pastDue: subs.filter((s) => s.status === "past-due").length, statusData, unpaid, agingData, trendData, draftCount, paidCount, totalInvoiced };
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
  const hasAging = derived.agingData.some((b) => b.amount > 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Outstanding"
          value={money(derived.outstanding)}
          icon={Clock}
          accent={OFFICE.warning}
          hint={`${derived.unpaid.length} unpaid invoice${derived.unpaid.length === 1 ? "" : "s"}`
          }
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

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Revenue — invoiced vs collected</CardTitle>
            <CardDescription className="text-[11px]">Last 6 months</CardDescription>
          </CardHeader>
          <CardContent className="h-60 p-4 pt-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={derived.trendData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: OFFICE.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: OFFICE.muted }} axisLine={false} tickLine={false} width={44} tickFormatter={(v) => money(v, "USD", { compact: true })} />
                <Tooltip formatter={(v: any, n: any) => [money(Number(v)), n]} contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} iconSize={8} />
                <Bar dataKey="invoiced" name="Invoiced" fill="#0078D4" radius={[2, 2, 0, 0]} maxBarSize={22} />
                <Bar dataKey="collected" name="Collected" fill="#107C10" radius={[2, 2, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Receivables aging</CardTitle>
            <CardDescription className="text-[11px]">Unpaid balance by days past due</CardDescription>
          </CardHeader>
          <CardContent className="h-60 p-4 pt-0">
            {!hasAging ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No outstanding receivables — everything is settled.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={derived.agingData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: OFFICE.muted }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: OFFICE.muted }} axisLine={false} tickLine={false} width={44} tickFormatter={(v) => money(v, "USD", { compact: true })} />
                  <Tooltip
                    formatter={(v: any, _n: any, item: any) => [money(Number(v)), `${item?.payload?.count || 0} invoice${item?.payload?.count === 1 ? "" : "s"}`]}
                    contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }}
                  />
                  <Bar dataKey="amount" name="Unpaid" radius={[2, 2, 0, 0]} maxBarSize={30}>
                    {derived.agingData.map((b, i) => (
                      <Cell key={b.name} fill={["#107C10", "#FFB900", "#D83B01", "#A4262C", "#7A0B1E"][i] || "#A4262C"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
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
          <CardContent className="max-h-72 space-y-1.5 overflow-y-auto p-4 pt-0">
            {derived.unpaid.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">All invoices are settled.</p>
            ) : (
              derived.unpaid.slice(0, 8).map((inv) => {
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
                        {overdue ? ` · ${daysOverdue(inv)}d late` : ""}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-bold" style={{ color: OFFICE.text }}>
                        {money(Math.max(0, (Number(inv.total) || 0) - (Number(inv.paidAmount) || 0)), inv.currency)}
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
                      {p.status === "refunded" ? "− " : ""}{money(p.amount, p.currency)}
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
                      {s.amount > 0 ? money(s.amount, s.currency) : "Free"}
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
  invoices, loading, saving, customerNameOf, onView, onEdit, onMarkSent, onRecordPayment, onPartialPayment, onVoid, onDuplicate,
}: {
  invoices: Invoice[];
  loading: boolean;
  saving: boolean;
  customerNameOf: (id: string | null) => string | null;
  onView: (inv: Invoice) => void;
  onEdit: (inv: Invoice) => void;
  onMarkSent: (inv: Invoice) => void;
  onRecordPayment: (inv: Invoice) => void;
  onPartialPayment: (inv: Invoice) => void;
  onVoid: (inv: Invoice) => void;
  onDuplicate: (inv: Invoice) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [confirmVoid, setConfirmVoid] = useState<string | null>(null);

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

  const totals = useMemo(() => {
    const outstanding = filtered
      .filter((i) => ["sent", "overdue"].includes(i._status))
      .reduce((s, i) => s + Math.max(0, (Number(i.total) || 0) - (Number(i.paidAmount) || 0)), 0);
    const overdue = filtered.filter((i) => i._status === "overdue").length;
    return { outstanding, overdue };
  }, [filtered]);

  const exportCsv = () => {
    downloadCsv(
      `invoices-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        ["Invoice #", "Type", "Customer", "Status", "Issue date", "Due date", "Currency", "Subtotal", "Tax", "Discount", "Total", "Paid", "Balance", "Notes"],
        ...filtered.map((inv) => [
          inv.invoiceNo, inv.type, customerNameOf(inv.customerId) || inv.supplierId || "", INV_STATUS_META[inv._status]?.label || inv._status,
          inv.issueDate || "", inv.dueDate || "", inv.currency,
          Number(inv.subtotal).toFixed(2), Number(inv.taxAmount).toFixed(2), Number(inv.discount).toFixed(2),
          Number(inv.total).toFixed(2), Number(inv.paidAmount).toFixed(2),
          Math.max(0, (Number(inv.total) || 0) - (Number(inv.paidAmount) || 0)).toFixed(2),
          (inv.notes || "").replace(/\n/g, " "),
        ]),
      ]
    );
    toast.success("Invoices exported as CSV");
  };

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
        {totals.outstanding > 0 && (
          <Badge variant="secondary" className="rounded-[4px] text-[10px]" style={{ backgroundColor: "#FFF4CE", color: "#806B00" }}>
            {money(totals.outstanding)} outstanding{totals.overdue > 0 ? ` · ${totals.overdue} overdue` : ""}
          </Badge>
        )}
        <Button variant="outline" size="sm" className="h-8 shrink-0 rounded-[4px] text-xs sm:ml-auto" onClick={exportCsv} disabled={filtered.length === 0}>
          <Download className="mr-1.5 h-3.5 w-3.5" /> Export CSV
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-[4px]" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={FileText} title="No invoices found" description="Create your first invoice to start billing customers." />
      ) : (
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="max-h-[65vh] divide-y divide-[#EDEBE9] overflow-y-auto p-0">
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
                            {daysOverdue(inv)}d overdue
                          </Badge>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {inv.invoiceNo} · issued {fmtDate(inv.issueDate)} · due {fmtDate(inv.dueDate)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-bold" style={{ color: OFFICE.text }}>{money(inv.total, inv.currency)}</div>
                      {Number(inv.paidAmount) > 0 && Number(inv.paidAmount) < Number(inv.total) && (
                        <div className="text-[10px] text-muted-foreground">{money(remaining, inv.currency)} remaining</div>
                      )}
                    </div>
                  </button>

                  <div className="flex shrink-0 flex-wrap items-center gap-1">
                    {inv.status === "draft" && (
                      <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onMarkSent(inv)} disabled={saving}>
                        <Send className="mr-1 h-3 w-3" /> Send
                      </Button>
                    )}
                    {["sent", "overdue"].includes(st) && remaining > 0 && (
                      <>
                        <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onRecordPayment(inv)} disabled={saving} title="Record full remaining payment">
                          <CheckCircle2 className="mr-1 h-3 w-3" /> Mark paid
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onPartialPayment(inv)} title="Record a partial payment">
                          Partial
                        </Button>
                      </>
                    )}
                    {st !== "paid" && st !== "void" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className={cn(
                          "h-7 rounded-[4px] px-2 text-[11px]",
                          confirmVoid === inv.id ? "bg-[#A4262C] text-white hover:bg-[#8A2030]" : "text-muted-foreground hover:text-[#A4262C]"
                        )}
                        title={confirmVoid === inv.id ? "Click again to confirm void" : "Void invoice"}
                        onClick={() => {
                          if (confirmVoid === inv.id) {
                            onVoid(inv);
                            setConfirmVoid(null);
                          } else {
                            setConfirmVoid(inv.id);
                            setTimeout(() => setConfirmVoid(null), 4000);
                          }
                        }}
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground" title="View" onClick={() => onView(inv)}>
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground" title="Edit" onClick={() => onEdit(inv)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground" title="Duplicate as draft" onClick={() => onDuplicate(inv)}>
                      <Copy className="h-3.5 w-3.5" />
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
// Invoice detail dialog — branded, printable (scoped print CSS)
// ============================================================
function InvoiceDetailDialog({
  invoice, customerNameOf, settings, onOpenChange, onRecordPayment, onPartialPayment,
}: {
  invoice: Invoice | null;
  customerNameOf: (id: string | null) => string | null;
  settings: BillingSettings | null;
  onOpenChange: (o: boolean) => void;
  onRecordPayment: (inv: Invoice) => void;
  onPartialPayment: (inv: Invoice) => void;
}) {
  if (!invoice) return null;
  const st = statusOf(invoice);
  const meta = INV_STATUS_META[st];
  const s = settings;
  const accent = s?.accentColor || OFFICE.primary;
  const template = s?.template || "modern";
  const companyName = s?.companyName || "Your Company";
  const remaining = Math.max(0, (Number(invoice.total) || 0) - (Number(invoice.paidAmount) || 0));

  const classic = template === "classic";
  const minimal = template === "minimal";

  return (
    <Dialog open={!!invoice} onOpenChange={onOpenChange}>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #invoice-print-area, #invoice-print-area * { visibility: visible !important; }
          #invoice-print-area { position: absolute !important; inset: 0 !important; margin: 0 !important; padding: 24px !important; width: 100% !important; max-height: none !important; box-shadow: none !important; overflow: visible !important; }
          [data-radix-popper-content-wrapper], [role="dialog"] > *:not(#invoice-print-area) { display: none !important; }
        }
      `}</style>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[4px] sm:max-w-3xl">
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

        {/* Printable invoice document */}
        <div id="invoice-print-area" className="rounded-[4px] border border-[#EDEBE9] bg-white text-[#323130]">
          {/* Header band */}
          <div
            className={cn("flex items-start justify-between gap-4 px-6 pb-4", classic ? "border-b-2 pt-5" : minimal ? "border-b border-[#EDEBE9] pt-5" : "pt-5")}
            style={classic ? { borderColor: accent } : undefined}
          >
            <div className="flex items-start gap-3">
              {s?.logo ? (
                <img src={s.logo} alt="Company logo" className="h-12 w-auto max-w-[140px] rounded-[4px] object-contain" />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${accent}18` }}>
                  <Building2 className="h-5 w-5" style={{ color: accent }} />
                </div>
              )}
              <div>
                <div className="text-[15px] font-bold leading-tight" style={{ color: classic || minimal ? "#323130" : accent }}>{companyName}</div>
                {s?.companyAddress && <div className="mt-0.5 max-w-[220px] whitespace-pre-line text-[11px] leading-snug text-[#605E5C]">{s.companyAddress}</div>}
                <div className="mt-0.5 space-y-0.5 text-[11px] text-[#605E5C]">
                  {s?.companyEmail && <div>{s.companyEmail}</div>}
                  {s?.companyPhone && <div>{s.companyPhone}</div>}
                  {s?.companyWebsite && <div>{s.companyWebsite}</div>}
                  {s?.taxId && <div>Tax ID: {s.taxId}</div>}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[20px] font-bold uppercase tracking-wide" style={{ color: accent, fontFamily: classic ? "Georgia, serif" : undefined }}>
                {invoice.type === "purchase" ? "Purchase Invoice" : "Invoice"}
              </div>
              <div className="mt-1 text-[12px] font-semibold text-[#323130]">{invoice.invoiceNo}</div>
              <div className="mt-2 space-y-0.5 text-[11px] text-[#605E5C]">
                <div>Issued: <span className="font-medium text-[#323130]">{fmtDate(invoice.issueDate)}</span></div>
                <div>Due: <span className={st === "overdue" ? "font-semibold text-[#A4262C]" : "font-medium text-[#323130]"}>{fmtDate(invoice.dueDate)}</span></div>
              </div>
            </div>
          </div>

          {/* Bill to */}
          <div className={cn("grid gap-4 px-6 py-4", minimal ? "sm:grid-cols-2" : "sm:grid-cols-2")}>
            <div>
              <div className="text-[9px] font-bold uppercase tracking-widest" style={{ color: accent }}>
                {invoice.type === "purchase" ? "Supplier" : "Bill To"}
              </div>
              <div className="mt-1 text-[13px] font-semibold text-[#323130]">
                {invoice.type === "purchase" ? invoice.supplierId || "—" : customerNameOf(invoice.customerId) || invoice.customerId || "—"}
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-[9px] font-bold uppercase tracking-widest" style={{ color: accent }}>Amount Due</div>
              <div className={cn("mt-1 text-[22px] font-bold leading-none", st === "overdue" || ["sent"].includes(st) ? "text-[#323130]" : "text-[#323130]")}>
                {st === "paid" ? money(0, invoice.currency) : money(remaining, invoice.currency)}
              </div>
              {st === "paid" && <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-[#107C10]">Paid in full</div>}
            </div>
          </div>

          {/* Line items */}
          <div className="px-6 pb-4">
            <table className="w-full text-[12px]">
              <thead>
                <tr style={{ backgroundColor: `${accent}12` }}>
                  <th className="rounded-l-[4px] px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wide text-[#605E5C]">Description</th>
                  <th className="px-3 py-2 text-right text-[10px] font-bold uppercase tracking-wide text-[#605E5C]">Qty</th>
                  <th className="px-3 py-2 text-right text-[10px] font-bold uppercase tracking-wide text-[#605E5C]">Unit price</th>
                  <th className="rounded-r-[4px] px-3 py-2 text-right text-[10px] font-bold uppercase tracking-wide text-[#605E5C]">Amount</th>
                </tr>
              </thead>
              <tbody>
                {(invoice.items || []).map((it, i) => (
                  <tr key={i} className="border-b border-[#F3F2F1] last:border-0">
                    <td className="px-3 py-2 text-[#323130]">{it.name}</td>
                    <td className="px-3 py-2 text-right text-[#605E5C]">{it.quantity}</td>
                    <td className="px-3 py-2 text-right text-[#605E5C]">{money(it.unitPrice, invoice.currency)}</td>
                    <td className="px-3 py-2 text-right font-medium text-[#323130]">
                      {money((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), invoice.currency)}
                    </td>
                  </tr>
                ))}
                {(invoice.items || []).length === 0 && (
                  <tr><td colSpan={4} className="px-3 py-4 text-center text-[11px] text-[#A19F9D]">No line items</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end px-6 pb-4">
            <div className="w-full max-w-[280px] space-y-1.5 text-[12px]">
              <div className="flex justify-between text-[#605E5C]">
                <span>Subtotal</span>
                <span className="font-medium text-[#323130]">{money(invoice.subtotal, invoice.currency)}</span>
              </div>
              {Number(invoice.discount) > 0 && (
                <div className="flex justify-between text-[#605E5C]">
                  <span>Discount</span>
                  <span className="font-medium text-[#323130]">− {money(invoice.discount, invoice.currency)}</span>
                </div>
              )}
              {Number(invoice.taxAmount) > 0 && (
                <div className="flex justify-between text-[#605E5C]">
                  <span>Tax ({invoice.taxRate}%)</span>
                  <span className="font-medium text-[#323130]">{money(invoice.taxAmount, invoice.currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#EDEBE9] pt-1.5 text-[13px] font-bold text-[#323130]">
                <span>Total</span>
                <span>{money(invoice.total, invoice.currency)}</span>
              </div>
              {Number(invoice.paidAmount) > 0 && (
                <div className="flex justify-between text-[#107C10]">
                  <span>Paid</span>
                  <span className="font-semibold">− {money(invoice.paidAmount, invoice.currency)}</span>
                </div>
              )}
              {["sent", "overdue"].includes(st) && (
                <div className="flex justify-between text-[13px] font-bold" style={{ color: OFFICE.danger }}>
                  <span>Balance due</span>
                  <span>{money(remaining, invoice.currency)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Notes + footer */}
          {(invoice.notes || s?.invoiceFooter) && (
            <div className="border-t border-[#EDEBE9] px-6 py-4">
              {invoice.notes && (
                <div className="mb-2">
                  <div className="text-[9px] font-bold uppercase tracking-widest" style={{ color: accent }}>Notes</div>
                  <p className="mt-1 whitespace-pre-line text-[11px] text-[#605E5C]">{invoice.notes}</p>
                </div>
              )}
              {s?.invoiceFooter && <p className="text-[10px] italic text-[#A19F9D]">{s.invoiceFooter}</p>}
            </div>
          )}
        </div>

        <DialogFooter className="flex-wrap gap-2 sm:justify-between">
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => window.print()}>
            <Printer className="mr-1.5 h-3.5 w-3.5" /> Print / Save PDF
          </Button>
          <div className="flex flex-wrap gap-2">
            {["sent", "overdue"].includes(st) && remaining > 0 && (
              <>
                <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => onPartialPayment(invoice)}>
                  Partial payment
                </Button>
                <Button size="sm" className="rounded-[4px] bg-[#107C10] text-white hover:bg-[#0B600B]" onClick={() => onRecordPayment(invoice)}>
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Record full payment
                </Button>
              </>
            )}
            <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// Partial payment dialog
// ============================================================
function PartialPaymentDialog({
  invoice, customerNameOf, onOpenChange, onSubmit, submitting,
}: {
  invoice: Invoice | null;
  customerNameOf: (id: string | null) => string | null;
  onOpenChange: (o: boolean) => void;
  onSubmit: (inv: Invoice, amount: number, method: string, reference: string) => void;
  submitting: boolean;
}) {
  const remaining = invoice ? Math.max(0, (Number(invoice.total) || 0) - (Number(invoice.paidAmount) || 0)) : 0;
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState("bank");
  const [reference, setReference] = useState("");

  useEffect(() => {
    if (invoice) {
      setAmount(remaining);
      setMethod("bank");
      setReference(invoice.invoiceNo || "");
    }
  }, [invoice]);

  if (!invoice) return null;

  return (
    <Dialog open={!!invoice} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Partial payment — {invoice.invoiceNo}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 rounded-[4px] border border-[#EDEBE9] p-3 text-center">
            <div>
              <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Total</div>
              <div className="text-sm font-semibold">{money(invoice.total, invoice.currency)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Already paid</div>
              <div className="text-sm font-semibold text-[#107C10]">{money(invoice.paidAmount, invoice.currency)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Balance</div>
              <div className="text-sm font-semibold text-[#A4262C]">{money(remaining, invoice.currency)}</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Amount *</Label>
              <Input
                type="number"
                min={0.01}
                max={remaining}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="rounded-[4px]"
              />
              {amount > remaining && <p className="text-[10px] text-[#A4262C]">Amount exceeds remaining balance ({money(remaining, invoice.currency)})</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {METHODS.map((m) => <SelectItem key={m} value={m} className="capitalize">{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Reference</Label>
            <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Transaction / cheque ref" className="rounded-[4px]" />
          </div>
          <div className="flex gap-2">
            {[0.25, 0.5, 1].map((f) => (
              <Button key={f} variant="outline" size="sm" className="h-7 rounded-[4px] text-[11px]" onClick={() => setAmount(Math.round(remaining * f * 100) / 100)}>
                {f === 1 ? "Full balance" : `${f * 100}%`}
              </Button>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            size="sm"
            className="rounded-[4px] bg-[#107C10] text-white hover:bg-[#0B600B]"
            disabled={submitting || !(amount > 0) || amount > remaining}
            onClick={() => onSubmit(invoice, Math.round(Number(amount) * 100) / 100, method, reference.trim())}
          >
            {submitting ? "Recording…" : "Record payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// New / Edit invoice dialog
// ============================================================
function InvoiceFormDialog({
  open, onOpenChange, editing, saving, customers, settings, onSave, onPatch,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Invoice | null;
  saving: boolean;
  customers: any[];
  settings: BillingSettings | null;
  onSave: (body: any) => void;
  onPatch: (body: any) => void;
}) {
  const defaults = settings;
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
              dueDate: addDays(new Date().toISOString().slice(0, 10), defaults?.paymentTermsDays ?? 15),
              taxRate: defaults?.defaultTaxRate ?? 0,
              discount: 0,
              currency: defaults?.defaultCurrency || "USD",
              notes: defaults?.defaultNotes || "",
              items: [{ name: "", quantity: 1, unitPrice: 0 }],
            }
      );
    }
  }, [open, editing, defaults]);

  const subtotal = form.items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
  const taxAmount = Math.round(subtotal * (Number(form.taxRate) || 0)) / 100;
  const total = subtotal + taxAmount - (Number(form.discount) || 0);

  const setLine = (i: number, patch: Partial<InvoiceItem>) =>
    setForm((f) => ({ ...f, items: f.items.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) }));

  const nextNoPreview = defaults
    ? `${defaults.invoicePrefix || "INV"}-${new Date().getFullYear()}-${String(defaults.nextInvoiceNumber || 1).padStart(4, "0")}`
    : null;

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
          {!editing && nextNoPreview && (
            <div className="flex items-center gap-2 rounded-[4px] border border-[#DEECF9] bg-[#F3FAFD] px-3 py-2 text-xs text-[#0078D4]">
              <FileText className="h-3.5 w-3.5" />
              Next invoice number: <span className="font-semibold">{nextNoPreview}</span>
              <span className="text-[10px] text-[#605E5C]">(configured in Settings)</span>
            </div>
          )}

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
                    step="0.01"
                    value={it.unitPrice}
                    onChange={(e) => setLine(i, { unitPrice: Number(e.target.value) })}
                    className="h-8 w-24 rounded-[4px] text-xs"
                    title="Unit price"
                  />
                  <span className="w-20 shrink-0 text-right text-xs font-medium" style={{ color: OFFICE.text }}>
                    {money((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), form.currency)}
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
              <Input type="number" min={0} step="0.01" value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} className="h-8 rounded-[4px] text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Currency</Label>
              <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
                <SelectTrigger className="h-8 rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px] max-h-48">
                  {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 text-right">
              <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Subtotal</div>
              <div className="text-sm font-medium">{money(subtotal, form.currency)}</div>
              <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Total</div>
              <div className="text-base font-bold" style={{ color: OFFICE.primary }}>{money(total, form.currency)}</div>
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
// Estimates tab
// ============================================================
function EstimatesTab({
  estimates, loading, saving, customerNameOf, onEdit, onDelete, onSetStatus, onConvert, converting,
}: {
  estimates: Estimate[];
  loading: boolean;
  saving: boolean;
  customerNameOf: (id: string | null) => string | null;
  onEdit: (est: Estimate) => void;
  onDelete: (id: string) => void;
  onSetStatus: (est: Estimate, status: string) => void;
  onConvert: (est: Estimate) => void;
  converting: boolean;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return estimates
      .filter((e) => {
        if (statusFilter !== "all" && e.status !== statusFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          const name = e.customerName || customerNameOf(e.customerId) || "";
          return (e.estimateNo || "").toLowerCase().includes(q) || name.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => (b.issueDate || "").localeCompare(a.issueDate || ""));
  }, [estimates, search, statusFilter, customerNameOf]);

  const openValue = filtered
    .filter((e) => ["draft", "sent"].includes(e.status))
    .reduce((s, e) => s + (Number(e.total) || 0), 0);
  const acceptedValue = filtered
    .filter((e) => e.status === "accepted" || e.status === "converted")
    .reduce((s, e) => s + (Number(e.total) || 0), 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search estimate #, customer…" className="h-8 rounded-[4px] pl-8 text-xs" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-full rounded-[4px] text-xs sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All statuses</SelectItem>
            {Object.keys(EST_STATUS_META).map((s) => (
              <SelectItem key={s} value={s}>{EST_STATUS_META[s].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">{filtered.length} shown</Badge>
        {openValue > 0 && (
          <Badge variant="secondary" className="rounded-[4px] text-[10px]" style={{ backgroundColor: "#DEECF9", color: "#0078D4" }}>
            {money(openValue)} open
          </Badge>
        )}
        {acceptedValue > 0 && (
          <Badge variant="secondary" className="rounded-[4px] text-[10px]" style={{ backgroundColor: "#DFF6DD", color: "#107C10" }}>
            {money(acceptedValue)} accepted
          </Badge>
        )}
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-[4px]" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={FileSignature} title="No estimates found" description="Create a quote for a customer and convert it to an invoice once accepted." />
      ) : (
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="max-h-[65vh] divide-y divide-[#EDEBE9] overflow-y-auto p-0">
            {filtered.map((est) => {
              const meta = EST_STATUS_META[est.status] || EST_STATUS_META.draft;
              const customer = est.customerName || customerNameOf(est.customerId) || "—";
              const expired = est.expiryDate ? new Date(est.expiryDate).getTime() < Date.now() && ["draft", "sent"].includes(est.status) : false;
              return (
                <div key={est.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${meta.text}15` }}>
                      <FileSignature className="h-4 w-4" style={{ color: meta.text }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold" style={{ color: OFFICE.text }}>{customer}</span>
                        <Badge variant="secondary" className="rounded-[3px] text-[9px]" style={{ backgroundColor: meta.bg, color: meta.text }}>
                          {meta.label}
                        </Badge>
                        {expired && (
                          <Badge variant="secondary" className="rounded-[3px] text-[9px]" style={{ backgroundColor: "#FFF4CE", color: "#806B00" }}>
                            Expired
                          </Badge>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {est.estimateNo} · issued {fmtDate(est.issueDate)} · expires {fmtDate(est.expiryDate)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-bold" style={{ color: OFFICE.text }}>{money(est.total, est.currency)}</div>
                      <div className="text-[9px] text-muted-foreground">{(est.items || []).length} item{(est.items || []).length === 1 ? "" : "s"}</div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1">
                    {est.status === "draft" && (
                      <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onSetStatus(est, "sent")} disabled={saving}>
                        <Send className="mr-1 h-3 w-3" /> Send
                      </Button>
                    )}
                    {["draft", "sent"].includes(est.status) && (
                      <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[11px]" onClick={() => onSetStatus(est, "accepted")} disabled={saving}>
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Accept
                      </Button>
                    )}
                    {["draft", "sent"].includes(est.status) && (
                      <Button size="sm" variant="ghost" className="h-7 rounded-[4px] px-2 text-[11px] text-muted-foreground hover:text-[#A4262C]" onClick={() => onSetStatus(est, "declined")} disabled={saving}>
                        Decline
                      </Button>
                    )}
                    {["accepted", "sent"].includes(est.status) && !est.convertedInvoiceId && (
                      <Button size="sm" className="h-7 rounded-[4px] bg-[#5C2D91] px-2 text-[11px] text-white hover:bg-[#4A2478]" onClick={() => onConvert(est)} disabled={converting}>
                        <ArrowRight className="mr-1 h-3 w-3" /> Convert
                      </Button>
                    )}
                    {est.convertedInvoiceId && (
                      <Badge variant="secondary" className="rounded-[3px] text-[9px]" style={{ backgroundColor: "#EAE3F2", color: "#5C2D91" }}>
                        → invoiced
                      </Badge>
                    )}
                    <Button size="sm" variant="ghost" className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground" title="Edit" onClick={() => onEdit(est)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    {!est.convertedInvoiceId && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className={cn(
                          "h-7 rounded-[4px] px-2 text-[11px]",
                          confirmDelete === est.id ? "bg-[#A4262C] text-white hover:bg-[#8A2030]" : "w-7 p-0 text-muted-foreground hover:text-[#A4262C]"
                        )}
                        title={confirmDelete === est.id ? "Click again to confirm" : "Delete"}
                        onClick={() => {
                          if (confirmDelete === est.id) {
                            onDelete(est.id);
                            setConfirmDelete(null);
                          } else {
                            setConfirmDelete(est.id);
                            setTimeout(() => setConfirmDelete(null), 4000);
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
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
// Estimate form dialog
// ============================================================
function EstimateFormDialog({
  open, onOpenChange, editing, saving, customers, settings, onSave, onPatch,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Estimate | null;
  saving: boolean;
  customers: any[];
  settings: BillingSettings | null;
  onSave: (body: any) => void;
  onPatch: (body: any) => void;
}) {
  const defaults = settings;
  const [form, setForm] = useState({
    customerId: "",
    status: "draft",
    issueDate: new Date().toISOString().slice(0, 10),
    expiryDate: addDays(new Date().toISOString().slice(0, 10), 30),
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
              customerId: editing.customerId || "",
              status: editing.status || "draft",
              issueDate: (editing.issueDate || "").slice(0, 10),
              expiryDate: (editing.expiryDate || "").slice(0, 10),
              taxRate: editing.taxRate ?? 0,
              discount: editing.discount ?? 0,
              currency: editing.currency || "USD",
              notes: editing.notes || "",
              items: (editing.items || []).length > 0 ? editing.items.map((i) => ({ ...i })) : [{ name: "", quantity: 1, unitPrice: 0 }],
            }
          : {
              customerId: "",
              status: "draft",
              issueDate: new Date().toISOString().slice(0, 10),
              expiryDate: addDays(new Date().toISOString().slice(0, 10), 30),
              taxRate: defaults?.defaultTaxRate ?? 0,
              discount: 0,
              currency: defaults?.defaultCurrency || "USD",
              notes: "",
              items: [{ name: "", quantity: 1, unitPrice: 0 }],
            }
      );
    }
  }, [open, editing, defaults]);

  const subtotal = form.items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
  const taxAmount = Math.round(subtotal * (Number(form.taxRate) || 0)) / 100;
  const total = subtotal + taxAmount - (Number(form.discount) || 0);

  const setLine = (i: number, patch: Partial<InvoiceItem>) =>
    setForm((f) => ({ ...f, items: f.items.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) }));

  const submit = () => {
    const validItems = form.items.filter((it) => it.name.trim() && Number(it.quantity) > 0);
    if (!form.customerId) { toast.error("Select a customer"); return; }
    if (validItems.length === 0) { toast.error("Add at least one line item"); return; }
    const body: any = {
      customerId: form.customerId,
      status: form.status,
      issueDate: form.issueDate,
      expiryDate: form.expiryDate || null,
      taxRate: Number(form.taxRate) || 0,
      discount: Number(form.discount) || 0,
      currency: form.currency,
      notes: form.notes || null,
      items: validItems.map((it) => ({ name: it.name.trim(), quantity: Number(it.quantity), unitPrice: Number(it.unitPrice) })),
    };
    if (editing) {
      onPatch({ id: editing.id, ...body });
      toast.success("Estimate updated");
      onOpenChange(false);
    } else {
      onSave(body);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[4px] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${editing.estimateNo}` : "New estimate"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
            <div className="space-y-1.5">
              <Label>Issue date</Label>
              <Input type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} className="rounded-[4px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Valid until</Label>
              <Input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="rounded-[4px]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {["draft", "sent", "accepted", "declined"].map((s) => (
                    <SelectItem key={s} value={s}>{EST_STATUS_META[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Tax rate %</Label>
              <Input type="number" min={0} value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} className="rounded-[4px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px] max-h-48">
                  {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Discount</Label>
              <Input type="number" min={0} step="0.01" value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} className="rounded-[4px]" />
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
                    step="0.01"
                    value={it.unitPrice}
                    onChange={(e) => setLine(i, { unitPrice: Number(e.target.value) })}
                    className="h-8 w-24 rounded-[4px] text-xs"
                    title="Unit price"
                  />
                  <span className="w-20 shrink-0 text-right text-xs font-medium" style={{ color: OFFICE.text }}>
                    {money((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), form.currency)}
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

          <div className="flex items-center justify-between rounded-[4px] border border-[#EDEBE9] p-3">
            <div className="text-xs text-muted-foreground">
              Subtotal {money(subtotal, form.currency)} · Tax {money(taxAmount, form.currency)}
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wide text-[#605E5C]">Estimate total</div>
              <div className="text-base font-bold" style={{ color: OFFICE.primary }}>{money(total, form.currency)}</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Scope, assumptions, validity terms…"
              className="min-h-[60px] rounded-[4px] text-xs"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]" onClick={submit} disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Create estimate"}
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
  const [methodFilter, setMethodFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return payments.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (methodFilter !== "all" && p.method !== methodFilter) return false;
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
  }, [payments, search, statusFilter, methodFilter]);

  const stats = useMemo(() => {
    const completed = filtered.filter((p) => p.status === "completed");
    const pending = filtered.filter((p) => p.status === "pending");
    const refunded = filtered.filter((p) => p.status === "refunded");
    return {
      collected: completed.reduce((s, p) => s + (Number(p.amount) || 0), 0),
      pendingAmount: pending.reduce((s, p) => s + (Number(p.amount) || 0), 0),
      refundedAmount: refunded.reduce((s, p) => s + (Number(p.amount) || 0), 0),
      count: filtered.length,
    };
  }, [filtered]);

  const exportCsv = () => {
    downloadCsv(
      `payments-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        ["Payment #", "Payer", "Method", "Status", "Date", "Reference", "Currency", "Amount", "Notes"],
        ...filtered.map((p) => [
          p.paymentNo, p.payer || "", p.method, PAY_STATUS_META[p.status]?.label || p.status,
          p.paidAt || "", p.reference || "", p.currency, Number(p.amount).toFixed(2),
          (p.notes || "").replace(/\n/g, " "),
        ]),
      ]
    );
    toast.success("Payments exported as CSV");
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Collected" value={money(stats.collected)} icon={CheckCircle2} accent={OFFICE.success} hint="completed payments" />
        <StatCard label="Pending" value={money(stats.pendingAmount)} icon={Clock} accent={OFFICE.warning} hint="awaiting confirmation" />
        <StatCard label="Refunded" value={money(stats.refundedAmount)} icon={RefreshCcw} accent={OFFICE.purple} hint="total refunded" />
        <StatCard label="Payments" value={String(stats.count)} icon={CreditCard} accent={OFFICE.primary} hint="in current view" />
      </div>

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
        <Select value={methodFilter} onValueChange={setMethodFilter}>
          <SelectTrigger className="h-8 w-full rounded-[4px] text-xs sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All methods</SelectItem>
            {METHODS.map((m) => <SelectItem key={m} value={m} className="capitalize">{m}</SelectItem>)}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">{filtered.length} shown</Badge>
        <Button variant="outline" size="sm" className="h-8 shrink-0 rounded-[4px] text-xs sm:ml-auto" onClick={exportCsv} disabled={filtered.length === 0}>
          <Download className="mr-1.5 h-3.5 w-3.5" /> Export CSV
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-[4px]" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={CreditCard} title="No payments found" description="Record a payment to track collections." />
      ) : (
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="max-h-[55vh] divide-y divide-[#EDEBE9] overflow-y-auto p-0">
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
                        {p.status === "refunded" ? "− " : ""}{money(p.amount, p.currency)}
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
                          setTimeout(() => setConfirmDelete(null), 4000);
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
  open, onOpenChange, editing, saving, invoices, customerNameOf, onSave, onPatch,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Payment | null;
  saving: boolean;
  invoices: Invoice[];
  customerNameOf: (id: string | null) => string | null;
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
      payer: customerNameOf(inv.customerId) || inv.customerId || f.payer,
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
                      {inv.invoiceNo} — {money(Math.max(0, (Number(inv.total) || 0) - (Number(inv.paidAmount) || 0)), inv.currency)} due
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
              <Input type="number" min={0} step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="rounded-[4px]" />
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
          <CardContent className="max-h-[65vh] divide-y divide-[#EDEBE9] overflow-y-auto p-0">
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
                        {Number(s.amount) > 0 ? money(s.amount, s.currency) : "Free"}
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
                          setTimeout(() => setConfirmDelete(null), 4000);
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
              <Input type="number" min={0} step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="rounded-[4px]" />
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

// ============================================================
// Billing settings tab — invoice customization
// ============================================================
function BillingSettingsTab({
  settings, saving, onSave,
}: {
  settings: BillingSettings | null;
  saving: boolean;
  onSave: (body: Partial<BillingSettings>) => void;
}) {
  const [form, setForm] = useState<BillingSettings | null>(settings);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (settings && !dirtyRef.current) setForm(settings);
  }, [settings]);

  if (!form) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-64 w-full rounded-[4px]" />
        <Skeleton className="h-64 w-full rounded-[4px]" />
      </div>
    );
  }

  const set = (patch: Partial<BillingSettings>) => {
    dirtyRef.current = true;
    setForm((f) => (f ? { ...f, ...patch } : f));
  };

  const onLogoFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please choose an image file (PNG, JPG, SVG)"); return; }
    if (file.size > 150 * 1024) { toast.error("Logo must be under 150 KB"); return; }
    const reader = new FileReader();
    reader.onload = () => set({ logo: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const save = () => {
    if (!form.companyName.trim()) { toast.error("Company name is required on invoices"); return; }
    onSave({ ...form });
    dirtyRef.current = false;
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Company & branding */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <Building2 className="h-4 w-4" style={{ color: OFFICE.primary }} />
              Company & branding
            </CardTitle>
            <CardDescription className="text-[11px]">Shown on every invoice and estimate document</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 p-4 pt-0">
            <div className="flex items-center gap-4">
              {form.logo ? (
                <div className="flex h-20 w-20 items-center justify-center rounded-[4px] border border-[#EDEBE9] bg-white p-1">
                  <img src={form.logo} alt="Logo preview" className="max-h-full max-w-full object-contain" />
                </div>
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-[4px] border border-dashed border-[#D0D0D0] bg-[#FAFAFA]">
                  <Building2 className="h-6 w-6 text-[#A19F9D]" />
                </div>
              )}
              <div className="space-y-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  className="hidden"
                  onChange={(e) => onLogoFile(e.target.files?.[0])}
                />
                <Button variant="outline" size="sm" className="h-8 rounded-[4px] text-xs" onClick={() => fileRef.current?.click()}>
                  <Upload className="mr-1.5 h-3.5 w-3.5" /> Upload logo
                </Button>
                {form.logo && (
                  <Button variant="ghost" size="sm" className="h-8 rounded-[4px] text-xs text-muted-foreground hover:text-[#A4262C]" onClick={() => set({ logo: null })}>
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Remove
                  </Button>
                )}
                <p className="text-[10px] text-muted-foreground">PNG, JPG or SVG · max 150 KB</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Company name *</Label>
                <Input value={form.companyName} onChange={(e) => set({ companyName: e.target.value })} className="rounded-[4px]" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Address</Label>
                <Textarea value={form.companyAddress} onChange={(e) => set({ companyAddress: e.target.value })} placeholder="Street, city, country" className="min-h-[56px] rounded-[4px] text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" value={form.companyEmail} onChange={(e) => set({ companyEmail: e.target.value })} placeholder="billing@company.com" className="rounded-[4px]" />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={form.companyPhone} onChange={(e) => set({ companyPhone: e.target.value })} placeholder="+974 ..." className="rounded-[4px]" />
              </div>
              <div className="space-y-1.5">
                <Label>Website</Label>
                <Input value={form.companyWebsite} onChange={(e) => set({ companyWebsite: e.target.value })} placeholder="www.company.com" className="rounded-[4px]" />
              </div>
              <div className="space-y-1.5">
                <Label>Tax / VAT ID</Label>
                <Input value={form.taxId} onChange={(e) => set({ taxId: e.target.value })} placeholder="e.g. VAT QA-123456" className="rounded-[4px]" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Invoice defaults */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <FileText className="h-4 w-4" style={{ color: OFFICE.primary }} />
              Invoice defaults
            </CardTitle>
            <CardDescription className="text-[11px]">Pre-filled when creating new invoices and estimates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 p-4 pt-0">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Invoice prefix</Label>
                <Input value={form.invoicePrefix} onChange={(e) => set({ invoicePrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "") })} className="rounded-[4px]" placeholder="INV" />
              </div>
              <div className="space-y-1.5">
                <Label>Next invoice number</Label>
                <Input type="number" min={1} value={form.nextInvoiceNumber} onChange={(e) => set({ nextInvoiceNumber: Math.max(1, Number(e.target.value) || 1) })} className="rounded-[4px]" />
              </div>
            </div>
            <div className="rounded-[4px] border border-[#DEECF9] bg-[#F3FAFD] px-3 py-2 text-xs text-[#0078D4]">
              Preview: <span className="font-semibold">{form.invoicePrefix || "INV"}-{new Date().getFullYear()}-{String(form.nextInvoiceNumber || 1).padStart(4, "0")}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Payment terms</Label>
                <Select
                  value={String(form.paymentTermsDays)}
                  onValueChange={(v) => set({ paymentTermsDays: Number(v) })}
                >
                  <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    {TERMS_OPTIONS.map((t) => (
                      <SelectItem key={t.days} value={String(t.days)}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Default tax rate %</Label>
                <Input type="number" min={0} step="0.1" value={form.defaultTaxRate} onChange={(e) => set({ defaultTaxRate: Number(e.target.value) })} className="rounded-[4px]" />
              </div>
              <div className="space-y-1.5">
                <Label>Default currency</Label>
                <Select value={form.defaultCurrency} onValueChange={(v) => set({ defaultCurrency: v })}>
                  <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-[4px] max-h-48">
                    {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Template</Label>
                <Select value={form.template} onValueChange={(v) => set({ template: v as BillingSettings["template"] })}>
                  <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    <SelectItem value="modern">Modern (accent header)</SelectItem>
                    <SelectItem value="classic">Classic (serif, formal)</SelectItem>
                    <SelectItem value="minimal">Minimal (clean lines)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Accent color</Label>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    className={cn(
                      "h-7 w-7 rounded-[4px] border-2 transition-transform hover:scale-110",
                      form.accentColor === c ? "border-[#323130]" : "border-transparent"
                    )}
                    style={{ backgroundColor: c }}
                    onClick={() => set({ accentColor: c })}
                  />
                ))}
                <label className="ml-1 inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#EDEBE9] px-2 py-1 text-[11px] text-muted-foreground hover:bg-[#F8F8F8]">
                  <Palette className="h-3 w-3" />
                  Custom
                  <input
                    type="color"
                    value={form.accentColor}
                    onChange={(e) => set({ accentColor: e.target.value })}
                    className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Default notes (prefilled on new invoices)</Label>
              <Textarea value={form.defaultNotes} onChange={(e) => set({ defaultNotes: e.target.value })} className="min-h-[52px] rounded-[4px] text-xs" placeholder="Thank you for your business." />
            </div>
            <div className="space-y-1.5">
              <Label>Invoice footer</Label>
              <Textarea value={form.invoiceFooter} onChange={(e) => set({ invoiceFooter: e.target.value })} className="min-h-[52px] rounded-[4px] text-xs" placeholder="Payment terms, late fee policy, bank details…" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between rounded-[4px] border border-[#EDEBE9] bg-[#F8F8F8] px-4 py-3">
        <p className="text-xs text-muted-foreground">
          Changes apply to newly created documents and the invoice preview. Existing records keep their original data.
        </p>
        <Button size="sm" className="shrink-0 rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </div>
  );
}
