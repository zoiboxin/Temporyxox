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
  AreaChart,
  Area,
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
import {
  Sheet,
  SheetContent,
} from "@/components/ui/sheet";
import { useAppStore, type ProcurementSubTab } from "@/stores/app-store";
import {
  ModuleHeader,
  ModuleSubTabs,
  StatCard,
  EmptyState,
  OFFICE,
} from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";
import {
  ShoppingCart,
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
  TrendingDown,
  TrendingUp,
  DollarSign,
  Package,
  Truck,
  FileText,
  Settings as SettingsIcon,
  Download,
  Filter,
  X,
  Save,
  Eye,
  Calendar,
  Building2,
  Phone,
  Mail,
  Globe,
  Star,
  PackageCheck,
  PackageOpen,
  ChevronRight,
  ArrowRight,
  Receipt,
  ClipboardList,
  Hash,
  RefreshCw,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────
type RequestStatus = "draft" | "pending" | "approved" | "rejected" | "converted";
type POStatus = "draft" | "sent" | "acknowledged" | "partial" | "received" | "closed" | "cancelled";
type GRStatus = "pending" | "inspecting" | "accepted" | "rejected" | "partial";
type SupplierStatus = "active" | "inactive" | "preferred" | "blocked";

interface PurchaseRequest {
  id: string;
  ref: string;
  title: string;
  requestedBy: string;
  department: string;
  date: string;
  status: RequestStatus;
  priority: "low" | "medium" | "high" | "critical";
  expectedTotal: number;
  items: number;
  notes: string;
  convertedToPO?: string;
}

interface Supplier {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  country: string;
  category: string;
  rating: number;
  status: SupplierStatus;
  totalSpent: number;
  openPOs: number;
  paymentTerms: string;
  leadTimeDays: number;
}

interface POLineItem {
  id: string;
  description: string;
  sku: string;
  qty: number;
  unit: string;
  unitPrice: number;
  total: number;
}

interface PurchaseOrder {
  id: string;
  ref: string;
  supplier: string;
  supplierId: string;
  date: string;
  expectedDelivery: string;
  status: POStatus;
  total: number;
  currency: string;
  lines: POLineItem[];
  createdBy: string;
  notes: string;
}

interface GoodsReceipt {
  id: string;
  ref: string;
  poRef: string;
  supplier: string;
  receivedDate: string;
  status: GRStatus;
  receivedBy: string;
  lines: { description: string; expected: number; received: number; accepted: number }[];
  notes: string;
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

// ─── Sub-tab definitions ─────────────────────────────────────
const SUB_TABS = [
  { id: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
  { id: "requests" as const, label: "Requests", icon: ClipboardList },
  { id: "suppliers" as const, label: "Suppliers", icon: Truck },
  { id: "purchase-orders" as const, label: "Purchase Orders", icon: FileText },
  { id: "goods-receipts" as const, label: "Goods Receipts", icon: PackageCheck },
  { id: "reports" as const, label: "Reports", icon: BarChart3Icon },
  { id: "settings" as const, label: "Settings", icon: SettingsIcon },
];

import { BarChart3 as BarChart3Icon } from "lucide-react";

// ─── Metadata maps ───────────────────────────────────────────
const REQUEST_STATUS_META: Record<RequestStatus, { label: string; bg: string; text: string }> = {
  draft: { label: "Draft", bg: "#EDEBE9", text: "#605E5C" },
  pending: { label: "Pending", bg: "#FFF4CE", text: "#806B00" },
  approved: { label: "Approved", bg: "#DFF6DD", text: "#107C10" },
  rejected: { label: "Rejected", bg: "#FDE7E9", text: "#A4262C" },
  converted: { label: "Converted", bg: "#DEECF9", text: "#0078D4" },
};

const PO_STATUS_META: Record<POStatus, { label: string; bg: string; text: string }> = {
  draft: { label: "Draft", bg: "#EDEBE9", text: "#605E5C" },
  sent: { label: "Sent", bg: "#DEECF9", text: "#0078D4" },
  acknowledged: { label: "Acknowledged", bg: "#DEECF9", text: "#0078D4" },
  partial: { label: "Partial Receipt", bg: "#FFF4CE", text: "#806B00" },
  received: { label: "Received", bg: "#DFF6DD", text: "#107C10" },
  closed: { label: "Closed", bg: "#EDEBE9", text: "#605E5C" },
  cancelled: { label: "Cancelled", bg: "#FDE7E9", text: "#A4262C" },
};

const GR_STATUS_META: Record<GRStatus, { label: string; bg: string; text: string }> = {
  pending: { label: "Pending", bg: "#FFF4CE", text: "#806B00" },
  inspecting: { label: "Inspecting", bg: "#DEECF9", text: "#0078D4" },
  accepted: { label: "Accepted", bg: "#DFF6DD", text: "#107C10" },
  rejected: { label: "Rejected", bg: "#FDE7E9", text: "#A4262C" },
  partial: { label: "Partial", bg: "#FFF4CE", text: "#806B00" },
};

const SUPPLIER_STATUS_META: Record<SupplierStatus, { label: string; bg: string; text: string }> = {
  active: { label: "Active", bg: "#DFF6DD", text: "#107C10" },
  inactive: { label: "Inactive", bg: "#EDEBE9", text: "#605E5C" },
  preferred: { label: "Preferred", bg: "#DEECF9", text: "#0078D4" },
  blocked: { label: "Blocked", bg: "#FDE7E9", text: "#A4262C" },
};

const PRIORITY_META: Record<PurchaseRequest["priority"], { label: string; bg: string; text: string }> = {
  low: { label: "Low", bg: "#EDEBE9", text: "#605E5C" },
  medium: { label: "Medium", bg: "#DEECF9", text: "#0078D4" },
  high: { label: "High", bg: "#FFF4CE", text: "#806B00" },
  critical: { label: "Critical", bg: "#FDE7E9", text: "#A4262C" },
};

// ─── Mock data ────────────────────────────────────────────────
const MOCK_REQUESTS: PurchaseRequest[] = [
  { id: "pr1", ref: "PR-2025-001", title: "5× MacBook Pro 16\" for new hires", requestedBy: "Kavya Nair", department: "HR", date: "2025-08-12", status: "pending", priority: "high", expectedTotal: 13995, items: 5, notes: "For Q3 onboarders — Sep 1 start dates" },
  { id: "pr2", ref: "PR-2025-002", title: "Annual Figma seats renewal (5 users)", requestedBy: "Chen Wei", department: "Design", date: "2025-08-10", status: "converted", priority: "medium", expectedTotal: 1800, items: 1, notes: "Renewal — converted to PO-2025-0089", convertedToPO: "PO-2025-0089" },
  { id: "pr3", ref: "PR-2025-003", title: "Office furniture — 12 standing desks", requestedBy: "Kavya Nair", department: "Operations", date: "2025-08-08", status: "approved", priority: "medium", expectedTotal: 7800, items: 12, notes: "HQ Floor 2 expansion" },
  { id: "pr4", ref: "PR-2025-004", title: "Marketing booth — Web Summit Lisbon", requestedBy: "Jamal Edwards", department: "Marketing", date: "2025-08-05", status: "pending", priority: "critical", expectedTotal: 12400, items: 8, notes: "Booth, banners, swag, flights" },
  { id: "pr5", ref: "PR-2025-005", title: "Server rack expansion (2× 42U)", requestedBy: "Elena Petrova", department: "Engineering", date: "2025-08-03", status: "approved", priority: "high", expectedTotal: 9600, items: 2, notes: "Datacenter capacity" },
  { id: "pr6", ref: "PR-2025-006", title: "Team offsite catering (60 people)", requestedBy: "Aisha Khan", department: "Product", date: "2025-08-01", status: "rejected", priority: "low", expectedTotal: 2400, items: 1, notes: "Rejected — over budget, request 50% reduction" },
  { id: "pr7", ref: "PR-2025-007", title: "Replacement tires — Toyota Hilux", requestedBy: "Diego Santos", department: "Logistics", date: "2025-07-28", status: "converted", priority: "medium", expectedTotal: 880, items: 4, notes: "Mileage hit 80k — converted to PO-2025-0084", convertedToPO: "PO-2025-0084" },
  { id: "pr8", ref: "PR-2025-008", title: "Q3 stationery restock", requestedBy: "Kavya Nair", department: "Operations", date: "2025-07-22", status: "draft", priority: "low", expectedTotal: 420, items: 18, notes: "Standard quarterly order" },
];

const MOCK_SUPPLIERS: Supplier[] = [
  { id: "s1", name: "Apple Distributor ME", contactName: "Omar Al-Farsi", email: "b2b@apple-dist-me.com", phone: "+971 4 555 0101", country: "United Arab Emirates", category: "Electronics", rating: 4.8, status: "preferred", totalSpent: 184200, openPOs: 2, paymentTerms: "Net 30", leadTimeDays: 7 },
  { id: "s2", name: "IKEA Business", contactName: "Lina Hofstedt", email: "business@ikea.ae", phone: "+971 4 555 0202", country: "United Arab Emirates", category: "Furniture", rating: 4.5, status: "active", totalSpent: 42100, openPOs: 1, paymentTerms: "Net 15", leadTimeDays: 5 },
  { id: "s3", name: "Staples Business", contactName: "Mark Johnston", email: "biz@staples-me.com", phone: "+971 4 555 0303", country: "United Arab Emirates", category: "Office Supplies", rating: 4.2, status: "active", totalSpent: 11800, openPOs: 0, paymentTerms: "Net 30", leadTimeDays: 3 },
  { id: "s4", name: "DeWalt Middle East", contactName: "Reza Karimi", email: "dewalt.me@tools.com", phone: "+971 4 555 0404", country: "United Arab Emirates", category: "Tools", rating: 4.6, status: "active", totalSpent: 18200, openPOs: 1, paymentTerms: "Net 45", leadTimeDays: 10 },
  { id: "s5", name: "APC by Schneider", contactName: "Sofia Marchetti", email: "apc-me@schneider.com", phone: "+971 4 555 0505", country: "France", category: "Electronics", rating: 4.7, status: "preferred", totalSpent: 28800, openPOs: 0, paymentTerms: "Net 30", leadTimeDays: 14 },
  { id: "s6", name: "BoxFactory ME", contactName: "Hassan Bilal", email: "sales@boxfactory.ae", phone: "+971 6 555 0606", country: "United Arab Emirates", category: "Packaging", rating: 4.0, status: "active", totalSpent: 3120, openPOs: 1, paymentTerms: "COD", leadTimeDays: 4 },
  { id: "s7", name: "MetalWorks LLC", contactName: "Viktor Petrov", email: "v.petrov@metalworks.ae", phone: "+971 4 555 0707", country: "United Arab Emirates", category: "Raw Materials", rating: 4.3, status: "active", totalSpent: 28800, openPOs: 0, paymentTerms: "Net 30", leadTimeDays: 7 },
  { id: "s8", name: "Cheap Imports Co.", contactName: "Unknown", email: "info@cheapimports.cn", phone: "+86 555 0808", country: "China", category: "Various", rating: 2.1, status: "blocked", totalSpent: 4200, openPOs: 0, paymentTerms: "Prepaid", leadTimeDays: 35 },
];

const MOCK_POS: PurchaseOrder[] = [
  {
    id: "po1", ref: "PO-2025-0089", supplier: "Apple Distributor ME", supplierId: "s1", date: "2025-08-10", expectedDelivery: "2025-08-17", status: "acknowledged", total: 13995, currency: "USD", createdBy: "Bilal Rahman", notes: "5 units — confirmed by Omar",
    lines: [
      { id: "l1", description: "MacBook Pro 16\" M3 / 1TB", sku: "MBP16-M3-1TB", qty: 5, unit: "ea", unitPrice: 2799, total: 13995 },
    ],
  },
  {
    id: "po2", ref: "PO-2025-0084", supplier: "APC by Schneider", supplierId: "s5", date: "2025-08-04", expectedDelivery: "2025-08-18", status: "partial", total: 9600, currency: "USD", createdBy: "Elena Petrova", notes: "1 of 2 received",
    lines: [
      { id: "l1", description: "Server Rack 42U", sku: "APC-SR-42U", qty: 2, unit: "ea", unitPrice: 4500, total: 9000 },
      { id: "l2", description: "Cable management kit", sku: "APC-CMK-01", qty: 4, unit: "ea", unitPrice: 150, total: 600 },
    ],
  },
  {
    id: "po3", ref: "PO-2025-0082", supplier: "IKEA Business", supplierId: "s2", date: "2025-08-01", expectedDelivery: "2025-08-06", status: "received", total: 7800, currency: "USD", createdBy: "Kavya Nair", notes: "All items received in good condition",
    lines: [
      { id: "l1", description: "Standing Desk Electric", sku: "IKEA-SDE-01", qty: 12, unit: "ea", unitPrice: 650, total: 7800 },
    ],
  },
  {
    id: "po4", ref: "PO-2025-0078", supplier: "BoxFactory ME", supplierId: "s6", date: "2025-08-05", expectedDelivery: "2025-08-09", status: "received", total: 1100, currency: "USD", createdBy: "Bilal Rahman", notes: "",
    lines: [
      { id: "l1", description: "Cardboard Box (Medium)", sku: "BF-CB-M", qty: 500, unit: "ea", unitPrice: 2.2, total: 1100 },
    ],
  },
  {
    id: "po5", ref: "PO-2025-0075", supplier: "DeWalt Middle East", supplierId: "s4", date: "2025-07-22", expectedDelivery: "2025-08-01", status: "closed", total: 1450, currency: "USD", createdBy: "Diego Santos", notes: "Closed after final inspection",
    lines: [
      { id: "l1", description: "Cordless Drill 18V", sku: "DW-CD-18V", qty: 10, unit: "ea", unitPrice: 145, total: 1450 },
    ],
  },
  {
    id: "po6", ref: "PO-2025-0090", supplier: "Staples Business", supplierId: "s3", date: "2025-08-13", expectedDelivery: "2025-08-16", status: "draft", total: 420, currency: "USD", createdBy: "Kavya Nair", notes: "Pending approval before sending",
    lines: [
      { id: "l1", description: "A4 Paper Ream (500)", sku: "ST-A4-500", qty: 60, unit: "ea", unitPrice: 5, total: 300 },
      { id: "l2", description: "Ballpoint pens (50pk)", sku: "ST-BP-50", qty: 8, unit: "pk", unitPrice: 15, total: 120 },
    ],
  },
];

const MOCK_GRS: GoodsReceipt[] = [
  {
    id: "gr1", ref: "GR-2025-0042", poRef: "PO-2025-0082", supplier: "IKEA Business", receivedDate: "2025-08-06", status: "accepted", receivedBy: "Bilal Rahman", notes: "All 12 units inspected — no damage",
    lines: [{ description: "Standing Desk Electric", expected: 12, received: 12, accepted: 12 }],
  },
  {
    id: "gr2", ref: "GR-2025-0041", poRef: "PO-2025-0078", supplier: "BoxFactory ME", receivedDate: "2025-08-09", status: "accepted", receivedBy: "Bilal Rahman", notes: "",
    lines: [{ description: "Cardboard Box (Medium)", expected: 500, received: 500, accepted: 500 }],
  },
  {
    id: "gr3", ref: "GR-2025-0040", poRef: "PO-2025-0084", supplier: "APC by Schneider", receivedDate: "2025-08-15", status: "partial", receivedBy: "Elena Petrova", notes: "1 of 2 racks received, 2nd expected Aug 22",
    lines: [{ description: "Server Rack 42U", expected: 2, received: 1, accepted: 1 }],
  },
  {
    id: "gr4", ref: "GR-2025-0039", poRef: "PO-2025-0075", supplier: "DeWalt Middle East", receivedDate: "2025-08-01", status: "accepted", receivedBy: "Diego Santos", notes: "",
    lines: [{ description: "Cordless Drill 18V", expected: 10, received: 10, accepted: 10 }],
  },
  {
    id: "gr5", ref: "GR-2025-0038", poRef: "PO-2025-0071", supplier: "MetalWorks LLC", receivedDate: "2025-07-28", status: "rejected", receivedBy: "Diego Santos", notes: "Sheets arrived warped — returned to supplier",
    lines: [{ description: "Aluminium Sheet 2mm", expected: 50, received: 50, accepted: 0 }],
  },
];

const MOCK_REPORTS: ReportCard[] = [
  { id: "rep1", title: "Procurement Spend Analysis", description: "Spend by supplier, category and department.", period: "YTD 2025", format: "xlsx", generatedAt: "2025-08-14 09:42", size: "612 KB" },
  { id: "rep2", title: "Supplier Performance Scorecard", description: "Lead time, quality and fill rate per supplier.", period: "Last 90 days", format: "pdf", generatedAt: "2025-08-13 16:08", size: "380 KB" },
  { id: "rep3", title: "PO Cycle Time", description: "Time from PR to PO to goods receipt.", period: "Last 30 days", format: "xlsx", generatedAt: "2025-08-12 11:24", size: "284 KB" },
  { id: "rep4", title: "Pending Approvals Summary", description: "Open PRs awaiting approval by approver.", period: "Live snapshot", format: "pdf", generatedAt: "2025-08-12 08:00", size: "180 KB" },
  { id: "rep5", title: "Rejected Receipts Log", description: "Goods receipts rejected on inspection.", period: "Last 60 days", format: "csv", generatedAt: "2025-08-10 14:55", size: "98 KB" },
  { id: "rep6", title: "Supplier Diversity Report", description: "Spend breakdown by supplier region.", period: "YTD 2025", format: "xlsx", generatedAt: "2025-08-05 13:30", size: "412 KB" },
];

const SPEND_TREND = [
  { month: "Mar", spend: 8200, orders: 4 },
  { month: "Apr", spend: 12400, orders: 6 },
  { month: "May", spend: 6800, orders: 3 },
  { month: "Jun", spend: 18200, orders: 8 },
  { month: "Jul", spend: 14600, orders: 7 },
  { month: "Aug", spend: 21900, orders: 9 },
];

// ─── Main component ──────────────────────────────────────────
export function ProcurementModule() {
  const { procurementSubTab, setProcurementSubTab } = useAppStore();
  const [requests, setRequests] = useState<PurchaseRequest[]>(MOCK_REQUESTS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "all">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PurchaseRequest | null>(null);
  const [detailPO, setDetailPO] = useState<PurchaseOrder | null>(null);
  const [settingsForm, setSettingsForm] = useState({
    defaultCurrency: "USD",
    approvalThreshold: 5000,
    preferredSupplierOnly: false,
    autoAcknowledge: false,
    requireThreeQuotes: true,
    defaultPaymentTerms: "Net 30",
    defaultWarehouse: "WH-DXB-01",
    minLeadTimeDays: 7,
  });

  // Listen for toolbar primary action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "procurement") {
        setEditing(null);
        setDialogOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (search) {
        const q = search.toLowerCase();
        if (!r.title.toLowerCase().includes(q) && !r.ref.toLowerCase().includes(q) && !r.requestedBy.toLowerCase().includes(q)) return false;
      }
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [requests, search, statusFilter]);

  const stats = useMemo(() => {
    const pending = requests.filter((r) => r.status === "pending");
    const pendingTotal = pending.reduce((s, r) => s + r.expectedTotal, 0);
    const approved = requests.filter((r) => r.status === "approved" || r.status === "converted");
    const openPOs = MOCK_POS.filter((p) => ["sent", "acknowledged", "partial"].includes(p.status));
    const openPOTotal = openPOs.reduce((s, p) => s + p.total, 0);
    const pendingGRs = MOCK_GRS.filter((g) => g.status === "pending" || g.status === "inspecting");
    const totalSuppliers = MOCK_SUPPLIERS.filter((s) => s.status !== "blocked").length;
    return {
      pendingCount: pending.length, pendingTotal,
      approvedCount: approved.length,
      openPOs: openPOs.length, openPOTotal,
      pendingGRs: pendingGRs.length,
      totalSuppliers,
      ytdSpend: MOCK_SUPPLIERS.reduce((s, x) => s + x.totalSpent, 0),
    };
  }, [requests]);

  const handleSave = (data: Partial<PurchaseRequest>) => {
    if (editing) {
      setRequests((prev) => prev.map((r) => (r.id === editing.id ? ({ ...r, ...data } as PurchaseRequest) : r)));
      toast.success("Request updated");
    } else {
      const newReq: PurchaseRequest = {
        id: `pr${Date.now()}`,
        ref: `PR-2025-${String(requests.length + 1).padStart(3, "0")}`,
        title: data.title || "Untitled request",
        requestedBy: data.requestedBy || "You",
        department: data.department || "Operations",
        date: data.date || new Date().toISOString().slice(0, 10),
        status: (data.status as RequestStatus) || "draft",
        priority: (data.priority as PurchaseRequest["priority"]) || "medium",
        expectedTotal: data.expectedTotal || 0,
        items: data.items || 1,
        notes: data.notes || "",
      };
      setRequests((prev) => [newReq, ...prev]);
      toast.success("Purchase request created");
    }
    setDialogOpen(false);
    setEditing(null);
  };

  const handleApprove = (id: string) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: "approved" as const } : r)));
    toast.success("Request approved");
  };

  const handleReject = (id: string) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: "rejected" as const } : r)));
    toast.success("Request rejected");
  };

  const handleDelete = (id: string) => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
    toast.success("Request deleted");
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={ShoppingCart}
        accent={OFFICE.teal}
        title="Procurement"
        description="Purchase requests, suppliers, POs and goods receipts."
        actions={
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="rounded-[4px] bg-[#008575] hover:bg-[#008575]/90">
            <Plus className="h-4 w-4" /> New Request
          </Button>
        }
      />

      <ModuleSubTabs
        tabs={SUB_TABS}
        value={procurementSubTab}
        onChange={(t: ProcurementSubTab) => setProcurementSubTab(t)}
        layoutId="procurement-tab-active"
      />

      <motion.div
        key={procurementSubTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {procurementSubTab === "dashboard" && <ProcurementDashboard stats={stats} />}
        {procurementSubTab === "requests" && (
          <RequestsView
            requests={filteredRequests}
            search={search} setSearch={setSearch}
            statusFilter={statusFilter} setStatusFilter={setStatusFilter}
            onApprove={handleApprove} onReject={handleReject}
            onEdit={(r) => { setEditing(r); setDialogOpen(true); }}
            onDelete={handleDelete}
          />
        )}
        {procurementSubTab === "suppliers" && <SuppliersView suppliers={MOCK_SUPPLIERS} />}
        {procurementSubTab === "purchase-orders" && <PurchaseOrdersView orders={MOCK_POS} onOpen={setDetailPO} />}
        {procurementSubTab === "goods-receipts" && <GoodsReceiptsView receipts={MOCK_GRS} />}
        {procurementSubTab === "reports" && <ReportsView reports={MOCK_REPORTS} />}
        {procurementSubTab === "settings" && (
          <SettingsView form={settingsForm} setForm={setSettingsForm} onSave={() => toast.success("Settings saved")} />
        )}
      </motion.div>

      <RequestDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} onSave={handleSave} />

      <Sheet open={!!detailPO} onOpenChange={(o) => !o && setDetailPO(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[640px]">
          {detailPO ? <PODetailPanel po={detailPO} onClose={() => setDetailPO(null)} /> : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ─── Dashboard ───────────────────────────────────────────────
function ProcurementDashboard({ stats }: { stats: any }) {
  const fmtMoney = (v: number) => v >= 1000 ? `$${(v / 1000).toFixed(1)}K` : `$${v.toFixed(0)}`;
  const kpis = [
    { label: "Pending Requests", value: stats.pendingCount, hint: fmtMoney(stats.pendingTotal), icon: Clock, accent: OFFICE.warning },
    { label: "Approved (30d)", value: stats.approvedCount, hint: "ready to convert", icon: CheckCircle2, accent: OFFICE.success },
    { label: "Open POs", value: stats.openPOs, hint: fmtMoney(stats.openPOTotal), icon: FileText, accent: OFFICE.primary },
    { label: "Pending Receipts", value: stats.pendingGRs, hint: "awaiting inspection", icon: PackageOpen, accent: OFFICE.orange },
    { label: "Active Suppliers", value: stats.totalSuppliers, hint: "approved vendors", icon: Truck, accent: OFFICE.purple },
    { label: "YTD Spend", value: fmtMoney(stats.ytdSpend), hint: "all categories", icon: DollarSign, accent: OFFICE.teal },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => <StatCard key={k.label} icon={k.icon} label={k.label} value={k.value} hint={k.hint} accent={k.accent} />)}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="rounded-[4px] border-[#EDEBE9] lg:col-span-2">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <TrendingUp className="h-4 w-4" style={{ color: OFFICE.teal }} />
              Procurement Spend & Order Volume
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={SPEND_TREND} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="psG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#008575" stopOpacity={0.3} /><stop offset="95%" stopColor="#008575" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} />
                <RTooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area yAxisId="left" type="monotone" dataKey="spend" name="Spend ($)" stroke="#008575" fill="url(#psG)" strokeWidth={2} />
                <Bar yAxisId="right" dataKey="orders" name="POs" fill="#0078D4" radius={[4, 4, 0, 0]} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <Truck className="h-4 w-4" style={{ color: OFFICE.purple }} />
              Top Suppliers (YTD)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={topSuppliers()} layout="vertical" margin={{ top: 0, right: 10, left: 80, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} width={80} />
                <RTooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} formatter={(v: any) => fmtMoney(v)} />
                <Bar dataKey="total" name="Total Spend" fill="#5C2D91" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function topSuppliers() {
  return MOCK_SUPPLIERS
    .map((s) => ({ name: s.name.length > 18 ? s.name.slice(0, 18) + "…" : s.name, total: s.totalSpent }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);
}

// ─── Requests ────────────────────────────────────────────────
function RequestsView({
  requests, search, setSearch,
  statusFilter, setStatusFilter,
  onApprove, onReject, onEdit, onDelete,
}: {
  requests: PurchaseRequest[];
  search: string; setSearch: (s: string) => void;
  statusFilter: RequestStatus | "all"; setStatusFilter: (s: RequestStatus | "all") => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onEdit: (r: PurchaseRequest) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search by ref, title or requester…" value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-[4px] border-[#EDEBE9] pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
            <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(REQUEST_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
          {(search || statusFilter !== "all") && (
            <Button variant="ghost" size="sm" className="rounded-[4px]" onClick={() => { setSearch(""); setStatusFilter("all"); }}>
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
                <th className="px-3 py-2 font-medium">Requester</th>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium">Priority</th>
                <th className="px-3 py-2 font-medium text-right">Est. Total</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                  <td className="px-3 py-2.5"><Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] font-mono text-[#605E5C]">{r.ref}</Badge></td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium" style={{ color: OFFICE.text }}>{r.title}</div>
                    <div className="text-[10px] text-muted-foreground">{r.items} item{r.items === 1 ? "" : "s"} · {r.department}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <Avatar className="h-5 w-5">
                        <AvatarFallback className="rounded-full bg-[#0078D4] text-[8px] font-bold text-white">
                          {r.requestedBy.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs">{r.requestedBy}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{r.date}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: PRIORITY_META[r.priority].bg, color: PRIORITY_META[r.priority].text }}>
                      {PRIORITY_META[r.priority].label}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold" style={{ color: OFFICE.text }}>${r.expectedTotal.toLocaleString()}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: REQUEST_STATUS_META[r.status].bg, color: REQUEST_STATUS_META[r.status].text }}>
                      {REQUEST_STATUS_META[r.status].label}
                    </Badge>
                    {r.convertedToPO ? (
                      <div className="text-[9px] text-muted-foreground">→ {r.convertedToPO}</div>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="text-[#605E5C] hover:text-[#323130]"><MoreHorizontal className="h-4 w-4" /></button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-[4px]">
                        <DropdownMenuItem onClick={() => onEdit(r)}><Pencil className="mr-2 h-3.5 w-3.5" /> Edit</DropdownMenuItem>
                        {r.status === "pending" && (
                          <>
                            <DropdownMenuItem onClick={() => onApprove(r.id)} className="text-[#107C10]"><CheckCircle2 className="mr-2 h-3.5 w-3.5" /> Approve</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onReject(r.id)} className="text-[#A4262C]"><XCircle className="mr-2 h-3.5 w-3.5" /> Reject</DropdownMenuItem>
                          </>
                        )}
                        {r.status === "approved" && (
                          <DropdownMenuItem onClick={() => toast.info(`Converting ${r.ref} → PO`)}><ArrowRight className="mr-2 h-3.5 w-3.5" /> Convert to PO</DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => onDelete(r.id)} className="text-[#A4262C]"><Trash2 className="mr-2 h-3.5 w-3.5" /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
              {requests.length === 0 ? (
                <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground"><Filter className="mx-auto mb-2 h-6 w-6" /> No requests match your filters.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Suppliers ───────────────────────────────────────────────
function SuppliersView({ suppliers }: { suppliers: Supplier[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<SupplierStatus | "all">("all");
  const filtered = suppliers.filter((s) => {
    if (search) {
      const q = search.toLowerCase();
      if (!s.name.toLowerCase().includes(q) && !s.contactName.toLowerCase().includes(q) && !s.category.toLowerCase().includes(q)) return false;
    }
    if (statusFilter !== "all" && s.status !== statusFilter) return false;
    return true;
  });

  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search suppliers…" value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-[4px] border-[#EDEBE9] pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
            <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(SUPPLIER_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Supplier</th>
                <th className="px-3 py-2 font-medium">Contact</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Country</th>
                <th className="px-3 py-2 font-medium text-center">Rating</th>
                <th className="px-3 py-2 font-medium text-right">YTD Spend</th>
                <th className="px-3 py-2 font-medium text-center">Open POs</th>
                <th className="px-3 py-2 font-medium">Terms</th>
                <th className="px-3 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#5C2D91]">
                        <Building2 className="h-4 w-4 text-white" />
                      </span>
                      <div>
                        <div className="font-medium" style={{ color: OFFICE.text }}>{s.name}</div>
                        <div className="text-[10px] text-muted-foreground">Lead time: {s.leadTimeDays}d</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-xs font-medium" style={{ color: OFFICE.text }}>{s.contactName}</div>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground"><Mail className="h-2.5 w-2.5" /> {s.email}</div>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground"><Phone className="h-2.5 w-2.5" /> {s.phone}</div>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{s.category}</td>
                  <td className="px-3 py-2.5 text-xs">
                    <div className="flex items-center gap-1 text-muted-foreground"><Globe className="h-3 w-3" /> {s.country}</div>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <div className="flex items-center justify-center gap-0.5">
                      <Star className="h-3 w-3 fill-[#FFB900] text-[#FFB900]" />
                      <span className="text-xs font-semibold" style={{ color: OFFICE.text }}>{s.rating.toFixed(1)}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold" style={{ color: OFFICE.text }}>${s.totalSpent.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-center">
                    <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">{s.openPOs}</Badge>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{s.paymentTerms}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: SUPPLIER_STATUS_META[s.status].bg, color: SUPPLIER_STATUS_META[s.status].text }}>
                      {SUPPLIER_STATUS_META[s.status].label}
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

// ─── Purchase Orders ─────────────────────────────────────────
function PurchaseOrdersView({ orders, onOpen }: { orders: PurchaseOrder[]; onOpen: (po: PurchaseOrder) => void }) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">PO Ref</th>
                <th className="px-3 py-2 font-medium">Supplier</th>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium">Expected</th>
                <th className="px-3 py-2 font-medium text-right">Lines</th>
                <th className="px-3 py-2 font-medium text-right">Total</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((p) => (
                <tr key={p.id} className="cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]" onClick={() => onOpen(p)}>
                  <td className="px-3 py-2.5"><Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] font-mono text-[#605E5C]">{p.ref}</Badge></td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#5C2D91]">
                        <Building2 className="h-3.5 w-3.5 text-white" />
                      </span>
                      <div>
                        <div className="font-medium" style={{ color: OFFICE.text }}>{p.supplier}</div>
                        <div className="text-[10px] text-muted-foreground">Created by {p.createdBy}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{p.date}</td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{p.expectedDelivery}</td>
                  <td className="px-3 py-2.5 text-right text-xs">{p.lines.length}</td>
                  <td className="px-3 py-2.5 text-right font-semibold" style={{ color: OFFICE.text }}>${p.total.toLocaleString()} {p.currency}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: PO_STATUS_META[p.status].bg, color: PO_STATUS_META[p.status].text }}>
                      {PO_STATUS_META[p.status].label}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button className="rounded-[4px] p-1 text-muted-foreground hover:bg-accent hover:text-foreground"><Eye className="h-4 w-4" /></button>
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

// ─── PO Detail panel ─────────────────────────────────────────
function PODetailPanel({ po, onClose }: { po: PurchaseOrder; onClose: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#EDEBE9] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-[#008575]">
            <FileText className="h-4 w-4 text-white" />
          </span>
          <div>
            <h3 className="text-sm font-bold" style={{ color: OFFICE.text }}>{po.ref}</h3>
            <div className="text-[11px] text-muted-foreground">Purchase Order · {po.supplier}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: PO_STATUS_META[po.status].bg, color: PO_STATUS_META[po.status].text }}>
            {PO_STATUS_META[po.status].label}
          </Badge>
          <Button variant="ghost" size="sm" className="h-7 w-7 rounded-[4px] p-0" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><div className="text-[10px] uppercase text-muted-foreground">Order date</div><div className="font-medium" style={{ color: OFFICE.text }}>{po.date}</div></div>
          <div><div className="text-[10px] uppercase text-muted-foreground">Expected delivery</div><div className="font-medium" style={{ color: OFFICE.text }}>{po.expectedDelivery}</div></div>
          <div><div className="text-[10px] uppercase text-muted-foreground">Created by</div><div className="font-medium" style={{ color: OFFICE.text }}>{po.createdBy}</div></div>
          <div><div className="text-[10px] uppercase text-muted-foreground">Currency</div><div className="font-medium" style={{ color: OFFICE.text }}>{po.currency}</div></div>
        </div>

        {po.notes ? (
          <div className="rounded-[4px] border border-[#EDEBE9] p-3">
            <div className="text-[10px] uppercase text-muted-foreground">Notes</div>
            <p className="mt-1 text-sm" style={{ color: OFFICE.text }}>{po.notes}</p>
          </div>
        ) : null}

        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
            <Hash className="h-3 w-3" /> Line items
          </div>
          <div className="overflow-hidden rounded-[4px] border border-[#EDEBE9]">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#FAF9F8] text-left text-[10px] uppercase text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Description</th>
                  <th className="px-3 py-2 font-medium">SKU</th>
                  <th className="px-3 py-2 text-right font-medium">Qty</th>
                  <th className="px-3 py-2 text-right font-medium">Unit Price</th>
                  <th className="px-3 py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {po.lines.map((l) => (
                  <tr key={l.id} className="border-t border-[#EDEBE9]">
                    <td className="px-3 py-2 font-medium" style={{ color: OFFICE.text }}>{l.description}</td>
                    <td className="px-3 py-2 font-mono text-[10px] text-muted-foreground">{l.sku}</td>
                    <td className="px-3 py-2 text-right text-xs">{l.qty} {l.unit}</td>
                    <td className="px-3 py-2 text-right text-xs">${l.unitPrice.toLocaleString()}</td>
                    <td className="px-3 py-2 text-right font-semibold" style={{ color: OFFICE.text }}>${l.total.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#EDEBE9] bg-[#FAF9F8]">
                  <td colSpan={4} className="px-3 py-2 text-right text-xs font-medium text-muted-foreground">Total</td>
                  <td className="px-3 py-2 text-right text-base font-bold" style={{ color: OFFICE.text }}>${po.total.toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" className="flex-1 rounded-[4px]"><Download className="mr-1.5 h-3.5 w-3.5" /> Download PDF</Button>
          <Button className="flex-1 rounded-[4px] bg-[#008575] hover:bg-[#008575]/90"><Receipt className="mr-1.5 h-3.5 w-3.5" /> Create Goods Receipt</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Goods Receipts ──────────────────────────────────────────
function GoodsReceiptsView({ receipts }: { receipts: GoodsReceipt[] }) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">GR Ref</th>
                <th className="px-3 py-2 font-medium">PO Ref</th>
                <th className="px-3 py-2 font-medium">Supplier</th>
                <th className="px-3 py-2 font-medium">Received</th>
                <th className="px-3 py-2 font-medium">By</th>
                <th className="px-3 py-2 font-medium text-center">Lines</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {receipts.map((g) => {
                const totalExpected = g.lines.reduce((s, l) => s + l.expected, 0);
                const totalAccepted = g.lines.reduce((s, l) => s + l.accepted, 0);
                return (
                  <tr key={g.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                    <td className="px-3 py-2.5"><Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] font-mono text-[#605E5C]">{g.ref}</Badge></td>
                    <td className="px-3 py-2.5"><Badge variant="secondary" className="rounded-[3px] bg-[#DEECF9] text-[10px] font-mono text-[#0078D4]">{g.poRef}</Badge></td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#5C2D91]">
                          <Building2 className="h-3.5 w-3.5 text-white" />
                        </span>
                        <span className="text-xs font-medium" style={{ color: OFFICE.text }}>{g.supplier}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{g.receivedDate}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <Avatar className="h-5 w-5">
                          <AvatarFallback className="rounded-full bg-[#0078D4] text-[8px] font-bold text-white">
                            {g.receivedBy.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs">{g.receivedBy}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center text-xs">
                      <span style={{ color: OFFICE.success }}>{totalAccepted}</span>
                      <span className="text-muted-foreground"> / {totalExpected}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: GR_STATUS_META[g.status].bg, color: GR_STATUS_META[g.status].text }}>
                        {GR_STATUS_META[g.status].label}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button className="rounded-[4px] p-1 text-muted-foreground hover:bg-accent hover:text-foreground"><Eye className="h-4 w-4" /></button>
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

// ─── Reports ─────────────────────────────────────────────────
function ReportsView({ reports }: { reports: ReportCard[] }) {
  const FORMAT_ICON: Record<ReportCard["format"], any> = { pdf: FileText, xlsx: BarChart3Icon, csv: BarChart3Icon };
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
              </div>
              <div className="mt-3 flex items-center gap-1.5">
                <Button variant="outline" size="sm" className="flex-1 rounded-[4px]"><Eye className="mr-1 h-3.5 w-3.5" /> Preview</Button>
                <Button size="sm" className="flex-1 rounded-[4px] bg-[#008575] hover:bg-[#008575]/90"><Download className="mr-1 h-3.5 w-3.5" /> Download</Button>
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
        <CardHeader className="p-4"><CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}><ShoppingCart className="h-4 w-4" style={{ color: OFFICE.primary }} />Procurement Policies</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 p-4 pt-0 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Default currency</Label>
            <Select value={local.defaultCurrency} onValueChange={(v) => update("defaultCurrency", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {["USD", "EUR", "GBP", "AED", "SAR"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Approval threshold ($)</Label>
            <Input type="number" value={local.approvalThreshold} onChange={(e) => update("approvalThreshold", Number(e.target.value))} className="rounded-[4px]" />
            <p className="mt-1 text-[10px] text-muted-foreground">PRs above this amount require finance approval.</p>
          </div>
          <div>
            <Label className="text-xs">Default payment terms</Label>
            <Select value={local.defaultPaymentTerms} onValueChange={(v) => update("defaultPaymentTerms", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {["COD", "Prepaid", "Net 15", "Net 30", "Net 45", "Net 60"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Default receiving warehouse</Label>
            <Select value={local.defaultWarehouse} onValueChange={(v) => update("defaultWarehouse", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="WH-DXB-01">WH-DXB-01 — Dubai Main</SelectItem>
                <SelectItem value="WH-AUH-02">WH-AUH-02 — Abu Dhabi Annex</SelectItem>
                <SelectItem value="WH-SHJ-03">WH-SHJ-03 — Sharjah Logistics</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Minimum lead time (days)</Label>
            <Input type="number" value={local.minLeadTimeDays} onChange={(e) => update("minLeadTimeDays", Number(e.target.value))} className="rounded-[4px]" />
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4"><CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}><RefreshCw className="h-4 w-4" style={{ color: OFFICE.primary }} />Automation</CardTitle></CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <ToggleRow label="Preferred suppliers only" description="Restrict POs to suppliers marked as preferred." checked={local.preferredSupplierOnly} onChange={(v) => update("preferredSupplierOnly", v)} />
          <ToggleRow label="Auto-acknowledge POs" description="Automatically mark POs as acknowledged after 24h." checked={local.autoAcknowledge} onChange={(v) => update("autoAcknowledge", v)} />
          <ToggleRow label="Require three quotes" description="PRs above threshold require 3 supplier quotes." checked={local.requireThreeQuotes} onChange={(v) => update("requireThreeQuotes", v)} />
        </CardContent>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-[#EDEBE9] bg-card/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Button variant="outline" className="rounded-[4px]" onClick={() => setLocal(form)}>Reset</Button>
        <Button className="rounded-[4px] bg-[#008575] hover:bg-[#008575]/90" onClick={() => { setForm(local); onSave(); }}>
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
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("relative h-5 w-9 rounded-full transition-colors", checked ? "bg-[#107C10]" : "bg-[#EDEBE9]")}>
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform", checked ? "left-[18px]" : "left-0.5")} />
      </button>
    </div>
  );
}

// ─── Request dialog ──────────────────────────────────────────
function RequestDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: PurchaseRequest | null;
  onSave: (data: Partial<PurchaseRequest>) => void;
}) {
  const [form, setForm] = useState<Partial<PurchaseRequest>>({});

  useEffect(() => {
    if (open) {
      setForm(editing || {
        title: "", requestedBy: "You", department: "Operations",
        date: new Date().toISOString().slice(0, 10),
        status: "draft", priority: "medium", expectedTotal: 0, items: 1, notes: "",
      });
    }
  }, [open, editing]);

  const handleSubmit = () => {
    if (!form.title?.trim()) { toast.error("Title is required"); return; }
    onSave(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Purchase Request" : "New Purchase Request"}</DialogTitle>
          <DialogDescription>{editing ? "Update request details." : "Submit a new purchase request for approval."}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label className="text-xs">Title *</Label>
            <Input value={form.title || ""} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. 5× MacBook Pro for new hires" className="rounded-[4px]" autoFocus />
          </div>
          <div>
            <Label className="text-xs">Requested by</Label>
            <Input value={form.requestedBy || ""} onChange={(e) => setForm({ ...form, requestedBy: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Department</Label>
            <Select value={form.department} onValueChange={(v) => setForm({ ...form, department: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {["Operations", "Engineering", "Marketing", "Design", "HR", "Sales", "Finance", "Logistics"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Date</Label>
            <Input type="date" value={form.date || ""} onChange={(e) => setForm({ ...form, date: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Priority</Label>
            <Select value={form.priority} onValueChange={(v: any) => setForm({ ...form, priority: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {Object.entries(PRIORITY_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Expected total ($)</Label>
            <Input type="number" value={form.expectedTotal || 0} onChange={(e) => setForm({ ...form, expectedTotal: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Item count</Label>
            <Input type="number" value={form.items || 1} onChange={(e) => setForm({ ...form, items: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="rounded-[4px]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="rounded-[4px] bg-[#008575] hover:bg-[#008575]/90" onClick={handleSubmit}>{editing ? "Save changes" : "Submit request"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
