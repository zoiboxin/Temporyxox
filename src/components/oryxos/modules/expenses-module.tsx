"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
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
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppStore, type ExpensesSubTab } from "@/stores/app-store";
import {
  ModuleHeader,
  ModuleSubTabs,
  StatCard,
  EmptyState,
  OFFICE,
} from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";
import {
  Receipt,
  LayoutDashboard,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  DollarSign,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  FileText,
  Paperclip,
  Download,
  Filter,
  X,
  Calendar,
  Repeat,
  Target,
  PieChart as PieIcon,
  Image as ImageIcon,
  FileSpreadsheet,
  FileArchive,
  Settings as SettingsIcon,
  CreditCard,
  Wallet,
  Plane,
  Utensils,
  Car,
  Hotel,
  ShoppingCart,
  Coffee,
  Save,
  ArrowRight,
  Eye,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────
type ExpenseStatus = "draft" | "pending" | "approved" | "rejected" | "reimbursed";
type ExpenseCategory =
  | "travel" | "meals" | "software" | "office" | "marketing" | "utilities" | "training" | "other";

interface Expense {
  id: string;
  ref: string;
  title: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  date: string;
  submittedBy: string;
  status: ExpenseStatus;
  vendor: string;
  notes: string;
  receiptAttached: boolean;
}

interface RecurringExpense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  frequency: "weekly" | "monthly" | "quarterly" | "yearly";
  nextDate: string;
  active: boolean;
  owner: string;
}

interface Budget {
  id: string;
  category: ExpenseCategory;
  allocated: number;
  spent: number;
  period: "monthly" | "quarterly" | "yearly";
  owner: string;
}

interface ReportCard {
  id: string;
  title: string;
  description: string;
  period: string;
  format: "pdf" | "xlsx" | "csv";
  generatedAt: string;
  size: string;
}

interface Attachment {
  id: string;
  name: string;
  type: "image" | "pdf" | "sheet" | "archive";
  size: string;
  uploadedBy: string;
  uploadedAt: string;
  expenseRef?: string;
}

