"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/lib/api-client";
import { useAppStore, type HRMSubTab } from "@/stores/app-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Users,
  UserPlus,
  CalendarDays,
  Clock,
  Wallet,
  Search,
  Building2,
  Briefcase,
  Mail,
  Phone,
  MapPin,
  Calendar,
  TrendingUp,
  UserCheck,
  DollarSign,
  Plus,
  Pencil,
  Trash2,
  Plane,
  Stethoscope,
  Heart,
  Baby,
  CalendarOff,
  Check,
  X,
  FileText,
  BarChart3,
  Settings as SettingsIcon,
  Target,
  CreditCard,
  Bell,
  Car,
  Home,
  Smartphone,
  Package,
  ClipboardCheck,
  RotateCcw,
  AlertTriangle,
  Store,
  PieChart,
  LayoutDashboard,
  BriefcaseBusiness,
  Sparkles,
  ArrowRight,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   Constants & helpers
   ═══════════════════════════════════════════════════════════════ */

const HR_ACCENT = "#107C10";
const HR_ACCENT_LIGHT = "rgba(16, 124, 16, 0.12)";

const EMP_STATUS_STYLE: Record<string, { bg: string; text: string; label: string }> = {
  active: { bg: "#DFF6DD", text: "#107C10", label: "Active" },
  "on-leave": { bg: "#FFF4CE", text: "#806700", label: "On Leave" },
  terminated: { bg: "#FDE7E9", text: "#A4262C", label: "Terminated" },
  probation: { bg: "#EAE3F2", text: "#5C2D91", label: "Probation" },
  remote: { bg: "#DEECF9", text: "#0078D4", label: "Remote" },
  resigned: { bg: "#EDEBE9", text: "#605E5C", label: "Resigned" },
};

const ATTENDANCE_STATUS: Record<string, { bg: string; text: string; label: string }> = {
  present: { bg: "#DFF6DD", text: "#107C10", label: "Present" },
  late: { bg: "#FFF4CE", text: "#806700", label: "Late" },
  absent: { bg: "#FDE7E9", text: "#A4262C", label: "Absent" },
  remote: { bg: "#DEECF9", text: "#0078D4", label: "Remote" },
  "half-day": { bg: "#EAE3F2", text: "#5C2D91", label: "Half-day" },
};

const LEAVE_STATUS: Record<string, { bg: string; text: string; label: string }> = {
  pending: { bg: "#FFF4CE", text: "#806700", label: "Pending" },
  approved: { bg: "#DFF6DD", text: "#107C10", label: "Approved" },
  rejected: { bg: "#FDE7E9", text: "#A4262C", label: "Rejected" },
};

const LEAVE_TYPE_ICON: Record<string, React.ElementType> = {
  annual: Plane,
  sick: Stethoscope,
  personal: CalendarOff,
  unpaid: CalendarOff,
  maternity: Baby,
  paternity: Heart,
};

const PAYROLL_STATUS: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: "#EDEBE9", text: "#605E5C", label: "Draft" },
  processed: { bg: "#DEECF9", text: "#0078D4", label: "Processed" },
  paid: { bg: "#DFF6DD", text: "#107C10", label: "Paid" },
};

const EMPLOYMENT_TYPE_LABEL: Record<string, string> = {
  "full-time": "Full-time",
  "part-time": "Part-time",
  contract: "Contract",
  intern: "Intern",
};

// Fallback department colors keyed by name (used when no color is set)
const DEPT_FALLBACK_COLORS: Record<string, string> = {
  Engineering: "#0078D4",
  Finance: "#5C2D91",
  "People & Culture": "#107C10",
  Operations: "#D83B01",
  Marketing: "#FFB900",
  Sales: "#008575",
  Design: "#E3008C",
};

function getDeptColor(name?: string | null, color?: string | null): string {
  if (color) return color;
  if (!name) return "#605E5C";
  return DEPT_FALLBACK_COLORS[name] || "#605E5C";
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatMoney(n: number) {
  if (!n) return "$0";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function formatDate(d?: string | Date | null) {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatTime(d?: string | Date | null) {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: Math.min(i * 0.04, 0.4), duration: 0.3, ease: "easeOut" as const },
  }),
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
};

/* ═══════════════════════════════════════════════════════════════
   Sub-tab definitions (primary pills, mirror the sidebar)
   ═══════════════════════════════════════════════════════════════ */

interface SubTabDef {
  id: HRMSubTab;
  label: string;
  icon: React.ElementType;
}

const PRIMARY_SUB_TABS: SubTabDef[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "employees", label: "Employees", icon: Users },
  { id: "departments", label: "Departments", icon: Building2 },
  { id: "attendance", label: "Attendance", icon: Clock },
  { id: "leave", label: "Leave", icon: CalendarDays },
  { id: "payroll", label: "Payroll", icon: Wallet },
  { id: "performance", label: "Performance", icon: Target },
];

// Secondary pills shown when a recruitment / amenities item is active
const RECRUITMENT_SUB_TABS: SubTabDef[] = [
  { id: "recruitment-vacancies", label: "Vacancies", icon: BriefcaseBusiness },
  { id: "recruitment-candidates", label: "Candidates", icon: UserPlus },
  { id: "recruitment-interviews", label: "Interviews", icon: Calendar },
  { id: "recruitment-offers", label: "Offers", icon: FileText },
];

const AMENITIES_SUB_TABS: SubTabDef[] = [
  { id: "amenities-sim-cards", label: "SIM Cards", icon: Smartphone },
  { id: "amenities-vehicles", label: "Vehicles", icon: Car },
  { id: "amenities-accommodation", label: "Accommodation", icon: Home },
  { id: "amenities-inventory", label: "Inventory", icon: Package },
  { id: "amenities-requests", label: "Requests", icon: ClipboardCheck },
  { id: "amenities-approvals", label: "Approvals", icon: Check },
  { id: "amenities-returns", label: "Returns", icon: RotateCcw },
  { id: "amenities-incidents", label: "Incidents", icon: AlertTriangle },
  { id: "amenities-vendors", label: "Vendors", icon: Store },
  { id: "amenities-analytics", label: "Analytics", icon: PieChart },
];

/* Lookup metadata for placeholder sub-pages (recruitment + amenities). */
const PLACEHOLDER_META: Partial<
  Record<HRMSubTab, { icon: React.ElementType; title: string; description: string; ctaLabel: string }>
