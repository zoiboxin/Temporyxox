"use client";

import * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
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
  Tooltip as RTooltip,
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
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useAppStore, type PathologyLabSubTab } from "@/stores/app-store";
import {
  EmptyState,
  ModuleHeader,
  ModuleSubTabs,
  OFFICE,
  StatCard,
} from "@/components/oryxos/shared/module-primitives";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Beaker,
  Calendar,
  CheckCircle2,
  Clock,
  Droplet,
  FileText,
  Filter,
  FlaskConical,
  Heart,
  Microscope,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Settings as SettingsIcon,
  Stethoscope,
  TestTube,
  Trash2,
  TrendingUp,
  Users,
  Wrench,
  X,
} from "lucide-react";

// ─── Accent ───────────────────────────────────────────────────
const ACCENT = "#0B9A8B"; // Pathology Lab teal

// ─── Types ────────────────────────────────────────────────────
interface Test {
  id: string;
  code: string;
  name: string;
  category: string;
  sampleType: string;
  department: string;
  method?: string;
  turnaroundHours?: number;
  price?: number;
  referenceRange?: string;
  unit?: string;
  status: string;
  createdAt?: string;
}

interface Patient {
  id: string;
  mrn: string;
  name: string;
  dob: string;
  gender: string;
  phone: string;
  email?: string;
  bloodGroup?: string;
  address?: string;
  createdAt?: string;
  samples?: Sample[];
}

interface Sample {
  id: string;
  sampleId: string;
  patientId: string;
  testId: string;
  collectedBy: string;
  collectedAt: string;
  receivedAt?: string;
  status: string;
  priority: string;
  notes?: string;
  createdAt?: string;
  // joined
  patientName?: string;
  patientMrn?: string;
  testCode?: string;
  testName?: string;
  testCategory?: string;
}

interface Report {
  id: string;
  sampleId: string;
  patientId: string;
  testId: string;
  result: string;
  unit?: string;
  flag: string;
  interpretation?: string;
  technicianId?: string;
  pathologistId?: string;
  verifiedBy?: string | null;
  reportedAt?: string | null;
  status: string;
  createdAt?: string;
  // joined
  patientName?: string;
  patientMrn?: string;
  testCode?: string;
  testName?: string;
  sampleCode?: string;
}

interface Equipment {
  id: string;
  name: string;
  code: string;
  manufacturer: string;
  model: string;
  serial?: string;
  category?: string;
  location: string;
  status: string;
  lastCalibration?: string;
  nextCalibration?: string;
  notes?: string;
  createdAt?: string;
}

interface Reagent {
  id: string;
  name: string;
  code: string;
  manufacturer: string;
  catalogNumber?: string;
  category: string;
  unit: string;
  stockQty: number;
  minQty: number;
  reorderLevel?: number;
  expiryDate: string;
  lotNumber?: string;
  status: string;
  createdAt?: string;
}

interface DashboardData {
  totalTests: number;
  totalPatients: number;
  totalSamples: number;
  pendingSamples: number;
  completedReports: number;
  criticalReports: number;
  equipmentStatus: { name: string; count: number }[];
  reagentAlerts: number;
  recentSamples: Sample[];
  testCategoryBreakdown: { name: string; count: number }[];
  samplesByStatus: { name: string; count: number }[];
  reportsByStatus: { name: string; count: number }[];
  reportsByFlag: { name: string; count: number }[];
}

// ─── Status metadata ──────────────────────────────────────────
const SAMPLE_STATUS_META: Record<string, { label: string; bg: string; text: string }> = {
  collected: { label: "Collected", bg: "#DEECF9", text: "#0078D4" },
  received: { label: "Received", bg: "#EAE3F2", text: "#5C2D91" },
  processing: { label: "Processing", bg: "#FFF4CE", text: "#806B00" },
  completed: { label: "Completed", bg: "#DFF6DD", text: "#107C10" },
  rejected: { label: "Rejected", bg: "#FDE7E9", text: "#A4262C" },
};

const PRIORITY_META: Record<string, { label: string; bg: string; text: string }> = {
  routine: { label: "Routine", bg: "#EDEBE9", text: "#605E5C" },
  urgent: { label: "Urgent", bg: "#FFE7C7", text: "#9C5700" },
  stat: { label: "STAT", bg: "#FDE7E9", text: "#A4262C" },
};

const REPORT_STATUS_META: Record<string, { label: string; bg: string; text: string }> = {
  draft: { label: "Draft", bg: "#EDEBE9", text: "#605E5C" },
  "pending-review": { label: "Pending Review", bg: "#FFF4CE", text: "#806B00" },
  verified: { label: "Verified", bg: "#DEECF9", text: "#0078D4" },
  published: { label: "Published", bg: "#DFF6DD", text: "#107C10" },
  amended: { label: "Amended", bg: "#FDE7E9", text: "#A4262C" },
};

const FLAG_META: Record<string, { label: string; bg: string; text: string }> = {
  normal: { label: "Normal", bg: "#DFF6DD", text: "#107C10" },
  low: { label: "Low", bg: "#FFF4CE", text: "#806B00" },
  high: { label: "High", bg: "#FFE7C7", text: "#9C5700" },
  critical: { label: "Critical", bg: "#FDE7E9", text: "#A4262C" },
  abnormal: { label: "Abnormal", bg: "#EAE3F2", text: "#5C2D91" },
};

const EQUIPMENT_STATUS_META: Record<string, { label: string; bg: string; text: string }> = {
  operational: { label: "Operational", bg: "#DFF6DD", text: "#107C10" },
  maintenance: { label: "Maintenance", bg: "#FFF4CE", text: "#806B00" },
  "calibration-due": { label: "Calibration Due", bg: "#FFE7C7", text: "#9C5700" },
  "out-of-service": { label: "Out of Service", bg: "#FDE7E9", text: "#A4262C" },
};

const REAGENT_STATUS_META: Record<string, { label: string; bg: string; text: string }> = {
  "in-stock": { label: "In Stock", bg: "#DFF6DD", text: "#107C10" },
  "low-stock": { label: "Low Stock", bg: "#FFF4CE", text: "#806B00" },
  "out-of-stock": { label: "Out of Stock", bg: "#FDE7E9", text: "#A4262C" },
  expired: { label: "Expired", bg: "#323130", text: "#FFFFFF" },
};

const ACTIVE_STATUS_META: Record<string, { label: string; bg: string; text: string }> = {
  active: { label: "Active", bg: "#DFF6DD", text: "#107C10" },
  inactive: { label: "Inactive", bg: "#EDEBE9", text: "#605E5C" },
};

const TEST_CATEGORIES = [
  "Hematology",
  "Biochemistry",
  "Microbiology",
  "Serology",
  "Clinical Pathology",
  "Immunoassay",
];

const CATEGORY_COLORS: Record<string, string> = {
  Hematology: "#D83B01",
  Biochemistry: "#0078D4",
  Microbiology: "#5C2D91",
  Serology: "#107C10",
  "Clinical Pathology": "#008575",
  Immunoassay: "#6264A7",
};

const STATUS_BAR_COLORS: Record<string, string> = {
  collected: "#0078D4",
  received: "#6264A7",
  processing: "#FFB900",
  completed: "#107C10",
  rejected: "#A4262C",
};