// ─── Sub-tab definitions ─────────────────────────────────────
const SUB_TABS = [
  { id: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
  { id: "expenses" as const, label: "Expenses", icon: Receipt },
  { id: "approvals" as const, label: "Approvals", icon: CheckCircle2 },
  { id: "recurring" as const, label: "Recurring", icon: Repeat },
  { id: "budgets" as const, label: "Budgets", icon: Target },
  { id: "reports" as const, label: "Reports", icon: FileText },
  { id: "attachments" as const, label: "Attachments", icon: Paperclip },
  { id: "settings" as const, label: "Settings", icon: SettingsIcon },
];

// ─── Status & category metadata ──────────────────────────────
const STATUS_META: Record<ExpenseStatus, { label: string; bg: string; text: string }> = {
  draft: { label: "Draft", bg: "#EDEBE9", text: "#605E5C" },
  pending: { label: "Pending", bg: "#FFF4CE", text: "#806B00" },
  approved: { label: "Approved", bg: "#DFF6DD", text: "#107C10" },
  rejected: { label: "Rejected", bg: "#FDE7E9", text: "#A4262C" },
  reimbursed: { label: "Reimbursed", bg: "#DEECF9", text: "#0078D4" },
};

const CATEGORY_META: Record<ExpenseCategory, { label: string; icon: any; color: string }> = {
  travel: { label: "Travel", icon: Plane, color: "#5C2D91" },
  meals: { label: "Meals", icon: Utensils, color: "#D83B01" },
  software: { label: "Software", icon: CreditCard, color: "#0078D4" },
  office: { label: "Office", icon: ShoppingCart, color: "#107C10" },
  marketing: { label: "Marketing", icon: Target, color: "#FFB900" },
  utilities: { label: "Utilities", icon: Wallet, color: "#008575" },
  training: { label: "Training", icon: Coffee, color: "#6264A7" },
  other: { label: "Other", icon: Receipt, color: "#605E5C" },
};

const FREQUENCY_LABEL: Record<RecurringExpense["frequency"], string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

const ATTACHMENT_ICON: Record<Attachment["type"], any> = {
  image: ImageIcon,
  pdf: FileText,
  sheet: FileSpreadsheet,
  archive: FileArchive,
};

const ATTACHMENT_COLOR: Record<Attachment["type"], string> = {
  image: "#5C2D91",
  pdf: "#A4262C",
  sheet: "#107C10",
  archive: "#605E5C",
};

// ─── Mock data ────────────────────────────────────────────────
const MOCK_EXPENSES: Expense[] = [
  { id: "e1", ref: "EXP-001", title: "Client dinner — Acme Corp kickoff", amount: 284.00, currency: "USD", category: "meals", date: "2025-08-12", submittedBy: "Jamal Edwards", status: "pending", vendor: "The Ritz-Carlton", notes: "4 attendees — Aisha, Bilal, Chen, Jamal", receiptAttached: true },
  { id: "e2", ref: "EXP-002", title: "Annual Figma seats (5 users)", amount: 1800.00, currency: "USD", category: "software", date: "2025-08-10", submittedBy: "Chen Wei", status: "approved", vendor: "Figma Inc.", notes: "Renewal — design team", receiptAttached: true },
  { id: "e3", ref: "EXP-003", title: "KubeCon London — flights + hotel", amount: 1420.00, currency: "USD", category: "travel", date: "2025-08-08", submittedBy: "Elena Petrova", status: "approved", vendor: "British Airways + Hilton", notes: "Pre-approved by CFO", receiptAttached: true },
  { id: "e4", ref: "EXP-004", title: "Office supplies — Q3 restock", amount: 412.50, currency: "USD", category: "office", date: "2025-08-05", submittedBy: "Kavya Nair", status: "reimbursed", vendor: "Staples Business", notes: "Notebooks, pens, monitor stands", receiptAttached: true },
  { id: "e5", ref: "EXP-005", title: "LinkedIn Ads — Q3 lead gen", amount: 2400.00, currency: "USD", category: "marketing", date: "2025-08-03", submittedBy: "Jamal Edwards", status: "pending", vendor: "LinkedIn", notes: "August campaign — 30 days", receiptAttached: false },
  { id: "e6", ref: "EXP-006", title: "AWS — July usage", amount: 1820.40, currency: "USD", category: "utilities", date: "2025-08-01", submittedBy: "Elena Petrova", status: "approved", vendor: "Amazon Web Services", notes: "Production infra + staging", receiptAttached: true },
  { id: "e7", ref: "EXP-007", title: "Design conference — SmashingConf", amount: 1199.00, currency: "USD", category: "training", date: "2025-07-28", submittedBy: "Chen Wei", status: "rejected", vendor: "Smashing Magazine", notes: "Conflicts with release week", receiptAttached: true },
  { id: "e8", ref: "EXP-008", title: "Taxi — client visit (DIFC)", amount: 38.50, currency: "USD", category: "travel", date: "2025-07-26", submittedBy: "Jamal Edwards", status: "reimbursed", vendor: "Careem", notes: "Round trip HQ → DIFC", receiptAttached: true },
  { id: "e9", ref: "EXP-009", title: "Team lunch — sprint celebration", amount: 165.00, currency: "USD", category: "meals", date: "2025-07-22", submittedBy: "Aisha Khan", status: "approved", vendor: "Nusr-Et", notes: "Full team (12 people)", receiptAttached: true },
  { id: "e10", ref: "EXP-010", title: "Notion — annual team plan", amount: 1080.00, currency: "USD", category: "software", date: "2025-07-20", submittedBy: "Bilal Rahman", status: "approved", vendor: "Notion Labs", notes: "12 seats, billed annually", receiptAttached: true },
  { id: "e11", ref: "EXP-011", title: "Google Workspace — August", amount: 84.00, currency: "USD", category: "software", date: "2025-08-04", submittedBy: "Elena Petrova", status: "draft", vendor: "Google", notes: "Auto-renewed", receiptAttached: false },
  { id: "e12", ref: "EXP-012", title: "Coffee machine repair", amount: 145.00, currency: "USD", category: "office", date: "2025-07-18", submittedBy: "Kavya Nair", status: "reimbursed", vendor: "KitchenFix Dubai", notes: "Pump replacement", receiptAttached: true },
];

const MOCK_RECURRING: RecurringExpense[] = [
  { id: "r1", title: "AWS Production", amount: 1800, category: "utilities", frequency: "monthly", nextDate: "2025-09-01", active: true, owner: "Elena Petrova" },
  { id: "r2", title: "Figma Team Plan", amount: 150, category: "software", frequency: "monthly", nextDate: "2025-09-10", active: true, owner: "Chen Wei" },
  { id: "r3", title: "Notion Annual", amount: 1080, category: "software", frequency: "yearly", nextDate: "2026-07-20", active: true, owner: "Bilal Rahman" },
  { id: "r4", title: "Office Rent — HQ", amount: 8500, category: "office", frequency: "monthly", nextDate: "2025-09-01", active: true, owner: "Kavya Nair" },
  { id: "r5", title: "Slack Pro", amount: 72, category: "software", frequency: "monthly", nextDate: "2025-09-15", active: true, owner: "Bilal Rahman" },
  { id: "r6", title: "Quarterly team offsite", amount: 3500, category: "travel", frequency: "quarterly", nextDate: "2025-10-15", active: true, owner: "Aisha Khan" },
  { id: "r7", title: "GitHub Enterprise", amount: 252, category: "software", frequency: "monthly", nextDate: "2025-09-05", active: false, owner: "Bilal Rahman" },
  { id: "r8", title: "Annual liability insurance", amount: 4200, category: "other", frequency: "yearly", nextDate: "2026-01-15", active: true, owner: "Kavya Nair" },
];

const MOCK_BUDGETS: Budget[] = [
  { id: "b1", category: "travel", allocated: 12000, spent: 8420, period: "quarterly", owner: "Aisha Khan" },
  { id: "b2", category: "software", allocated: 8000, spent: 5240, period: "quarterly", owner: "Bilal Rahman" },
  { id: "b3", category: "marketing", allocated: 15000, spent: 11200, period: "quarterly", owner: "Jamal Edwards" },
  { id: "b4", category: "office", allocated: 4000, spent: 1180, period: "quarterly", owner: "Kavya Nair" },
  { id: "b5", category: "utilities", allocated: 6000, spent: 5480, period: "quarterly", owner: "Elena Petrova" },
  { id: "b6", category: "meals", allocated: 2000, spent: 760, period: "quarterly", owner: "Aisha Khan" },
  { id: "b7", category: "training", allocated: 5000, spent: 1199, period: "quarterly", owner: "Chen Wei" },
  { id: "b8", category: "other", allocated: 2000, spent: 420, period: "quarterly", owner: "Kavya Nair" },
];

const MOCK_REPORTS: ReportCard[] = [
  { id: "rep1", title: "Q3 2025 — Expense Summary", description: "All expenses grouped by category and submitter.", period: "Jul – Sep 2025", format: "pdf", generatedAt: "2025-08-15 09:42", size: "1.2 MB" },
  { id: "rep2", title: "Monthly burn vs budget", description: "Compare actual spend against quarterly budgets.", period: "August 2025", format: "xlsx", generatedAt: "2025-08-14 16:08", size: "642 KB" },
  { id: "rep3", title: "Approval cycle times", description: "Average time-to-approval by category.", period: "Last 90 days", format: "xlsx", generatedAt: "2025-08-12 11:24", size: "284 KB" },
  { id: "rep4", title: "Top vendors by spend", description: "Ranked vendor list with YTD totals.", period: "YTD 2025", format: "csv", generatedAt: "2025-08-10 14:55", size: "98 KB" },
  { id: "rep5", title: "Policy violations", description: "Expenses flagged as out-of-policy.", period: "Last 30 days", format: "pdf", generatedAt: "2025-08-08 10:12", size: "640 KB" },
  { id: "rep6", title: "Recurring forecast", description: "Projected recurring expenses for next 12 months.", period: "Next 12 months", format: "xlsx", generatedAt: "2025-08-05 13:30", size: "412 KB" },
];

const MOCK_ATTACHMENTS: Attachment[] = [
  { id: "att1", name: "receipt-ritz-2025-08-12.pdf", type: "pdf", size: "284 KB", uploadedBy: "Jamal Edwards", uploadedAt: "2025-08-12 22:14", expenseRef: "EXP-001" },
  { id: "att2", name: "figma-invoice-aug.pdf", type: "pdf", size: "120 KB", uploadedBy: "Chen Wei", uploadedAt: "2025-08-10 11:02", expenseRef: "EXP-002" },
  { id: "att3", name: "kubecon-flights.pdf", type: "pdf", size: "320 KB", uploadedBy: "Elena Petrova", uploadedAt: "2025-08-08 09:15", expenseRef: "EXP-003" },
  { id: "att4", name: "hilton-receipt.jpg", type: "image", size: "1.4 MB", uploadedBy: "Elena Petrova", uploadedAt: "2025-08-08 09:16", expenseRef: "EXP-003" },
  { id: "att5", name: "staples-q3.xlsx", type: "sheet", size: "48 KB", uploadedBy: "Kavya Nair", uploadedAt: "2025-08-05 14:22", expenseRef: "EXP-004" },
  { id: "att6", name: "linkedin-ads-aug.pdf", type: "pdf", size: "96 KB", uploadedBy: "Jamal Edwards", uploadedAt: "2025-08-03 17:40", expenseRef: "EXP-005" },
  { id: "att7", name: "aws-jul-invoice.pdf", type: "pdf", size: "210 KB", uploadedBy: "Elena Petrova", uploadedAt: "2025-08-01 08:00", expenseRef: "EXP-006" },
  { id: "att8", name: "smashingconf-ticket.pdf", type: "pdf", size: "180 KB", uploadedBy: "Chen Wei", uploadedAt: "2025-07-28 19:32", expenseRef: "EXP-007" },
  { id: "att9", name: "careem-trip.jpg", type: "image", size: "640 KB", uploadedBy: "Jamal Edwards", uploadedAt: "2025-07-26 18:11", expenseRef: "EXP-008" },
  { id: "att10", name: "nusr-et-bill.jpg", type: "image", size: "2.1 MB", uploadedBy: "Aisha Khan", uploadedAt: "2025-07-22 21:45", expenseRef: "EXP-009" },
  { id: "att11", name: "archive-2024-expenses.zip", type: "archive", size: "12.4 MB", uploadedBy: "System", uploadedAt: "2025-01-02 00:00" },
  { id: "att12", name: "policy-2025.pdf", type: "pdf", size: "420 KB", uploadedBy: "Kavya Nair", uploadedAt: "2025-01-05 10:00" },
];

const TREND_DATA = [
  { month: "Mar", spend: 8200, budget: 11000 },
  { month: "Apr", spend: 9800, budget: 11000 },
  { month: "May", spend: 7600, budget: 11000 },
  { month: "Jun", spend: 12400, budget: 11000 },
  { month: "Jul", spend: 10800, budget: 11000 },
  { month: "Aug", spend: 9200, budget: 11000 },
];

const CATEGORY_SPLIT = [
  { name: "Software", value: 5240, color: "#0078D4" },
  { name: "Marketing", value: 11200, color: "#FFB900" },
  { name: "Travel", value: 8420, color: "#5C2D91" },
  { name: "Utilities", value: 5480, color: "#008575" },
  { name: "Office", value: 1180, color: "#107C10" },
  { name: "Meals", value: 760, color: "#D83B01" },
  { name: "Other", value: 1619, color: "#605E5C" },
];

// ─── Main component ──────────────────────────────────────────
export function ExpensesModule() {
  const { expensesSubTab, setExpensesSubTab } = useAppStore();
  const [expenses, setExpenses] = useState<Expense[]>(MOCK_EXPENSES);
  const [recurring, setRecurring] = useState<RecurringExpense[]>(MOCK_RECURRING);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ExpenseStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | "all">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [settingsForm, setSettingsForm] = useState({
    defaultCurrency: "USD",
    approvalThreshold: 500,
    receiptRequired: true,
    autoApproveTravel: false,
    fiscalYearStart: "January",
    notifyOnSubmit: true,
    policyDocUrl: "https://docs.oryxos.io/expense-policy",
    primaryAccount: "Operations Bank — 4521",
    costCenterFormat: "CC-{dept}-{year}",
  });

  // Listen for toolbar primary action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "expenses") {
        setEditing(null);
        setDialogOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !e.title.toLowerCase().includes(q) &&
          !e.ref.toLowerCase().includes(q) &&
          !e.vendor.toLowerCase().includes(q) &&
          !e.submittedBy.toLowerCase().includes(q)
        ) return false;
      }
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
      return true;
    });
  }, [expenses, search, statusFilter, categoryFilter]);

  const stats = useMemo(() => {
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const pending = expenses.filter((e) => e.status === "pending");
    const pendingTotal = pending.reduce((s, e) => s + e.amount, 0);
    const approved = expenses.filter((e) => e.status === "approved");
    const approvedTotal = approved.reduce((s, e) => s + e.amount, 0);
    const reimbursed = expenses.filter((e) => e.status === "reimbursed");
    const reimbursedTotal = reimbursed.reduce((s, e) => s + e.amount, 0);
    const recurringTotal = recurring.filter((r) => r.active).reduce((s, r) => s + r.amount, 0);
    const monthlyRecurring = recurring
      .filter((r) => r.active)
      .reduce((s, r) => {
        const monthly = r.frequency === "monthly" ? r.amount
          : r.frequency === "quarterly" ? r.amount / 3
          : r.frequency === "yearly" ? r.amount / 12
          : r.amount * 4;
        return s + monthly;
      }, 0);
    const budgetAllocated = MOCK_BUDGETS.reduce((s, b) => s + b.allocated, 0);
    const budgetSpent = MOCK_BUDGETS.reduce((s, b) => s + b.spent, 0);
    return {
      total, pendingCount: pending.length, pendingTotal,
      approvedCount: approved.length, approvedTotal,
      reimbursedCount: reimbursed.length, reimbursedTotal,
      recurringTotal, monthlyRecurring,
      budgetAllocated, budgetSpent,
      budgetPct: budgetAllocated > 0 ? Math.round((budgetSpent / budgetAllocated) * 100) : 0,
    };
  }, [expenses, recurring]);

  const handleSave = (data: Partial<Expense>) => {
    if (editing) {
      setExpenses((prev) => prev.map((e) => (e.id === editing.id ? ({ ...e, ...data } as Expense) : e)));
      toast.success("Expense updated");
    } else {
      const newExp: Expense = {
        id: `e${Date.now()}`,
        ref: `EXP-${String(expenses.length + 1).padStart(3, "0")}`,
        title: data.title || "Untitled expense",
        amount: data.amount || 0,
        currency: data.currency || "USD",
        category: (data.category as ExpenseCategory) || "other",
        date: data.date || new Date().toISOString().slice(0, 10),
        submittedBy: data.submittedBy || "You",
        status: (data.status as ExpenseStatus) || "draft",
        vendor: data.vendor || "",
        notes: data.notes || "",
        receiptAttached: data.receiptAttached ?? false,
      };
      setExpenses((prev) => [newExp, ...prev]);
      toast.success("Expense created");
    }
    setDialogOpen(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    toast.success("Expense deleted");
  };

  const handleApprove = (id: string) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, status: "approved" as const } : e)));
    toast.success("Expense approved");
  };

  const handleReject = (id: string) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, status: "rejected" as const } : e)));
    toast.success("Expense rejected");
  };

  const toggleRecurring = (id: string) => {
    setRecurring((prev) => prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)));
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={Receipt}
        accent={OFFICE.orange}
        title="Expenses"
        description="Submit, approve, budget & report on company spending."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            className="rounded-[4px] bg-[#D83B01] hover:bg-[#A83200]"
          >
            <Plus className="h-4 w-4" /> New Expense
          </Button>
        }
      />

      <ModuleSubTabs
        tabs={SUB_TABS}
        value={expensesSubTab}
        onChange={(t: ExpensesSubTab) => setExpensesSubTab(t)}
        layoutId="expenses-tab-active"
      />

      <motion.div
        key={expensesSubTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {expensesSubTab === "dashboard" && <ExpensesDashboard expenses={expenses} stats={stats} />}
        {expensesSubTab === "expenses" && (
          <ExpensesTable
            expenses={filtered}
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            onEdit={(e) => { setEditing(e); setDialogOpen(true); }}
            onDelete={handleDelete}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        )}
        {expensesSubTab === "approvals" && (
          <ApprovalsView
            expenses={expenses.filter((e) => e.status === "pending")}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        )}
        {expensesSubTab === "recurring" && (
          <RecurringView recurring={recurring} onToggle={toggleRecurring} />
        )}
        {expensesSubTab === "budgets" && <BudgetsView budgets={MOCK_BUDGETS} />}
        {expensesSubTab === "reports" && <ReportsView reports={MOCK_REPORTS} />}
        {expensesSubTab === "attachments" && <AttachmentsView attachments={MOCK_ATTACHMENTS} />}
        {expensesSubTab === "settings" && (
          <SettingsView form={settingsForm} setForm={setSettingsForm} onSave={() => toast.success("Settings saved")} />
        )}
      </motion.div>

      <ExpenseDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSave={handleSave}
      />
    </div>
  );
}