> = {
  "recruitment-vacancies": {
    icon: BriefcaseBusiness,
    title: "Job Vacancies",
    description: "Post open positions, manage job descriptions, track vacancy approvals, and monitor time-to-fill metrics.",
    ctaLabel: "Post Vacancy",
  },
  "recruitment-candidates": {
    icon: UserPlus,
    title: "Candidates Pipeline",
    description: "Track applicants through hiring stages, score candidates, and collaborate with hiring managers.",
    ctaLabel: "Add Candidate",
  },
  "recruitment-interviews": {
    icon: Calendar,
    title: "Interviews",
    description: "Schedule interviews, send calendar invites, collect feedback, and rate candidates.",
    ctaLabel: "Schedule Interview",
  },
  "recruitment-offers": {
    icon: FileText,
    title: "Offer Letters",
    description: "Generate offer letters, track acceptance status, and trigger onboarding workflows.",
    ctaLabel: "Create Offer",
  },
  "amenities-sim-cards": {
    icon: Smartphone,
    title: "SIM Cards",
    description: "Track SIM card assignments, mobile data plans, and contract renewals for all employees.",
    ctaLabel: "Add SIM Card",
  },
  "amenities-vehicles": {
    icon: Car,
    title: "Vehicles",
    description: "Manage company vehicles, assignments, fuel cards, maintenance schedules, and mileage logs.",
    ctaLabel: "Add Vehicle",
  },
  "amenities-accommodation": {
    icon: Home,
    title: "Accommodation",
    description: "Track employee accommodation, lease agreements, occupants, and renewal dates.",
    ctaLabel: "Add Accommodation",
  },
  "amenities-inventory": {
    icon: Package,
    title: "Amenity Inventory",
    description: "Central inventory of all amenities (laptops, phones, equipment) issued to employees.",
    ctaLabel: "Add Item",
  },
  "amenities-requests": {
    icon: ClipboardCheck,
    title: "Amenity Requests",
    description: "Employee amenity requests with approval workflow and assignment tracking.",
    ctaLabel: "New Request",
  },
  "amenities-approvals": {
    icon: Check,
    title: "Approvals",
    description: "Review and approve pending amenity requests with one click.",
    ctaLabel: "Review Queue",
  },
  "amenities-returns": {
    icon: RotateCcw,
    title: "Returns",
    description: "Process amenity returns, inspect condition, and update inventory.",
    ctaLabel: "Process Return",
  },
  "amenities-incidents": {
    icon: AlertTriangle,
    title: "Incidents",
    description: "Log incidents, damage reports, and lost/stolen amenity items.",
    ctaLabel: "Log Incident",
  },
  "amenities-vendors": {
    icon: Store,
    title: "Vendors",
    description: "Manage vendor relationships, contracts, and procurement pricing.",
    ctaLabel: "Add Vendor",
  },
  "amenities-analytics": {
    icon: PieChart,
    title: "Amenities Analytics",
    description: "Amenities utilization analytics, cost trends, and forecasting.",
    ctaLabel: "View Reports",
  },
  performance: {
    icon: Target,
    title: "Performance Management",
    description: "Set OKRs, run 360° reviews, track KPIs, and conduct performance appraisals with calibration cycles and feedback loops.",
    ctaLabel: "Setup Reviews",
  },
  loans: {
    icon: CreditCard,
    title: "Employee Loans",
    description: "Track salary advances, employee loans, installment schedules, and repayment status with automatic payroll deductions.",
    ctaLabel: "New Loan",
  },
  documents: {
    icon: FileText,
    title: "HR Documents",
    description: "Employment contracts, offer letters, ID copies, certificates, and policy acknowledgments with version control and expiry reminders.",
    ctaLabel: "Upload Document",
  },
  reminders: {
    icon: Bell,
    title: "HR Reminders & Alerts",
    description: "Document expiry, probation end dates, contract renewals, visa expirations, and birthday reminders — all in one dashboard.",
    ctaLabel: "Create Reminder",
  },
  reports: {
    icon: BarChart3,
    title: "HR Reports & Analytics",
    description: "Headcount trends, turnover rates, attendance summaries, payroll reports, diversity metrics, and custom report builder.",
    ctaLabel: "Build Report",
  },
  settings: {
    icon: SettingsIcon,
    title: "HR Settings",
    description: "Configure leave types, payroll periods, attendance rules, departments, holiday calendars, and HR policies.",
    ctaLabel: "Open Settings",
  },
};

/* ═══════════════════════════════════════════════════════════════
   Glass Card primitives
   ═══════════════════════════════════════════════════════════════ */

function GlassStatCard({
  label,
  value,
  icon: Icon,
  color,
  hint,
  loading,
  index = 0,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  hint?: string;
  loading?: boolean;
  index?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.3), ease: "easeOut" }}
      className="glass-card p-4 flex items-center gap-3"
    >
      <div
        className="p-2.5 rounded-[4px] shrink-0 flex items-center justify-center"
        style={{ backgroundColor: `${color}1A` }}
      >
        <Icon className="h-4 w-4" style={{ color }} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-muted-foreground truncate">{label}</p>
        <div className="text-lg font-bold tracking-tight truncate">
          {loading ? <Skeleton className="h-5 w-16 rounded-[4px]" /> : value}
        </div>
        {hint && (
          <p className="text-[10px] font-medium truncate" style={{ color }}>
            {hint}
          </p>
        )}
      </div>
    </motion.div>
  );
}

function GlassCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`glass-card ${className}`}>{children}</div>;
}

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-[4px] bg-muted/60">
        <Icon className="h-7 w-7 text-muted-foreground" />
      </div>
      <div className="mt-3 text-sm font-medium">{title}</div>
      <div className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</div>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function PillTabs({
  tabs,
  active,
  onSelect,
}: {
  tabs: SubTabDef[];
  active: HRMSubTab;
  onSelect: (id: HRMSubTab) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1 p-1 rounded-[4px] bg-secondary/50 w-fit max-w-full">
      {tabs.map((t) => {
        const isActive = active === t.id;
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            onClick={() => onSelect(t.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] transition-all whitespace-nowrap ${
              isActive
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            }`}
            style={isActive ? { color: HR_ACCENT } : undefined}
          >
            <Icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

function ComingSoonCard({
  icon: Icon,
  title,
  description,
  ctaLabel = "Get Started",
  onCta,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  ctaLabel?: string;
  onCta?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="glass-card p-8 flex flex-col items-center text-center max-w-2xl mx-auto"
    >
      <div
        className="flex h-16 w-16 items-center justify-center rounded-[4px] mb-4"
        style={{ backgroundColor: HR_ACCENT_LIGHT }}
      >
        <Icon className="h-8 w-8" style={{ color: HR_ACCENT }} />
      </div>
      <h3 className="text-lg font-bold tracking-tight">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground max-w-md">{description}</p>
      <div className="mt-5 flex items-center gap-2">
        <Button
          className="rounded-[4px]"
          style={{ backgroundColor: HR_ACCENT }}
          onClick={onCta || (() => toast.info(`${title} features coming soon`))}
        >
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          {ctaLabel}
        </Button>
        <span className="text-xs text-muted-foreground">Coming soon</span>
      </div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Main HRM Module
   ═══════════════════════════════════════════════════════════════ */

export function HrModule() {
  const hrmSubTab = useAppStore((s) => s.hrmSubTab);
  const setHRMSubTab = useAppStore((s) => s.setHRMSubTab);

  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Queries — keep the existing data fetching intact
  const { data: empData, isLoading: empLoading } = useQuery({
    queryKey: ["hr-employees", search, deptFilter, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (deptFilter !== "all") params.set("departmentId", deptFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      return api.get<{ items: any[] }>(`/api/hr/employees?${params.toString()}`);
    },
  });

  const { data: deptData } = useQuery({
    queryKey: ["hr-departments"],
    queryFn: () => api.get<{ items: any[] }>("/api/hr/departments"),
  });

  const { data: leaveData } = useQuery({
    queryKey: ["hr-leave"],
    queryFn: () => api.get<{ items: any[] }>("/api/hr/leave"),
  });

  const { data: payrollData } = useQuery({
    queryKey: ["hr-payroll"],
    queryFn: () => api.get<{ items: any[]; totals: any }>("/api/hr/payroll"),
  });

  const { data: attendanceData, isLoading: attLoading } = useQuery({
    queryKey: ["hr-attendance"],
    queryFn: () => api.get<{ items: any[] }>("/api/hr/attendance"),
  });

  const employees = empData?.items || [];
  const departments = deptData?.items || [];
  const leaves = leaveData?.items || [];
  const payroll = payrollData?.items || [];
  const attendance = attendanceData?.items || [];

  // Stats for the dashboard header strip
  const totalEmployees = employees.length;
  const onLeaveToday = employees.filter((e) => e.status === "on-leave").length;
  const pendingLeaves = leaves.filter((l) => l.status === "pending").length;
  const currentPeriodPayroll = payroll
    .filter((p) => p.status === "paid" || p.status === "processed")
    .reduce((s, p) => s + (p.netPay || 0), 0);

  const isRecruitment = hrmSubTab.startsWith("recruitment-");
  const isAmenities = hrmSubTab.startsWith("amenities-");
  const isSecondary = isRecruitment || isAmenities;

  const showStatsStrip =
    hrmSubTab === "dashboard" ||
    hrmSubTab === "employees" ||
    hrmSubTab === "attendance" ||
    hrmSubTab === "leave" ||
    hrmSubTab === "payroll";

  function handleAddEmployee() {
    if (hrmSubTab === "departments") {
      // Switch to employees tab so the Add dialog makes sense
      setHRMSubTab("employees");
    }
    setAddOpen(true);
  }

  return (
    <div className="space-y-5 module-hrm p-4 sm:p-6">
      {/* ─── Header ─── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-[4px]"
            style={{ backgroundColor: HR_ACCENT_LIGHT }}
          >
            <Users className="h-5 w-5" style={{ color: HR_ACCENT }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Human Resources</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {totalEmployees} employees · {departments.length} departments ·{" "}
              {pendingLeaves} pending approvals
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-[4px]"
            onClick={() => toast.info("Exporting employee data…")}
          >
            <FileText className="mr-1.5 h-4 w-4" />
            Export
          </Button>
          <Button
            size="sm"
            className="rounded-[4px]"
            style={{ backgroundColor: HR_ACCENT }}
            onClick={handleAddEmployee}
          >
            <UserPlus className="mr-1.5 h-4 w-4" />
            Add Employee
          </Button>
        </div>
      </div>

      {/* ─── Stats strip ─── */}
      {showStatsStrip && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <GlassStatCard
            index={0}
            label="Total Employees"
            value={totalEmployees}
            icon={Users}
            color={HR_ACCENT}
            hint="+3 this month"
            loading={empLoading}
          />
          <GlassStatCard
            index={1}
            label="On Leave Today"
            value={onLeaveToday}
            icon={UserCheck}
            color="#FFB900"
            hint={onLeaveToday > 0 ? "currently away" : "all present"}
          />
          <GlassStatCard
            index={2}
            label="Pending Leave Requests"
            value={pendingLeaves}
            icon={CalendarDays}
            color="#D83B01"
            hint={pendingLeaves > 0 ? "needs action" : "all clear"}
          />
          <GlassStatCard
            index={3}
            label="Monthly Payroll"
            value={formatMoney(currentPeriodPayroll)}
            icon={Wallet}
            color="#0078D4"
            hint="current period"
          />
        </div>
      )}

      {/* ─── Primary pill sub-tab navigation ─── */}
      <div className="overflow-x-auto scrollbar-thin -mx-1 px-1">
        <PillTabs tabs={PRIMARY_SUB_TABS} active={hrmSubTab} onSelect={setHRMSubTab} />
      </div>

      {/* Secondary pills (recruitment / amenities / loans / etc.) */}
      {isRecruitment && (
        <div className="overflow-x-auto scrollbar-thin -mx-1 px-1">
          <PillTabs tabs={RECRUITMENT_SUB_TABS} active={hrmSubTab} onSelect={setHRMSubTab} />
        </div>
      )}
      {isAmenities && (
        <div className="overflow-x-auto scrollbar-thin -mx-1 px-1">
          <PillTabs tabs={AMENITIES_SUB_TABS} active={hrmSubTab} onSelect={setHRMSubTab} />
        </div>
      )}

      {/* ─── Content area ─── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={hrmSubTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
        >
          {hrmSubTab === "dashboard" && (
            <DashboardView
              employees={employees}
              departments={departments}
              leaves={leaves}
              payroll={payroll}
              attendance={attendance}
              empLoading={empLoading}
              attLoading={attLoading}
              onNavigate={setHRMSubTab}
            />
          )}

          {hrmSubTab === "employees" && (
            <EmployeesTab
              data={employees}
              departments={departments}
              loading={empLoading}
              search={search}
              setSearch={setSearch}
              deptFilter={deptFilter}
              setDeptFilter={setDeptFilter}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              onAdd={() => setAddOpen(true)}
            />
          )}

          {hrmSubTab === "departments" && (
            <DepartmentsTab departments={departments} employees={employees} />
          )}

          {hrmSubTab === "attendance" && (
            <AttendanceTab items={attendance} loading={attLoading} />
          )}

          {hrmSubTab === "leave" && <LeaveTab leaves={leaves} />}

          {hrmSubTab === "payroll" && (
            <PayrollTab payroll={payroll} totals={payrollData?.totals} />
          )}

          {/* Generic placeholder pages: performance, loans, documents, reminders, reports, settings, recruitment-*, amenities-* */}
          {(hrmSubTab === "performance" ||
            hrmSubTab === "loans" ||
            hrmSubTab === "documents" ||
            hrmSubTab === "reminders" ||
            hrmSubTab === "reports" ||
            hrmSubTab === "settings" ||
            isRecruitment ||
            isAmenities) && (
            <ComingSoonCard
              icon={PLACEHOLDER_META[hrmSubTab]?.icon || FileText}
              title={PLACEHOLDER_META[hrmSubTab]?.title || "Coming Soon"}
              description={
                PLACEHOLDER_META[hrmSubTab]?.description ||
                "This feature is under development."
              }
              ctaLabel={PLACEHOLDER_META[hrmSubTab]?.ctaLabel || "Get Started"}
            />
          )}
        </motion.div>
      </AnimatePresence>

      <EmployeeFormDialog
        mode="add"
        open={addOpen}
        onOpenChange={setAddOpen}
        departments={departments}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Dashboard View
   ═══════════════════════════════════════════════════════════════ */

function DashboardView({
  employees,
  departments,
  leaves,
  payroll,
  attendance,
  empLoading,
  attLoading,
  onNavigate,
}: {
  employees: any[];
  departments: any[];
  leaves: any[];
  payroll: any[];
  attendance: any[];
  empLoading: boolean;
  attLoading: boolean;
  onNavigate: (t: HRMSubTab) => void;
}) {
  const activeCount = employees.filter((e) => e.status === "active").length;
  const onLeaveCount = employees.filter((e) => e.status === "on-leave").length;
  const presentToday = attendance.filter((a) => a.status === "present").length;
  const totalSalaries = employees.reduce((s, e) => s + (e.salary || 0), 0);
  const totalPayroll = payroll
    .filter((p) => p.status === "paid" || p.status === "processed")
    .reduce((s, p) => s + (p.netPay || 0), 0);

  const kpis = [
    { label: "Total Employees", value: employees.length, icon: Users, color: HR_ACCENT, tab: "employees" as HRMSubTab },
    { label: "Active Today", value: activeCount, icon: UserCheck, color: "#107C10", tab: "employees" as HRMSubTab },
    { label: "On Leave", value: onLeaveCount, icon: CalendarDays, color: "#FFB900", tab: "leave" as HRMSubTab },
    { label: "Present Today", value: presentToday, icon: Clock, color: "#0078D4", tab: "attendance" as HRMSubTab },
    { label: "Departments", value: departments.length, icon: Building2, color: "#5C2D91", tab: "departments" as HRMSubTab },
    { label: "Pending Leaves", value: leaves.filter((l) => l.status === "pending").length, icon: CalendarDays, color: "#D83B01", tab: "leave" as HRMSubTab },
    { label: "Annual Salaries", value: formatMoney(totalSalaries), icon: DollarSign, color: "#008575", tab: "payroll" as HRMSubTab },
    { label: "Period Payroll", value: formatMoney(totalPayroll), icon: Wallet, color: "#0078D4", tab: "payroll" as HRMSubTab },
  ];

  // Department distribution
  const deptCounts = departments.map((d) => ({
    name: d.name,
    color: getDeptColor(d.name, d.color),
    count: d.employeeCount ?? employees.filter((e) => e.departmentId === d.id).length,
  }));
  const maxDeptCount = Math.max(1, ...deptCounts.map((d) => d.count));

  // Recent hires (last 5)
  const recentHires = [...employees]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // Recent leave requests
  const recentLeaves = leaves.slice(0, 5);

  return (
    <div className="space-y-5">
      {/* KPI grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((kpi, i) => (
          <button
            key={kpi.label}
            onClick={() => onNavigate(kpi.tab)}
            className="text-left"
          >
            <GlassStatCard
              index={i}
              label={kpi.label}
              value={kpi.value}
              icon={kpi.icon}
              color={kpi.color}
              loading={empLoading && i === 0}
            />
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Department distribution */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="glass-card p-5 lg:col-span-2"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Department Distribution</h3>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-[4px] text-xs"
              onClick={() => onNavigate("departments")}
            >
              View all
              <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </div>
          {deptCounts.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No departments yet"
              description="Create departments to see distribution analytics."
            />
          ) : (
            <div className="space-y-3">
              {deptCounts.map((d) => (
                <div key={d.name} className="flex items-center gap-3">
                  <div className="flex items-center gap-2 w-44 shrink-0">
                    <span
                      className="h-2.5 w-2.5 rounded-[2px] shrink-0"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="text-xs truncate">{d.name}</span>
                  </div>
                  <div className="flex-1 h-2 bg-muted/40 rounded-[2px] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(d.count / maxDeptCount) * 100}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      className="h-full rounded-[2px]"
                      style={{ backgroundColor: d.color }}
                    />
                  </div>
                  <span className="text-xs font-medium w-8 text-right">{d.count}</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Attendance snapshot */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          className="glass-card p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Today&apos;s Attendance</h3>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-[4px] text-xs"
              onClick={() => onNavigate("attendance")}
            >
              View
              <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </div>
          {attLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full rounded-[4px]" />
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {[
                { label: "Present", value: attendance.filter((a) => a.status === "present").length, color: "#107C10" },
                { label: "Late", value: attendance.filter((a) => a.status === "late").length, color: "#FFB900" },
                { label: "Remote", value: attendance.filter((a) => a.status === "remote").length, color: "#0078D4" },
                { label: "Absent", value: attendance.filter((a) => a.status === "absent").length, color: "#A4262C" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-[4px] bg-muted/30 px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs">{item.label}</span>
                  </div>
                  <span className="text-sm font-bold" style={{ color: item.color }}>
                    {item.value}
                  </span>
                </div>
              ))}
              {attendance.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-4">
                  No attendance records yet today.
                </p>
              )}
            </div>
          )}
        </motion.div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Recent hires */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="glass-card p-5"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Recent Hires</h3>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-[4px] text-xs"
              onClick={() => onNavigate("employees")}
            >
              View all
              <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </div>
          {empLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
              ))}
            </div>
          ) : recentHires.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No employees yet"
              description="Add your first employee to get started."
            />
          ) : (
            <div className="space-y-2">
              {recentHires.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center gap-3 rounded-[4px] bg-muted/30 px-3 py-2"
                >
                  <Avatar className="h-8 w-8 rounded-[4px]">
                    <AvatarImage src={e.avatarUrl || undefined} />
                    <AvatarFallback
                      className="rounded-[4px] text-[10px] font-semibold"
                      style={{
                        backgroundColor: `${getDeptColor(e.departmentName, e.departmentColor)}20`,
                        color: getDeptColor(e.departmentName, e.departmentColor),
                      }}
                    >
                      {initialsOf(`${e.firstName} ${e.lastName}`)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">
                      {e.firstName} {e.lastName}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {e.position || "—"} · {e.departmentName || "—"}
                    </p>
                  </div>
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                    {formatDate(e.hireDate || e.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Recent leave requests */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.25 }}
          className="glass-card p-5"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Recent Leave Requests</h3>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-[4px] text-xs"
              onClick={() => onNavigate("leave")}
            >
              View all
              <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </div>
          {recentLeaves.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No leave requests"
              description="Pending and recent leaves will appear here."
            />
          ) : (
            <div className="space-y-2">
              {recentLeaves.map((l) => {
                const st = LEAVE_STATUS[l.status] || LEAVE_STATUS.pending;
                return (
                  <div
                    key={l.id}
                    className="flex items-center gap-3 rounded-[4px] bg-muted/30 px-3 py-2"
                  >
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-[4px] shrink-0"
                      style={{ backgroundColor: `${HR_ACCENT}1A` }}
                    >
                      <CalendarDays className="h-3.5 w-3.5" style={{ color: HR_ACCENT }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">
                        {l.firstName} {l.lastName}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {formatDate(l.startDate)} → {formatDate(l.endDate)} · {l.days}d
                      </p>
                    </div>
                    <Badge
                      className="rounded-[4px] text-[9px] px-1.5 py-0"
                      style={{ backgroundColor: st.bg, color: st.text }}
                    >
                      {st.label}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Employees Tab — CARD GRID (matching old app)
   ═══════════════════════════════════════════════════════════════ */

function EmployeesTab({
  data,
  departments,
  loading,
  search,
  setSearch,
  deptFilter,
  setDeptFilter,
  statusFilter,
  setStatusFilter,
  onAdd,
}: {
  data: any[];
  departments: any[];
  loading: boolean;
  search: string;
  setSearch: (v: string) => void;
  deptFilter: string;
  setDeptFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  onAdd: () => void;
}) {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<any | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/hr/employees/${id}`),
    onSuccess: () => {
      toast.success("Employee deleted");
      qc.invalidateQueries({ queryKey: ["hr-employees"] });
      setDeleteTarget(null);
    },
    onError: (e: any) => toast.error(e.message || "Failed to delete employee"),
    onSettled: () => setDeleting(false),
  });

  return (
    <div className="space-y-4">
      {/* Search & filter bar — inline glass-card */}
      <div className="glass-card p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employees…"
            className="h-9 rounded-[4px] pl-8 text-sm bg-secondary/40"
          />
        </div>
        <Select value={deptFilter} onValueChange={setDeptFilter}>
          <SelectTrigger size="sm" className="h-9 w-[150px] rounded-[4px] text-xs">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All departments</SelectItem>
            {departments.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger size="sm" className="h-9 w-[130px] rounded-[4px] text-xs">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="on-leave">On leave</SelectItem>
            <SelectItem value="probation">Probation</SelectItem>
            <SelectItem value="terminated">Terminated</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground ml-auto">
          {data.length} {data.length === 1 ? "employee" : "employees"}
        </span>
        <Button
          size="sm"
          className="rounded-[4px] h-9"
          style={{ backgroundColor: HR_ACCENT }}
          onClick={onAdd}
        >
          <Plus className="mr-1 h-3.5 w-3.5" />
          Add
        </Button>
      </div>

      {/* Card grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-[4px]" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="glass-card">
          <EmptyState
            icon={Users}
            title="No employees found"
            description="Try adjusting your search or filters, or add a new employee."
            action={
              <Button
                className="rounded-[4px]"
                style={{ backgroundColor: HR_ACCENT }}
                onClick={onAdd}
              >
                <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                Add Employee
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {data.map((emp, i) => {
              const st = EMP_STATUS_STYLE[emp.status] || EMP_STATUS_STYLE.active;
              const deptColor = getDeptColor(emp.departmentName, emp.departmentColor);
              return (
                <motion.div
                  key={emp.id}
                  custom={i}
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  layout
                  className="glass-card p-4 group relative cursor-pointer transition-all hover:shadow-md hover:ring-1 hover:ring-[var(--module-accent,#107C10)]/30"
                  onClick={() => setSelected(emp)}
                >
                  {/* Hover actions */}
                  <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditing(emp);
                      }}
                      className="p-1.5 rounded-[4px] bg-background/90 hover:bg-accent transition-colors shadow-sm"
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(emp);
                      }}
                      className="p-1.5 rounded-[4px] bg-background/90 hover:bg-destructive/10 transition-colors shadow-sm"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </button>
                  </div>

                  <div className="flex items-start gap-3">
                    {/* Avatar with initials fallback */}
                    <Avatar className="h-11 w-11 rounded-full shrink-0">
                      <AvatarImage src={emp.avatarUrl || undefined} />
                      <AvatarFallback
                        className="rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: deptColor }}
                      >
                        {initialsOf(`${emp.firstName} ${emp.lastName}`)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate text-sm">
                        {emp.firstName} {emp.lastName}
                      </p>
                      {emp.position && (
                        <p className="text-xs text-muted-foreground truncate">
                          {emp.position}
                        </p>
                      )}
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        {emp.departmentName && (
                          <Badge
                            variant="outline"
                            className="rounded-[4px] text-[10px] px-2 py-0 border-0 font-medium"
                            style={{
                              backgroundColor: `${deptColor}20`,
                              color: deptColor,
                            }}
                          >
                            {emp.departmentName}
                          </Badge>
                        )}
                        <Badge
                          variant="outline"
                          className="rounded-[4px] text-[10px] px-2 py-0 border-0 font-medium"
                          style={{ backgroundColor: st.bg, color: st.text }}
                        >
                          {st.label}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Contact info */}
                  <div className="mt-3 pt-3 border-t border-border/50 flex flex-col gap-1.5">
                    {emp.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span className="truncate">{emp.email}</span>
                      </div>
                    )}
                    {emp.phone && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3 shrink-0" />
                        <span className="truncate">{emp.phone}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3 shrink-0" />
                      <span>Hired {formatDate(emp.hireDate)}</span>
                      {emp.salary ? (
                        <span className="ml-auto font-medium text-foreground">
                          {formatMoney(emp.salary)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {selected && (
        <EmployeeDetailDialog
          employee={selected}
          open={!!selected}
          onOpenChange={(o) => !o && setSelected(null)}
        />
      )}

      {editing && (
        <EmployeeFormDialog
          mode="edit"
          employee={editing}
          departments={departments}
          open={!!editing}
          onOpenChange={(o) => !o && setEditing(null)}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmDialog
          title="Delete Employee"
          name={`${deleteTarget.firstName} ${deleteTarget.lastName}`}
          open={!!deleteTarget}
          onOpenChange={(o) => !o && setDeleteTarget(null)}
          onConfirm={() => {
            setDeleting(true);
            deleteMutation.mutate(deleteTarget.id);
          }}
          loading={deleting}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Employee Detail Dialog
   ═══════════════════════════════════════════════════════════════ */

function EmployeeDetailDialog({
  employee,
  open,
  onOpenChange,
}: {
  employee: any;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [detail, setDetail] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !employee?.id) return;
    let cancelled = false;
    setDetail(null);
    setLoading(true);
    api
      .get<{ item: any }>(`/api/hr/employees/${employee.id}`)
      .then((res) => {
        if (!cancelled) setDetail(res.item);
      })
      .catch(() => {
        if (!cancelled) setDetail(employee);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, employee?.id, employee]);

  const st = EMP_STATUS_STYLE[employee.status] || EMP_STATUS_STYLE.active;
  const deptColor = getDeptColor(employee.departmentName, employee.departmentColor);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl rounded-[4px] p-0">
        <DialogHeader className="border-b border-border p-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 rounded-[4px]">
              <AvatarImage src={employee.avatarUrl || undefined} />
              <AvatarFallback
                className="rounded-[4px] text-sm font-bold text-white"
                style={{ backgroundColor: deptColor }}
              >
                {initialsOf(`${employee.firstName} ${employee.lastName}`)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-base">
                {employee.firstName} {employee.lastName}
              </DialogTitle>
              <DialogDescription>
                {employee.position || "Employee"} · {employee.employeeNo}
              </DialogDescription>
            </div>
            <Badge
              className="rounded-[4px] text-[10px]"
              style={{ backgroundColor: st.bg, color: st.text }}
            >
              {st.label}
            </Badge>
          </div>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto scrollbar-thin">
          <div className="grid grid-cols-2 gap-3 p-4">
            <InfoItem icon={Mail} label="Email" value={employee.email} />
            <InfoItem icon={Phone} label="Phone" value={employee.phone || "—"} />
            <InfoItem icon={Building2} label="Department" value={employee.departmentName || "—"} />
            <InfoItem
              icon={Briefcase}
              label="Type"
              value={EMPLOYMENT_TYPE_LABEL[employee.employmentType] || employee.employmentType || "—"}
            />
            <InfoItem icon={MapPin} label="Location" value={employee.location || "—"} />
            <InfoItem icon={Calendar} label="Hire date" value={formatDate(employee.hireDate)} />
            <InfoItem
              icon={DollarSign}
              label="Base salary"
              value={employee.salary ? formatMoney(employee.salary) : "—"}
            />
          </div>

          {detail?.attendance?.length > 0 && (
            <div className="border-t border-border p-4">
              <div className="mb-2 text-xs font-semibold text-muted-foreground">
                RECENT ATTENDANCE
              </div>
              <div className="space-y-1.5">
                {detail.attendance.slice(0, 5).map((a: any) => {
                  const ast = ATTENDANCE_STATUS[a.status] || ATTENDANCE_STATUS.present;
                  return (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-[4px] bg-muted/40 px-2.5 py-1.5 text-xs"
                    >
                      <span>{formatDate(a.date)}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">
                          {formatTime(a.checkIn)} → {formatTime(a.checkOut)}
                        </span>
                        <Badge
                          className="rounded-[4px] text-[9px]"
                          style={{ backgroundColor: ast.bg, color: ast.text }}
                        >
                          {ast.label}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {detail?.leaveRequests?.length > 0 && (
            <div className="border-t border-border p-4">
              <div className="mb-2 text-xs font-semibold text-muted-foreground">
                RECENT LEAVE REQUESTS
              </div>
              <div className="space-y-1.5">
                {detail.leaveRequests.slice(0, 4).map((l: any) => {
                  const lst = LEAVE_STATUS[l.status] || LEAVE_STATUS.pending;
                  return (
                    <div
                      key={l.id}
                      className="flex items-center justify-between rounded-[4px] bg-muted/40 px-2.5 py-1.5 text-xs"
                    >
                      <div>
                        <span className="font-medium capitalize">{l.type}</span>
                        <span className="ml-2 text-muted-foreground">
                          {formatDate(l.startDate)} → {formatDate(l.endDate)} · {l.days}d
                        </span>
                      </div>
                      <Badge
                        className="rounded-[4px] text-[9px]"
                        style={{ backgroundColor: lst.bg, color: lst.text }}
                      >
                        {lst.label}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-muted/60">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
        <div className="truncate text-sm">{value}</div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Edit Employee Dialog
   ═══════════════════════════════════════════════════════════════ */

function EmployeeFormDialog({
  mode,
  employee,
  departments,
  open,
  onOpenChange,
}: {
  mode: "add" | "edit";
  employee?: any;
  departments: any[];
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const isEdit = mode === "edit";
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    employeeNo: "",
    departmentId: "",
    position: "",
    employmentType: "full-time",
    status: "active",
    hireDate: "",
    salary: "",
    location: "",
  });

  useEffect(() => {
    if (!open) return;
    if (isEdit && employee) {
      setForm({
        firstName: employee.firstName || "",
        lastName: employee.lastName || "",
        email: employee.email || "",
        phone: employee.phone || "",
        employeeNo: employee.employeeNo || "",
        departmentId: employee.departmentId || "",
        position: employee.position || "",
        employmentType: employee.employmentType || "full-time",
        status: employee.status || "active",
        hireDate: employee.hireDate ? String(employee.hireDate).split("T")[0] : "",
        salary: employee.salary ? String(employee.salary) : "",
        location: employee.location || "",
      });
    } else if (!isEdit) {
      setForm({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        employeeNo: "",
        departmentId: "",
        position: "",
        employmentType: "full-time",
        status: "active",
        hireDate: "",
        salary: "",
        location: "",
      });
    }
  }, [open, isEdit, employee]);

  const mutation = useMutation({
    mutationFn: (data: any) =>
      isEdit && employee
        ? api.patch(`/api/hr/employees/${employee.id}`, data)
        : api.post("/api/hr/employees", data),
    onSuccess: () => {
      toast.success(isEdit ? "Employee updated" : "Employee added");
      qc.invalidateQueries({ queryKey: ["hr-employees"] });
      onOpenChange(false);
    },
    onError: (e: any) =>
      toast.error(e.message || `Failed to ${isEdit ? "update" : "add"} employee`),
  });

  const submitLabel = mutation.isPending
    ? isEdit
      ? "Saving…"
      : "Adding…"
    : isEdit
      ? "Save changes"
      : "Add employee";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto scrollbar-thin rounded-[4px] p-0">
        <DialogHeader className="border-b border-border p-4">
          <DialogTitle>{isEdit ? "Edit employee" : "Add new employee"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Update ${employee?.firstName ?? ""} ${employee?.lastName ?? ""}'s information.`
              : "Fill in the employee details below to create a new record."}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(form);
          }}
          className="space-y-3 p-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <FormField label="First name *">
              <Input
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="rounded-[4px]"
                required
              />
            </FormField>
            <FormField label="Last name *">
              <Input
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="rounded-[4px]"
                required
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Email *">
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="rounded-[4px]"
                required
              />
            </FormField>
            <FormField label="Phone">
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="rounded-[4px]"
              />
            </FormField>
          </div>
          {!isEdit && (
            <FormField label="Employee # (auto)">
              <Input
                value={form.employeeNo}
                onChange={(e) => setForm({ ...form, employeeNo: e.target.value })}
                placeholder="Leave empty to auto-generate"
                className="rounded-[4px]"
              />
            </FormField>
          )}
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Department">
              <Select
                value={form.departmentId}
                onValueChange={(v) => setForm({ ...form, departmentId: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Position">
              <Input
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                placeholder="e.g. Senior Engineer"
                className="rounded-[4px]"
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Employment type">
              <Select
                value={form.employmentType}
                onValueChange={(v) => setForm({ ...form, employmentType: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="full-time">Full-time</SelectItem>
                  <SelectItem value="part-time">Part-time</SelectItem>
                  <SelectItem value="contract">Contract</SelectItem>
                  <SelectItem value="intern">Intern</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Status">
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="on-leave">On leave</SelectItem>
                  <SelectItem value="probation">Probation</SelectItem>
                  <SelectItem value="terminated">Terminated</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Hire date">
              <Input
                type="date"
                value={form.hireDate}
                onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
                className="rounded-[4px]"
              />
            </FormField>
            <FormField label="Annual salary (USD)">
              <Input
                type="number"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                placeholder="e.g. 75000"
                className="rounded-[4px]"
              />
            </FormField>
          </div>
          <FormField label="Location">
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g. Doha, Qatar"
              className="rounded-[4px]"
            />
          </FormField>
          <DialogFooter className="border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              className="rounded-[4px]"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-[4px]"
              style={{ backgroundColor: HR_ACCENT }}
            >
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function DeleteConfirmDialog({
  title,
  name,
  open,
  onOpenChange,
  onConfirm,
  loading,
}: {
  title: string;
  name: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: () => void;
  loading: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">{name}</span>? This action cannot be
            undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="rounded-[4px]"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="rounded-[4px]"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Departments Tab — CARD GRID
   ═══════════════════════════════════════════════════════════════ */

function DepartmentsTab({
  departments,
  employees,
}: {
  departments: any[];
  employees: any[];
}) {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post("/api/hr/departments", data),
    onSuccess: () => {
      toast.success("Department created");
      qc.invalidateQueries({ queryKey: ["hr-departments"] });
      setAddOpen(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed to create department"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Departments</h3>
          <p className="text-xs text-muted-foreground">
            {departments.length} departments across your organization
          </p>
        </div>
        <Button
          size="sm"
          className="rounded-[4px]"
          style={{ backgroundColor: HR_ACCENT }}
          onClick={() => setAddOpen(true)}
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          New department
        </Button>
      </div>

      {departments.length === 0 ? (
        <div className="glass-card">
          <EmptyState
            icon={Building2}
            title="No departments yet"
            description="Create departments to organize your workforce."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {departments.map((d, i) => {
              const empCount = d.employeeCount ?? employees.filter((e) => e.departmentId === d.id).length;
              const deptColor = getDeptColor(d.name, d.color);
              return (
                <motion.div
                  key={d.id}
                  custom={i}
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  layout
                  className="glass-card p-4 transition-all hover:shadow-md hover:ring-1 hover:ring-[var(--module-accent,#107C10)]/30"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-11 h-11 rounded-[4px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${deptColor}20` }}
                    >
                      <Building2 className="h-5 w-5" style={{ color: deptColor }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate text-sm">{d.name}</p>
                      {d.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                          {d.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      <span className="font-medium text-foreground">{empCount}</span>
                      <span>employees</span>
                    </div>
                    <span
                      className="h-3 w-3 rounded-[2px]"
                      style={{ backgroundColor: deptColor }}
                      title={deptColor}
                    />
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="rounded-[4px]">
          <DialogHeader>
            <DialogTitle>New department</DialogTitle>
            <DialogDescription>
              Create a new department to organize your workforce.
            </DialogDescription>
          </DialogHeader>
          <DepartmentForm
            onSubmit={(v) => createMutation.mutate(v)}
            loading={createMutation.isPending}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DepartmentForm({
  onSubmit,
  loading,
}: {
  onSubmit: (v: any) => void;
  loading: boolean;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#0078D4");

  const colors = [
    "#0078D4",
    "#107C10",
    "#D83B01",
    "#5C2D91",
    "#FFB900",
    "#6264A7",
    "#605E5C",
    "#008575",
    "#E3008C",
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name, description, color });
      }}
      className="space-y-3"
    >
      <div className="space-y-1.5">
        <Label className="text-xs">Department name *</Label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Engineering"
          className="rounded-[4px]"
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Description</Label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What does this department do?"
          className="min-h-[70px] rounded-[4px]"
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Color</Label>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className="flex h-7 w-7 items-center justify-center rounded-[4px] border-2 transition-all"
              style={{
                backgroundColor: c,
                borderColor: color === c ? "#00000040" : "transparent",
              }}
            >
              {color === c && <Check className="h-3.5 w-3.5 text-white" />}
            </button>
          ))}
        </div>
      </div>
      <DialogFooter className="pt-2">
        <Button
          type="submit"
          disabled={loading}
          className="rounded-[4px]"
          style={{ backgroundColor: HR_ACCENT }}
        >
          {loading ? "Creating…" : "Create department"}
        </Button>
      </DialogFooter>
    </form>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Attendance Tab
   ═══════════════════════════════════════════════════════════════ */

function AttendanceTab({ items, loading }: { items: any[]; loading: boolean }) {
  const stats = [
    { label: "Present", value: items.filter((a) => a.status === "present").length, color: "#107C10" },
    { label: "Late", value: items.filter((a) => a.status === "late").length, color: "#FFB900" },
    { label: "Remote", value: items.filter((a) => a.status === "remote").length, color: "#0078D4" },
    { label: "Absent", value: items.filter((a) => a.status === "absent").length, color: "#A4262C" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s, i) => (
          <GlassStatCard
            key={s.label}
            index={i}
            label={s.label}
            value={loading ? "—" : s.value}
            icon={Clock}
            color={s.color}
          />
        ))}
      </div>

      <div className="glass-card">
        <div className="border-b border-border p-4">
          <h3 className="text-base font-semibold">Recent Attendance</h3>
          <p className="text-xs text-muted-foreground">Last 30 days</p>
        </div>
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No attendance records"
            description="Attendance data will appear here once employees check in."
          />
        ) : (
          <div className="max-h-[500px] overflow-y-auto scrollbar-thin">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="pl-4 text-xs">Employee</TableHead>
                  <TableHead className="text-xs">Department</TableHead>
                  <TableHead className="text-xs">Date</TableHead>
                  <TableHead className="text-xs">Check-in</TableHead>
                  <TableHead className="text-xs">Check-out</TableHead>
                  <TableHead className="text-xs">Hours</TableHead>
                  <TableHead className="pr-4 text-xs">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((a) => {
                  const st = ATTENDANCE_STATUS[a.status] || ATTENDANCE_STATUS.present;
                  const deptColor = getDeptColor(a.departmentName, a.departmentColor);
                  return (
                    <TableRow key={a.id} className="border-border">
                      <TableCell className="pl-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-7 w-7 rounded-[4px]">
                            <AvatarFallback
                              className="rounded-[4px] text-[10px] font-semibold text-white"
                              style={{ backgroundColor: deptColor }}
                            >
                              {initialsOf(`${a.firstName} ${a.lastName}`)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-xs font-medium">
                              {a.firstName} {a.lastName}
                            </div>
                            <div className="text-[10px] text-muted-foreground">{a.employeeNo}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {a.departmentName ? (
                          <Badge
                            className="rounded-[4px] text-[10px]"
                            style={{ backgroundColor: `${deptColor}20`, color: deptColor }}
                          >
                            {a.departmentName}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDate(a.date)}
                      </TableCell>
                      <TableCell className="text-xs">{a.checkIn ? formatTime(a.checkIn) : "—"}</TableCell>
                      <TableCell className="text-xs">{a.checkOut ? formatTime(a.checkOut) : "—"}</TableCell>
                      <TableCell className="text-xs font-medium">
                        {a.workHours ? `${a.workHours}h` : "—"}
                      </TableCell>
                      <TableCell className="pr-4">
                        <Badge
                          className="rounded-[4px] text-[10px]"
                          style={{ backgroundColor: st.bg, color: st.text }}
                        >
                          {st.label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Leave Tab
   ═══════════════════════════════════════════════════════════════ */

function LeaveTab({ leaves }: { leaves: any[] }) {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch("/api/hr/leave", { id, status }),
    onSuccess: (_v, vars) => {
      toast.success(vars.status === "approved" ? "Leave approved" : "Leave rejected");
      qc.invalidateQueries({ queryKey: ["hr-leave"] });
      qc.invalidateQueries({ queryKey: ["hr-employees"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to update leave"),
  });

  return (
    <div className="glass-card">
      <div className="flex flex-row items-center justify-between border-b border-border p-4">
        <div>
          <h3 className="text-base font-semibold">Leave Requests</h3>
          <p className="text-xs text-muted-foreground">
            {leaves.length} total · {leaves.filter((l) => l.status === "pending").length} pending
          </p>
        </div>
        <Button
          size="sm"
          className="rounded-[4px]"
          style={{ backgroundColor: HR_ACCENT }}
          onClick={() => setAddOpen(true)}
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Request leave
        </Button>
      </div>

      {leaves.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No leave requests"
          description="When employees request leave, it will appear here for approval."
        />
      ) : (
        <div className="max-h-[600px] overflow-y-auto scrollbar-thin divide-y divide-border">
          {leaves.map((l, i) => {
            const st = LEAVE_STATUS[l.status] || LEAVE_STATUS.pending;
            const TypeIcon = LEAVE_TYPE_ICON[l.type] || CalendarOff;
            const deptColor = getDeptColor(l.departmentName, l.departmentColor);
            return (
              <motion.div
                key={l.id}
                custom={i}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]"
                    style={{ backgroundColor: `${HR_ACCENT}1A` }}
                  >
                    <TypeIcon className="h-4 w-4" style={{ color: HR_ACCENT }} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold capitalize">{l.type} leave</span>
                      <Badge
                        className="rounded-[4px] text-[10px]"
                        style={{ backgroundColor: st.bg, color: st.text }}
                      >
                        {st.label}
                      </Badge>
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {l.firstName} {l.lastName}
                      </span>{" "}
                      ·{" "}
                      {l.departmentName ? (
                        <Badge
                          className="rounded-[4px] text-[9px] px-1.5 py-0 ml-1"
                          style={{ backgroundColor: `${deptColor}20`, color: deptColor }}
                        >
                          {l.departmentName}
                        </Badge>
                      ) : (
                        "—"
                      )}{" "}
                      · {formatDate(l.startDate)} → {formatDate(l.endDate)} ·{" "}
                      <span className="font-medium">{l.days} days</span>
                    </div>
                    {l.reason && (
                      <div className="mt-1 text-xs italic text-muted-foreground">“{l.reason}”</div>
                    )}
                  </div>
                </div>
                {l.status === "pending" && (
                  <div className="flex gap-2 self-end sm:self-center">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-[4px] text-destructive hover:text-destructive"
                      onClick={() => updateMutation.mutate({ id: l.id, status: "rejected" })}
                      disabled={updateMutation.isPending}
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      className="rounded-[4px]"
                      style={{ backgroundColor: HR_ACCENT }}
                      onClick={() => updateMutation.mutate({ id: l.id, status: "approved" })}
                      disabled={updateMutation.isPending}
                    >
                      <Check className="mr-1 h-3.5 w-3.5" />
                      Approve
                    </Button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      <AddLeaveDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}

function AddLeaveDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const { data: empData } = useQuery({
    queryKey: ["hr-employees", "", "all", "all"],
    queryFn: () => api.get<{ items: any[] }>("/api/hr/employees"),
  });
  const employees = empData?.items || [];

  const [employeeId, setEmployeeId] = useState("");
  const [type, setType] = useState("annual");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  const mutation = useMutation({
    mutationFn: (data: any) => api.post("/api/hr/leave", data),
    onSuccess: () => {
      toast.success("Leave request submitted");
      qc.invalidateQueries({ queryKey: ["hr-leave"] });
      onOpenChange(false);
      setEmployeeId("");
      setType("annual");
      setStartDate("");
      setEndDate("");
      setReason("");
    },
    onError: (e: any) => toast.error(e.message || "Failed to submit"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px]">
        <DialogHeader>
          <DialogTitle>Request leave</DialogTitle>
          <DialogDescription>
            Submit a new leave request on behalf of an employee.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate({ employeeId, type, startDate, endDate, reason });
          }}
          className="space-y-3"
        >
          <div className="space-y-1.5">
            <Label className="text-xs">Employee</Label>
            <Select value={employeeId} onValueChange={setEmployeeId} required>
              <SelectTrigger className="rounded-[4px]">
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {employees.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.firstName} {e.lastName} — {e.employeeNo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Leave type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="annual">Annual leave</SelectItem>
                <SelectItem value="sick">Sick leave</SelectItem>
                <SelectItem value="personal">Personal</SelectItem>
                <SelectItem value="unpaid">Unpaid</SelectItem>
                <SelectItem value="maternity">Maternity</SelectItem>
                <SelectItem value="paternity">Paternity</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Start date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-[4px]"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">End date</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-[4px]"
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Reason (optional)</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly describe the reason for leave"
              className="min-h-[60px] rounded-[4px]"
            />
          </div>
          <DialogFooter className="pt-2">
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-[4px]"
              style={{ backgroundColor: HR_ACCENT }}
            >
              {mutation.isPending ? "Submitting…" : "Submit request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Payroll Tab
   ═══════════════════════════════════════════════════════════════ */

function PayrollTab({ payroll, totals }: { payroll: any[]; totals?: any }) {
  const summaryStats = [
    { label: "Total net pay", value: formatMoney(totals?.totalNetPay || 0), icon: Wallet, color: HR_ACCENT },
    { label: "Total bonus", value: formatMoney(totals?.totalBonus || 0), icon: TrendingUp, color: "#0078D4" },
    { label: "Total deductions", value: formatMoney(totals?.totalDeductions || 0), icon: DollarSign, color: "#D83B01" },
    { label: "Records", value: totals?.count || 0, icon: Users, color: "#605E5C" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {summaryStats.map((s, i) => (
          <GlassStatCard
            key={s.label}
            index={i}
            label={s.label}
            value={s.value}
            icon={s.icon}
            color={s.color}
          />
        ))}
      </div>

      <div className="glass-card">
        <div className="border-b border-border p-4">
          <h3 className="text-base font-semibold">Payroll Records</h3>
          <p className="text-xs text-muted-foreground">
            Latest payroll runs and their statuses
          </p>
        </div>
        {payroll.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No payroll records"
            description="Payroll records will appear here once processed."
          />
        ) : (
          <div className="max-h-[500px] overflow-y-auto scrollbar-thin">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="pl-4 text-xs">Employee</TableHead>
                  <TableHead className="text-xs">Period</TableHead>
                  <TableHead className="text-right text-xs">Base</TableHead>
                  <TableHead className="text-right text-xs">Bonus</TableHead>
                  <TableHead className="text-right text-xs">Deduct.</TableHead>
                  <TableHead className="text-right text-xs">Net pay</TableHead>
                  <TableHead className="pr-4 text-xs">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payroll.map((p) => {
                  const st = PAYROLL_STATUS[p.status] || PAYROLL_STATUS.draft;
                  const deptColor = getDeptColor(p.departmentName, p.departmentColor);
                  return (
                    <TableRow key={p.id} className="border-border">
                      <TableCell className="pl-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-7 w-7 rounded-[4px]">
                            <AvatarFallback
                              className="rounded-[4px] text-[10px] font-semibold text-white"
                              style={{ backgroundColor: deptColor }}
                            >
                              {initialsOf(`${p.firstName} ${p.lastName}`)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-xs font-medium">
                              {p.firstName} {p.lastName}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {p.departmentName || "—"}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className="rounded-[4px] font-mono text-[10px]"
                        >
                          {p.period}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-xs">
                        {formatMoney(p.baseSalary)}
                      </TableCell>
                      <TableCell className="text-right text-xs text-[#107C10]">
                        +{formatMoney(p.bonus)}
                      </TableCell>
                      <TableCell className="text-right text-xs text-[#D83B01]">
                        -{formatMoney(p.deductions)}
                      </TableCell>
                      <TableCell className="text-right text-xs font-bold">
                        {formatMoney(p.netPay)}
                      </TableCell>
                      <TableCell className="pr-4">
                        <Badge
                          className="rounded-[4px] text-[10px]"
                          style={{ backgroundColor: st.bg, color: st.text }}
                        >
                          {st.label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}

