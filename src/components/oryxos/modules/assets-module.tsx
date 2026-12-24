"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import QRCode from "qrcode";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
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
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore, type AssetsSubTab } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import {
  Package,
  Plus,
  Search,
  TrendingDown,
  DollarSign,
  Wrench,
  MapPin,
  Tag,
  Layers,
  BarChart3,
  Settings as SettingsIcon,
  AlertTriangle,
  CheckCircle2,
  Printer,
  Download,
  Upload,
  History,
  ArrowLeftRight,
  LogOut,
  LogIn,
  Archive,
  ArchiveRestore,
  Trash2,
  Pencil,
  QrCode,
  ShieldCheck,
  ClipboardList,
  FileSpreadsheet,
  ScanLine,
  ChevronLeft,
  ChevronRight,
  X,
  RefreshCcw,
  Building2,
  Truck,
  Clock,
  Activity,
} from "lucide-react";
import { ModuleHeader, ModuleSubTabs, StatCard, OFFICE } from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

type AssetStatus = "in-use" | "in-storage" | "under-repair" | "retired" | "lost";
type AssetCondition = "new" | "excellent" | "good" | "fair" | "poor" | "unknown";

interface Asset {
  id: string;
  tag: string;
  name: string;
  category: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  serial: string | null;
  manufacturer: string | null;
  model: string | null;
  assignedTo: string | null;
  location: string | null;
  locationName: string | null;
  status: AssetStatus;
  condition: AssetCondition;
  purchaseDate: string | null;
  purchaseValue: number;
  currentValue: number;
  bookValue: number;
  notes: string | null;
  supplier: string | null;
  supplierName: string | null;
  warrantyEnd: string | null;
  department: string | null;
  departmentName: string | null;
  depreciationMethod: string;
  usefulLifeYears: number;
  salvageValue: number;
  archived: number;
  expectedReturn: string | null;
  disposedAt?: string | null;
  disposedTo?: string | null;
  disposalValue?: number | null;
  createdAt?: string;
}

interface AssetEvent {
  id: string;
  assetId: string;
  assetTag: string;
  type: string;
  fromValue: string | null;
  toValue: string | null;
  actor: string | null;
  notes: string | null;
  createdAt: string;
}

interface WorkOrder {
  id: string;
  assetId: string;
  assetTag?: string;
  assetName?: string;
  type: string;
  description: string | null;
  scheduledDate: string | null;
  completedDate: string | null;
  cost: number;
  performedBy: string | null;
  status: string;
  notes: string | null;
}

interface MasterItem {
  id: string;
  name: string;
  assetCount?: number;
  [key: string]: any;
}

interface AuditEntry {
  id: string;
  entity: string;
  entityId: string;
  entityTag: string;
  action: string;
  actor: string | null;
  role: string | null;
  changes: string | null;
  createdAt: string;
}

interface DashboardData {
  totalAssets: number;
  totalPurchaseValue: number;
  totalBookValue: number;
  totalDepreciation: number;
  checkedOut: number;
  pendingMaintenance: number;
  overdueMaintenance: number;
  byStatus: { name: string; count: number }[];
  byCategory: { name: string; color: string | null; count: number }[];
  byLocation: { name: string; code: string | null; count: number }[];
  byCondition: { name: string; count: number }[];
  byDepartment: { name: string; count: number }[];
  upcomingMaintenance: WorkOrder[];
  warrantyExpiring: { id: string; tag: string; name: string; warrantyEnd: string }[];
  recentEvents: AssetEvent[];
}

// ═══════════════════════════════════════════════════════════════
// Meta + helpers
// ═══════════════════════════════════════════════════════════════

const STATUS_META: Record<AssetStatus, { label: string; bg: string; text: string }> = {
  "in-use": { label: "In Use", bg: "#DEECF9", text: "#0078D4" },
  "in-storage": { label: "In Storage", bg: "#EDEBE9", text: "#605E5C" },
  "under-repair": { label: "Under Repair", bg: "#FFF4CE", text: "#806B00" },
  retired: { label: "Retired", bg: "#FDE7E9", text: "#A4262C" },
  lost: { label: "Lost", bg: "#FDE7E9", text: "#A4262C" },
};

const CONDITION_META: Record<AssetCondition, { label: string; bg: string; text: string }> = {
  new: { label: "New", bg: "#DFF6DD", text: "#107C10" },
  excellent: { label: "Excellent", bg: "#DFF6DD", text: "#107C10" },
  good: { label: "Good", bg: "#DEECF9", text: "#0078D4" },
  fair: { label: "Fair", bg: "#FFF4CE", text: "#806B00" },
  poor: { label: "Poor", bg: "#FDE7E9", text: "#A4262C" },
  unknown: { label: "Unknown", bg: "#EDEBE9", text: "#605E5C" },
};

const STATUSES: AssetStatus[] = ["in-use", "in-storage", "under-repair", "retired", "lost"];
const CONDITIONS: AssetCondition[] = ["new", "excellent", "good", "fair", "poor", "unknown"];
const PIE_COLORS = ["#0078D4", "#107C10", "#A4262C", "#FFB900", "#5C2D91", "#605E5C", "#038387"];

const EVENT_META: Record<string, { label: string; icon: any; color: string }> = {
  create: { label: "Created", icon: Plus, color: "#107C10" },
  import: { label: "Imported", icon: Upload, color: "#0078D4" },
  checkout: { label: "Checked out", icon: LogOut, color: "#0078D4" },
  checkin: { label: "Checked in", icon: LogIn, color: "#107C10" },
  transfer: { label: "Transferred", icon: ArrowLeftRight, color: "#5C2D91" },
  reserve: { label: "Reserved", icon: Clock, color: "#FFB900" },
  "repair-start": { label: "Sent to repair", icon: Wrench, color: "#806B00" },
  "repair-done": { label: "Repaired", icon: CheckCircle2, color: "#107C10" },
  retire: { label: "Retired", icon: Archive, color: "#A4262C" },
  dispose: { label: "Disposed", icon: Trash2, color: "#A4262C" },
  update: { label: "Updated", icon: Pencil, color: "#605E5C" },
};

const SUB_TABS: { id: AssetsSubTab; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: BarChart3 },
  { id: "assets", label: "Assets", icon: Package },
  { id: "lifecycle", label: "Lifecycle", icon: ArrowLeftRight },
  { id: "maintenance", label: "Maintenance", icon: Wrench },
  { id: "master", label: "Master Data", icon: SettingsIcon },
  { id: "reports", label: "Reports", icon: FileSpreadsheet },
  { id: "import", label: "Import", icon: Upload },
  { id: "labels", label: "QR Labels", icon: QrCode },
  { id: "audit", label: "Audit Log", icon: ShieldCheck },
];

function money(n: number | null | undefined, compact = false): string {
  if (n === null || n === undefined || isNaN(n)) return "$0";
  if (compact && Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k`;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date.getTime())) return d;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function daysUntil(d: string | null | undefined): number | null {
  if (!d) return null;
  const t = new Date(d).getTime();
  if (isNaN(t)) return null;
  return Math.floor((t - Date.now()) / (1000 * 60 * 60 * 24));
}

function relTime(d: string | null | undefined): string {
  if (!d) return "—";
  const t = new Date(d.replace(" ", "T") + "Z").getTime();
  const diff = Date.now() - (isNaN(t) ? new Date(d).getTime() : t);
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days}d ago`;
  return fmtDate(d);
}

/** Quote-aware CSV parser (handles "quoted, values" and "" escapes) */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field); field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== "")) rows.push(row);
  return rows;
}

// ═══════════════════════════════════════════════════════════════
// Permissions — mapped from platform role; enforced again server-side
// owner/admin → Admin · manager → Asset Manager · member → Staff · viewer → Auditor
// ═══════════════════════════════════════════════════════════════

function useAssetRole() {
  const user = useAppStore((s) => s.user);
  const role = user?.role || "viewer";
  return {
    role,
    roleLabel: role === "owner" || role === "admin" ? "Admin" : role === "manager" ? "Asset Manager" : role === "member" ? "Staff" : "Auditor",
    canWrite: ["owner", "admin", "manager"].includes(role),
    canDelete: ["owner", "admin"].includes(role),
    canLifecycle: ["owner", "admin", "manager", "member"].includes(role),
    canDispose: ["owner", "admin", "manager"].includes(role),
    readOnly: !["owner", "admin", "manager", "member"].includes(role),
  };
}

// ═══════════════════════════════════════════════════════════════
// Main module
// ═══════════════════════════════════════════════════════════════