// ─── Dashboard ───────────────────────────────────────────────
function ExpensesDashboard({ expenses, stats }: { expenses: Expense[]; stats: any }) {
  const fmtMoney = (v: number) => `$${v.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  const kpis = [
    { label: "Total Spend (90d)", value: fmtMoney(stats.total), hint: `${expenses.length} expenses`, icon: DollarSign, accent: OFFICE.orange },
    { label: "Pending Approval", value: stats.pendingCount, hint: fmtMoney(stats.pendingTotal), icon: Clock, accent: OFFICE.warning },
    { label: "Approved (90d)", value: stats.approvedCount, hint: fmtMoney(stats.approvedTotal), icon: CheckCircle2, accent: OFFICE.success },
    { label: "Reimbursed", value: stats.reimbursedCount, hint: fmtMoney(stats.reimbursedTotal), icon: Wallet, accent: OFFICE.primary },
    { label: "Monthly Recurring", value: fmtMoney(stats.monthlyRecurring), hint: `${recurringActive(stats)} active`, icon: Repeat, accent: OFFICE.purple },
    { label: "Budget Used", value: `${stats.budgetPct}%`, hint: `${fmtMoney(stats.budgetSpent)} / ${fmtMoney(stats.budgetAllocated)}`, icon: Target, accent: OFFICE.teal },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <StatCard key={k.label} icon={k.icon} label={k.label} value={k.value} hint={k.hint} accent={k.accent} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Spend trend */}
        <Card className="rounded-[4px] border-[#EDEBE9] lg:col-span-2">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <TrendingDown className="h-4 w-4" style={{ color: OFFICE.orange }} />
              Monthly Spend vs Budget
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={TREND_DATA} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D83B01" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#D83B01" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
                <RTooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} formatter={(v: any) => fmtMoney(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="spend" name="Spend" stroke="#D83B01" fill="url(#spendG)" strokeWidth={2} />
                <Area type="monotone" dataKey="budget" name="Budget" stroke="#0078D4" strokeDasharray="4 4" fill="none" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Category split */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <PieIcon className="h-4 w-4" style={{ color: OFFICE.primary }} />
              Spend by Category
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={CATEGORY_SPLIT} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={2}>
                  {CATEGORY_SPLIT.map((c, i) => <Cell key={i} fill={c.color} />)}
                </Pie>
                <RTooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} formatter={(v: any) => fmtMoney(v)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {CATEGORY_SPLIT.map((c) => (
                <div key={c.name} className="flex items-center gap-1.5 text-[11px]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="text-muted-foreground">{c.name}</span>
                  <span className="ml-auto font-medium" style={{ color: OFFICE.text }}>{fmtMoney(c.value)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent activity + top vendors */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <Receipt className="h-4 w-4" style={{ color: OFFICE.orange }} />
              Recent Expenses
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-3 pt-0">
            {expenses.slice(0, 5).map((e) => {
              const CIcon = CATEGORY_META[e.category].icon;
              return (
                <div key={e.id} className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2 hover:bg-[#FAF9F8]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${CATEGORY_META[e.category].color}15` }}>
                    <CIcon className="h-4 w-4" style={{ color: CATEGORY_META[e.category].color }} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium" style={{ color: OFFICE.text }}>{e.title}</div>
                    <div className="text-xs text-muted-foreground">{e.ref} · {e.submittedBy} · {e.date}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold" style={{ color: OFFICE.text }}>${e.amount.toLocaleString()}</div>
                    <Badge variant="secondary" className="rounded-[3px] text-[9px]" style={{ backgroundColor: STATUS_META[e.status].bg, color: STATUS_META[e.status].text }}>
                      {STATUS_META[e.status].label}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <TrendingUp className="h-4 w-4" style={{ color: OFFICE.success }} />
              Top Vendors (YTD)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={topVendors()} layout="vertical" margin={{ top: 0, right: 10, left: 80, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
                <YAxis type="category" dataKey="vendor" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} width={80} />
                <RTooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} formatter={(v: any) => fmtMoney(v)} />
                <Bar dataKey="total" name="Total Spend" fill="#0078D4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function recurringActive(stats: any) {
  return stats.recurringTotal > 0 ? "8" : "0";
}