const FLAG_DOT_COLORS: Record<string, string> = {
  normal: "#107C10",
  low: "#FFB900",
  high: "#9C5700",
  critical: "#A4262C",
  abnormal: "#5C2D91",
};

const SUB_TABS = [
  { id: "dashboard" as const, label: "Dashboard", icon: BarChart3 },
  { id: "tests" as const, label: "Tests", icon: TestTube },
  { id: "samples" as const, label: "Samples", icon: FlaskConical },
  { id: "reports" as const, label: "Reports", icon: FileText },
  { id: "patients" as const, label: "Patients", icon: Users },
  { id: "equipment" as const, label: "Equipment", icon: Microscope },
  { id: "reagents" as const, label: "Reagents", icon: Beaker },
  { id: "settings" as const, label: "Settings", icon: SettingsIcon },
];

// ─── Helpers ──────────────────────────────────────────────────
function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function fmtDate(s?: string | null) {
  if (!s) return "—";
  try {
    return new Date(s).toLocaleDateString();
  } catch {
    return s;
  }
}

function fmtDateTime(s?: string | null) {
  if (!s) return "—";
  try {
    return new Date(s).toLocaleString();
  } catch {
    return s;
  }
}

function badge(meta: Record<string, { label: string; bg: string; text: string }>, key: string) {
  const m = meta[key] || { label: key, bg: "#EDEBE9", text: "#605E5C" };
  return (
    <Badge
      variant="secondary"
      className="rounded-[3px] whitespace-nowrap"
      style={{ backgroundColor: m.bg, color: m.text }}
    >
      {m.label}
    </Badge>
  );
}

// ─── Toolbar action hook ──────────────────────────────────────
function useToolbarAction(module: string, onAction: () => void) {
  const ref = useRef(onAction);
  useEffect(() => {
    ref.current = onAction;
  });
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === module) ref.current();
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, [module]);
}

