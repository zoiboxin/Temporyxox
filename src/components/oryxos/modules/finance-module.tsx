"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  FileText,
  Receipt,
  ArrowLeftRight,
  Plus,
  Download,
  CheckCircle2,
  Clock,
  AlertTriangle,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Building2,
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
} from "recharts";

const STATUS_COLORS: Record<string, string> = {
  paid: "#107C10",
  sent: "#0078D4",
  draft: "#605E5C",
  overdue: "#A4262C",
  cancelled: "#605E5C",
  approved: "#107C10",
  pending: "#FFB900",
  reimbursed: "#0078D4",
  rejected: "#A4262C",
  income: "#107C10",
  expense: "#A4262C",
  transfer: "#5C2D91",
};

const fmtMoney = (v: number) =>
  v >= 1000 ? `$${(v / 1000).toFixed(1)}K` : `$${v.toFixed(0)}`;
const fmtMoneyFull = (v: number) =>
  `$${v.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const CATEGORY_COLORS: Record<string, string> = {
  software: "#0078D4",
  marketing: "#D83B01",
  travel: "#5C2D91",
  office: "#107C10",
  utilities: "#008575",
  payroll: "#FFB900",
  other: "#605E5C",
};

// Normalize the finance microservice overview response so the existing
// rendering code (which expects the old Prisma-based shape) keeps working.
// The microservice returns flat top-level fields + expenseByCategory +
// accounts (with `account` key) + monthlyTrend (with `month` string).
function normalizeOverview(raw: any) {
  if (!raw) return raw;
  const monthlyTrend = (raw.monthlyTrend || []).map((m: any) => ({
    label: m.label
      ? m.label
      : m.month
        ? new Date(`${m.month}-01T00:00:00`).toLocaleString("en-US", { month: "short" })
        : "",
    income: Number(m.income || 0),
    expense: Number(m.expense || 0),
  }));
  const expenseCategories = (raw.expenseByCategory || raw.expenseCategories || []).map((c: any) => {
    const name = c.name || c.category;
    const key = String(name).toLowerCase();
    return {
      name,
      value: Number(c.value ?? c.total ?? 0),
      color: c.color || CATEGORY_COLORS[key] || "#605E5C",
    };
  });
  const accounts = (raw.accounts || []).map((a: any) => ({
    name: a.name || a.account,
    balance: Number(a.balance ?? 0),
    income: Number(a.income ?? 0),
    expense: Number(a.expense ?? 0),
  }));
  const outstandingInvoices =
    raw.outstandingInvoices && typeof raw.outstandingInvoices === "object"
      ? Number(raw.outstandingInvoices.amount ?? 0)
      : Number(raw.outstandingInvoices ?? 0);
  const stats = raw.stats || {
    totalRevenue: Number(raw.totalRevenue ?? 0),
    totalExpenses: Number(raw.totalExpenses ?? 0),
    netIncome: Number(raw.netIncome ?? 0),
    outstandingInvoices,
    overdueCount: raw.invoicesByStatus?.find((s: any) => s.status === "overdue")?.count ?? 0,
  };
  return { ...raw, stats, monthlyTrend, expenseCategories, accounts };
}

export function FinanceModule() {
  const { data, isLoading } = useQuery({
    queryKey: ["finance-overview"],
    queryFn: async () => normalizeOverview(await api.get<any>("/api/fin/overview")),
  });

  const stats = data?.stats;
  const monthlyTrend = data?.monthlyTrend || [];
  const expenseCategories = data?.expenseCategories || [];
  const accounts = data?.accounts || [];

  const kpis = [
    {
      label: "Total Revenue",
      value: stats ? fmtMoneyFull(stats.totalRevenue) : "—",
      icon: DollarSign,
      color: "#107C10",
      sub: "All-time income",
    },
    {
      label: "Total Expenses",
      value: stats ? fmtMoneyFull(stats.totalExpenses) : "—",
      icon: TrendingDown,
      color: "#A4262C",
      sub: "All-time spending",
    },
    {
      label: "Net Income",
      value: stats ? fmtMoneyFull(stats.netIncome) : "—",
      icon: TrendingUp,
      color: stats?.netIncome >= 0 ? "#107C10" : "#A4262C",
      sub: stats?.netIncome >= 0 ? "Profit" : "Loss",
    },
    {
      label: "Outstanding A/R",
      value: stats ? fmtMoneyFull(stats.outstandingInvoices) : "—",
      icon: Clock,
      color: "#FFB900",
      sub: `${stats?.overdueCount || 0} overdue`,
    },
  ];

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#008575]">
              <Wallet className="h-4 w-4 text-white" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Finance</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Invoices, expenses, transactions & financial insights
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="rounded-[4px]">
            <Download className="mr-1.5 h-4 w-4" />
            Export
          </Button>
          <Button size="sm" className="rounded-[4px] bg-[#008575] hover:bg-[#008575]/90">
            <Plus className="mr-1.5 h-4 w-4" />
            New Invoice
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="rounded-[4px]">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${kpi.color}15` }}
                >
                  <kpi.icon className="h-5 w-5" style={{ color: kpi.color }} />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight">
                {isLoading ? (
                  <div className="h-7 w-24 animate-pulse rounded-[4px] bg-muted" />
                ) : (
                  kpi.value
                )}
              </div>
              <div className="mt-1 text-xs font-medium text-muted-foreground">
                {kpi.label}
              </div>
              <div className="mt-0.5 text-[10px] text-muted-foreground/70">
                {kpi.sub}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="rounded-[4px] lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Income vs Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrend} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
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
                    formatter={(v: any) => fmtMoneyFull(v)}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="income" name="Income" fill="#107C10" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#A4262C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Expense Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseCategories}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={62}
                    paddingAngle={2}
                  >
                    {expenseCategories.map((e: any, i: number) => (
                      <Cell key={i} fill={e.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: "4px", border: "1px solid #EDEBE9", fontSize: "12px" }}
                    formatter={(v: any) => fmtMoneyFull(v)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 space-y-1.5">
              {expenseCategories.slice(0, 5).map((c: any) => (
                <div key={c.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: c.color }} />
                    <span className="capitalize text-muted-foreground">{c.name}</span>
                  </div>
                  <span className="font-semibold">{fmtMoney(c.value)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Account balances */}
      <Card className="mt-4 rounded-[4px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Account Balances</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {accounts.map((acc: any) => (
              <div
                key={acc.name}
                className="rounded-[4px] border border-border bg-card p-4"
              >
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs font-semibold capitalize">{acc.name} Account</span>
                </div>
                <div
                  className="mt-2 text-xl font-bold"
                  style={{ color: acc.balance >= 0 ? "#107C10" : "#A4262C" }}
                >
                  {fmtMoneyFull(acc.balance)}
                </div>
                <div className="mt-1 flex gap-3 text-[10px] text-muted-foreground">
                  <span className="text-[#107C10]">↑ {fmtMoney(acc.income)}</span>
                  <span className="text-[#A4262C]">↓ {fmtMoney(acc.expense)}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="invoices" className="mt-4">
        <TabsList className="rounded-[4px]">
          <TabsTrigger value="invoices" className="rounded-[4px]">
            <FileText className="mr-1.5 h-3.5 w-3.5" />
            Invoices
          </TabsTrigger>
          <TabsTrigger value="expenses" className="rounded-[4px]">
            <Receipt className="mr-1.5 h-3.5 w-3.5" />
            Expenses
          </TabsTrigger>
          <TabsTrigger value="transactions" className="rounded-[4px]">
            <ArrowLeftRight className="mr-1.5 h-3.5 w-3.5" />
            Transactions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="invoices" className="mt-3">
          <InvoicesTab />
        </TabsContent>
        <TabsContent value="expenses" className="mt-3">
          <ExpensesTab />
        </TabsContent>
        <TabsContent value="transactions" className="mt-3">
          <TransactionsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ===== Invoices Tab =====
function InvoicesTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["finance-invoices"],
    queryFn: () => api.get<{ items: any[] }>("/api/fin/invoices"),
  });
  const [filter, setFilter] = useState("all");
  const items = data?.items || [];
  const filtered = filter === "all" ? items : items.filter((i) => i.status === filter);

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base font-semibold">
          Invoices ({filtered.length})
        </CardTitle>
        <div className="flex gap-1.5">
          {["all", "paid", "sent", "overdue", "draft"].map((s) => (
            <Button
              key={s}
              size="sm"
              variant={filter === s ? "default" : "outline"}
              className="rounded-[4px] text-xs capitalize"
              onClick={() => setFilter(s)}
            >
              {s}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="pb-2 pr-3 font-medium">Invoice #</th>
                <th className="pb-2 pr-3 font-medium">Type</th>
                <th className="pb-2 pr-3 font-medium">Issue Date</th>
                <th className="pb-2 pr-3 font-medium">Due Date</th>
                <th className="pb-2 pr-3 font-medium">Total</th>
                <th className="pb-2 pr-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    Loading invoices…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    No invoices found
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv.id} className="border-b border-border/50 hover:bg-accent/30">
                    <td className="py-2.5 pr-3 font-medium">{inv.invoiceNo}</td>
                    <td className="py-2.5 pr-3">
                      <Badge
                        variant="secondary"
                        className="rounded-[4px] text-[10px] capitalize"
                      >
                        {inv.type}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {new Date(inv.issueDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {inv.dueDate
                        ? new Date(inv.dueDate).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })
                        : "—"}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">{fmtMoneyFull(inv.total)}</td>
                    <td className="py-2.5 pr-3">
                      <Badge
                        className="rounded-[4px] text-[10px] capitalize"
                        style={{
                          backgroundColor: `${STATUS_COLORS[inv.status]}15`,
                          color: STATUS_COLORS[inv.status],
                        }}
                      >
                        {inv.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ===== Expenses Tab =====
function ExpensesTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["finance-expenses"],
    queryFn: () => api.get<{ items: any[] }>("/api/fin/expenses"),
  });
  const [addOpen, setAddOpen] = useState(false);
  const items = data?.items || [];

  const approveMutation = useMutation({
    mutationFn: (id: string) =>
      api.patch("/api/fin/expenses", { id, status: "approved" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["finance-expenses"] });
      qc.invalidateQueries({ queryKey: ["finance-overview"] });
      toast.success("Expense approved");
    },
  });

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base font-semibold">
          Expenses ({items.length})
        </CardTitle>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-[4px] bg-[#008575] hover:bg-[#008575]/90">
              <Plus className="mr-1.5 h-4 w-4" />
              Add Expense
            </Button>
          </DialogTrigger>
          <AddExpenseDialog onClose={() => setAddOpen(false)} />
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="max-h-96 overflow-y-auto scrollbar-thin">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="pb-2 pr-3 font-medium">Description</th>
                <th className="pb-2 pr-3 font-medium">Category</th>
                <th className="pb-2 pr-3 font-medium">Vendor</th>
                <th className="pb-2 pr-3 font-medium">Date</th>
                <th className="pb-2 pr-3 font-medium">Amount</th>
                <th className="pb-2 pr-3 font-medium">Status</th>
                <th className="pb-2 pr-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    Loading expenses…
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    No expenses recorded
                  </td>
                </tr>
              ) : (
                items.map((e) => (
                  <tr key={e.id} className="border-b border-border/50 hover:bg-accent/30">
                    <td className="py-2.5 pr-3 font-medium">{e.description}</td>
                    <td className="py-2.5 pr-3">
                      <Badge variant="secondary" className="rounded-[4px] text-[10px] capitalize">
                        {e.category}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{e.vendor || "—"}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {new Date(e.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">{fmtMoneyFull(e.amount)}</td>
                    <td className="py-2.5 pr-3">
                      <Badge
                        className="rounded-[4px] text-[10px] capitalize"
                        style={{
                          backgroundColor: `${STATUS_COLORS[e.status]}15`,
                          color: STATUS_COLORS[e.status],
                        }}
                      >
                        {e.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3">
                      {e.status === "pending" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 rounded-[4px] text-xs text-[#107C10]"
                          onClick={() => approveMutation.mutate(e.id)}
                        >
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          Approve
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function AddExpenseDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    description: "",
    category: "office",
    amount: "",
    vendor: "",
    date: new Date().toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.description || !form.amount) {
      toast.error("Description and amount are required");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/fin/expenses", {
        ...form,
        amount: parseFloat(form.amount),
        status: "pending",
      });
      qc.invalidateQueries({ queryKey: ["finance-expenses"] });
      qc.invalidateQueries({ queryKey: ["finance-overview"] });
      toast.success("Expense added");
      onClose();
    } catch (e: any) {
      toast.error(e.message || "Failed to add expense");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="rounded-[4px] sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Add Expense</DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>Description</Label>
          <Input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="e.g. Office supplies"
            className="rounded-[4px]"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {["office", "software", "marketing", "travel", "utilities", "payroll", "other"].map((c) => (
                  <SelectItem key={c} value={c} className="rounded-[4px] capitalize">
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Amount ($)</Label>
            <Input
              type="number"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="0.00"
              className="rounded-[4px]"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Vendor</Label>
            <Input
              value={form.vendor}
              onChange={(e) => setForm({ ...form, vendor: e.target.value })}
              placeholder="Optional"
              className="rounded-[4px]"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="rounded-[4px]"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            className="rounded-[4px] bg-[#008575] hover:bg-[#008575]/90"
            onClick={submit}
            disabled={saving}
          >
            {saving ? "Saving…" : "Add Expense"}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

// ===== Transactions Tab =====
function TransactionsTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["finance-transactions"],
    queryFn: () => api.get<{ items: any[] }>("/api/fin/transactions"),
  });
  const items = data?.items || [];

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">
          Transactions ({items.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="max-h-96 overflow-y-auto scrollbar-thin">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="pb-2 pr-3 font-medium">Date</th>
                <th className="pb-2 pr-3 font-medium">Description</th>
                <th className="pb-2 pr-3 font-medium">Category</th>
                <th className="pb-2 pr-3 font-medium">Account</th>
                <th className="pb-2 pr-3 font-medium">Type</th>
                <th className="pb-2 pr-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    Loading transactions…
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    No transactions yet
                  </td>
                </tr>
              ) : (
                items.map((t) => (
                  <tr key={t.id} className="border-b border-border/50 hover:bg-accent/30">
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {new Date(t.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td className="py-2.5 pr-3 font-medium">{t.description}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground capitalize">{t.category}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground capitalize">{t.account}</td>
                    <td className="py-2.5 pr-3">
                      <Badge
                        className="rounded-[4px] text-[10px] capitalize"
                        style={{
                          backgroundColor: `${STATUS_COLORS[t.type]}15`,
                          color: STATUS_COLORS[t.type],
                        }}
                      >
                        {t.type}
                      </Badge>
                    </td>
                    <td
                      className="py-2.5 pr-3 text-right font-semibold"
                      style={{ color: t.type === "income" ? "#107C10" : t.type === "expense" ? "#A4262C" : "#5C2D91" }}
                    >
                      {t.type === "income" ? "+" : t.type === "expense" ? "−" : ""}
                      {fmtMoneyFull(t.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