function topVendors() {
  const vendors: Record<string, number> = {};
  MOCK_EXPENSES.forEach((e) => {
    vendors[e.vendor] = (vendors[e.vendor] || 0) + e.amount;
  });
  return Object.entries(vendors)
    .map(([vendor, total]) => ({ vendor, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);
}

// ─── Expenses table ──────────────────────────────────────────
function ExpensesTable({
  expenses,
  search, setSearch,
  statusFilter, setStatusFilter,
  categoryFilter, setCategoryFilter,
  onEdit, onDelete, onApprove, onReject,
}: {
  expenses: Expense[];
  search: string; setSearch: (s: string) => void;
  statusFilter: ExpenseStatus | "all"; setStatusFilter: (s: ExpenseStatus | "all") => void;
  categoryFilter: ExpenseCategory | "all"; setCategoryFilter: (s: ExpenseCategory | "all") => void;
  onEdit: (e: Expense) => void;
  onDelete: (id: string) => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by ref, title, vendor or submitter…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-[4px] border-[#EDEBE9] pl-8"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
            <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={(v: any) => setCategoryFilter(v)}>
            <SelectTrigger className="w-[150px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All categories</SelectItem>
              {Object.entries(CATEGORY_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
          {(search || statusFilter !== "all" || categoryFilter !== "all") && (
            <Button variant="ghost" size="sm" className="rounded-[4px]" onClick={() => { setSearch(""); setStatusFilter("all"); setCategoryFilter("all"); }}>
              <X className="h-3.5 w-3.5" /> Clear
            </Button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Ref</th>
                <th className="px-3 py-2 font-medium">Title</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Vendor</th>
                <th className="px-3 py-2 font-medium">Submitted By</th>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium text-right">Amount</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => {
                const CIcon = CATEGORY_META[e.category].icon;
                return (
                  <tr key={e.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                    <td className="px-3 py-2.5">
                      <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">{e.ref}</Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium" style={{ color: OFFICE.text }}>{e.title}</span>
                        {e.receiptAttached ? <Paperclip className="h-3 w-3 text-muted-foreground" /> : null}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <CIcon className="h-3.5 w-3.5" style={{ color: CATEGORY_META[e.category].color }} />
                        <span className="text-xs">{CATEGORY_META[e.category].label}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{e.vendor}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <Avatar className="h-5 w-5">
                          <AvatarFallback className="rounded-full bg-[#0078D4] text-[8px] font-bold text-white">
                            {e.submittedBy.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs">{e.submittedBy}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{e.date}</td>
                    <td className="px-3 py-2.5 text-right font-semibold" style={{ color: OFFICE.text }}>
                      ${e.amount.toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: STATUS_META[e.status].bg, color: STATUS_META[e.status].text }}>
                        {STATUS_META[e.status].label}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="text-[#605E5C] hover:text-[#323130]"><MoreHorizontal className="h-4 w-4" /></button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-[4px]">
                          <DropdownMenuItem onClick={() => onEdit(e)}><Pencil className="mr-2 h-3.5 w-3.5" /> Edit</DropdownMenuItem>
                          {e.status === "pending" && (
                            <>
                              <DropdownMenuItem onClick={() => onApprove(e.id)} className="text-[#107C10]">
                                <CheckCircle2 className="mr-2 h-3.5 w-3.5" /> Approve
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onReject(e.id)} className="text-[#A4262C]">
                                <XCircle className="mr-2 h-3.5 w-3.5" /> Reject
                              </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuItem onClick={() => onDelete(e.id)} className="text-[#A4262C]">
                            <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
                    <Filter className="mx-auto mb-2 h-6 w-6" /> No expenses match your filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Approvals queue ─────────────────────────────────────────
function ApprovalsView({
  expenses,
  onApprove,
  onReject,
}: {
  expenses: Expense[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      <Card className="rounded-[4px] border-[#EDEBE9] bg-[#FFF4CE]/40">
        <CardContent className="flex items-center gap-3 p-3">
          <Clock className="h-5 w-5 text-[#806B00]" />
          <div>
            <div className="text-sm font-semibold" style={{ color: OFFICE.text }}>
              {expenses.length} expense{expenses.length === 1 ? "" : "s"} awaiting your approval
            </div>
            <div className="text-xs text-muted-foreground">
              Total value: ${expenses.reduce((s, e) => s + e.amount, 0).toLocaleString()}
            </div>
          </div>
        </CardContent>
      </Card>

      {expenses.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Queue is clear"
          description="No expenses are waiting for approval right now. You're all caught up."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {expenses.map((e) => {
            const CIcon = CATEGORY_META[e.category].icon;
            return (
              <Card key={e.id} className="rounded-[4px] border-[#EDEBE9]">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${CATEGORY_META[e.category].color}15` }}>
                      <CIcon className="h-5 w-5" style={{ color: CATEGORY_META[e.category].color }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold leading-snug" style={{ color: OFFICE.text }}>{e.title}</h3>
                        <span className="shrink-0 text-base font-bold" style={{ color: OFFICE.text }}>${e.amount.toLocaleString()}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">{e.ref}</Badge>
                        <span>{e.vendor}</span>
                        <span>·</span>
                        <span>{e.submittedBy}</span>
                        <span>·</span>
                        <span>{e.date}</span>
                      </div>
                      {e.notes ? <p className="mt-2 text-xs text-muted-foreground">{e.notes}</p> : null}
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {e.receiptAttached ? (
                            <Badge variant="secondary" className="rounded-[3px] bg-[#DFF6DD] text-[10px] text-[#107C10]">
                              <Paperclip className="mr-1 h-3 w-3" /> Receipt
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="rounded-[3px] bg-[#FDE7E9] text-[10px] text-[#A4262C]">
                              <AlertTriangle className="mr-1 h-3 w-3" /> No receipt
                            </Badge>
                          )}
                          <Button variant="ghost" size="sm" className="h-7 rounded-[4px] text-[11px] text-muted-foreground">
                            <Eye className="mr-1 h-3 w-3" /> Details
                          </Button>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" className="h-7 rounded-[4px] border-[#A4262C] text-[#A4262C] hover:bg-[#A4262C]/5" onClick={() => onReject(e.id)}>
                            <XCircle className="mr-1 h-3.5 w-3.5" /> Reject
                          </Button>
                          <Button size="sm" className="h-7 rounded-[4px] bg-[#107C10] hover:bg-[#107C10]/90" onClick={() => onApprove(e.id)}>
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Approve
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Recurring ───────────────────────────────────────────────
function RecurringView({ recurring, onToggle }: { recurring: RecurringExpense[]; onToggle: (id: string) => void }) {
  const monthlyTotal = recurring.filter((r) => r.active).reduce((s, r) => {
    const m = r.frequency === "monthly" ? r.amount : r.frequency === "quarterly" ? r.amount / 3 : r.frequency === "yearly" ? r.amount / 12 : r.amount * 4;
    return s + m;
  }, 0);

  return (
    <div className="space-y-3">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#5C2D91]">
              <Repeat className="h-5 w-5 text-white" />
            </span>
            <div>
              <div className="text-sm font-semibold" style={{ color: OFFICE.text }}>Monthly recurring projection</div>
              <div className="text-xs text-muted-foreground">{recurring.filter((r) => r.active).length} active subscriptions</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold" style={{ color: OFFICE.purple }}>${monthlyTotal.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">per month</div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {recurring.map((r) => {
          const CIcon = CATEGORY_META[r.category].icon;
          return (
            <Card key={r.id} className={cn("rounded-[4px] border-[#EDEBE9]", !r.active && "opacity-60")}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${CATEGORY_META[r.category].color}15` }}>
                    <CIcon className="h-4 w-4" style={{ color: CATEGORY_META[r.category].color }} />
                  </span>
                  <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: r.active ? "#DFF6DD" : "#EDEBE9", color: r.active ? "#107C10" : "#605E5C" }}>
                    {r.active ? "Active" : "Paused"}
                  </Badge>
                </div>
                <h3 className="mt-3 truncate text-sm font-semibold" style={{ color: OFFICE.text }}>{r.title}</h3>
                <div className="mt-1 text-xs text-muted-foreground">{CATEGORY_META[r.category].label} · {FREQUENCY_LABEL[r.frequency]}</div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-xl font-bold" style={{ color: OFFICE.text }}>${r.amount.toLocaleString()}</span>
                  <span className="text-[10px] text-muted-foreground">/{r.frequency === "monthly" ? "mo" : r.frequency === "yearly" ? "yr" : r.frequency === "quarterly" ? "qtr" : "wk"}</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-[#EDEBE9] pt-2 text-[11px]">
                  <span className="text-muted-foreground">Next: <span style={{ color: OFFICE.text }}>{r.nextDate}</span></span>
                  <button onClick={() => onToggle(r.id)} className="font-medium text-[#0078D4] hover:underline">
                    {r.active ? "Pause" : "Resume"}
                  </button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── Budgets ─────────────────────────────────────────────────
function BudgetsView({ budgets }: { budgets: Budget[] }) {
  const totalAllocated = budgets.reduce((s, b) => s + b.allocated, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const pct = totalAllocated > 0 ? Math.round((totalSpent / totalAllocated) * 100) : 0;

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="p-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Quarterly Budget Overview</div>
              <div className="mt-1 text-2xl font-bold" style={{ color: OFFICE.text }}>${totalSpent.toLocaleString()} <span className="text-base font-normal text-muted-foreground">/ ${totalAllocated.toLocaleString()}</span></div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold" style={{ color: pct > 90 ? OFFICE.danger : pct > 75 ? OFFICE.warning : OFFICE.success }}>{pct}%</div>
              <div className="text-xs text-muted-foreground">utilized</div>
            </div>
          </div>
          <Progress value={pct} className="mt-3 h-3 rounded-[2px]" style={{ background: "#EDEBE9" } as any} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {budgets.map((b) => {
          const CIcon = CATEGORY_META[b.category].icon;
          const pct = b.allocated > 0 ? Math.round((b.spent / b.allocated) * 100) : 0;
          const over = pct > 100;
          return (
            <Card key={b.id} className="rounded-[4px] border-[#EDEBE9]">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${CATEGORY_META[b.category].color}15` }}>
                      <CIcon className="h-4 w-4" style={{ color: CATEGORY_META[b.category].color }} />
                    </span>
                    <div>
                      <div className="text-sm font-semibold" style={{ color: OFFICE.text }}>{CATEGORY_META[b.category].label}</div>
                      <div className="text-[11px] text-muted-foreground">{b.period} · {b.owner}</div>
                    </div>
                  </div>
                  {over ? <AlertTriangle className="h-4 w-4 text-[#A4262C]" /> : null}
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-xl font-bold" style={{ color: OFFICE.text }}>${b.spent.toLocaleString()}</span>
                  <span className="text-xs text-muted-foreground">of ${b.allocated.toLocaleString()}</span>
                </div>
                <Progress value={Math.min(pct, 100)} className="mt-2 h-2 rounded-[2px]" style={{ background: "#EDEBE9" } as any} />
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span className={over ? "font-semibold text-[#A4262C]" : "text-muted-foreground"}>{pct}% used</span>
                  <span className="text-muted-foreground">{over ? `Over by $${(b.spent - b.allocated).toLocaleString()}` : `$${(b.allocated - b.spent).toLocaleString()} left`}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── Reports ─────────────────────────────────────────────────
function ReportsView({ reports }: { reports: ReportCard[] }) {
  const FORMAT_ICON: Record<ReportCard["format"], any> = { pdf: FileText, xlsx: FileSpreadsheet, csv: FileSpreadsheet };
  const FORMAT_COLOR: Record<ReportCard["format"], string> = { pdf: "#A4262C", xlsx: "#107C10", csv: "#107C10" };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {reports.map((r) => {
        const Icon = FORMAT_ICON[r.format];
        return (
          <Card key={r.id} className="group rounded-[4px] border-[#EDEBE9] transition-shadow hover:shadow-md">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${FORMAT_COLOR[r.format]}15` }}>
                  <Icon className="h-5 w-5" style={{ color: FORMAT_COLOR[r.format] }} />
                </span>
                <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] uppercase text-[#605E5C]">{r.format}</Badge>
              </div>
              <h3 className="mt-3 text-sm font-semibold leading-snug" style={{ color: OFFICE.text }}>{r.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{r.description}</p>
              <div className="mt-3 space-y-1 border-t border-[#EDEBE9] pt-2 text-[11px] text-muted-foreground">
                <div className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {r.period}</div>
                <div className="flex items-center gap-1"><Clock className="h-3 w-3" /> Generated {r.generatedAt}</div>
                <div className="flex items-center gap-1"><FileArchive className="h-3 w-3" /> {r.size}</div>
              </div>
              <div className="mt-3 flex items-center gap-1.5">
                <Button variant="outline" size="sm" className="flex-1 rounded-[4px]"><Eye className="mr-1 h-3.5 w-3.5" /> Preview</Button>
                <Button size="sm" className="flex-1 rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90"><Download className="mr-1 h-3.5 w-3.5" /> Download</Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// ─── Attachments ─────────────────────────────────────────────
function AttachmentsView({ attachments }: { attachments: Attachment[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {attachments.map((a) => {
        const Icon = ATTACHMENT_ICON[a.type];
        return (
          <Card key={a.id} className="group rounded-[4px] border-[#EDEBE9] transition-shadow hover:shadow-md">
            <CardContent className="p-3">
              <div className="flex items-start gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${ATTACHMENT_COLOR[a.type]}15` }}>
                  <Icon className="h-5 w-5" style={{ color: ATTACHMENT_COLOR[a.type] }} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium" style={{ color: OFFICE.text }}>{a.name}</div>
                  <div className="text-[11px] text-muted-foreground">{a.size} · {a.uploadedAt}</div>
                  {a.expenseRef ? (
                    <Badge variant="secondary" className="mt-1 rounded-[3px] bg-[#EDEBE9] text-[9px] text-[#605E5C]">{a.expenseRef}</Badge>
                  ) : null}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#EDEBE9] pt-2 text-[11px]">
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Avatar className="h-4 w-4">
                    <AvatarFallback className="rounded-full bg-[#0078D4] text-[8px] font-bold text-white">
                      {a.uploadedBy.split(" ").map((p) => p[0]).slice(0, 2).join("") || "SY"}
                    </AvatarFallback>
                  </Avatar>
                  {a.uploadedBy}
                </span>
                <div className="flex items-center gap-0.5">
                  <button className="rounded-[4px] p-1 text-muted-foreground hover:bg-accent hover:text-foreground"><Eye className="h-3.5 w-3.5" /></button>
                  <button className="rounded-[4px] p-1 text-muted-foreground hover:bg-accent hover:text-foreground"><Download className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// ─── Settings ────────────────────────────────────────────────
function SettingsView({ form, setForm, onSave }: { form: any; setForm: (f: any) => void; onSave: () => void }) {
  const [local, setLocal] = useState(form);
  useEffect(() => setLocal(form), [form]);
  const update = (k: string, v: any) => setLocal((p: any) => ({ ...p, [k]: v }));

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4"><CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}><Wallet className="h-4 w-4" style={{ color: OFFICE.primary }} />Expense Policies</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 p-4 pt-0 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Default currency</Label>
            <Select value={local.defaultCurrency} onValueChange={(v) => update("defaultCurrency", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="USD">USD — US Dollar</SelectItem>
                <SelectItem value="EUR">EUR — Euro</SelectItem>
                <SelectItem value="GBP">GBP — British Pound</SelectItem>
                <SelectItem value="AED">AED — UAE Dirham</SelectItem>
                <SelectItem value="SAR">SAR — Saudi Riyal</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Approval threshold ($)</Label>
            <Input type="number" value={local.approvalThreshold} onChange={(e) => update("approvalThreshold", Number(e.target.value))} className="rounded-[4px]" />
            <p className="mt-1 text-[10px] text-muted-foreground">Expenses above this amount require manager approval.</p>
          </div>
          <div>
            <Label className="text-xs">Fiscal year start</Label>
            <Select value={local.fiscalYearStart} onValueChange={(v) => update("fiscalYearStart", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {["January", "April", "July", "October"].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Cost-center format</Label>
            <Input value={local.costCenterFormat} onChange={(e) => update("costCenterFormat", e.target.value)} className="rounded-[4px] font-mono text-xs" />
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4"><CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}><RefreshCw className="h-4 w-4" style={{ color: OFFICE.primary }} />Automation & Notifications</CardTitle></CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <ToggleRow label="Receipt required" description="Block submissions without an attached receipt." checked={local.receiptRequired} onChange={(v) => update("receiptRequired", v)} />
          <ToggleRow label="Auto-approve travel" description="Auto-approve pre-booked travel under the approval threshold." checked={local.autoApproveTravel} onChange={(v) => update("autoApproveTravel", v)} />
          <ToggleRow label="Notify on submit" description="Email the approver when a new expense is submitted." checked={local.notifyOnSubmit} onChange={(v) => update("notifyOnSubmit", v)} />
        </CardContent>
      </Card>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4"><CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}><CreditCard className="h-4 w-4" style={{ color: OFFICE.primary }} />Banking & Policy</CardTitle></CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <div>
            <Label className="text-xs">Primary settlement account</Label>
            <Input value={local.primaryAccount} onChange={(e) => update("primaryAccount", e.target.value)} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Policy document URL</Label>
            <Input value={local.policyDocUrl} onChange={(e) => update("policyDocUrl", e.target.value)} className="rounded-[4px]" />
          </div>
        </CardContent>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-[#EDEBE9] bg-card/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Button variant="outline" className="rounded-[4px]" onClick={() => setLocal(form)}>Reset</Button>
        <Button className="rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90" onClick={() => { setForm(local); onSave(); }}>
          <Save className="mr-1.5 h-4 w-4" /> Save changes
        </Button>
      </div>
    </div>
  );
}

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-[4px] border border-[#EDEBE9] p-3">
      <div>
        <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{label}</div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-5 w-9 rounded-full transition-colors", checked ? "bg-[#107C10]" : "bg-[#EDEBE9]")}
      >
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform", checked ? "left-[18px]" : "left-0.5")} />
      </button>
    </div>
  );
}

// ─── Expense dialog ──────────────────────────────────────────
function ExpenseDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Expense | null;
  onSave: (data: Partial<Expense>) => void;
}) {
  const [form, setForm] = useState<Partial<Expense>>({});

  useEffect(() => {
    if (open) {
      setForm(editing || {
        title: "", amount: 0, currency: "USD", category: "other",
        date: new Date().toISOString().slice(0, 10),
        submittedBy: "You", status: "draft", vendor: "", notes: "", receiptAttached: false,
      });
    }
  }, [open, editing]);

  const handleSubmit = () => {
    if (!form.title?.trim()) { toast.error("Title is required"); return; }
    if (!form.amount || form.amount <= 0) { toast.error("Amount must be greater than 0"); return; }
    onSave(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Expense" : "New Expense"}</DialogTitle>
          <DialogDescription>{editing ? "Update expense details." : "Submit a new expense for approval."}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label className="text-xs">Title *</Label>
            <Input value={form.title || ""} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Client dinner — Acme" className="rounded-[4px]" autoFocus />
          </div>
          <div>
            <Label className="text-xs">Amount *</Label>
            <div className="flex gap-1">
              <Input type="number" value={form.amount || 0} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="rounded-[4px]" />
              <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
                <SelectTrigger className="w-[80px] rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {["USD", "EUR", "GBP", "AED", "SAR"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label className="text-xs">Category</Label>
            <Select value={form.category} onValueChange={(v: any) => setForm({ ...form, category: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {Object.entries(CATEGORY_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Date</Label>
            <Input type="date" value={form.date || ""} onChange={(e) => setForm({ ...form, date: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Vendor</Label>
            <Input value={form.vendor || ""} onChange={(e) => setForm({ ...form, vendor: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v: any) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {Object.entries(STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Submitted by</Label>
            <Input value={form.submittedBy || ""} onChange={(e) => setForm({ ...form, submittedBy: e.target.value })} className="rounded-[4px]" />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="rounded-[4px]" />
          </div>
          <div className="col-span-2 flex items-center gap-2 rounded-[4px] border border-[#EDEBE9] p-2.5">
            <button
              type="button"
              role="checkbox"
              aria-checked={!!form.receiptAttached}
              onClick={() => setForm({ ...form, receiptAttached: !form.receiptAttached })}
              className={cn("flex h-4 w-4 items-center justify-center rounded-[2px] border", form.receiptAttached ? "border-[#107C10] bg-[#107C10] text-white" : "border-[#605E5C]")}
            >
              {form.receiptAttached ? <CheckCircle2 className="h-3 w-3" /> : null}
            </button>
            <span className="text-xs">Receipt attached</span>
            <Button variant="outline" size="sm" className="ml-auto h-7 rounded-[4px]"><Paperclip className="mr-1 h-3 w-3" /> Upload</Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90" onClick={handleSubmit}>
            {editing ? "Save changes" : "Submit expense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