// ─── Loading skeleton ─────────────────────────────────────────
function TableSkeleton({ cols = 6, rows = 5 }: { cols?: number; rows?: number }) {
  return (
    <div className="space-y-2 p-2">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-3">
          {Array.from({ length: cols }).map((_, c) => (
            <div
              key={c}
              className="h-7 flex-1 animate-pulse rounded-[4px] bg-[#FAF9F8]"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// MAIN MODULE
// ══════════════════════════════════════════════════════════════
export function PathologyLabModule() {
  const { pathologyLabSubTab, setPathologyLabSubTab } = useAppStore();
  const qc = useQueryClient();

  // Toolbar primary action (label says "Refresh" — invalidate all pathology queries)
  useToolbarAction("pathology-lab", () => {
    qc.invalidateQueries({ queryKey: ["pathology"] });
    toast.success("Pathology Lab data refreshed");
  });

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={Microscope}
        accent={ACCENT}
        title="Pathology Lab"
        description="Manage lab tests, samples, reports, patients, equipment and reagents."
        actions={
          <Button
            onClick={() => qc.invalidateQueries({ queryKey: ["pathology"] })}
            className="rounded-[4px] bg-[#0B9A8B] hover:bg-[#087A6E]"
          >
            <Activity className="h-4 w-4" /> Refresh
          </Button>
        }
      />

      <ModuleSubTabs
        tabs={SUB_TABS}
        value={pathologyLabSubTab}
        onChange={(t: PathologyLabSubTab) => setPathologyLabSubTab(t)}
        layoutId="pathology-tab-active"
      />

      <motion.div
        key={pathologyLabSubTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {pathologyLabSubTab === "dashboard" && <DashboardView />}
        {pathologyLabSubTab === "tests" && <TestsView />}
        {pathologyLabSubTab === "samples" && <SamplesView />}
        {pathologyLabSubTab === "reports" && <ReportsView />}
        {pathologyLabSubTab === "patients" && <PatientsView />}
        {pathologyLabSubTab === "equipment" && <EquipmentView />}
        {pathologyLabSubTab === "reagents" && <ReagentsView />}
        {pathologyLabSubTab === "settings" && <SettingsView />}
        {pathologyLabSubTab === "reports-print" && <ReportsPrintView />}
      </motion.div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// DASHBOARD VIEW
// ══════════════════════════════════════════════════════════════
function DashboardView() {
  const { data: dash, isLoading } = useQuery({
    queryKey: ["pathology", "dashboard"],
    queryFn: () => api.get<DashboardData>("/api/pathology/dashboard"),
    refetchInterval: 30000,
  });

  const { data: critData } = useQuery({
    queryKey: ["pathology", "reports", { flag: "critical" }],
    queryFn: () => api.get<{ items: Report[] }>("/api/pathology/reports?flag=critical"),
  });

  if (isLoading || !dash) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[88px] animate-pulse rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8]" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-[280px] animate-pulse rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8]" />
          <div className="h-[280px] animate-pulse rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8]" />
        </div>
      </div>
    );
  }

  const criticalReports = critData?.items ?? [];
  const recent = (dash.recentSamples ?? []).slice(0, 5);

  return (
    <div className="space-y-4">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={TestTube} label="Total Tests" value={dash.totalTests} accent={ACCENT} />
        <StatCard icon={Users} label="Patients" value={dash.totalPatients} accent="#0078D4" />
        <StatCard icon={FlaskConical} label="Pending Samples" value={dash.pendingSamples} accent="#FFB900" />
        <StatCard icon={CheckCircle2} label="Completed Reports" value={dash.completedReports} accent="#107C10" />
        <StatCard icon={AlertTriangle} label="Critical Reports" value={dash.criticalReports} accent="#A4262C" />
        <StatCard icon={Beaker} label="Reagent Alerts" value={dash.reagentAlerts} accent="#D83B01" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
              Samples by Status
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={dash.samplesByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#605E5C" }} angle={-15} textAnchor="end" height={50} interval={0} />
                <YAxis tick={{ fontSize: 10, fill: "#605E5C" }} allowDecimals={false} />
                <RTooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {dash.samplesByStatus.map((s) => (
                    <Cell key={s.name} fill={STATUS_BAR_COLORS[s.name] || "#0B9A8B"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
              Tests by Category
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={dash.testCategoryBreakdown}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {dash.testCategoryBreakdown.map((c) => (
                    <Cell key={c.name} fill={CATEGORY_COLORS[c.name] || "#0B9A8B"} />
                  ))}
                </Pie>
                <RTooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent samples + critical reports */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <Clock className="h-4 w-4" style={{ color: ACCENT }} /> Recent Samples
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            {recent.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">No samples yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#EDEBE9] text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-2 py-1.5 font-medium">Patient</th>
                      <th className="px-2 py-1.5 font-medium">Test</th>
                      <th className="px-2 py-1.5 font-medium">Status</th>
                      <th className="px-2 py-1.5 font-medium">Priority</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((s) => (
                      <tr key={s.id} className="border-b border-[#EDEBE9] last:border-0">
                        <td className="px-2 py-2">
                          <div className="text-xs font-medium" style={{ color: OFFICE.text }}>{s.patientName}</div>
                          <div className="text-[10px] text-muted-foreground">{s.patientMrn}</div>
                        </td>
                        <td className="px-2 py-2">
                          <div className="text-xs font-medium" style={{ color: OFFICE.text }}>{s.testCode}</div>
                          <div className="text-[10px] text-muted-foreground truncate max-w-[140px]">{s.testName}</div>
                        </td>
                        <td className="px-2 py-2">{badge(SAMPLE_STATUS_META, s.status)}</td>
                        <td className="px-2 py-2">{badge(PRIORITY_META, s.priority)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <AlertTriangle className="h-4 w-4 text-[#A4262C]" /> Critical Reports
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            {criticalReports.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#EDEBE9] p-6 text-center">
                <CheckCircle2 className="mb-2 h-6 w-6 text-[#107C10]" />
                <p className="text-sm text-muted-foreground">No critical reports. All clear.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {criticalReports.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-3 rounded-[4px] border border-[#FDE7E9] bg-[#FDF5F6] p-2"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#A4262C]">
                      <AlertTriangle className="h-4 w-4 text-white" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate" style={{ color: OFFICE.text }}>
                        {r.patientName} · {r.testName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Result {r.result} {r.unit || ""} · {r.sampleCode}
                      </div>
                    </div>
                    {badge(REPORT_STATUS_META, r.status)}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// TESTS VIEW
// ══════════════════════════════════════════════════════════════
function TestsView() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["pathology", "tests"],
    queryFn: () => api.get<{ items: Test[] }>("/api/pathology"),
  });
  const tests = data?.items ?? [];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Test | null>(null);

  const filtered = useMemo(() => {
    return tests.filter((t) => {
      if (search) {
        const q = search.toLowerCase();
        if (!t.name.toLowerCase().includes(q) && !t.code.toLowerCase().includes(q) && !t.department.toLowerCase().includes(q)) return false;
      }
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
      return true;
    });
  }, [tests, search, statusFilter, categoryFilter]);

  const handleSave = async (data: Partial<Test>) => {
    try {
      if (editing) {
        await api.put(`/api/pathology/${editing.id}`, data);
        toast.success("Test updated");
      } else {
        await api.post("/api/pathology", data);
        toast.success("Test created");
      }
      qc.invalidateQueries({ queryKey: ["pathology", "tests"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
      setDialogOpen(false);
      setEditing(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to save test");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this test? This cannot be undone.")) return;
    try {
      await api.delete(`/api/pathology/${id}`);
      toast.success("Test deleted");
      qc.invalidateQueries({ queryKey: ["pathology", "tests"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to delete test");
    }
  };

  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <ToolbarRow
          count={filtered.length}
          search={search}
          setSearch={setSearch}
          searchPlaceholder="Search by code, name, department..."
          onAdd={() => { setEditing(null); setDialogOpen(true); }}
          accent={ACCENT}
          addLabel="Add Test"
        >
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[130px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(ACTIVE_STATUS_META).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[150px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {TEST_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </ToolbarRow>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Code</th>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Sample Type</th>
                <th className="px-3 py-2 font-medium">Department</th>
                <th className="px-3 py-2 font-medium">TAT</th>
                <th className="px-3 py-2 font-medium">Price</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9}><TableSkeleton cols={9} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9}><EmptyRow icon={TestTube} label="No tests found" /></td></tr>
              ) : filtered.map((t) => (
                <tr key={t.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] font-mono text-[#605E5C]">{t.code}</Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium" style={{ color: OFFICE.text }}>{t.name}</div>
                    {t.method ? <div className="text-[10px] text-muted-foreground">{t.method}</div> : null}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[t.category] || "#0B9A8B" }} />
                      {t.category}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{t.sampleType}</td>
                  <td className="px-3 py-2.5 text-xs">{t.department}</td>
                  <td className="px-3 py-2.5 text-xs">{t.turnaroundHours ? `${t.turnaroundHours}h` : "—"}</td>
                  <td className="px-3 py-2.5 text-xs font-semibold">{t.price != null ? `QAR ${t.price}` : "—"}</td>
                  <td className="px-3 py-2.5">{badge(ACTIVE_STATUS_META, t.status)}</td>
                  <td className="px-3 py-2.5 text-right">
                    <RowActions onEdit={() => { setEditing(t); setDialogOpen(true); }} onDelete={() => handleDelete(t.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>

      <TestDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} onSave={handleSave} />
    </Card>
  );
}

// ══════════════════════════════════════════════════════════════
// SAMPLES VIEW
// ══════════════════════════════════════════════════════════════
function SamplesView() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["pathology", "samples"],
    queryFn: () => api.get<{ items: Sample[] }>("/api/pathology/samples"),
  });
  const samples = data?.items ?? [];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Sample | null>(null);

  const filtered = useMemo(() => {
    return samples.filter((s) => {
      if (search) {
        const q = search.toLowerCase();
        if (!(`${s.sampleId} ${s.patientName || ""} ${s.testCode || ""} ${s.collectedBy}`.toLowerCase().includes(q))) return false;
      }
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (priorityFilter !== "all" && s.priority !== priorityFilter) return false;
      return true;
    });
  }, [samples, search, statusFilter, priorityFilter]);

  const handleSave = async (data: Partial<Sample>) => {
    try {
      if (editing) {
        await api.put(`/api/pathology/samples/${editing.id}`, data);
        toast.success("Sample updated");
      } else {
        await api.post("/api/pathology/samples", data);
        toast.success("Sample created");
      }
      qc.invalidateQueries({ queryKey: ["pathology", "samples"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
      setDialogOpen(false);
      setEditing(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to save sample");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this sample? This cannot be undone.")) return;
    try {
      await api.delete(`/api/pathology/samples/${id}`);
      toast.success("Sample deleted");
      qc.invalidateQueries({ queryKey: ["pathology", "samples"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to delete sample");
    }
  };

  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <ToolbarRow
          count={filtered.length}
          search={search}
          setSearch={setSearch}
          searchPlaceholder="Search by sample ID, patient, test, collector..."
          onAdd={() => { setEditing(null); setDialogOpen(true); }}
          accent={ACCENT}
          addLabel="Add Sample"
        >
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[130px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(SAMPLE_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[120px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              {Object.entries(PRIORITY_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </ToolbarRow>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Sample ID</th>
                <th className="px-3 py-2 font-medium">Patient</th>
                <th className="px-3 py-2 font-medium">Test</th>
                <th className="px-3 py-2 font-medium">Collected By</th>
                <th className="px-3 py-2 font-medium">Collected At</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Priority</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8}><TableSkeleton cols={8} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8}><EmptyRow icon={FlaskConical} label="No samples found" /></td></tr>
              ) : filtered.map((s) => (
                <tr key={s.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] font-mono text-[#605E5C]">{s.sampleId}</Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="rounded-full bg-[#0B9A8B] text-[10px] font-bold text-white">{initials(s.patientName || "?")}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="text-xs font-medium" style={{ color: OFFICE.text }}>{s.patientName}</div>
                        <div className="text-[10px] text-muted-foreground">{s.patientMrn}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-xs font-medium" style={{ color: OFFICE.text }}>{s.testCode}</div>
                    <div className="text-[10px] text-muted-foreground truncate max-w-[140px]">{s.testName}</div>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{s.collectedBy}</td>
                  <td className="px-3 py-2.5 text-xs">{fmtDateTime(s.collectedAt)}</td>
                  <td className="px-3 py-2.5">{badge(SAMPLE_STATUS_META, s.status)}</td>
                  <td className="px-3 py-2.5">{badge(PRIORITY_META, s.priority)}</td>
                  <td className="px-3 py-2.5 text-right">
                    <RowActions onEdit={() => { setEditing(s); setDialogOpen(true); }} onDelete={() => handleDelete(s.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>

      <SampleDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} onSave={handleSave} />
    </Card>
  );
}

// ══════════════════════════════════════════════════════════════
// REPORTS VIEW
// ══════════════════════════════════════════════════════════════
function ReportsView() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["pathology", "reports"],
    queryFn: () => api.get<{ items: Report[] }>("/api/pathology/reports"),
  });
  const reports = data?.items ?? [];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [flagFilter, setFlagFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Report | null>(null);

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (search) {
        const q = search.toLowerCase();
        if (!(`${r.patientName || ""} ${r.testName || ""} ${r.testCode || ""} ${r.sampleCode || ""}`.toLowerCase().includes(q))) return false;
      }
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (flagFilter !== "all" && r.flag !== flagFilter) return false;
      return true;
    });
  }, [reports, search, statusFilter, flagFilter]);

  const handleSave = async (data: Partial<Report>) => {
    try {
      if (editing) {
        await api.put(`/api/pathology/reports/${editing.id}`, data);
        toast.success("Report updated");
      } else {
        await api.post("/api/pathology/reports", data);
        toast.success("Report created");
      }
      qc.invalidateQueries({ queryKey: ["pathology", "reports"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
      setDialogOpen(false);
      setEditing(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to save report");
    }
  };

  const handleVerify = async (r: Report, action: "verify" | "publish" | "amend") => {
    const payload: Partial<Report> = {};
    if (action === "verify") { payload.status = "verified"; payload.verifiedBy = "Dr. Current User"; }
    if (action === "publish") { payload.status = "published"; payload.reportedAt = new Date().toISOString().slice(0, 10); }
    if (action === "amend") { payload.status = "amended"; }
    try {
      await api.put(`/api/pathology/reports/${r.id}`, payload);
      toast.success(`Report ${action === "verify" ? "verified" : action === "publish" ? "published" : "amended"}`);
      qc.invalidateQueries({ queryKey: ["pathology", "reports"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to update report");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this report? This cannot be undone.")) return;
    try {
      await api.delete(`/api/pathology/reports/${id}`);
      toast.success("Report deleted");
      qc.invalidateQueries({ queryKey: ["pathology", "reports"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to delete report");
    }
  };

  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <ToolbarRow
          count={filtered.length}
          search={search}
          setSearch={setSearch}
          searchPlaceholder="Search by patient, test, sample code..."
          onAdd={() => { setEditing(null); setDialogOpen(true); }}
          accent={ACCENT}
          addLabel="Add Report"
        >
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(REPORT_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={flagFilter} onValueChange={setFlagFilter}>
            <SelectTrigger className="w-[120px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All flags</SelectItem>
              {Object.entries(FLAG_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </ToolbarRow>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Patient</th>
                <th className="px-3 py-2 font-medium">Test</th>
                <th className="px-3 py-2 font-medium">Result</th>
                <th className="px-3 py-2 font-medium">Flag</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Reported</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7}><TableSkeleton cols={7} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7}><EmptyRow icon={FileText} label="No reports found" /></td></tr>
              ) : filtered.map((r) => (
                <tr key={r.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                  <td className="px-3 py-2.5">
                    <div className="text-xs font-medium" style={{ color: OFFICE.text }}>{r.patientName}</div>
                    <div className="text-[10px] text-muted-foreground">{r.patientMrn} · {r.sampleCode}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-xs font-medium" style={{ color: OFFICE.text }}>{r.testCode}</div>
                    <div className="text-[10px] text-muted-foreground truncate max-w-[140px]">{r.testName}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="text-sm font-semibold" style={{ color: OFFICE.text }}>{r.result}</span>
                    {r.unit ? <span className="ml-1 text-[10px] text-muted-foreground">{r.unit}</span> : null}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: FLAG_DOT_COLORS[r.flag] || "#605E5C" }} />
                      {badge(FLAG_META, r.flag)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">{badge(REPORT_STATUS_META, r.status)}</td>
                  <td className="px-3 py-2.5 text-xs">{fmtDate(r.reportedAt)}</td>
                  <td className="px-3 py-2.5 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button onClick={(e) => e.stopPropagation()} className="text-[#605E5C] hover:text-[#323130]">
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-[4px]">
                        <DropdownMenuItem onClick={() => { setEditing(r); setDialogOpen(true); }}>
                          <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                        </DropdownMenuItem>
                        {r.status === "pending-review" && (
                          <DropdownMenuItem onClick={() => handleVerify(r, "verify")}>
                            <CheckCircle2 className="mr-2 h-3.5 w-3.5" /> Verify
                          </DropdownMenuItem>
                        )}
                        {r.status === "verified" && (
                          <DropdownMenuItem onClick={() => handleVerify(r, "publish")}>
                            <FileText className="mr-2 h-3.5 w-3.5" /> Publish
                          </DropdownMenuItem>
                        )}
                        {(r.status === "published" || r.status === "verified") && (
                          <DropdownMenuItem onClick={() => handleVerify(r, "amend")}>
                            <AlertTriangle className="mr-2 h-3.5 w-3.5" /> Amend
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => handleDelete(r.id)} className="text-[#A4262C]">
                          <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>

      <ReportDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} onSave={handleSave} />
    </Card>
  );
}

// ══════════════════════════════════════════════════════════════
// PATIENTS VIEW
// ══════════════════════════════════════════════════════════════
function PatientsView() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["pathology", "patients"],
    queryFn: () => api.get<{ items: Patient[] }>("/api/pathology/patients"),
  });
  const patients = data?.items ?? [];

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [detail, setDetail] = useState<Patient | null>(null);

  const filtered = useMemo(() => {
    if (!search) return patients;
    const q = search.toLowerCase();
    return patients.filter((p) => `${p.name} ${p.mrn} ${p.phone} ${p.email || ""}`.toLowerCase().includes(q));
  }, [patients, search]);

  const handleSave = async (data: Partial<Patient>) => {
    try {
      if (editing) {
        await api.put(`/api/pathology/patients/${editing.id}`, data);
        toast.success("Patient updated");
      } else {
        await api.post("/api/pathology/patients", data);
        toast.success("Patient created");
      }
      qc.invalidateQueries({ queryKey: ["pathology", "patients"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
      setDialogOpen(false);
      setEditing(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to save patient");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this patient? Related samples and reports will also be deleted.")) return;
    try {
      await api.delete(`/api/pathology/patients/${id}`);
      toast.success("Patient deleted");
      qc.invalidateQueries({ queryKey: ["pathology", "patients"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
      if (detail?.id === id) setDetail(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to delete patient");
    }
  };

  const openDetail = async (p: Patient) => {
    try {
      const full = await api.get<{ item: Patient }>(`/api/pathology/patients/${p.id}`);
      setDetail(full.item);
    } catch {
      setDetail(p);
    }
  };

  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <ToolbarRow
          count={filtered.length}
          search={search}
          setSearch={setSearch}
          searchPlaceholder="Search by name, MRN, phone, email..."
          onAdd={() => { setEditing(null); setDialogOpen(true); }}
          accent={ACCENT}
          addLabel="Add Patient"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">MRN</th>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">DOB</th>
                <th className="px-3 py-2 font-medium">Gender</th>
                <th className="px-3 py-2 font-medium">Phone</th>
                <th className="px-3 py-2 font-medium">Blood Group</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7}><TableSkeleton cols={7} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7}><EmptyRow icon={Users} label="No patients found" /></td></tr>
              ) : filtered.map((p) => (
                <tr key={p.id} className="cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]" onClick={() => openDetail(p)}>
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] font-mono text-[#605E5C]">{p.mrn}</Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="rounded-full bg-[#0B9A8B] text-[10px] font-bold text-white">{initials(p.name)}</AvatarFallback>
                      </Avatar>
                      <span className="text-xs font-medium" style={{ color: OFFICE.text }}>{p.name}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{fmtDate(p.dob)}</td>
                  <td className="px-3 py-2.5 text-xs">{p.gender}</td>
                  <td className="px-3 py-2.5 text-xs font-mono">{p.phone}</td>
                  <td className="px-3 py-2.5">
                    {p.bloodGroup ? (
                      <Badge variant="secondary" className="rounded-[3px] bg-[#FDE7E9] text-[10px] font-bold text-[#A4262C]">
                        <Droplet className="mr-1 h-2.5 w-2.5" />{p.bloodGroup}
                      </Badge>
                    ) : <span className="text-xs text-muted-foreground">—</span>}
                  </td>
                  <td className="px-3 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                    <RowActions
                      onView={() => openDetail(p)}
                      onEdit={() => { setEditing(p); setDialogOpen(true); }}
                      onDelete={() => handleDelete(p.id)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>

      <PatientDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} onSave={handleSave} />

      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[480px]">
          {detail ? <PatientDetailPanel patient={detail} onClose={() => setDetail(null)} onEdit={() => { setEditing(detail); setDialogOpen(true); setDetail(null); }} /> : null}
        </SheetContent>
      </Sheet>
    </Card>
  );
}

// ══════════════════════════════════════════════════════════════
// EQUIPMENT VIEW
// ══════════════════════════════════════════════════════════════
function EquipmentView() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["pathology", "equipment"],
    queryFn: () => api.get<{ items: Equipment[] }>("/api/pathology/equipment"),
  });
  const items = data?.items ?? [];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Equipment | null>(null);

  const filtered = useMemo(() => {
    return items.filter((e) => {
      if (search) {
        const q = search.toLowerCase();
        if (!(`${e.name} ${e.code} ${e.manufacturer} ${e.model} ${e.location}`.toLowerCase().includes(q))) return false;
      }
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      return true;
    });
  }, [items, search, statusFilter]);

  const handleSave = async (data: Partial<Equipment>) => {
    try {
      if (editing) {
        await api.put(`/api/pathology/equipment/${editing.id}`, data);
        toast.success("Equipment updated");
      } else {
        await api.post("/api/pathology/equipment", data);
        toast.success("Equipment created");
      }
      qc.invalidateQueries({ queryKey: ["pathology", "equipment"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
      setDialogOpen(false);
      setEditing(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to save equipment");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this equipment record?")) return;
    try {
      await api.delete(`/api/pathology/equipment/${id}`);
      toast.success("Equipment deleted");
      qc.invalidateQueries({ queryKey: ["pathology", "equipment"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to delete equipment");
    }
  };

  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <ToolbarRow
          count={filtered.length}
          search={search}
          setSearch={setSearch}
          searchPlaceholder="Search by name, code, manufacturer, model..."
          onAdd={() => { setEditing(null); setDialogOpen(true); }}
          accent={ACCENT}
          addLabel="Add Equipment"
        >
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(EQUIPMENT_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </ToolbarRow>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Code</th>
                <th className="px-3 py-2 font-medium">Manufacturer</th>
                <th className="px-3 py-2 font-medium">Model</th>
                <th className="px-3 py-2 font-medium">Location</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Next Calibration</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8}><TableSkeleton cols={8} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8}><EmptyRow icon={Microscope} label="No equipment found" /></td></tr>
              ) : filtered.map((e) => {
                const calSoon = e.nextCalibration && new Date(e.nextCalibration) <= new Date(Date.now() + 30 * 86400000);
                return (
                  <tr key={e.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${ACCENT}15` }}>
                          <Microscope className="h-3.5 w-3.5" style={{ color: ACCENT }} />
                        </span>
                        <span className="text-xs font-medium" style={{ color: OFFICE.text }}>{e.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] font-mono text-[#605E5C]">{e.code}</Badge>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{e.manufacturer}</td>
                    <td className="px-3 py-2.5 text-xs">{e.model}</td>
                    <td className="px-3 py-2.5 text-xs">{e.location}</td>
                    <td className="px-3 py-2.5">{badge(EQUIPMENT_STATUS_META, e.status)}</td>
                    <td className="px-3 py-2.5">
                      <span className={cn("text-xs", calSoon ? "font-semibold text-[#A4262C]" : "text-muted-foreground")}>
                        {fmtDate(e.nextCalibration)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <RowActions onEdit={() => { setEditing(e); setDialogOpen(true); }} onDelete={() => handleDelete(e.id)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>

      <EquipmentDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} onSave={handleSave} />
    </Card>
  );
}

// ══════════════════════════════════════════════════════════════
// REAGENTS VIEW
// ══════════════════════════════════════════════════════════════
function ReagentsView() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["pathology", "reagents"],
    queryFn: () => api.get<{ items: Reagent[] }>("/api/pathology/reagents"),
  });
  const items = data?.items ?? [];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Reagent | null>(null);

  const categories = useMemo(() => Array.from(new Set(items.map((r) => r.category))).sort(), [items]);

  const filtered = useMemo(() => {
    return items.filter((r) => {
      if (search) {
        const q = search.toLowerCase();
        if (!(`${r.name} ${r.code} ${r.manufacturer} ${r.lotNumber || ""}`.toLowerCase().includes(q))) return false;
      }
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
      return true;
    });
  }, [items, search, statusFilter, categoryFilter]);

  const handleSave = async (data: Partial<Reagent>) => {
    try {
      if (editing) {
        await api.put(`/api/pathology/reagents/${editing.id}`, data);
        toast.success("Reagent updated");
      } else {
        await api.post("/api/pathology/reagents", data);
        toast.success("Reagent created");
      }
      qc.invalidateQueries({ queryKey: ["pathology", "reagents"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
      setDialogOpen(false);
      setEditing(null);
    } catch (e: any) {
      toast.error(e.message || "Failed to save reagent");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this reagent?")) return;
    try {
      await api.delete(`/api/pathology/reagents/${id}`);
      toast.success("Reagent deleted");
      qc.invalidateQueries({ queryKey: ["pathology", "reagents"] });
      qc.invalidateQueries({ queryKey: ["pathology", "dashboard"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to delete reagent");
    }
  };

  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <ToolbarRow
          count={filtered.length}
          search={search}
          setSearch={setSearch}
          searchPlaceholder="Search by name, code, manufacturer, lot..."
          onAdd={() => { setEditing(null); setDialogOpen(true); }}
          accent={ACCENT}
          addLabel="Add Reagent"
        >
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(REAGENT_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[150px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </ToolbarRow>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Code</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Stock</th>
                <th className="px-3 py-2 font-medium">Min</th>
                <th className="px-3 py-2 font-medium">Expiry</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8}><TableSkeleton cols={8} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8}><EmptyRow icon={Beaker} label="No reagents found" /></td></tr>
              ) : filtered.map((r) => {
                const expSoon = r.expiryDate && new Date(r.expiryDate) <= new Date(Date.now() + 60 * 86400000);
                const stockPct = r.reorderLevel && r.reorderLevel > 0 ? Math.min(100, Math.round((r.stockQty / r.reorderLevel) * 100)) : 100;
                return (
                  <tr key={r.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${ACCENT}15` }}>
                          <Beaker className="h-3.5 w-3.5" style={{ color: ACCENT }} />
                        </span>
                        <div>
                          <div className="text-xs font-medium" style={{ color: OFFICE.text }}>{r.name}</div>
                          <div className="text-[10px] text-muted-foreground">{r.manufacturer}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] font-mono text-[#605E5C]">{r.code}</Badge>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{r.category}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Progress value={stockPct} className="h-1.5 w-14" />
                        <span className="text-xs font-medium" style={{ color: OFFICE.text }}>{r.stockQty} {r.unit}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{r.minQty} {r.unit}</td>
                    <td className="px-3 py-2.5">
                      <span className={cn("text-xs", expSoon ? "font-semibold text-[#A4262C]" : "text-muted-foreground")}>{fmtDate(r.expiryDate)}</span>
                    </td>
                    <td className="px-3 py-2.5">{badge(REAGENT_STATUS_META, r.status)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <RowActions onEdit={() => { setEditing(r); setDialogOpen(true); }} onDelete={() => handleDelete(r.id)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>

      <ReagentDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} onSave={handleSave} />
    </Card>
  );
}

// ══════════════════════════════════════════════════════════════
// SETTINGS VIEW (placeholder)
// ══════════════════════════════════════════════════════════════
function SettingsView() {
  const [prefix, setPrefix] = useState("SMP-");
  const [defaultPriority, setDefaultPriority] = useState("routine");
  const [tatAlertHours, setTatAlertHours] = useState(24);

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <Stethoscope className="h-4 w-4" style={{ color: ACCENT }} /> Lab Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 p-4 pt-0 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Default sample ID prefix</Label>
            <Input value={prefix} onChange={(e) => setPrefix(e.target.value)} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Default sample priority</Label>
            <Select value={defaultPriority} onValueChange={setDefaultPriority}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(PRIORITY_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Turnaround alert threshold (hours)</Label>
            <Input type="number" value={tatAlertHours} onChange={(e) => setTatAlertHours(Number(e.target.value))} className="rounded-[4px]" />
            <p className="mt-1 text-[10px] text-muted-foreground">Highlight samples exceeding TAT beyond this threshold.</p>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <Wrench className="h-4 w-4" style={{ color: ACCENT }} /> Workflow Policies
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 p-4 pt-0 text-sm text-muted-foreground">
          <p>• Reports require pathologist verification before publishing.</p>
          <p>• Critical flags trigger immediate notification to the ordering physician.</p>
          <p>• Reagents below minimum stock auto-create a procurement request.</p>
          <p>• Equipment calibration due in 30 days highlights in amber on the equipment table.</p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button className="rounded-[4px] bg-[#0B9A8B] hover:bg-[#087A6E]" onClick={() => toast.success("Settings saved")}>
          Save Settings
        </Button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// REPORTS PRINT VIEW (placeholder — sub-tab exists in type but not sidebar)
// ══════════════════════════════════════════════════════════════
function ReportsPrintView() {
  return (
    <EmptyState
      icon={FileText}
      title="Print Lab Reports"
      description="Batch print verified lab reports for a date range. This view is a placeholder — wire it to your print template of choice."
    />
  );
}

// ══════════════════════════════════════════════════════════════
// SHARED UI BITS
// ══════════════════════════════════════════════════════════════
function ToolbarRow({
  count, search, setSearch, searchPlaceholder, onAdd, accent, addLabel, children,
}: {
  count: number;
  search: string;
  setSearch: (s: string) => void;
  searchPlaceholder: string;
  onAdd: () => void;
  accent: string;
  addLabel: string;
  children?: React.ReactNode;
}) {
  const clearable = search.length > 0;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <div className="relative flex-1 min-w-[180px]">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-[4px] border-[#EDEBE9] pl-8"
        />
        {clearable ? (
          <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
      {children}
      <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">{count} items</Badge>
      <Button onClick={onAdd} className="rounded-[4px] text-white" style={{ backgroundColor: accent }}>
        <Plus className="h-4 w-4" /> {addLabel}
      </Button>
    </div>
  );
}

function RowActions({
  onEdit, onDelete, onView,
}: {
  onEdit: () => void;
  onDelete: () => void;
  onView?: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button onClick={(e) => e.stopPropagation()} className="text-[#605E5C] hover:text-[#323130]">
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="rounded-[4px]">
        {onView ? (
          <DropdownMenuItem onClick={onView}>
            <FileText className="mr-2 h-3.5 w-3.5" /> View Details
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={onEdit}>
          <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onDelete} className="text-[#A4262C]">
          <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function EmptyRow({ icon: Icon, label }: { icon: any; label: string }) {
  return (
    <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
      <Icon className="mx-auto mb-2 h-6 w-6 opacity-60" />
      {label}.
    </td>
  );
}

// ══════════════════════════════════════════════════════════════
// DIALOGS
// ══════════════════════════════════════════════════════════════
function TestDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Test | null;
  onSave: (data: Partial<Test>) => void;
}) {
  const [form, setForm] = useState<Partial<Test>>({});

  useEffect(() => {
    if (open) {
      setForm(editing || {
        code: "", name: "", category: "Hematology", sampleType: "", department: "Hematology",
        method: "", turnaroundHours: 4, price: 0, referenceRange: "", unit: "", status: "active",
      });
    }
  }, [open, editing]);

  const submit = () => {
    if (!form.name?.trim()) { toast.error("Test name is required"); return; }
    if (!form.code?.trim()) { toast.error("Test code is required"); return; }
    onSave(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Test" : "Add Test"}</DialogTitle>
          <DialogDescription>{editing ? "Update test catalog entry." : "Register a new lab test."}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Code *</Label>
            <Input value={form.code || ""} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CBC-001" className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Name *</Label>
            <Input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Complete Blood Count" className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Category</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>{TEST_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Department</Label>
            <Input value={form.department || ""} onChange={(e) => setForm({ ...form, department: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Sample Type</Label>
            <Input value={form.sampleType || ""} onChange={(e) => setForm({ ...form, sampleType: e.target.value })} placeholder="Whole Blood EDTA" className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Method</Label>
            <Input value={form.method || ""} onChange={(e) => setForm({ ...form, method: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Turnaround (hours)</Label>
            <Input type="number" value={form.turnaroundHours || 0} onChange={(e) => setForm({ ...form, turnaroundHours: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Price (QAR)</Label>
            <Input type="number" value={form.price || 0} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Unit</Label>
            <Input value={form.unit || ""} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="mg/dL" className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(ACTIVE_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Reference Range</Label>
            <Input value={form.referenceRange || ""} onChange={(e) => setForm({ ...form, referenceRange: e.target.value })} placeholder="WBC 4.0-11.0 x10^9/L" className="rounded-[4px]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">Cancel</Button>
          <Button onClick={submit} className="rounded-[4px] bg-[#0B9A8B] hover:bg-[#087A6E] text-white">{editing ? "Save Changes" : "Add Test"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SampleDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Sample | null;
  onSave: (data: Partial<Sample>) => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<Partial<Sample>>({});

  const { data: patientsData } = useQuery({
    queryKey: ["pathology", "patients"],
    queryFn: () => api.get<{ items: Patient[] }>("/api/pathology/patients"),
    enabled: open,
  });
  const { data: testsData } = useQuery({
    queryKey: ["pathology", "tests"],
    queryFn: () => api.get<{ items: Test[] }>("/api/pathology"),
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      setForm(editing || {
        sampleId: `SMP-${Date.now().toString().slice(-6)}`,
        patientId: "", testId: "", collectedBy: "",
        collectedAt: new Date().toISOString().slice(0, 16),
        status: "collected", priority: "routine", notes: "",
      });
    }
  }, [open, editing]);

  const submit = () => {
    if (!form.patientId) { toast.error("Select a patient"); return; }
    if (!form.testId) { toast.error("Select a test"); return; }
    onSave(form);
    qc.invalidateQueries({ queryKey: ["pathology", "patients"] });
  };

  const patients = patientsData?.items ?? [];
  const tests = testsData?.items ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Sample" : "Add Sample"}</DialogTitle>
          <DialogDescription>{editing ? "Update sample collection record." : "Register a newly collected sample."}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Sample ID</Label>
            <Input value={form.sampleId || ""} onChange={(e) => setForm({ ...form, sampleId: e.target.value })} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Collected By</Label>
            <Input value={form.collectedBy || ""} onChange={(e) => setForm({ ...form, collectedBy: e.target.value })} placeholder="Lab Tech — name" className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Patient *</Label>
            <Select value={form.patientId} onValueChange={(v) => setForm({ ...form, patientId: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue placeholder="Select patient" /></SelectTrigger>
              <SelectContent>
                {patients.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} ({p.mrn})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Test *</Label>
            <Select value={form.testId} onValueChange={(v) => setForm({ ...form, testId: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue placeholder="Select test" /></SelectTrigger>
              <SelectContent>
                {tests.map((t) => <SelectItem key={t.id} value={t.id}>{t.code} — {t.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Collected At</Label>
            <Input type="datetime-local" value={(form.collectedAt || "").slice(0, 16)} onChange={(e) => setForm({ ...form, collectedAt: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Received At</Label>
            <Input type="datetime-local" value={(form.receivedAt || "").slice(0, 16)} onChange={(e) => setForm({ ...form, receivedAt: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(SAMPLE_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Priority</Label>
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(PRIORITY_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="rounded-[4px]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">Cancel</Button>
          <Button onClick={submit} className="rounded-[4px] bg-[#0B9A8B] hover:bg-[#087A6E] text-white">{editing ? "Save Changes" : "Add Sample"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReportDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Report | null;
  onSave: (data: Partial<Report>) => void;
}) {
  const [form, setForm] = useState<Partial<Report>>({});

  const { data: samplesData } = useQuery({
    queryKey: ["pathology", "samples"],
    queryFn: () => api.get<{ items: Sample[] }>("/api/pathology/samples"),
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      setForm(editing || {
        sampleId: "", patientId: "", testId: "",
        result: "", unit: "", flag: "normal", interpretation: "",
        technicianId: "", pathologistId: "", status: "draft",
      });
    }
  }, [open, editing]);

  const samples = samplesData?.items ?? [];

  const onSampleChange = (sampleId: string) => {
    const s = samples.find((x) => x.id === sampleId);
    setForm({ ...form, sampleId, patientId: s?.patientId || "", testId: s?.testId || "" });
  };

  const submit = () => {
    if (!form.sampleId) { toast.error("Select a sample"); return; }
    if (!form.result?.trim()) { toast.error("Result is required"); return; }
    onSave(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Report" : "Add Report"}</DialogTitle>
          <DialogDescription>{editing ? "Update lab report." : "Create a new lab report from a processed sample."}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label className="text-xs">Sample *</Label>
            <Select value={form.sampleId} onValueChange={onSampleChange}>
              <SelectTrigger className="rounded-[4px]"><SelectValue placeholder="Select sample" /></SelectTrigger>
              <SelectContent>
                {samples.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.sampleId} — {s.patientName} ({s.testCode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Result *</Label>
            <Input value={form.result || ""} onChange={(e) => setForm({ ...form, result: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Unit</Label>
            <Input value={form.unit || ""} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="mg/dL" className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Flag</Label>
            <Select value={form.flag} onValueChange={(v) => setForm({ ...form, flag: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(FLAG_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(REPORT_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Technician ID</Label>
            <Input value={form.technicianId || ""} onChange={(e) => setForm({ ...form, technicianId: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Pathologist</Label>
            <Input value={form.pathologistId || ""} onChange={(e) => setForm({ ...form, pathologistId: e.target.value })} placeholder="Dr. Name" className="rounded-[4px]" />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Interpretation</Label>
            <Textarea value={form.interpretation || ""} onChange={(e) => setForm({ ...form, interpretation: e.target.value })} rows={3} className="rounded-[4px]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">Cancel</Button>
          <Button onClick={submit} className="rounded-[4px] bg-[#0B9A8B] hover:bg-[#087A6E] text-white">{editing ? "Save Changes" : "Add Report"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PatientDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Patient | null;
  onSave: (data: Partial<Patient>) => void;
}) {
  const [form, setForm] = useState<Partial<Patient>>({});

  useEffect(() => {
    if (open) {
      setForm(editing || {
        mrn: `MRN-${Date.now().toString().slice(-6)}`,
        name: "", dob: "", gender: "M", phone: "", email: "",
        bloodGroup: "O+", address: "",
      });
    }
  }, [open, editing]);

  const submit = () => {
    if (!form.name?.trim()) { toast.error("Patient name is required"); return; }
    if (!form.mrn?.trim()) { toast.error("MRN is required"); return; }
    onSave(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Patient" : "Add Patient"}</DialogTitle>
          <DialogDescription>{editing ? "Update patient demographics." : "Register a new patient."}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">MRN *</Label>
            <Input value={form.mrn || ""} onChange={(e) => setForm({ ...form, mrn: e.target.value })} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Name *</Label>
            <Input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Date of Birth</Label>
            <Input type="date" value={(form.dob || "").slice(0, 10)} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Gender</Label>
            <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="M">Male</SelectItem>
                <SelectItem value="F">Female</SelectItem>
                <SelectItem value="O">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Phone</Label>
            <Input value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Email</Label>
            <Input type="email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Blood Group</Label>
            <Select value={form.bloodGroup} onValueChange={(v) => setForm({ ...form, bloodGroup: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Address</Label>
            <Textarea value={form.address || ""} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} className="rounded-[4px]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">Cancel</Button>
          <Button onClick={submit} className="rounded-[4px] bg-[#0B9A8B] hover:bg-[#087A6E] text-white">{editing ? "Save Changes" : "Add Patient"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EquipmentDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Equipment | null;
  onSave: (data: Partial<Equipment>) => void;
}) {
  const [form, setForm] = useState<Partial<Equipment>>({});

  useEffect(() => {
    if (open) {
      setForm(editing || {
        name: "", code: "", manufacturer: "", model: "", serial: "",
        category: "Analyzer", location: "", status: "operational",
        lastCalibration: new Date().toISOString().slice(0, 10),
        nextCalibration: "", notes: "",
      });
    }
  }, [open, editing]);

  const submit = () => {
    if (!form.name?.trim()) { toast.error("Equipment name is required"); return; }
    if (!form.code?.trim()) { toast.error("Equipment code is required"); return; }
    onSave(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Equipment" : "Add Equipment"}</DialogTitle>
          <DialogDescription>{editing ? "Update equipment record." : "Register a new lab equipment."}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Name *</Label>
            <Input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Code *</Label>
            <Input value={form.code || ""} onChange={(e) => setForm({ ...form, code: e.target.value })} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Manufacturer</Label>
            <Input value={form.manufacturer || ""} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Model</Label>
            <Input value={form.model || ""} onChange={(e) => setForm({ ...form, model: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Serial</Label>
            <Input value={form.serial || ""} onChange={(e) => setForm({ ...form, serial: e.target.value })} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Category</Label>
            <Input value={form.category || ""} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Location</Label>
            <Input value={form.location || ""} onChange={(e) => setForm({ ...form, location: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(EQUIPMENT_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Last Calibration</Label>
            <Input type="date" value={(form.lastCalibration || "").slice(0, 10)} onChange={(e) => setForm({ ...form, lastCalibration: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Next Calibration</Label>
            <Input type="date" value={(form.nextCalibration || "").slice(0, 10)} onChange={(e) => setForm({ ...form, nextCalibration: e.target.value })} className="rounded-[4px]" />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="rounded-[4px]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">Cancel</Button>
          <Button onClick={submit} className="rounded-[4px] bg-[#0B9A8B] hover:bg-[#087A6E] text-white">{editing ? "Save Changes" : "Add Equipment"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReagentDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Reagent | null;
  onSave: (data: Partial<Reagent>) => void;
}) {
  const [form, setForm] = useState<Partial<Reagent>>({});

  useEffect(() => {
    if (open) {
      setForm(editing || {
        name: "", code: "", manufacturer: "", catalogNumber: "",
        category: "Hematology", unit: "mL", stockQty: 0, minQty: 0, reorderLevel: 0,
        expiryDate: "", lotNumber: "", status: "in-stock",
      });
    }
  }, [open, editing]);

  const submit = () => {
    if (!form.name?.trim()) { toast.error("Reagent name is required"); return; }
    if (!form.code?.trim()) { toast.error("Reagent code is required"); return; }
    onSave(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Reagent" : "Add Reagent"}</DialogTitle>
          <DialogDescription>{editing ? "Update reagent inventory entry." : "Register a new reagent or consumable."}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Name *</Label>
            <Input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Code *</Label>
            <Input value={form.code || ""} onChange={(e) => setForm({ ...form, code: e.target.value })} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Manufacturer</Label>
            <Input value={form.manufacturer || ""} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Catalog Number</Label>
            <Input value={form.catalogNumber || ""} onChange={(e) => setForm({ ...form, catalogNumber: e.target.value })} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Category</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TEST_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                <SelectItem value="Immunoassay">Immunoassay</SelectItem>
                <SelectItem value="General">General</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Unit</Label>
            <Input value={form.unit || ""} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="mL / L / units" className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Stock Qty</Label>
            <Input type="number" value={form.stockQty || 0} onChange={(e) => setForm({ ...form, stockQty: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Min Qty</Label>
            <Input type="number" value={form.minQty || 0} onChange={(e) => setForm({ ...form, minQty: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Reorder Level</Label>
            <Input type="number" value={form.reorderLevel || 0} onChange={(e) => setForm({ ...form, reorderLevel: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Expiry Date</Label>
            <Input type="date" value={(form.expiryDate || "").slice(0, 10)} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Lot Number</Label>
            <Input value={form.lotNumber || ""} onChange={(e) => setForm({ ...form, lotNumber: e.target.value })} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(REAGENT_STATUS_META).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">Cancel</Button>
          <Button onClick={submit} className="rounded-[4px] bg-[#0B9A8B] hover:bg-[#087A6E] text-white">{editing ? "Save Changes" : "Add Reagent"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ══════════════════════════════════════════════════════════════
// PATIENT DETAIL PANEL (Sheet content)
// ══════════════════════════════════════════════════════════════
function PatientDetailPanel({
  patient, onClose, onEdit,
}: {
  patient: Patient;
  onClose: () => void;
  onEdit: () => void;
}) {
  const samples = patient.samples ?? [];
  return (
    <div className="space-y-4 p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12">
            <AvatarFallback className="rounded-[4px] bg-[#0B9A8B] text-base font-bold text-white">{initials(patient.name)}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-lg font-bold" style={{ color: OFFICE.text }}>{patient.name}</h2>
            <p className="text-sm text-muted-foreground">{patient.mrn} · {patient.gender} · {fmtDate(patient.dob)}</p>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={onClose} className="rounded-[4px]"><X className="h-4 w-4" /></Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Phone</div>
          <div className="mt-1 text-sm font-mono" style={{ color: OFFICE.text }}>{patient.phone}</div>
        </div>
        <div className="rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Blood Group</div>
          <div className="mt-1 text-sm font-bold" style={{ color: "#A4262C" }}>{patient.bloodGroup || "—"}</div>
        </div>
        <div className="col-span-2 rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Email</div>
          <div className="mt-1 text-sm" style={{ color: OFFICE.text }}>{patient.email || "—"}</div>
        </div>
        <div className="col-span-2 rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Address</div>
          <div className="mt-1 text-sm" style={{ color: OFFICE.text }}>{patient.address || "—"}</div>
        </div>
      </div>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <FlaskConical className="h-4 w-4" style={{ color: ACCENT }} /> Samples ({samples.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3">
          {samples.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">No samples on record.</p>
          ) : (
            <div className="space-y-2">
              {samples.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium" style={{ color: OFFICE.text }}>{s.sampleId}</div>
                    <div className="text-[10px] text-muted-foreground">{fmtDateTime(s.collectedAt)}</div>
                  </div>
                  {badge(SAMPLE_STATUS_META, s.status)}
                  {badge(PRIORITY_META, s.priority)}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Button onClick={onEdit} className="w-full rounded-[4px] bg-[#0B9A8B] hover:bg-[#087A6E] text-white">
        <Pencil className="mr-2 h-4 w-4" /> Edit Patient
      </Button>
    </div>
  );
}