export function AssetsModule() {
  const { assetsSubTab, setAssetsSubTab } = useAppStore();
  const perms = useAssetRole();

  // Toolbar primary action → open Add Asset on the register
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "assets") {
        if (!perms.canWrite) {
          toast.error("Your role does not allow creating assets");
          return;
        }
        setAssetsSubTab("assets");
        window.dispatchEvent(new CustomEvent("oryxos:assets-open-add"));
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, [perms.canWrite, setAssetsSubTab]);

  return (
    <div className="space-y-4">
      <ModuleHeader
        icon={Package}
        accent={OFFICE.primary}
        title="Assets"
        description="Full asset lifecycle — register, checkout, maintenance, depreciation & audit"
        actions={
          <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: "#DEECF9", color: OFFICE.primary }}>
            {perms.roleLabel}
          </Badge>
        }
      />
      <ModuleSubTabs tabs={SUB_TABS} value={assetsSubTab} onChange={setAssetsSubTab} />

      {assetsSubTab === "dashboard" && <DashboardView />}
      {assetsSubTab === "assets" && <RegisterView />}
      {assetsSubTab === "lifecycle" && <LifecycleView />}
      {assetsSubTab === "maintenance" && <MaintenanceView />}
      {assetsSubTab === "master" && <MasterDataView />}
      {assetsSubTab === "reports" && <ReportsView />}
      {assetsSubTab === "import" && <ImportView />}
      {assetsSubTab === "labels" && <LabelsView />}
      {assetsSubTab === "audit" && <AuditView />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Dashboard view
// ═══════════════════════════════════════════════════════════════

function DashboardView() {
  const setAssetsSubTab = useAppStore((s) => s.setAssetsSubTab);
  const dashQ = useQuery({
    queryKey: ["assets-dashboard"],
    queryFn: () => api.get<DashboardData>("/api/assets/dashboard"),
  });

  if (dashQ.isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-[4px]" />)}
      </div>
    );
  }
  if (dashQ.isError || !dashQ.data) {
    return (
      <Card className="rounded-[4px] border-[#EDEBE9]"><CardContent className="p-8 text-center text-sm text-muted-foreground">
        Failed to load dashboard. <Button variant="outline" size="sm" className="ml-2 rounded-[4px]" onClick={() => dashQ.refetch()}>Retry</Button>
      </CardContent></Card>
    );
  }

  const d = dashQ.data;
  const depPercent = d.totalPurchaseValue > 0 ? Math.round((d.totalDepreciation / d.totalPurchaseValue) * 100) : 0;
  const statusData = d.byStatus.filter((s) => s.count > 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Package} label="Total Assets" value={String(d.totalAssets)} hint={`${d.checkedOut} checked out`} accent={OFFICE.primary} />
        <StatCard icon={DollarSign} label="Purchase Value" value={money(d.totalPurchaseValue, true)} hint="All-time cost" accent={OFFICE.success} />
        <StatCard icon={TrendingDown} label="Current Book Value" value={money(d.totalBookValue, true)} hint={`${depPercent}% depreciated`} accent="#5C2D91" />
        <StatCard icon={Wrench} label="Open Work Orders" value={String(d.pendingMaintenance)} hint={d.overdueMaintenance > 0 ? `${d.overdueMaintenance} overdue` : "all on schedule"} accent="#FFB900" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Assets by Status</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            {statusData.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No assets yet.</div>
            ) : (
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div className="h-44 w-44 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusData} dataKey="count" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={2} strokeWidth={0}>
                        {statusData.map((s, i) => (
                          <Cell key={s.name} fill={STATUS_META[s.name as AssetStatus]?.text || PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <ReTooltip formatter={(v: any, n: any) => [`${v} assets`, STATUS_META[n as AssetStatus]?.label || n]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid w-full grid-cols-2 gap-x-3 gap-y-1.5">
                  {statusData.map((s) => (
                    <div key={s.name} className="flex items-center gap-2 text-xs">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: STATUS_META[s.name as AssetStatus]?.text || "#605E5C" }} />
                      <span className="truncate text-muted-foreground">{STATUS_META[s.name as AssetStatus]?.label || s.name}</span>
                      <span className="ml-auto font-semibold" style={{ color: OFFICE.text }}>{s.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Assets by Category</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            {d.byCategory.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No categories yet.</div>
            ) : (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={d.byCategory} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: OFFICE.muted }} interval={0} angle={-18} textAnchor="end" height={44} />
                    <YAxis tick={{ fontSize: 10, fill: OFFICE.muted }} allowDecimals={false} />
                    <ReTooltip formatter={(v: any, n: any) => [`${v} assets`, n]} />
                    <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                      {d.byCategory.map((c, i) => <Cell key={c.name} fill={c.color || PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Reminders: maintenance */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <Wrench className="h-4 w-4 text-[#FFB900]" /> Upcoming Maintenance
            </CardTitle>
            {d.overdueMaintenance > 0 && (
              <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: "#FDE7E9", color: OFFICE.danger }}>
                {d.overdueMaintenance} overdue
              </Badge>
            )}
          </CardHeader>
          <CardContent className="max-h-56 space-y-2 overflow-y-auto p-4 pt-2">
            {d.upcomingMaintenance.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-4 text-center text-xs text-muted-foreground">
                <CheckCircle2 className="mx-auto mb-1.5 h-5 w-5 text-[#107C10]" /> Nothing scheduled.
              </div>
            ) : d.upcomingMaintenance.map((m) => {
              const days = daysUntil(m.scheduledDate);
              const overdue = days !== null && days < 0;
              return (
                <div key={m.id} className="flex items-center gap-2 rounded-[4px] border border-[#EDEBE9] p-2">
                  <Wrench className={cn("h-3.5 w-3.5 shrink-0", overdue ? "text-[#A4262C]" : "text-[#FFB900]")} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium" style={{ color: OFFICE.text }}>{m.description || m.type}</div>
                    <div className="text-[10px] text-muted-foreground">{m.assetTag} · {m.assetName}</div>
                  </div>
                  <span className={cn("shrink-0 text-[10px] font-medium", overdue ? "text-[#A4262C]" : "text-muted-foreground")}>
                    {overdue ? `${Math.abs(days!)}d overdue` : days === 0 ? "today" : `in ${days}d`}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Reminders: warranty */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <AlertTriangle className="h-4 w-4 text-[#FFB900]" /> Warranty Expiring (90 days)
            </CardTitle>
          </CardHeader>
          <CardContent className="max-h-56 space-y-2 overflow-y-auto p-4 pt-2">
            {d.warrantyExpiring.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-4 text-center text-xs text-muted-foreground">
                <CheckCircle2 className="mx-auto mb-1.5 h-5 w-5 text-[#107C10]" /> All warranties valid.
              </div>
            ) : d.warrantyExpiring.map((a) => {
              const days = daysUntil(a.warrantyEnd);
              return (
                <div key={a.id} className="flex items-center gap-2 rounded-[4px] border border-[#EDEBE9] p-2">
                  <Package className="h-3.5 w-3.5 shrink-0 text-[#605E5C]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium" style={{ color: OFFICE.text }}>{a.name}</div>
                    <div className="text-[10px] text-muted-foreground">{a.tag} · ends {fmtDate(a.warrantyEnd)}</div>
                  </div>
                  <span className={cn("shrink-0 text-[10px] font-medium", days !== null && days < 0 ? "text-[#A4262C]" : "text-[#806B00]")}>
                    {days !== null && days < 0 ? "expired" : `${days}d`}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <Activity className="h-4 w-4" style={{ color: OFFICE.primary }} /> Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="max-h-56 space-y-2 overflow-y-auto p-4 pt-2">
            {d.recentEvents.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-4 text-center text-xs text-muted-foreground">No activity yet.</div>
            ) : d.recentEvents.slice(0, 8).map((e) => {
              const meta = EVENT_META[e.type] || { label: e.type, icon: Activity, color: "#605E5C" };
              const Icon = meta.icon;
              return (
                <div key={e.id} className="flex items-center gap-2 rounded-[4px] border border-[#EDEBE9] p-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px]" style={{ backgroundColor: `${meta.color}15` }}>
                    <Icon className="h-3.5 w-3.5" style={{ color: meta.color }} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs" style={{ color: OFFICE.text }}>
                      <span className="font-medium">{meta.label}</span> · {e.assetTag}
                      {e.toValue ? <span className="text-muted-foreground"> — {e.toValue}</span> : null}
                    </div>
                    <div className="text-[10px] text-muted-foreground">{e.actor || "system"} · {relTime(e.createdAt)}</div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="rounded-[4px]" onClick={() => setAssetsSubTab("assets")}><Package className="mr-1.5 h-4 w-4" /> Open Asset Register</Button>
        <Button variant="outline" className="rounded-[4px]" onClick={() => setAssetsSubTab("maintenance")}><Wrench className="mr-1.5 h-4 w-4" /> Work Orders</Button>
        <Button variant="outline" className="rounded-[4px]" onClick={() => setAssetsSubTab("lifecycle")}><ArrowLeftRight className="mr-1.5 h-4 w-4" /> Lifecycle Center</Button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Asset Register view
// ═══════════════════════════════════════════════════════════════

const PAGE_SIZE = 12;

function RegisterView() {
  const qc = useQueryClient();
  const perms = useAssetRole();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [location, setLocation] = useState("all");
  const [condition, setCondition] = useState("all");
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState("createdAt");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [showArchived, setShowArchived] = useState(false);
  const [detail, setDetail] = useState<Asset | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Asset | null>(null);

  useEffect(() => {
    const handler = () => { setEditing(null); setEditorOpen(true); };
    window.addEventListener("oryxos:assets-open-add", handler);
    return () => window.removeEventListener("oryxos:assets-open-add", handler);
  }, []);

  const catsQ = useQuery({ queryKey: ["asset-categories"], queryFn: () => api.get<{ items: MasterItem[] }>("/api/assets/categories") });
  const locsQ = useQuery({ queryKey: ["asset-locations"], queryFn: () => api.get<{ items: MasterItem[] }>("/api/assets/locations") });

  const params = new URLSearchParams({
    q: search, status, category, location, condition,
    includeArchived: showArchived ? "1" : "0",
    limit: String(PAGE_SIZE), offset: String(page * PAGE_SIZE), sort, order,
  });
  ["all"].forEach((v) => { if (v === "all") { if (status === "all") params.delete("status"); if (category === "all") params.delete("category"); if (location === "all") params.delete("location"); if (condition === "all") params.delete("condition"); } });
  if (status === "all") params.delete("status");
  if (category === "all") params.delete("category");
  if (location === "all") params.delete("location");
  if (condition === "all") params.delete("condition");
  if (!search) params.delete("q");

  const assetsQ = useQuery({
    queryKey: ["assets-list", params.toString()],
    queryFn: () => api.get<{ items: Asset[]; total: number }>(`/api/assets?${params.toString()}`),
  });

  const items = assetsQ.data?.items || [];
  const total = assetsQ.data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const archiveMut = useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) => api.put(`/api/assets/${id}`, { archived }),
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ["assets-list"] });
      qc.invalidateQueries({ queryKey: ["assets-dashboard"] });
      toast.success(v.archived ? "Asset archived" : "Asset restored");
    },
    onError: (e: any) => toast.error(e.message || "Failed to archive"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/api/assets/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["assets-list"] });
      qc.invalidateQueries({ queryKey: ["assets-dashboard"] });
      setDetail(null);
      toast.success("Asset deleted permanently");
    },
    onError: (e: any) => toast.error(e.message || "Failed to delete — only Admins can delete"),
  });

  const exportMut = useMutation({
    mutationFn: async () => {
      const p2 = new URLSearchParams(params);
      p2.delete("limit"); p2.delete("offset"); p2.delete("sort"); p2.delete("order");
      const res = await fetch(`/api/assets/export?${p2.toString()}`);
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `assets-export-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    },
    onSuccess: () => toast.success("CSV exported"),
    onError: () => toast.error("Export failed"),
  });

  const toggleSort = (key: string) => {
    if (sort === key) setOrder(order === "asc" ? "desc" : "asc");
    else { setSort(key); setOrder("asc"); }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search tag, name, serial, manufacturer…" className="rounded-[4px] pl-8 text-sm" />
          </div>
          <Select value={status} onValueChange={(v) => { setStatus(v); setPage(0); }}>
            <SelectTrigger className="h-9 w-[130px] rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_META[s].label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={category} onValueChange={(v) => { setCategory(v); setPage(0); }}>
            <SelectTrigger className="h-9 w-[150px] rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All categories</SelectItem>
              {(catsQ.data?.items || []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={location} onValueChange={(v) => { setLocation(v); setPage(0); }}>
            <SelectTrigger className="h-9 w-[150px] rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All locations</SelectItem>
              {(locsQ.data?.items || []).map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={condition} onValueChange={(v) => { setCondition(v); setPage(0); }}>
            <SelectTrigger className="h-9 w-[120px] rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All conditions</SelectItem>
              {CONDITIONS.map((c) => <SelectItem key={c} value={c}>{CONDITION_META[c].label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant={showArchived ? "secondary" : "outline"} size="sm" className="h-9 rounded-[4px] text-xs" onClick={() => { setShowArchived(!showArchived); setPage(0); }}>
            <Archive className="mr-1 h-3.5 w-3.5" /> Archived
          </Button>
          <Button variant="outline" size="sm" className="h-9 rounded-[4px] text-xs" onClick={() => exportMut.mutate()} disabled={exportMut.isPending}>
            <Download className="mr-1 h-3.5 w-3.5" /> Export
          </Button>
          {perms.canWrite && (
            <Button size="sm" className="h-9 rounded-[4px] text-xs" style={{ backgroundColor: OFFICE.primary }} onClick={() => { setEditing(null); setEditorOpen(true); }}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Add Asset
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="p-0">
          <div className="flex items-center justify-between border-b border-[#EDEBE9] px-4 py-2.5">
            <span className="text-xs text-muted-foreground">{total} asset{total === 1 ? "" : "s"}{showArchived ? " (including archived)" : ""}</span>
            <div className="flex items-center gap-1.5">
              <Button variant="ghost" size="sm" className="h-7 rounded-[4px] px-2" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft className="h-3.5 w-3.5" /></Button>
              <span className="text-xs text-muted-foreground">Page {page + 1} of {totalPages}</span>
              <Button variant="ghost" size="sm" className="h-7 rounded-[4px] px-2" disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)}><ChevronRight className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-[#EDEBE9] text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  {([["tag", "Tag"], ["name", "Name"], ["status", "Status"], ["condition", "Condition"], ["createdAt", "Registered"], ["purchaseValue", "Cost"]] as [string, string][]).map(([k, label]) => (
                    <th key={k} className="cursor-pointer select-none px-4 py-2 font-medium hover:text-foreground" onClick={() => toggleSort(k)}>
                      {label}{sort === k && <span className="ml-0.5">{order === "asc" ? "↑" : "↓"}</span>}
                    </th>
                  ))}
                  <th className="px-4 py-2 font-medium">Assigned To</th>
                  <th className="px-4 py-2 font-medium">Location</th>
                  <th className="px-4 py-2 font-medium">Book Value</th>
                </tr>
              </thead>
              <tbody>
                {assetsQ.isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="border-b border-[#F3F2F1]">
                      {Array.from({ length: 8 }).map((_, j) => <td key={j} className="px-4 py-2.5"><Skeleton className="h-4 w-full" /></td>)}
                    </tr>
                  ))
                ) : items.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-10 text-center">
                    <Package className="mx-auto mb-2 h-8 w-8 text-[#A19F9D]" />
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>No assets found</div>
                    <div className="text-xs text-muted-foreground">{search || status !== "all" ? "Try adjusting filters" : "Add your first asset to get started"}</div>
                  </td></tr>
                ) : items.map((a) => (
                  <tr key={a.id} className="cursor-pointer border-b border-[#F3F2F1] transition-colors hover:bg-[#F3F2F1]/60" onClick={() => setDetail(a)}>
                    <td className="px-4 py-2.5 font-mono text-xs" style={{ color: OFFICE.primary }}>{a.tag}{a.archived ? <Badge variant="secondary" className="ml-1.5 rounded-[3px] px-1 py-0 text-[9px]">arch</Badge> : null}</td>
                    <td className="max-w-[220px] truncate px-4 py-2.5 font-medium" style={{ color: OFFICE.text }}>{a.name}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={a.status} /></td>
                    <td className="px-4 py-2.5"><ConditionBadge condition={a.condition} /></td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{fmtDate(a.createdAt)}</td>
                    <td className="px-4 py-2.5 text-xs">{money(a.purchaseValue)}</td>
                    <td className="max-w-[140px] truncate px-4 py-2.5 text-xs text-muted-foreground">{a.assignedTo || "—"}</td>
                    <td className="max-w-[140px] truncate px-4 py-2.5 text-xs text-muted-foreground">{a.locationName || "—"}</td>
                    <td className="px-4 py-2.5 text-xs font-semibold" style={{ color: OFFICE.text }}>{money(a.bookValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {detail && <AssetDetailSheet asset={detail} onClose={() => setDetail(null)} onEdit={() => { setEditing(detail); setDetail(null); setEditorOpen(true); }} onDelete={() => deleteMut.mutate(detail.id)} deleting={deleteMut.isPending} onArchive={(v) => archiveMut.mutate({ id: detail.id, archived: v })} archiving={archiveMut.isPending} />}

      <AssetEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        editing={editing}
      />
    </div>
  );
}

function StatusBadge({ status }: { status: AssetStatus }) {
  const m = STATUS_META[status] || STATUS_META["in-storage"];
  return <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: m.bg, color: m.text }}>{m.label}</Badge>;
}

function ConditionBadge({ condition }: { condition: AssetCondition }) {
  const m = CONDITION_META[condition] || CONDITION_META.unknown;
  return <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: m.bg, color: m.text }}>{m.label}</Badge>;
}

// ═══════════════════════════════════════════════════════════════
// Asset editor (add / edit)
// ═══════════════════════════════════════════════════════════════

const EMPTY_FORM = {
  name: "", tag: "", category: "none", serial: "", manufacturer: "", model: "",
  assignedTo: "", location: "none", status: "in-storage" as AssetStatus, condition: "good" as AssetCondition,
  purchaseDate: "", purchaseValue: "", supplier: "none", warrantyEnd: "", department: "none",
  depreciationMethod: "straight-line", usefulLifeYears: "5", salvageValue: "", notes: "",
};

function AssetEditorDialog({ open, onOpenChange, editing }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Asset | null;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const catsQ = useQuery({ queryKey: ["asset-categories"], queryFn: () => api.get<{ items: MasterItem[] }>("/api/assets/categories"), enabled: open });
  const locsQ = useQuery({ queryKey: ["asset-locations"], queryFn: () => api.get<{ items: MasterItem[] }>("/api/assets/locations"), enabled: open });
  const supsQ = useQuery({ queryKey: ["asset-suppliers"], queryFn: () => api.get<{ items: MasterItem[] }>("/api/assets/suppliers"), enabled: open });
  const depsQ = useQuery({ queryKey: ["asset-departments"], queryFn: () => api.get<{ items: MasterItem[] }>("/api/assets/departments"), enabled: open });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        name: editing.name || "", tag: editing.tag || "", category: editing.category || "none",
        serial: editing.serial || "", manufacturer: editing.manufacturer || "", model: editing.model || "",
        assignedTo: editing.assignedTo || "", location: editing.location || "none",
        status: editing.status, condition: editing.condition,
        purchaseDate: editing.purchaseDate || "", purchaseValue: String(editing.purchaseValue ?? ""),
        supplier: editing.supplier || "none", warrantyEnd: editing.warrantyEnd || "", department: editing.department || "none",
        depreciationMethod: editing.depreciationMethod || "straight-line",
        usefulLifeYears: String(editing.usefulLifeYears ?? 5), salvageValue: String(editing.salvageValue ?? ""),
        notes: editing.notes || "",
      });
    } else {
      setForm({ ...EMPTY_FORM });
    }
  }, [open, editing]);

  const saveMut = useMutation({
    mutationFn: (payload: any) =>
      editing ? api.put(`/api/assets/${editing.id}`, payload) : api.post("/api/assets", payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["assets-list"] });
      qc.invalidateQueries({ queryKey: ["assets-dashboard"] });
      qc.invalidateQueries({ queryKey: ["asset-audit"] });
      toast.success(editing ? "Asset updated" : `Asset created`);
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message || "Save failed"),
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const submit = () => {
    if (!form.name.trim()) { toast.error("Asset name is required"); return; }
    const payload: any = {
      name: form.name.trim(),
      status: form.status, condition: form.condition,
      depreciationMethod: form.depreciationMethod,
      usefulLifeYears: Number(form.usefulLifeYears) || 5,
    };
    const opt: (Record<string, string | undefined>) = {
      tag: form.tag.trim() || undefined,
      category: form.category === "none" ? null : form.category,
      serial: form.serial.trim() || null,
      manufacturer: form.manufacturer.trim() || null,
      model: form.model.trim() || null,
      assignedTo: form.assignedTo.trim() || null,
      location: form.location === "none" ? null : form.location,
      purchaseDate: form.purchaseDate || null,
      purchaseValue: form.purchaseValue === "" ? 0 : Number(form.purchaseValue),
      supplier: form.supplier === "none" ? null : form.supplier,
      warrantyEnd: form.warrantyEnd || null,
      department: form.department === "none" ? null : form.department,
      salvageValue: form.salvageValue === "" ? 0 : Number(form.salvageValue),
      notes: form.notes.trim() || null,
    };
    Object.assign(payload, opt);
    saveMut.mutate(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[4px] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Package className="h-4 w-4" style={{ color: OFFICE.primary }} />
            {editing ? `Edit ${editing.tag}` : "Add Asset"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {editing ? "Update asset details. Changes are recorded in the audit log." : "Register a new asset. The tag is auto-generated if left blank."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="asset-name" className="text-xs">Asset name *</Label>
            <Input id="asset-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={'MacBook Pro 16"'} className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div>
            <Label htmlFor="asset-tag" className="text-xs">Asset tag</Label>
            <Input id="asset-tag" value={form.tag} onChange={(e) => set("tag", e.target.value)} placeholder="auto-generated" className="mt-1 rounded-[4px] font-mono text-sm" disabled={!!editing} />
          </div>
          <div>
            <Label htmlFor="asset-serial" className="text-xs">Serial number</Label>
            <Input id="asset-serial" value={form.serial} onChange={(e) => set("serial", e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div>
            <Label className="text-xs">Category</Label>
            <Select value={form.category} onValueChange={(v) => set("category", v)}>
              <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="none">— None —</SelectItem>
                {(catsQ.data?.items || []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Location</Label>
            <Select value={form.location} onValueChange={(v) => set("location", v)}>
              <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="none">— None —</SelectItem>
                {(locsQ.data?.items || []).map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="asset-mfr" className="text-xs">Manufacturer / Brand</Label>
            <Input id="asset-mfr" value={form.manufacturer} onChange={(e) => set("manufacturer", e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div>
            <Label htmlFor="asset-model" className="text-xs">Model</Label>
            <Input id="asset-model" value={form.model} onChange={(e) => set("model", e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v) => set("status", v)}>
              <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_META[s].label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Condition</Label>
            <Select value={form.condition} onValueChange={(v) => set("condition", v)}>
              <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {CONDITIONS.map((c) => <SelectItem key={c} value={c}>{CONDITION_META[c].label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="asset-assigned" className="text-xs">Assigned user</Label>
            <Input id="asset-assigned" value={form.assignedTo} onChange={(e) => set("assignedTo", e.target.value)} placeholder="Leave blank if unassigned" className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div>
            <Label className="text-xs">Department</Label>
            <Select value={form.department} onValueChange={(v) => set("department", v)}>
              <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="none">— None —</SelectItem>
                {(depsQ.data?.items || []).map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Supplier</Label>
            <Select value={form.supplier} onValueChange={(v) => set("supplier", v)}>
              <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="none">— None —</SelectItem>
                {(supsQ.data?.items || []).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="asset-warranty" className="text-xs">Warranty expiry</Label>
            <Input type="date" value={form.warrantyEnd} onChange={(e) => set("warrantyEnd", e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div>
            <Label htmlFor="asset-pdate" className="text-xs">Purchase date</Label>
            <Input type="date" value={form.purchaseDate} onChange={(e) => set("purchaseDate", e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div>
            <Label htmlFor="asset-cost" className="text-xs">Purchase cost (USD)</Label>
            <Input type="number" min="0" step="0.01" value={form.purchaseValue} onChange={(e) => set("purchaseValue", e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div>
            <Label className="text-xs">Depreciation method</Label>
            <Select value={form.depreciationMethod} onValueChange={(v) => set("depreciationMethod", v)}>
              <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="straight-line">Straight-line</SelectItem>
                <SelectItem value="declining-balance">Declining balance (×2)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="asset-life" className="text-xs">Useful life (years)</Label>
            <Input type="number" min="1" value={form.usefulLifeYears} onChange={(e) => set("usefulLifeYears", e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div>
            <Label htmlFor="asset-salvage" className="text-xs">Salvage value (USD)</Label>
            <Input type="number" min="0" step="0.01" value={form.salvageValue} onChange={(e) => set("salvageValue", e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="asset-notes" className="text-xs">Notes</Label>
            <Textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="rounded-[4px]" style={{ backgroundColor: OFFICE.primary }} onClick={submit} disabled={saveMut.isPending}>
            {saveMut.isPending ? "Saving…" : editing ? "Save changes" : "Create asset"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════
// Asset detail sheet (overview + lifecycle actions + history)
// ═══════════════════════════════════════════════════════════════

function AssetDetailSheet({ asset, onClose, onEdit, onDelete, deleting, onArchive, archiving }: {
  asset: Asset;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
  onArchive: (archived: boolean) => void;
  archiving: boolean;
}) {
  const perms = useAssetRole();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"overview" | "lifecycle" | "maintenance">("overview");
  const [confirmAction, setConfirmAction] = useState<{ action: string; label: string } | null>(null);

  const detailQ = useQuery({
    queryKey: ["asset-detail", asset.id],
    queryFn: () => api.get<{ item: Asset; maintenance: WorkOrder[]; events: AssetEvent[] }>(`/api/assets/${asset.id}`),
  });
  const live = detailQ.data?.item || asset;
  const events = detailQ.data?.events || [];
  const maintenance = detailQ.data?.maintenance || [];
  const dep = (live as any).depreciationInfo;

  const lifeMut = useMutation({
    mutationFn: ({ action, payload }: { action: string; payload?: any }) =>
      api.post(`/api/assets/${asset.id}/lifecycle`, { action, ...payload }),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["asset-detail", asset.id] });
      qc.invalidateQueries({ queryKey: ["assets-list"] });
      qc.invalidateQueries({ queryKey: ["assets-dashboard"] });
      qc.invalidateQueries({ queryKey: ["asset-events"] });
      toast.success(`${EVENT_META[v.action]?.label || v.action} — done`);
      setConfirmAction(null);
    },
    onError: (e: any) => toast.error(e.message || "Action failed"),
  });

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto rounded-[4px] p-0 sm:max-w-xl" style={{ backgroundColor: "#FAF9F8" }}>
        <div className="sticky top-0 z-10 border-b border-[#EDEBE9] bg-white p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono text-xs" style={{ color: OFFICE.primary }}>{live.tag}</div>
              <div className="truncate text-base font-semibold" style={{ color: OFFICE.text }}>{live.name}</div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={live.status} />
                <ConditionBadge condition={live.condition} />
                {live.archived ? <Badge variant="secondary" className="rounded-[3px] text-[10px]">Archived</Badge> : null}
              </div>
            </div>
            <div className="flex shrink-0 gap-1">
              {perms.canWrite && <Button variant="outline" size="sm" className="h-8 rounded-[4px]" onClick={onEdit}><Pencil className="h-3.5 w-3.5" /></Button>}
              {perms.canWrite && (
                <Button variant="outline" size="sm" className="h-8 rounded-[4px]" disabled={archiving} onClick={() => onArchive(!live.archived)}>
                  {live.archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                </Button>
              )}
              {perms.canDelete && (
                <Button variant="outline" size="sm" className="h-8 rounded-[4px] text-[#A4262C] hover:bg-[#FDE7E9]" disabled={deleting} onClick={onDelete}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>
          <div className="mt-3 flex gap-1">
            {(["overview", "lifecycle", "maintenance"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={cn("rounded-[4px] px-3 py-1.5 text-xs font-medium capitalize", tab === t ? "bg-[#0078D4] text-white" : "text-muted-foreground hover:bg-[#F3F2F1]")}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 p-4">
          {tab === "overview" && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Category" value={live.categoryName || "—"} />
                <Field label="Location" value={live.locationName || "—"} />
                <Field label="Assigned to" value={live.assignedTo || "—"} />
                <Field label="Department" value={live.departmentName || "—"} />
                <Field label="Serial" value={live.serial || "—"} mono />
                <Field label="Manufacturer" value={live.manufacturer || "—"} />
                <Field label="Model" value={live.model || "—"} />
                <Field label="Supplier" value={live.supplierName || "—"} />
                <Field label="Purchased" value={`${fmtDate(live.purchaseDate)} · ${money(live.purchaseValue)}`} />
                <Field label="Warranty" value={(() => { const d = daysUntil(live.warrantyEnd); if (!live.warrantyEnd) return "—"; return `${fmtDate(live.warrantyEnd)}${d !== null && d < 90 ? ` (${d < 0 ? "expired" : `${d}d`})` : ""}`; })()} />
                {live.expectedReturn && <Field label="Expected return" value={fmtDate(live.expectedReturn)} />}
              </div>

              <Card className="rounded-[4px] border-[#EDEBE9]">
                <CardHeader className="p-3 pb-1"><CardTitle className="flex items-center gap-2 text-xs font-semibold" style={{ color: OFFICE.text }}><TrendingDown className="h-3.5 w-3.5" style={{ color: "#5C2D91" }} /> Depreciation</CardTitle></CardHeader>
                <CardContent className="p-3 pt-1">
                  {dep && live.purchaseValue > 0 ? (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <Field label="Method" value={dep.method === "declining-balance" ? "Declining balance (×2)" : "Straight-line"} />
                      <Field label="Useful life" value={`${live.usefulLifeYears} years`} />
                      <Field label="Salvage value" value={money(live.salvageValue)} />
                      <Field label="Age" value={`${dep.yearsElapsed} yrs`} />
                      <Field label="Current book value" value={money(dep.bookValue)} strong />
                      <Field label="Depreciated" value={`${Math.max(0, Math.round(((live.purchaseValue - dep.bookValue) / live.purchaseValue) * 100))}%`} />
                    </div>
                  ) : (
                    <div className="text-xs text-muted-foreground">Set a purchase cost and date to compute depreciation.</div>
                  )}
                </CardContent>
              </Card>

              {live.notes && (
                <Card className="rounded-[4px] border-[#EDEBE9]">
                  <CardHeader className="p-3 pb-1"><CardTitle className="text-xs font-semibold" style={{ color: OFFICE.text }}>Notes</CardTitle></CardHeader>
                  <CardContent className="p-3 pt-1 text-xs text-muted-foreground">{live.notes}</CardContent>
                </Card>
              )}
            </>
          )}

          {tab === "lifecycle" && (
            <>
              {perms.canLifecycle && !live.archived && (
                <div className="flex flex-wrap gap-1.5">
                  {live.status !== "retired" && (
                    <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => setConfirmAction({ action: "checkout", label: "Check Out" })}><LogOut className="mr-1 h-3.5 w-3.5" /> Check Out</Button>
                  )}
                  {live.status === "in-use" && live.assignedTo && (
                    <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => lifeMut.mutate({ action: "checkin" })}><LogIn className="mr-1 h-3.5 w-3.5" /> Check In</Button>
                  )}
                  {live.status !== "retired" && (
                    <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => setConfirmAction({ action: "transfer", label: "Transfer" })}><ArrowLeftRight className="mr-1 h-3.5 w-3.5" /> Transfer</Button>
                  )}
                  {live.status !== "under-repair" && live.status !== "retired" && (
                    <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => setConfirmAction({ action: "repair-start", label: "Send to Repair" })}><Wrench className="mr-1 h-3.5 w-3.5" /> Repair</Button>
                  )}
                  {live.status === "under-repair" && (
                    <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => lifeMut.mutate({ action: "repair-done" })}><CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Repair Done</Button>
                  )}
                  {live.status !== "retired" && perms.canDispose && (
                    <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => setConfirmAction({ action: "retire", label: "Retire" })}><Archive className="mr-1 h-3.5 w-3.5" /> Retire</Button>
                  )}
                  {live.status !== "retired" && perms.canDispose && (
                    <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs text-[#A4262C]" onClick={() => setConfirmAction({ action: "dispose", label: "Dispose" })}><Trash2 className="mr-1 h-3.5 w-3.5" /> Dispose</Button>
                  )}
                </div>
              )}
              {perms.readOnly && <div className="rounded-[4px] border border-[#EDEBE9] bg-[#F3F2F1] p-2 text-xs text-muted-foreground">Read-only role — lifecycle actions are disabled.</div>}

              <div className="space-y-1.5">
                {events.length === 0 ? (
                  <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-4 text-center text-xs text-muted-foreground">No history recorded yet.</div>
                ) : events.map((e, i) => {
                  const meta = EVENT_META[e.type] || { label: e.type, icon: Activity, color: "#605E5C" };
                  const Icon = meta.icon;
                  return (
                    <div key={e.id} className="flex gap-2">
                      <div className="flex flex-col items-center">
                        <span className="flex h-6 w-6 items-center justify-center rounded-[3px]" style={{ backgroundColor: `${meta.color}15` }}>
                          <Icon className="h-3 w-3" style={{ color: meta.color }} />
                        </span>
                        {i < events.length - 1 && <span className="my-0.5 w-px flex-1 bg-[#EDEBE9]" />}
                      </div>
                      <div className="flex-1 pb-2">
                        <div className="text-xs font-medium" style={{ color: OFFICE.text }}>{meta.label}</div>
                        {e.toValue && <div className="text-[11px] text-muted-foreground">{e.toValue}</div>}
                        <div className="text-[10px] text-muted-foreground">{e.actor || "system"} · {relTime(e.createdAt)}{e.notes ? ` · ${e.notes}` : ""}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === "maintenance" && (
            <div className="space-y-2">
              {maintenance.length === 0 ? (
                <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-4 text-center text-xs text-muted-foreground">
                  <Wrench className="mx-auto mb-1.5 h-5 w-5 text-[#A19F9D]" /> No maintenance records.
                </div>
              ) : maintenance.map((m) => (
                <div key={m.id} className="rounded-[4px] border border-[#EDEBE9] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 text-xs font-medium" style={{ color: OFFICE.text }}>{m.description || m.type}</div>
                    <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: m.status === "completed" ? "#DFF6DD" : m.status === "scheduled" ? "#DEECF9" : "#EDEBE9", color: m.status === "completed" ? "#107C10" : m.status === "scheduled" ? "#0078D4" : "#605E5C" }}>
                      {m.status}
                    </Badge>
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    {m.type} · {fmtDate(m.completedDate || m.scheduledDate)} · {money(m.cost)}{m.performedBy ? ` · ${m.performedBy}` : ""}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {confirmAction && (
          <LifecycleActionDialog
            action={confirmAction.action}
            label={confirmAction.label}
            asset={live}
            pending={lifeMut.isPending}
            onClose={() => setConfirmAction(null)}
            onSubmit={(payload) => lifeMut.mutate({ action: confirmAction.action, payload })}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, value, mono, strong }: { label: string; value: string; mono?: boolean; strong?: boolean }) {
  return (
    <div className="rounded-[4px] border border-[#EDEBE9] bg-white p-2">
      <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={cn("mt-0.5 truncate text-xs", mono && "font-mono", strong ? "font-bold" : "font-medium")} style={{ color: OFFICE.text }}>{value}</div>
    </div>
  );
}

function LifecycleActionDialog({ action, label, asset, pending, onClose, onSubmit }: {
  action: string;
  label: string;
  asset: Asset;
  pending: boolean;
  onClose: () => void;
  onSubmit: (payload: any) => void;
}) {
  const [assignTo, setAssignTo] = useState("");
  const [expectedReturn, setExpectedReturn] = useState("");
  const [location, setLocation] = useState("none");
  const [newAssignee, setNewAssignee] = useState("");
  const [disposalValue, setDisposalValue] = useState("");
  const [disposedTo, setDisposedTo] = useState("");
  const [notes, setNotes] = useState("");

  const locsQ = useQuery({ queryKey: ["asset-locations"], queryFn: () => api.get<{ items: MasterItem[] }>("/api/assets/locations") });
  const dep = (asset as any).depreciationInfo;
  const dv = Number(disposalValue) || 0;
  const gainLoss = dep ? Math.round((dv - dep.bookValue) * 100) / 100 : null;

  const needsAssignee = action === "checkout";
  const needsTransfer = action === "transfer";
  const needsDispose = action === "dispose";
  const isConfirmOnly = action === "retire" || action === "repair-start";

  const submit = () => {
    if (needsAssignee && !assignTo.trim()) { toast.error("Assignee name is required"); return; }
    if (needsDispose && !disposalValue) { toast.error("Disposal value is required"); return; }
    if (action === "checkout") return onSubmit({ assignTo: assignTo.trim(), expectedReturn: expectedReturn || null, notes: notes || null });
    if (action === "transfer") {
      if (location === "none" && !newAssignee.trim()) { toast.error("Choose a location or assignee"); return; }
      return onSubmit({ location: location === "none" ? undefined : location, assignedTo: newAssignee.trim() || undefined, notes: notes || null });
    }
    if (action === "dispose") return onSubmit({ disposalValue: dv, disposedTo: disposedTo.trim() || null, notes: notes || null });
    return onSubmit({ notes: notes || null });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-[4px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            {label} — <span className="font-mono text-sm" style={{ color: OFFICE.primary }}>{asset.tag}</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {action === "checkout" && "Assign this asset to a person. The asset status becomes In Use."}
            {action === "transfer" && "Move the asset to another location and/or person."}
            {action === "retire" && "Retire the asset — it stays in the register but leaves active circulation."}
            {action === "dispose" && "Permanently dispose. Gain/loss is computed against the current book value."}
            {action === "repair-start" && "Mark the asset as Under Repair."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {needsAssignee && (
            <>
              <div>
                <Label className="text-xs">Assign to *</Label>
                <Input value={assignTo} onChange={(e) => setAssignTo(e.target.value)} placeholder="Person or team name" className="mt-1 rounded-[4px] text-sm" />
              </div>
              <div>
                <Label className="text-xs">Expected return</Label>
                <Input type="date" value={expectedReturn} onChange={(e) => setExpectedReturn(e.target.value)} className="mt-1 rounded-[4px] text-sm" />
              </div>
            </>
          )}
          {needsTransfer && (
            <>
              <div>
                <Label className="text-xs">New location</Label>
                <Select value={location} onValueChange={setLocation}>
                  <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    <SelectItem value="none">— Unchanged —</SelectItem>
                    {(locsQ.data?.items || []).map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Reassign to</Label>
                <Input value={newAssignee} onChange={(e) => setNewAssignee(e.target.value)} placeholder={asset.assignedTo || "Unassigned"} className="mt-1 rounded-[4px] text-sm" />
              </div>
            </>
          )}
          {needsDispose && (
            <>
              <div className="rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8] p-2.5 text-xs">
                Current book value: <strong>{money(dep?.bookValue)}</strong> ({dep?.method})
              </div>
              <div>
                <Label className="text-xs">Disposal / sale value (USD) *</Label>
                <Input type="number" min="0" step="0.01" value={disposalValue} onChange={(e) => setDisposalValue(e.target.value)} className="mt-1 rounded-[4px] text-sm" />
              </div>
              {gainLoss !== null && (
                <div className="text-xs font-medium" style={{ color: gainLoss >= 0 ? OFFICE.success : OFFICE.danger }}>
                  {gainLoss >= 0 ? "Gain" : "Loss"} on disposal: {money(Math.abs(gainLoss))}
                </div>
              )}
              <div>
                <Label className="text-xs">Disposed to</Label>
                <Input value={disposedTo} onChange={(e) => setDisposedTo(e.target.value)} placeholder="Buyer / recycler (optional)" className="mt-1 rounded-[4px] text-sm" />
              </div>
            </>
          )}
          {isConfirmOnly && (
            <div className="rounded-[4px] border border-[#FFF4CE] bg-[#FFF4CE]/40 p-2.5 text-xs" style={{ color: "#806B00" }}>
              {action === "retire"
                ? "The asset will be marked Retired and unassigned. Its history is preserved."
                : "The asset will be marked Under Repair. Use Repair Done when it returns to service."}
            </div>
          )}
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional context recorded in history" className="mt-1 rounded-[4px] text-sm" />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-[4px]" onClick={onClose}>Cancel</Button>
          <Button className={cn("rounded-[4px]", action === "dispose" && "bg-[#A4262C] hover:bg-[#A4262C]/90")} style={action !== "dispose" ? { backgroundColor: OFFICE.primary } : undefined} onClick={submit} disabled={pending}>
            {pending ? "Working…" : `Confirm ${label}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════
// Lifecycle center (tenant-wide actions + activity feed)
// ═══════════════════════════════════════════════════════════════

function LifecycleView() {
  const qc = useQueryClient();
  const perms = useAssetRole();
  const [selected, setSelected] = useState<Asset | null>(null);
  const [action, setAction] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const assetsQ = useQuery({
    queryKey: ["assets-list", "lifecycle-picker", search],
    queryFn: () => api.get<{ items: Asset[] }>(`/api/assets?limit=50&q=${encodeURIComponent(search)}`),
  });
  const eventsQ = useQuery({
    queryKey: ["asset-events"],
    queryFn: () => api.get<{ items: AssetEvent[] }>("/api/assets/events?limit=50"),
  });
  const dashQ = useQuery({ queryKey: ["assets-dashboard"], queryFn: () => api.get<DashboardData>("/api/assets/dashboard") });

  const dueReturns = useMemo(() => {
    return (assetsQ.data?.items || []).filter((a) => a.expectedReturn && a.status === "in-use");
  }, [assetsQ.data]);

  const quickMut = useMutation({
    mutationFn: ({ id, act, payload }: { id: string; act: string; payload?: any }) =>
      api.post(`/api/assets/${id}/lifecycle`, { action: act, ...payload }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["assets-list"] });
      qc.invalidateQueries({ queryKey: ["asset-events"] });
      qc.invalidateQueries({ queryKey: ["assets-dashboard"] });
      setSelected(null); setAction(null);
      toast.success("Done");
    },
    onError: (e: any) => toast.error(e.message || "Action failed"),
  });

  return (
    <div className="space-y-4">
      {perms.readOnly && (
        <Card className="rounded-[4px] border-[#FFF4CE] bg-[#FFF4CE]/30"><CardContent className="flex items-center gap-2 p-3 text-xs" style={{ color: "#806B00" }}>
          <ShieldCheck className="h-4 w-4" /> Auditor role — lifecycle actions are read-only for you.
        </CardContent></Card>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Action panel */}
        <Card className="rounded-[4px] border-[#EDEBE9] lg:col-span-2">
          <CardHeader className="p-4 pb-2"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Quick Actions</CardTitle></CardHeader>
          <CardContent className="space-y-3 p-4 pt-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find an asset…" className="rounded-[4px] pl-8 text-sm" />
            </div>
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {(assetsQ.data?.items || []).filter((a) => a.status !== "retired").slice(0, 30).map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelected(selected?.id === a.id ? null : a)}
                  className={cn("flex w-full items-center gap-2 rounded-[4px] border p-2 text-left transition-colors", selected?.id === a.id ? "border-[#0078D4] bg-[#DEECF9]/40" : "border-[#EDEBE9] hover:bg-[#F3F2F1]/60")}
                >
                  <Package className="h-3.5 w-3.5 shrink-0 text-[#605E5C]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium" style={{ color: OFFICE.text }}>{a.name}</div>
                    <div className="text-[10px] text-muted-foreground">{a.tag} · {a.locationName || "no location"}</div>
                  </div>
                  <StatusBadge status={a.status} />
                </button>
              ))}
            </div>
            {selected && perms.canLifecycle && (
              <div className="grid grid-cols-2 gap-1.5 border-t border-[#EDEBE9] pt-3">
                <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => setAction("checkout")}><LogOut className="mr-1 h-3.5 w-3.5" /> Check Out</Button>
                <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => setAction("checkin")}><LogIn className="mr-1 h-3.5 w-3.5" /> Check In</Button>
                <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => setAction("transfer")}><ArrowLeftRight className="mr-1 h-3.5 w-3.5" /> Transfer</Button>
                <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => setAction("repair-start")}><Wrench className="mr-1 h-3.5 w-3.5" /> Repair</Button>
                {perms.canDispose && (
                  <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs" onClick={() => setAction("retire")}><Archive className="mr-1 h-3.5 w-3.5" /> Retire</Button>
                )}
                {perms.canDispose && (
                  <Button size="sm" variant="outline" className="h-8 rounded-[4px] text-xs text-[#A4262C]" onClick={() => setAction("dispose")}><Trash2 className="mr-1 h-3.5 w-3.5" /> Dispose</Button>
                )}
              </div>
            )}
            {selected && !perms.canLifecycle && (
              <div className="border-t border-[#EDEBE9] pt-3 text-xs text-muted-foreground">Your role cannot perform lifecycle actions.</div>
            )}
          </CardContent>
        </Card>

        {/* Overdue returns */}
        <Card className="rounded-[4px] border-[#EDEBE9] lg:col-span-3">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <Clock className="h-4 w-4 text-[#FFB900]" /> Checked Out — Expected Returns
            </CardTitle>
          </CardHeader>
          <CardContent className="max-h-44 space-y-1.5 overflow-y-auto p-4 pt-2">
            {dueReturns.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-4 text-center text-xs text-muted-foreground">Nothing checked out with a return date.</div>
            ) : dueReturns.map((a) => {
              const days = daysUntil(a.expectedReturn);
              const overdue = days !== null && days < 0;
              return (
                <div key={a.id} className={cn("flex items-center gap-2 rounded-[4px] border p-2", overdue ? "border-[#FDE7E9] bg-[#FDE7E9]/30" : "border-[#EDEBE9]")}>
                  <Package className={cn("h-3.5 w-3.5 shrink-0", overdue ? "text-[#A4262C]" : "text-[#605E5C]")} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium" style={{ color: OFFICE.text }}>{a.name} <span className="font-mono text-[10px]">{a.tag}</span></div>
                    <div className="text-[10px] text-muted-foreground">with {a.assignedTo} · due {fmtDate(a.expectedReturn)}</div>
                  </div>
                  {overdue ? <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: "#FDE7E9", color: OFFICE.danger }}>{Math.abs(days!)}d overdue</Badge>
                    : <span className="text-[10px] text-muted-foreground">in {days}d</span>}
                  {perms.canLifecycle && (
                    <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[10px]" onClick={() => quickMut.mutate({ id: a.id, act: "checkin" })}>Check In</Button>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Activity feed */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4 pb-2"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Lifecycle Activity</CardTitle></CardHeader>
        <CardContent className="max-h-96 space-y-1.5 overflow-y-auto p-4 pt-2">
          {eventsQ.isLoading ? (
            Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-[4px]" />)
          ) : (eventsQ.data?.items || []).length === 0 ? (
            <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-6 text-center text-xs text-muted-foreground">No lifecycle events yet.</div>
          ) : (eventsQ.data?.items || []).map((e) => {
            const meta = EVENT_META[e.type] || { label: e.type, icon: Activity, color: "#605E5C" };
            const Icon = meta.icon;
            return (
              <div key={e.id} className="flex items-center gap-2 rounded-[4px] border border-[#EDEBE9] p-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px]" style={{ backgroundColor: `${meta.color}15` }}>
                  <Icon className="h-3.5 w-3.5" style={{ color: meta.color }} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs" style={{ color: OFFICE.text }}>
                    <span className="font-medium">{meta.label}</span> · <span className="font-mono text-[10px]">{e.assetTag}</span>
                    {e.toValue ? <span className="text-muted-foreground"> — {e.toValue}</span> : null}
                  </div>
                  <div className="text-[10px] text-muted-foreground">{e.actor || "system"} · {relTime(e.createdAt)}{e.notes ? ` · ${e.notes}` : ""}</div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {selected && action && (
        <LifecycleActionDialog
          action={action}
          label={EVENT_META[action]?.label || action}
          asset={selected}
          pending={quickMut.isPending}
          onClose={() => setAction(null)}
          onSubmit={(payload) => quickMut.mutate({ id: selected.id, act: action, payload })}
        />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Maintenance view (work orders)
// ═══════════════════════════════════════════════════════════════

function MaintenanceView() {
  const qc = useQueryClient();
  const perms = useAssetRole();
  const [statusFilter, setStatusFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [completeWo, setCompleteWo] = useState<WorkOrder | null>(null);

  const woQ = useQuery({
    queryKey: ["asset-maintenance", statusFilter],
    queryFn: () => api.get<{ items: WorkOrder[] }>(`/api/assets/maintenance?status=${statusFilter}`),
  });
  const dashQ = useQuery({ queryKey: ["assets-dashboard"], queryFn: () => api.get<DashboardData>("/api/assets/dashboard") });

  const createMut = useMutation({
    mutationFn: (payload: any) => api.post("/api/assets/maintenance", payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["asset-maintenance"] });
      qc.invalidateQueries({ queryKey: ["assets-dashboard"] });
      setCreateOpen(false);
      toast.success("Work order created");
    },
    onError: (e: any) => toast.error(e.message || "Failed to create"),
  });

  const completeMut = useMutation({
    mutationFn: ({ id, cost, notes }: { id: string; cost: number; notes?: string }) =>
      api.put(`/api/assets/maintenance/${id}`, { status: "completed", cost, notes }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["asset-maintenance"] });
      qc.invalidateQueries({ queryKey: ["assets-dashboard"] });
      qc.invalidateQueries({ queryKey: ["asset-detail"] });
      setCompleteWo(null);
      toast.success("Work order completed");
    },
    onError: (e: any) => toast.error(e.message || "Failed to complete"),
  });

  const items = woQ.data?.items || [];
  const totalCost = items.reduce((s, m) => s + (m.cost || 0), 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Wrench} label="Open Work Orders" value={String(dashQ.data?.pendingMaintenance ?? "—")} hint={dashQ.data?.overdueMaintenance ? `${dashQ.data.overdueMaintenance} overdue` : "on schedule"} accent="#FFB900" />
        <StatCard icon={ClipboardList} label="Total Records" value={String(items.length)} hint="in current filter" accent={OFFICE.primary} />
        <StatCard icon={DollarSign} label="Maintenance Cost" value={money(totalCost)} hint="sum of listed orders" accent={OFFICE.success} />
      </div>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-[150px] rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex-1" />
          {perms.canWrite && (
            <Button size="sm" className="h-9 rounded-[4px] text-xs" style={{ backgroundColor: OFFICE.primary }} onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" /> New Work Order
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-[#EDEBE9] text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Asset</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                  <th className="px-4 py-2 font-medium">Type</th>
                  <th className="px-4 py-2 font-medium">Date</th>
                  <th className="px-4 py-2 font-medium">Cost</th>
                  <th className="px-4 py-2 font-medium">By</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {woQ.isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => <tr key={i}><td colSpan={8} className="px-4 py-2"><Skeleton className="h-5 w-full" /></td></tr>)
                ) : items.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-10 text-center">
                    <Wrench className="mx-auto mb-2 h-8 w-8 text-[#A19F9D]" />
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>No work orders</div>
                    <div className="text-xs text-muted-foreground">Create one to schedule preventive or corrective work</div>
                  </td></tr>
                ) : items.map((m) => {
                  const days = daysUntil(m.scheduledDate);
                  const overdue = m.status === "scheduled" && days !== null && days < 0;
                  return (
                    <tr key={m.id} className="border-b border-[#F3F2F1]">
                      <td className="px-4 py-2.5">
                        <div className="font-mono text-xs" style={{ color: OFFICE.primary }}>{m.assetTag}</div>
                        <div className="max-w-[160px] truncate text-xs text-muted-foreground">{m.assetName}</div>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-2.5 text-xs" style={{ color: OFFICE.text }}>{m.description || "—"}</td>
                      <td className="px-4 py-2.5"><Badge variant="secondary" className="rounded-[3px] text-[10px]">{m.type}</Badge></td>
                      <td className={cn("px-4 py-2.5 text-xs", overdue ? "font-medium text-[#A4262C]" : "text-muted-foreground")}>
                        {fmtDate(m.completedDate || m.scheduledDate)}{overdue ? " · overdue" : ""}
                      </td>
                      <td className="px-4 py-2.5 text-xs">{money(m.cost)}</td>
                      <td className="max-w-[140px] truncate px-4 py-2.5 text-xs text-muted-foreground">{m.performedBy || "—"}</td>
                      <td className="px-4 py-2.5">
                        <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: m.status === "completed" ? "#DFF6DD" : m.status === "scheduled" ? "#DEECF9" : "#EDEBE9", color: m.status === "completed" ? "#107C10" : m.status === "scheduled" ? "#0078D4" : "#605E5C" }}>
                          {m.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {perms.canWrite && m.status === "scheduled" && (
                          <Button size="sm" variant="outline" className="h-7 rounded-[4px] px-2 text-[10px]" onClick={() => setCompleteWo(m)}>Complete</Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <WorkOrderDialog open={createOpen} onOpenChange={setCreateOpen} onSubmit={(p) => createMut.mutate(p)} pending={createMut.isPending} />
      {completeWo && <CompleteWorkOrderDialog wo={completeWo} pending={completeMut.isPending} onClose={() => setCompleteWo(null)} onSubmit={(cost, notes) => completeMut.mutate({ id: completeWo.id, cost, notes })} />}
    </div>
  );
}

function WorkOrderDialog({ open, onOpenChange, onSubmit, pending }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSubmit: (p: any) => void;
  pending: boolean;
}) {
  const [assetId, setAssetId] = useState("");
  const [type, setType] = useState("preventive");
  const [description, setDescription] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [cost, setCost] = useState("");
  const [performedBy, setPerformedBy] = useState("");

  const assetsQ = useQuery({
    queryKey: ["assets-list", "wo-picker"],
    queryFn: () => api.get<{ items: Asset[] }>("/api/assets?limit=200"),
    enabled: open,
  });

  const submit = () => {
    if (!assetId) { toast.error("Select an asset"); return; }
    if (!description.trim()) { toast.error("Description is required"); return; }
    onSubmit({
      assetId, type,
      description: description.trim(),
      scheduledDate: scheduledDate || null,
      cost: Number(cost) || 0,
      performedBy: performedBy.trim() || null,
      status: "scheduled",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base"><Wrench className="h-4 w-4" style={{ color: OFFICE.primary }} /> New Work Order</DialogTitle>
          <DialogDescription className="text-xs">Schedule preventive or corrective maintenance for an asset.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Asset *</Label>
            <Select value={assetId} onValueChange={setAssetId}>
              <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue placeholder="Select asset" /></SelectTrigger>
              <SelectContent className="max-h-60 rounded-[4px]">
                {(assetsQ.data?.items || []).map((a) => <SelectItem key={a.id} value={a.id}>{a.tag} — {a.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="preventive">Preventive</SelectItem>
                  <SelectItem value="corrective">Corrective</SelectItem>
                  <SelectItem value="inspection">Inspection</SelectItem>
                  <SelectItem value="calibration">Calibration</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Scheduled date</Label>
              <Input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="mt-1 rounded-[4px] text-sm" />
            </div>
          </div>
          <div>
            <Label className="text-xs">Description *</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Oil change & inspection" className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Estimated cost (USD)</Label>
              <Input type="number" min="0" value={cost} onChange={(e) => setCost(e.target.value)} className="mt-1 rounded-[4px] text-sm" />
            </div>
            <div>
              <Label className="text-xs">Performed by</Label>
              <Input value={performedBy} onChange={(e) => setPerformedBy(e.target.value)} placeholder="Vendor / technician" className="mt-1 rounded-[4px] text-sm" />
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="rounded-[4px]" style={{ backgroundColor: OFFICE.primary }} onClick={submit} disabled={pending}>{pending ? "Creating…" : "Create"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CompleteWorkOrderDialog({ wo, pending, onClose, onSubmit }: {
  wo: WorkOrder;
  pending: boolean;
  onClose: () => void;
  onSubmit: (cost: number, notes?: string) => void;
}) {
  const [cost, setCost] = useState(String(wo.cost || ""));
  const [notes, setNotes] = useState("");
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-[4px] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-base">Complete Work Order</DialogTitle>
          <DialogDescription className="text-xs">{wo.assetTag} — {wo.description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Actual cost (USD)</Label>
            <Input type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 rounded-[4px] text-sm" />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-[4px]" onClick={onClose}>Cancel</Button>
          <Button className="rounded-[4px] bg-[#107C10] hover:bg-[#107C10]/90" onClick={() => onSubmit(Number(cost) || 0, notes || undefined)} disabled={pending}>
            {pending ? "Saving…" : "Mark Completed"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════
// Master data (categories / locations / suppliers / departments)
// ═══════════════════════════════════════════════════════════════

const MASTER_SECTIONS = [
  { id: "categories", label: "Categories", singular: "Category", endpoint: "/api/assets/categories", icon: Tag, fields: [{ key: "name", label: "Name", required: true }, { key: "description", label: "Description" }, { key: "color", label: "Color", type: "color" }] },
  { id: "locations", label: "Locations", singular: "Location", endpoint: "/api/assets/locations", icon: MapPin, fields: [{ key: "name", label: "Name", required: true }, { key: "code", label: "Code" }, { key: "address", label: "Address" }, { key: "type", label: "Type", type: "select", options: ["office", "warehouse", "branch", "remote"] }] },
  { id: "suppliers", label: "Suppliers", singular: "Supplier", endpoint: "/api/assets/suppliers", icon: Truck, fields: [{ key: "name", label: "Name", required: true }, { key: "contactName", label: "Contact" }, { key: "email", label: "Email" }, { key: "phone", label: "Phone" }, { key: "website", label: "Website" }] },
  { id: "departments", label: "Departments", singular: "Department", endpoint: "/api/assets/departments", icon: Building2, fields: [{ key: "name", label: "Name", required: true }, { key: "code", label: "Code" }, { key: "manager", label: "Manager" }] },
] as const;

function MasterDataView() {
  const perms = useAssetRole();
  const [section, setSection] = useState<string>("categories");
  const qc = useQueryClient();
  const [editing, setEditing] = useState<MasterItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const spec = MASTER_SECTIONS.find((s) => s.id === section)!;
  const listQ = useQuery({ queryKey: ["asset-master", section], queryFn: () => api.get<{ items: MasterItem[] }>(spec.endpoint) });

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`${spec.endpoint}/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["asset-master"] });
      qc.invalidateQueries({ queryKey: ["asset-categories"] });
      qc.invalidateQueries({ queryKey: ["asset-locations"] });
      toast.success("Deleted");
    },
    onError: (e: any) => toast.error(e.message || "Delete failed"),
  });

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          {MASTER_SECTIONS.map((s) => {
            const Icon = s.icon;
            return (
              <button key={s.id} onClick={() => setSection(s.id)} className={cn("flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors", section === s.id ? "bg-[#0078D4] text-white" : "border border-[#EDEBE9] text-muted-foreground hover:bg-[#F3F2F1]")}>
                <Icon className="h-3.5 w-3.5" /> {s.label}
              </button>
            );
          })}
          <div className="flex-1" />
          {perms.canWrite && (
            <Button size="sm" className="h-9 rounded-[4px] text-xs" style={{ backgroundColor: OFFICE.primary }} onClick={() => { setEditing(null); setCreateOpen(true); }}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Add {spec.singular}
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-[#EDEBE9] text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">Details</th>
                  <th className="px-4 py-2 font-medium">Assets</th>
                  <th className="px-4 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {listQ.isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={4} className="px-4 py-2"><Skeleton className="h-5 w-full" /></td></tr>)
                ) : (listQ.data?.items || []).length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center">
                    <spec.icon className="mx-auto mb-2 h-8 w-8 text-[#A19F9D]" />
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>No {spec.label.toLowerCase()} yet</div>
                  </td></tr>
                ) : (listQ.data?.items || []).map((item) => (
                  <tr key={item.id} className="border-b border-[#F3F2F1]">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2 text-xs font-medium" style={{ color: OFFICE.text }}>
                        {item.color && <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />}
                        {item.name}
                        {item.code && <span className="font-mono text-[10px] text-muted-foreground">{item.code}</span>}
                      </div>
                    </td>
                    <td className="max-w-[320px] truncate px-4 py-2.5 text-xs text-muted-foreground">
                      {item.description || item.address || item.manager || item.contactName || item.email || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-xs">{item.assetCount ?? "—"}</td>
                    <td className="px-4 py-2.5 text-right">
                      {perms.canWrite && (
                        <Button size="sm" variant="ghost" className="h-7 rounded-[4px] px-2" onClick={() => { setEditing(item); setCreateOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                      )}
                      {perms.canDelete && (
                        <Button size="sm" variant="ghost" className="h-7 rounded-[4px] px-2 text-[#A4262C]" onClick={() => {
                          if (window.confirm(`Delete "${item.name}"? This cannot be undone.`)) deleteMut.mutate(item.id);
                        }}><Trash2 className="h-3.5 w-3.5" /></Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <MasterItemDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        spec={spec}
        editing={editing}
      />
    </div>
  );
}

function MasterItemDialog({ open, onOpenChange, spec, editing }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  spec: (typeof MASTER_SECTIONS)[number];
  editing: MasterItem | null;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (editing) {
      const f: Record<string, string> = {};
      spec.fields.forEach((fd) => { f[fd.key] = editing[fd.key] !== undefined && editing[fd.key] !== null ? String(editing[fd.key]) : ""; });
      setForm(f);
    } else {
      const f: Record<string, string> = {};
      spec.fields.forEach((fd) => { f[fd.key] = fd.type === "select" ? fd.options![0] : fd.type === "color" ? "#107C10" : ""; });
      setForm(f);
    }
  }, [open, editing, spec]);

  const saveMut = useMutation({
    mutationFn: (payload: Record<string, string>) =>
      editing ? api.put(`${spec.endpoint}/${editing.id}`, payload) : api.post(spec.endpoint, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["asset-master"] });
      qc.invalidateQueries({ queryKey: ["asset-categories"] });
      qc.invalidateQueries({ queryKey: ["asset-locations"] });
      qc.invalidateQueries({ queryKey: ["asset-suppliers"] });
      qc.invalidateQueries({ queryKey: ["asset-departments"] });
      toast.success(editing ? "Updated" : "Created");
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message || "Save failed"),
  });

  const submit = () => {
    const nameField = spec.fields.find((f) => f.required)!;
    if (!form[nameField.key]?.trim()) { toast.error(`${nameField.label} is required`); return; }
    saveMut.mutate(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">{editing ? `Edit ${spec.singular}` : `Add ${spec.singular}`}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {spec.fields.map((f) => (
            <div key={f.key}>
              <Label className="text-xs">{f.label}{f.required ? " *" : ""}</Label>
              {f.type === "select" ? (
                <Select value={form[f.key] || f.options![0]} onValueChange={(v) => setForm((s) => ({ ...s, [f.key]: v }))}>
                  <SelectTrigger className="mt-1 rounded-[4px] text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    {f.options!.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : f.type === "color" ? (
                <div className="mt-1 flex items-center gap-2">
                  <input type="color" value={form[f.key] || "#107C10"} onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))} className="h-9 w-12 cursor-pointer rounded-[4px] border border-[#EDEBE9]" />
                  <span className="font-mono text-xs text-muted-foreground">{form[f.key]}</span>
                </div>
              ) : (
                <Input value={form[f.key] || ""} onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))} className="mt-1 rounded-[4px] text-sm" />
              )}
            </div>
          ))}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="rounded-[4px]" style={{ backgroundColor: OFFICE.primary }} onClick={submit} disabled={saveMut.isPending}>{saveMut.isPending ? "Saving…" : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════
// Reports view
// ═══════════════════════════════════════════════════════════════

function ReportsView() {
  const [filters, setFilters] = useState({ q: "", status: "all", category: "all", location: "all", condition: "all", department: "all" });
  const catsQ = useQuery({ queryKey: ["asset-categories"], queryFn: () => api.get<{ items: MasterItem[] }>("/api/assets/categories") });
  const locsQ = useQuery({ queryKey: ["asset-locations"], queryFn: () => api.get<{ items: MasterItem[] }>("/api/assets/locations") });
  const depsQ = useQuery({ queryKey: ["asset-departments"], queryFn: () => api.get<{ items: MasterItem[] }>("/api/assets/departments") });

  const params = useMemo(() => {
    const p = new URLSearchParams({ limit: "1000" });
    if (filters.q) p.set("q", filters.q);
    if (filters.status !== "all") p.set("status", filters.status);
    if (filters.category !== "all") p.set("category", filters.category);
    if (filters.location !== "all") p.set("location", filters.location);
    if (filters.condition !== "all") p.set("condition", filters.condition);
    if (filters.department !== "all") p.set("department", filters.department);
    return p;
  }, [filters]);

  const reportQ = useQuery({
    queryKey: ["asset-report", params.toString()],
    queryFn: () => api.get<{ items: Asset[]; total: number }>(`/api/assets?${params.toString()}`),
  });

  const items = reportQ.data?.items || [];
  const totals = useMemo(() => ({
    count: items.length,
    purchase: items.reduce((s, a) => s + (a.purchaseValue || 0), 0),
    book: items.reduce((s, a) => s + (a.bookValue || 0), 0),
  }), [items]);

  const exportCsv = async () => {
    const res = await fetch(`/api/assets/export?${params.toString()}`);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `asset-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("CSV exported — opens in Excel");
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <Input value={filters.q} onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))} placeholder="Search…" className="h-9 min-w-[160px] flex-1 rounded-[4px] text-sm" />
          <Select value={filters.status} onValueChange={(v) => setFilters((f) => ({ ...f, status: v }))}>
            <SelectTrigger className="h-9 w-[120px] rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]"><SelectItem value="all">Status: all</SelectItem>{STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_META[s].label}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={filters.category} onValueChange={(v) => setFilters((f) => ({ ...f, category: v }))}>
            <SelectTrigger className="h-9 w-[140px] rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]"><SelectItem value="all">Category: all</SelectItem>{(catsQ.data?.items || []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={filters.location} onValueChange={(v) => setFilters((f) => ({ ...f, location: v }))}>
            <SelectTrigger className="h-9 w-[140px] rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]"><SelectItem value="all">Location: all</SelectItem>{(locsQ.data?.items || []).map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={filters.department} onValueChange={(v) => setFilters((f) => ({ ...f, department: v }))}>
            <SelectTrigger className="h-9 w-[140px] rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]"><SelectItem value="all">Dept: all</SelectItem>{(depsQ.data?.items || []).map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={filters.condition} onValueChange={(v) => setFilters((f) => ({ ...f, condition: v }))}>
            <SelectTrigger className="h-9 w-[120px] rounded-[4px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]"><SelectItem value="all">Condition: all</SelectItem>{CONDITIONS.map((c) => <SelectItem key={c} value={c}>{CONDITION_META[c].label}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="h-9 rounded-[4px] text-xs" onClick={exportCsv}><Download className="mr-1 h-3.5 w-3.5" /> Export CSV</Button>
          <Button variant="outline" size="sm" className="h-9 rounded-[4px] text-xs" onClick={() => window.print()}><Printer className="mr-1 h-3.5 w-3.5" /> Print / PDF</Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Package} label="Assets" value={String(totals.count)} accent={OFFICE.primary} />
        <StatCard icon={DollarSign} label="Total Cost" value={money(totals.purchase, true)} accent={OFFICE.success} />
        <StatCard icon={TrendingDown} label="Total Book Value" value={money(totals.book, true)} accent="#5C2D91" />
      </div>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="max-h-[480px] overflow-auto p-0">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-[#EDEBE9] text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2 font-medium">Tag</th>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Category</th>
                <th className="px-4 py-2 font-medium">Location</th>
                <th className="px-4 py-2 font-medium">Dept</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 text-right font-medium">Cost</th>
                <th className="px-4 py-2 text-right font-medium">Book</th>
              </tr>
            </thead>
            <tbody>
              {reportQ.isLoading ? (
                Array.from({ length: 8 }).map((_, i) => <tr key={i}><td colSpan={8} className="px-4 py-2"><Skeleton className="h-5 w-full" /></td></tr>)
              ) : items.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-muted-foreground">No assets match the filters.</td></tr>
              ) : items.map((a) => (
                <tr key={a.id} className="border-b border-[#F3F2F1]">
                  <td className="px-4 py-2 font-mono text-xs" style={{ color: OFFICE.primary }}>{a.tag}</td>
                  <td className="max-w-[200px] truncate px-4 py-2 text-xs" style={{ color: OFFICE.text }}>{a.name}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">{a.categoryName || "—"}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">{a.locationName || "—"}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">{a.departmentName || "—"}</td>
                  <td className="px-4 py-2"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-2 text-right text-xs">{money(a.purchaseValue)}</td>
                  <td className="px-4 py-2 text-right text-xs font-semibold">{money(a.bookValue)}</td>
                </tr>
              ))}
            </tbody>
            {items.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-[#EDEBE9] bg-[#FAF9F8]">
                  <td colSpan={6} className="px-4 py-2 text-xs font-semibold" style={{ color: OFFICE.text }}>Total ({items.length} assets)</td>
                  <td className="px-4 py-2 text-right text-xs font-bold">{money(totals.purchase)}</td>
                  <td className="px-4 py-2 text-right text-xs font-bold">{money(totals.book)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Import view (CSV → validate → preview → commit)
// ═══════════════════════════════════════════════════════════════

interface ImportRow {
  tag?: string; name?: string; category?: string; location?: string; status?: string;
  condition?: string; serial?: string; manufacturer?: string; model?: string;
  assignedTo?: string; purchaseDate?: string; purchaseValue?: string; notes?: string;
}
interface ImportResult {
  mode: string;
  summary: { total: number; valid: number; errors: number; duplicates: number; inserted?: number; skipped?: number };
  valid?: ImportRow[];
  errors?: { row: number; field?: string; message: string }[];
  duplicates?: { row: number; field: string; value: string }[];
}

function ImportView() {
  const perms = useAssetRole();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [raw, setRaw] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [parsing, setParsing] = useState(false);

  const validateMut = useMutation({
    mutationFn: (rows: ImportRow[]) => api.post<ImportResult>("/api/assets/import", { rows }),
    onSuccess: (d) => setResult(d),
    onError: (e: any) => toast.error(e.message || "Validation failed"),
  });

  const commitMut = useMutation({
    mutationFn: (rows: ImportRow[]) => api.post<ImportResult>("/api/assets/import", { rows, commit: true }),
    onSuccess: (d) => {
      setResult(d);
      qc.invalidateQueries({ queryKey: ["assets-list"] });
      qc.invalidateQueries({ queryKey: ["assets-dashboard"] });
      qc.invalidateQueries({ queryKey: ["asset-audit"] });
      toast.success(`Imported ${d.summary.inserted ?? 0} assets`);
    },
    onError: (e: any) => toast.error(e.message || "Import failed"),
  });

  const handleText = (text: string) => {
    setRaw(text);
    setParsing(true);
    setResult(null);
    try {
      const rows = parseCsv(text);
      if (rows.length < 2) { toast.error("CSV needs a header row and at least one data row"); setParsing(false); return; }
      const header = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, ""));
      const keyMap: Record<string, string> = {
        tag: "tag", assettag: "tag", name: "name", assetname: "name", category: "category",
        location: "location", status: "status", condition: "condition", serial: "serial",
        serialnumber: "serial", manufacturer: "manufacturer", brand: "manufacturer", model: "model",
        assignedto: "assignedTo", purchaseDate: "purchaseDate", purchasedate: "purchaseDate",
        purchasevalue: "purchaseValue", cost: "purchaseValue", notes: "notes",
      };
      const data: ImportRow[] = rows.slice(1).map((r) => {
        const obj: ImportRow = {};
        header.forEach((h, i) => {
          const mapped = keyMap[h];
          if (mapped && r[i] !== undefined && r[i] !== "") (obj as any)[mapped] = r[i].trim();
        });
        return obj;
      });
      if (data.length === 0) { toast.error("No data rows found"); setParsing(false); return; }
      validateMut.mutate(data);
    } catch {
      toast.error("Could not parse CSV");
    }
    setParsing(false);
  };

  const onFile = (f: File | null) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => handleText(String(reader.result || ""));
    reader.readAsText(f);
  };

  if (perms.readOnly) {
    return <Card className="rounded-[4px] border-[#EDEBE9]"><CardContent className="p-8 text-center text-sm text-muted-foreground">Import requires Manager or Admin role.</CardContent></Card>;
  }

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <Upload className="h-4 w-4" style={{ color: OFFICE.primary }} /> Bulk Import Assets
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-2">
          <div className="text-xs text-muted-foreground">
            Upload or paste a CSV. Columns (header row required): <code className="rounded bg-[#F3F2F1] px-1 py-0.5 font-mono text-[10px]">tag, name, category, location, status, condition, serial, manufacturer, model, assignedTo, purchaseDate, purchaseValue, notes</code>.
            Category and location are matched by name. Duplicates (existing or in-file tag/serial) are flagged — duplicates are never inserted.
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="rounded-[4px]" onClick={() => fileRef.current?.click()}>
              <FileSpreadsheet className="mr-1.5 h-4 w-4" /> Choose CSV file
            </Button>
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0] || null)} />
            {raw && (
              <Button variant="outline" className="rounded-[4px]" onClick={() => { setRaw(""); setResult(null); }}>
                <X className="mr-1.5 h-4 w-4" /> Clear
              </Button>
            )}
          </div>
          <Textarea
            rows={5}
            value={raw}
            onChange={(e) => handleText(e.target.value)}
            placeholder={"tag,name,category,location,status,purchaseValue\nLAP-101,Dell Latitude 5440,IT Equipment,HQ — Doha,in-use,950"}
            className="rounded-[4px] font-mono text-xs"
          />
        </CardContent>
      </Card>

      {result && (
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <ScanLine className="h-4 w-4" /> Validation Report
              <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: "#DFF6DD", color: "#107C10" }}>{result.summary.valid} valid</Badge>
              {result.summary.errors > 0 && <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: "#FDE7E9", color: OFFICE.danger }}>{result.summary.errors} errors</Badge>}
              {result.summary.duplicates > 0 && <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: "#FFF4CE", color: "#806B00" }}>{result.summary.duplicates} duplicates</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-4 pt-2">
            {result.mode === "commit" ? (
              <div className="rounded-[4px] border border-[#DFF6DD] bg-[#DFF6DD]/40 p-3 text-xs" style={{ color: OFFICE.success }}>
                <CheckCircle2 className="mr-1 inline h-4 w-4" />
                Committed: <strong>{result.summary.inserted}</strong> assets inserted, {result.summary.skipped} skipped.
              </div>
            ) : (
              <>
                {(result.errors || []).length > 0 && (
                  <div className="max-h-32 space-y-1 overflow-y-auto">
                    {(result.errors || []).map((e, i) => (
                      <div key={i} className="rounded-[4px] border border-[#FDE7E9] bg-[#FDE7E9]/30 p-2 text-xs" style={{ color: OFFICE.danger }}>
                        Row {e.row}{e.field ? ` · ${e.field}` : ""}: {e.message}
                      </div>
                    ))}
                  </div>
                )}
                {(result.duplicates || []).length > 0 && (
                  <div className="max-h-32 space-y-1 overflow-y-auto">
                    {(result.duplicates || []).map((d, i) => (
                      <div key={i} className="rounded-[4px] border border-[#FFF4CE] bg-[#FFF4CE]/30 p-2 text-xs" style={{ color: "#806B00" }}>
                        Row {d.row} · duplicate {d.field}: "{d.value}" already exists — skipped
                      </div>
                    ))}
                  </div>
                )}
                <div className="max-h-52 overflow-y-auto rounded-[4px] border border-[#EDEBE9]">
                  <table className="w-full text-xs">
                    <thead><tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-[10px] uppercase text-muted-foreground">
                      <th className="px-2 py-1.5">Row</th><th className="px-2 py-1.5">Tag</th><th className="px-2 py-1.5">Name</th><th className="px-2 py-1.5">Status</th><th className="px-2 py-1.5">Cost</th>
                    </tr></thead>
                    <tbody>
                      {(result.valid || []).slice(0, 50).map((r, i) => (
                        <tr key={i} className="border-b border-[#F3F2F1]">
                          <td className="px-2 py-1 text-muted-foreground">{r.tag ? "—" : i + 1}</td>
                          <td className="px-2 py-1 font-mono">{r.tag || "(auto)"}</td>
                          <td className="px-2 py-1">{r.name}</td>
                          <td className="px-2 py-1">{r.status}</td>
                          <td className="px-2 py-1">{r.purchaseValue || "0"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Button className="rounded-[4px] bg-[#107C10] hover:bg-[#107C10]/90" onClick={() => commitMut.mutate(result.valid || [])} disabled={commitMut.isPending || (result.summary.valid || 0) === 0}>
                  <Upload className="mr-1.5 h-4 w-4" /> {commitMut.isPending ? "Importing…" : `Import ${result.summary.valid} assets`}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// QR labels view (printable)
// ═══════════════════════════════════════════════════════════════

function LabelsView() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Record<string, Asset>>({});
  const [qrUrls, setQrUrls] = useState<Record<string, string>>({});

  const assetsQ = useQuery({
    queryKey: ["assets-list", "labels", search],
    queryFn: () => api.get<{ items: Asset[] }>(`/api/assets?limit=100&q=${encodeURIComponent(search)}`),
  });

  const selectedList = useMemo(() => Object.values(selected), [selected]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next: Record<string, string> = {};
      for (const a of selectedList.slice(0, 60)) {
        try {
          next[a.id] = await QRCode.toDataURL(`ORYXOS:${a.tag}|${a.name}`, { margin: 1, width: 160 });
        } catch { /* skip */ }
      }
      if (!cancelled) setQrUrls(next);
    })();
    return () => { cancelled = true; };
  }, [selectedList]);

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9] print:hidden">
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search assets to label…" className="rounded-[4px] pl-8 text-sm" />
          </div>
          <Badge variant="secondary" className="rounded-[3px] text-xs">{selectedList.length} selected</Badge>
          <Button variant="outline" size="sm" className="h-9 rounded-[4px] text-xs" onClick={() => setSelected({})} disabled={selectedList.length === 0}>Clear</Button>
          <Button size="sm" className="h-9 rounded-[4px] text-xs" style={{ backgroundColor: OFFICE.primary }} onClick={() => window.print()} disabled={selectedList.length === 0}>
            <Printer className="mr-1 h-3.5 w-3.5" /> Print Labels
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-[4px] border-[#EDEBE9] print:hidden">
        <CardContent className="grid max-h-72 gap-1.5 overflow-y-auto p-3 sm:grid-cols-2 lg:grid-cols-3">
          {(assetsQ.data?.items || []).map((a) => (
            <button
              key={a.id}
              onClick={() => setSelected((s) => { const n = { ...s }; if (n[a.id]) delete n[a.id]; else n[a.id] = a; return n; })}
              className={cn("flex items-center gap-2 rounded-[4px] border p-2 text-left text-xs transition-colors", selected[a.id] ? "border-[#0078D4] bg-[#DEECF9]/40" : "border-[#EDEBE9] hover:bg-[#F3F2F1]/60")}
            >
              <QrCode className="h-3.5 w-3.5 shrink-0 text-[#605E5C]" />
              <span className="truncate font-mono" style={{ color: OFFICE.primary }}>{a.tag}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{a.name}</span>
              {selected[a.id] && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#107C10]" />}
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Print area */}
      <div id="asset-print-area" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {selectedList.length === 0 ? (
          <div className="col-span-full rounded-[4px] border border-dashed border-[#EDEBE9] p-8 text-center text-sm text-muted-foreground print:hidden">
            Select assets above to generate QR labels — then press Print Labels.
          </div>
        ) : selectedList.map((a) => (
          <div key={a.id} className="flex items-center gap-3 rounded-[4px] border-2 border-[#323130] bg-white p-3">
            {qrUrls[a.id] ? (
              <img src={qrUrls[a.id]} alt={`QR code for asset ${a.tag}`} className="h-16 w-16 shrink-0" />
            ) : (
              <div className="h-16 w-16 shrink-0 animate-pulse rounded-[4px] bg-[#EDEBE9]" />
            )}
            <div className="min-w-0">
              <div className="font-mono text-xs font-bold">{a.tag}</div>
              <div className="truncate text-[11px] font-medium">{a.name}</div>
              <div className="text-[9px] text-muted-foreground">{a.locationName || "No location"}</div>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #asset-print-area, #asset-print-area * { visibility: visible; }
          #asset-print-area { position: absolute; inset: 0; padding: 12px; }
        }
      `}</style>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Audit log view
// ═══════════════════════════════════════════════════════════════

function AuditView() {
  const auditQ = useQuery({
    queryKey: ["asset-audit"],
    queryFn: () => api.get<{ items: AuditEntry[] }>("/api/assets/audit?limit=200"),
  });

  const items = auditQ.data?.items || [];

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <ShieldCheck className="h-4 w-4" style={{ color: OFFICE.success }} /> Audit Log
            <Badge variant="secondary" className="rounded-[3px] text-[10px]">server-recorded · not editable</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[560px] overflow-y-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-[#EDEBE9] text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2 font-medium">When</th>
                  <th className="px-4 py-2 font-medium">Actor</th>
                  <th className="px-4 py-2 font-medium">Role</th>
                  <th className="px-4 py-2 font-medium">Action</th>
                  <th className="px-4 py-2 font-medium">Entity</th>
                  <th className="px-4 py-2 font-medium">Changes</th>
                </tr>
              </thead>
              <tbody>
                {auditQ.isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => <tr key={i}><td colSpan={6} className="px-4 py-2"><Skeleton className="h-5 w-full" /></td></tr>)
                ) : items.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center">
                    <ShieldCheck className="mx-auto mb-2 h-8 w-8 text-[#A19F9D]" />
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>No audit entries yet</div>
                    <div className="text-xs text-muted-foreground">Every create, update, delete and lifecycle action is recorded here automatically</div>
                  </td></tr>
                ) : items.map((a) => (
                  <tr key={a.id} className="border-b border-[#F3F2F1]">
                    <td className="whitespace-nowrap px-4 py-2 text-xs text-muted-foreground">{relTime(a.createdAt)}</td>
                    <td className="px-4 py-2 text-xs" style={{ color: OFFICE.text }}>{a.actor || "system"}</td>
                    <td className="px-4 py-2"><Badge variant="secondary" className="rounded-[3px] text-[10px]">{a.role || "—"}</Badge></td>
                    <td className="px-4 py-2">
                      <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: a.action === "delete" ? "#FDE7E9" : a.action === "create" ? "#DFF6DD" : "#DEECF9", color: a.action === "delete" ? OFFICE.danger : a.action === "create" ? OFFICE.success : OFFICE.primary }}>
                        {a.action}
                      </Badge>
                    </td>
                    <td className="px-4 py-2 text-xs text-muted-foreground">{a.entity} · <span className="font-mono text-[10px]">{a.entityTag || a.entityId.slice(0, 12)}</span></td>
                    <td className="max-w-[280px] truncate px-4 py-2 font-mono text-[10px] text-muted-foreground">
                      {(() => { try { const c = JSON.parse(a.changes || "null"); return c ? Object.keys(c).join(", ") || "—" : "—"; } catch { return "—"; } })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
