"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useAppStore, type HRMSubTab } from "@/stores/app-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Users,
  UserPlus,
  CalendarDays,
  Clock,
  Wallet,
  Search,
  CheckCircle2,
  XCircle,
  MoreHorizontal,
  Building2,
  Briefcase,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Filter,
  Download,
  TrendingUp,
  UserCheck,
  DollarSign,
  Plus,
  Pencil,
  Trash2,
  Clock3,
  Plane,
  Stethoscope,
  Heart,
  Baby,
  CalendarOff,
  Check,
  X,
  ArrowUpRight,
  FileText,
  BarChart3,
  Settings as SettingsIcon,
} from "lucide-react";

const HR_ACCENT = "#107C10";

const EMP_STATUS_STYLE: Record<string, { bg: string; text: string; label: string }> = {
  active: { bg: "#DFF6DD", text: "#107C10", label: "Active" },
  "on-leave": { bg: "#FFF4CE", text: "#806700", label: "On Leave" },
  terminated: { bg: "#FDE7E9", text: "#A4262C", label: "Terminated" },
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

const LEAVE_TYPE_ICON: Record<string, any> = {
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

// ============ Main Module ============
export function HrModule() {
  // Use hrmSubTab from the global store (synced with sidebar submenu)
  const hrmSubTab = useAppStore((s) => s.hrmSubTab);
  const setHRMSubTab = useAppStore((s) => s.setHRMSubTab);
  const tab = hrmSubTab === "dashboard" ? "employees" : hrmSubTab; // map dashboard→employees for the tabs

  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Queries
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

  const employees = empData?.items || [];
  const departments = deptData?.items || [];
  const leaves = leaveData?.items || [];
  const payroll = payrollData?.items || [];

  // Stats
  const totalEmployees = employees.length;
  const onLeaveToday = employees.filter((e) => e.status === "on-leave").length;
  const pendingLeaves = leaves.filter((l) => l.status === "pending").length;

  // Current period payroll (latest)
  const currentPeriodPayroll = payroll
    .filter((p) => p.status === "paid" || p.status === "processed")
    .reduce((s, p) => s + p.netPay, 0);

  const stats = [
    {
      label: "Total Employees",
      value: totalEmployees,
      icon: Users,
      color: HR_ACCENT,
      change: "+3 this month",
    },
    {
      label: "On Leave Today",
      value: onLeaveToday,
      icon: UserCheck,
      color: "#FFB900",
      change: onLeaveToday > 0 ? "currently away" : "all present",
    },
    {
      label: "Pending Leave Requests",
      value: pendingLeaves,
      icon: CalendarDays,
      color: "#D83B01",
      change: pendingLeaves > 0 ? "needs action" : "all clear",
    },
    {
      label: "Monthly Payroll",
      value: formatMoney(currentPeriodPayroll),
      icon: Wallet,
      color: "#0078D4",
      change: "current period",
    },
  ];

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-[4px]"
            style={{ backgroundColor: `${HR_ACCENT}15` }}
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
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="rounded-[4px]">
            <Download className="mr-1.5 h-4 w-4" />
            Export
          </Button>
          <Button
            size="sm"
            className="rounded-[4px]"
            style={{ backgroundColor: HR_ACCENT }}
            onClick={() => setAddOpen(true)}
          >
            <UserPlus className="mr-1.5 h-4 w-4" />
            Add Employee
          </Button>
        </div>
      </div>

      {/* Stats — show on dashboard + always above tabs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="rounded-[4px]">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${s.color}15` }}
                >
                  <s.icon className="h-4 w-4" style={{ color: s.color }} />
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight">
                {empLoading && s.label === "Total Employees" ? (
                  <Skeleton className="h-7 w-16 rounded-[4px]" />
                ) : (
                  s.value
                )}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">{s.label}</div>
              <div className="mt-1.5 text-[10px] font-medium" style={{ color: s.color }}>
                {s.change}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={(v) => setHRMSubTab(v as HRMSubTab)} className="mt-6">
        <div className="overflow-x-auto scrollbar-thin">
          <TabsList className="w-fit rounded-[4px]">
            <TabsTrigger value="employees" className="rounded-[4px]">
              <Users className="mr-1.5 h-3.5 w-3.5" />
              Employees
            </TabsTrigger>
            <TabsTrigger value="departments" className="rounded-[4px]">
              <Building2 className="mr-1.5 h-3.5 w-3.5" />
              Departments
            </TabsTrigger>
            <TabsTrigger value="attendance" className="rounded-[4px]">
              <Clock className="mr-1.5 h-3.5 w-3.5" />
              Attendance
            </TabsTrigger>
            <TabsTrigger value="leave" className="rounded-[4px]">
              <CalendarDays className="mr-1.5 h-3.5 w-3.5" />
              Leave Requests
              {pendingLeaves > 0 && (
                <Badge
                  className="ml-1.5 rounded-[4px] px-1.5 py-0 text-[9px]"
                  style={{ backgroundColor: "#FDE7E9", color: "#A4262C" }}
                >
                  {pendingLeaves}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="payroll" className="rounded-[4px]">
              <Wallet className="mr-1.5 h-3.5 w-3.5" />
              Payroll
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="employees" className="mt-4">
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
          />
        </TabsContent>

        <TabsContent value="departments" className="mt-4">
          <DepartmentsTab departments={departments} employees={employees} />
        </TabsContent>

        <TabsContent value="attendance" className="mt-4">
          <AttendanceTab />
        </TabsContent>

        <TabsContent value="leave" className="mt-4">
          <LeaveTab leaves={leaves} />
        </TabsContent>

        <TabsContent value="payroll" className="mt-4">
          <PayrollTab payroll={payroll} totals={payrollData?.totals} />
        </TabsContent>
      </Tabs>

      {/* ─── Sub-tab views (recruitment, amenities, loans, etc.) ─── */}
      {/* These render when a sidebar submenu item is selected that
          doesn't map to a primary tab above */}

      {/* Recruitment */}
      {(hrmSubTab === "recruitment-vacancies" || hrmSubTab === "recruitment-candidates" ||
        hrmSubTab === "recruitment-interviews" || hrmSubTab === "recruitment-offers") && (
        <Card className="mt-6 rounded-[4px]">
          <CardHeader>
            <CardTitle className="text-base">
              {hrmSubTab === "recruitment-vacancies" && "Recruitment — Vacancies"}
              {hrmSubTab === "recruitment-candidates" && "Recruitment — Candidates"}
              {hrmSubTab === "recruitment-interviews" && "Recruitment — Interviews"}
              {hrmSubTab === "recruitment-offers" && "Recruitment — Offers"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center py-12 text-center">
              <UserPlus className="mb-3 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm font-medium">Recruitment module</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Manage job vacancies, track candidates, schedule interviews, and issue offer letters.
              </p>
              <Button className="mt-4 rounded-[4px]" variant="outline" size="sm"
                onClick={() => toast.info("Recruitment features coming soon")}>
                Get Started
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loans */}
      {hrmSubTab === "loans" && (
        <Card className="mt-6 rounded-[4px]">
          <CardHeader><CardTitle className="text-base">Employee Loans</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-col items-center py-12 text-center">
              <Wallet className="mb-3 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm font-medium">Loan Management</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Track employee loans, installment schedules, and repayment status.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reminders */}
      {hrmSubTab === "reminders" && (
        <Card className="mt-6 rounded-[4px]">
          <CardHeader><CardTitle className="text-base">HR Reminders</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-col items-center py-12 text-center">
              <Clock className="mb-3 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm font-medium">Reminders & Alerts</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Document expiry, probation end dates, contract renewals, and birthday reminders.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Employee Amenities */}
      {hrmSubTab?.startsWith("amenities-") && (
        <Card className="mt-6 rounded-[4px]">
          <CardHeader>
            <CardTitle className="text-base">
              Employee Amenities — {hrmSubTab.replace("amenities-", "").replace(/-/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center py-12 text-center">
              <Briefcase className="mb-3 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm font-medium">Amenities Management</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Manage SIM cards, vehicles, accommodation, fuel cards, mobile devices, and other employee amenities.
                Track assignments, requests, approvals, returns, incidents, and vendor relationships.
              </p>
              <Button className="mt-4 rounded-[4px]" variant="outline" size="sm"
                onClick={() => toast.info("Amenities features coming soon")}>
                Configure Amenities
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Documents */}
      {hrmSubTab === "documents" && (
        <Card className="mt-6 rounded-[4px]">
          <CardHeader><CardTitle className="text-base">HR Documents</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-col items-center py-12 text-center">
              <FileText className="mb-3 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm font-medium">Document Management</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Employment contracts, offer letters, ID copies, certificates, and policy acknowledgments.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reports */}
      {hrmSubTab === "reports" && (
        <Card className="mt-6 rounded-[4px]">
          <CardHeader><CardTitle className="text-base">HR Reports</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-col items-center py-12 text-center">
              <BarChart3 className="mb-3 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm font-medium">Reports & Analytics</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Headcount trends, turnover rates, attendance summaries, payroll reports, and diversity metrics.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Settings */}
      {hrmSubTab === "settings" && (
        <Card className="mt-6 rounded-[4px]">
          <CardHeader><CardTitle className="text-base">HR Settings</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-col items-center py-12 text-center">
              <SettingsIcon className="mb-3 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm font-medium">HR Configuration</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Configure leave types, payroll periods, attendance rules, departments, and HR policies.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <AddEmployeeDialog open={addOpen} onOpenChange={setAddOpen} departments={departments} />
    </div>
  );
}

// ============ Employees Tab ============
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
}) {
  const [selected, setSelected] = useState<any | null>(null);

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">All Employees</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {data.length} {data.length === 1 ? "record" : "records"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employees…"
              className="h-8 w-full rounded-[4px] pl-8 text-xs sm:w-56"
            />
          </div>
          <Select value={deptFilter} onValueChange={setDeptFilter}>
            <SelectTrigger size="sm" className="h-8 w-[140px] rounded-[4px] text-xs">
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
            <SelectTrigger size="sm" className="h-8 w-[120px] rounded-[4px] text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="on-leave">On leave</SelectItem>
              <SelectItem value="terminated">Terminated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-[4px]" />
            ))}
          </div>
        ) : data.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No employees found"
            description="Try adjusting your search or filters, or add a new employee."
          />
        ) : (
          <div className="max-h-[600px] overflow-y-auto scrollbar-thin">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="pl-4 text-xs">Employee</TableHead>
                  <TableHead className="text-xs">Emp. No.</TableHead>
                  <TableHead className="text-xs">Department</TableHead>
                  <TableHead className="text-xs">Position</TableHead>
                  <TableHead className="text-xs">Type</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="pr-4 text-right text-xs">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((e) => {
                  const st = EMP_STATUS_STYLE[e.status] || EMP_STATUS_STYLE.active;
                  return (
                    <TableRow
                      key={e.id}
                      className="cursor-pointer border-border"
                      onClick={() => setSelected(e)}
                    >
                      <TableCell className="pl-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-8 w-8 rounded-[4px]">
                            <AvatarImage src={e.avatarUrl || undefined} />
                            <AvatarFallback
                              className="rounded-[4px] text-[11px] font-semibold"
                              style={{ backgroundColor: `${HR_ACCENT}20`, color: HR_ACCENT }}
                            >
                              {initialsOf(`${e.firstName} ${e.lastName}`)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-medium leading-tight">
                              {e.firstName} {e.lastName}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {e.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {e.employeeNo}
                      </TableCell>
                      <TableCell>
                        {e.departmentName ? (
                          <Badge
                            className="rounded-[4px] text-[10px] font-medium"
                            style={{
                              backgroundColor: `${e.departmentColor}20`,
                              color: e.departmentColor,
                            }}
                          >
                            {e.departmentName}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {e.position || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="rounded-[4px] text-[10px]">
                          {EMPLOYMENT_TYPE_LABEL[e.employmentType] || e.employmentType}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className="rounded-[4px] text-[10px] font-medium"
                          style={{ backgroundColor: st.bg, color: st.text }}
                        >
                          {st.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-[4px]"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setSelected(e);
                          }}
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {selected && (
        <EmployeeDetailDialog
          employee={selected}
          open={!!selected}
          onOpenChange={(o) => !o && setSelected(null)}
        />
      )}
    </Card>
  );
}

// ============ Employee Detail Dialog ============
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

  // Reset & fetch detail whenever the dialog opens for a new employee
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl rounded-[4px] p-0">
        <DialogHeader className="border-b border-border p-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 rounded-[4px]">
              <AvatarImage src={employee.avatarUrl || undefined} />
              <AvatarFallback
                className="rounded-[4px] text-sm font-semibold"
                style={{ backgroundColor: `${HR_ACCENT}20`, color: HR_ACCENT }}
              >
                {initialsOf(`${employee.firstName} ${employee.lastName}`)}
              </AvatarFallback>
            </Avatar>
            <div>
              <DialogTitle className="text-base">
                {employee.firstName} {employee.lastName}
              </DialogTitle>
              <DialogDescription>
                {employee.position || "Employee"} · {employee.employeeNo}
              </DialogDescription>
            </div>
            <Badge
              className="ml-auto rounded-[4px] text-[10px]"
              style={{ backgroundColor: st.bg, color: st.text }}
            >
              {st.label}
            </Badge>
          </div>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto scrollbar-thin">
          {/* Contact info */}
          <div className="grid grid-cols-2 gap-3 p-4">
            <InfoItem icon={Mail} label="Email" value={employee.email} />
            <InfoItem icon={Phone} label="Phone" value={employee.phone || "—"} />
            <InfoItem
              icon={Building2}
              label="Department"
              value={employee.departmentName || "—"}
            />
            <InfoItem icon={Briefcase} label="Type" value={EMPLOYMENT_TYPE_LABEL[employee.employmentType] || employee.employmentType} />
            <InfoItem icon={MapPin} label="Location" value={employee.location || "—"} />
            <InfoItem icon={Calendar} label="Hire date" value={formatDate(employee.hireDate)} />
            <InfoItem icon={DollarSign} label="Base salary" value={employee.salary ? formatMoney(employee.salary) : "—"} />
          </div>

          {/* Attendance snapshot */}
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

          {/* Recent leaves */}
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
                          {formatDate(l.startDate)} → {formatDate(l.endDate)} ·{" "}
                          {l.days}d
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
  icon: any;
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

// ============ Departments Tab ============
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
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Departments</h3>
          <p className="text-xs text-muted-foreground">
            {departments.length} departments across your organization
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="rounded-[4px]"
          onClick={() => setAddOpen(true)}
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          New department
        </Button>
      </div>

      {departments.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No departments yet"
          description="Create departments to organize your workforce."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((d) => {
            const empCount = d._count?.employees ?? 0;
            const head =
              employees.find((e) => e.departmentId === d.id && e.position)?.position || "—";
            return (
              <Card
                key={d.id}
                className="cursor-pointer rounded-[4px] transition-all hover:shadow-md"
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-[4px]"
                      style={{ backgroundColor: `${d.color}20` }}
                    >
                      <Building2 className="h-5 w-5" style={{ color: d.color }} />
                    </div>
                    <span
                      className="h-3 w-3 rounded-[2px]"
                      style={{ backgroundColor: d.color }}
                    />
                  </div>
                  <div className="mt-3 text-base font-semibold">{d.name}</div>
                  <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {d.description || "No description provided."}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium">{empCount} employees</span>
                    </div>
                    <Badge
                      variant="secondary"
                      className="rounded-[4px] text-[10px]"
                    >
                      {head}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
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

  const colors = ["#0078D4", "#107C10", "#D83B01", "#5C2D91", "#FFB900", "#6264A7", "#605E5C", "#008575"];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name, description, color });
      }}
      className="space-y-3"
    >
      <div className="space-y-1.5">
        <Label className="text-xs">Department name</Label>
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
                borderColor: color === c ? "#000" : "transparent",
              }}
            >
              {color === c && <Check className="h-3.5 w-3.5 text-white" />}
            </button>
          ))}
        </div>
      </div>
      <DialogFooter className="pt-2">
        <Button type="submit" disabled={loading} className="rounded-[4px]">
          {loading ? "Creating…" : "Create department"}
        </Button>
      </DialogFooter>
    </form>
  );
}

// ============ Attendance Tab ============
function AttendanceTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["hr-attendance"],
    queryFn: () => api.get<{ items: any[] }>("/api/hr/attendance"),
  });

  const items = data?.items || [];

  const stats = [
    {
      label: "Present",
      value: items.filter((a) => a.status === "present").length,
      color: "#107C10",
    },
    {
      label: "Late",
      value: items.filter((a) => a.status === "late").length,
      color: "#FFB900",
    },
    {
      label: "Remote",
      value: items.filter((a) => a.status === "remote").length,
      color: "#0078D4",
    },
    {
      label: "Absent",
      value: items.filter((a) => a.status === "absent").length,
      color: "#A4262C",
    },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="rounded-[4px]">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-[2px]"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-xs text-muted-foreground">{s.label}</span>
              </div>
              <div className="mt-1 text-xl font-bold" style={{ color: s.color }}>
                {isLoading ? "—" : s.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Recent Attendance</CardTitle>
          <p className="text-xs text-muted-foreground">Last 30 days</p>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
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
                    const st =
                      ATTENDANCE_STATUS[a.status] || ATTENDANCE_STATUS.present;
                    return (
                      <TableRow key={a.id} className="border-border">
                        <TableCell className="pl-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-7 w-7 rounded-[4px]">
                              <AvatarFallback
                                className="rounded-[4px] text-[10px] font-semibold"
                                style={{
                                  backgroundColor: `${HR_ACCENT}20`,
                                  color: HR_ACCENT,
                                }}
                              >
                                {initialsOf(
                                  `${a.firstName} ${a.lastName}`
                                )}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="text-xs font-medium">
                                {a.firstName} {a.lastName}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {a.employeeNo}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {a.departmentName ? (
                            <Badge
                              className="rounded-[4px] text-[10px]"
                              style={{
                                backgroundColor: `${a.departmentColor}20`,
                                color: a.departmentColor,
                              }}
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
                        <TableCell className="text-xs">
                          {a.checkIn ? formatTime(a.checkIn) : "—"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {a.checkOut ? formatTime(a.checkOut) : "—"}
                        </TableCell>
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
        </CardContent>
      </Card>
    </div>
  );
}

// ============ Leave Tab ============
function LeaveTab({ leaves }: { leaves: any[] }) {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch("/api/hr/leave", { id, status }),
    onSuccess: (_v, vars) => {
      toast.success(
        vars.status === "approved" ? "Leave approved" : "Leave rejected"
      );
      qc.invalidateQueries({ queryKey: ["hr-leave"] });
      qc.invalidateQueries({ queryKey: ["hr-employees"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to update leave"),
  });

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
        <div>
          <CardTitle className="text-base font-semibold">Leave Requests</CardTitle>
          <p className="text-xs text-muted-foreground">
            {leaves.length} total · {leaves.filter((l) => l.status === "pending").length} pending
          </p>
        </div>
        <Button size="sm" className="rounded-[4px]" style={{ backgroundColor: HR_ACCENT }} onClick={() => setAddOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Request leave
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        {leaves.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No leave requests"
            description="When employees request leave, it will appear here for approval."
          />
        ) : (
          <div className="max-h-[600px] overflow-y-auto scrollbar-thin divide-y divide-border">
            {leaves.map((l) => {
              const st = LEAVE_STATUS[l.status] || LEAVE_STATUS.pending;
              const TypeIcon = LEAVE_TYPE_ICON[l.type] || CalendarOff;
              return (
                <div
                  key={l.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]"
                      style={{ backgroundColor: `${HR_ACCENT}15` }}
                    >
                      <TypeIcon className="h-4 w-4" style={{ color: HR_ACCENT }} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold capitalize">
                          {l.type} leave
                        </span>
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
                        · {l.departmentName || "—"} ·{" "}
                        {formatDate(l.startDate)} → {formatDate(l.endDate)} ·{" "}
                        <span className="font-medium">{l.days} days</span>
                      </div>
                      {l.reason && (
                        <div className="mt-1 text-xs italic text-muted-foreground">
                          “{l.reason}”
                        </div>
                      )}
                    </div>
                  </div>
                  {l.status === "pending" && (
                    <div className="flex gap-2 self-end sm:self-center">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-[4px] text-destructive hover:text-destructive"
                        onClick={() =>
                          updateMutation.mutate({ id: l.id, status: "rejected" })
                        }
                        disabled={updateMutation.isPending}
                      >
                        <X className="mr-1 h-3.5 w-3.5" />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        className="rounded-[4px]"
                        style={{ backgroundColor: HR_ACCENT }}
                        onClick={() =>
                          updateMutation.mutate({ id: l.id, status: "approved" })
                        }
                        disabled={updateMutation.isPending}
                      >
                        <Check className="mr-1 h-3.5 w-3.5" />
                        Approve
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <AddLeaveDialog open={addOpen} onOpenChange={setAddOpen} />
    </Card>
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
            <Button type="submit" disabled={mutation.isPending} className="rounded-[4px]">
              {mutation.isPending ? "Submitting…" : "Submit request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============ Payroll Tab ============
function PayrollTab({ payroll, totals }: { payroll: any[]; totals?: any }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="rounded-[4px]">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Wallet className="h-3.5 w-3.5" style={{ color: HR_ACCENT }} />
              <span className="text-xs text-muted-foreground">Total net pay</span>
            </div>
            <div className="mt-1 text-xl font-bold">
              {formatMoney(totals?.totalNetPay || 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-[4px]">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-3.5 w-3.5 text-[#0078D4]" />
              <span className="text-xs text-muted-foreground">Total bonus</span>
            </div>
            <div className="mt-1 text-xl font-bold text-[#0078D4]">
              {formatMoney(totals?.totalBonus || 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-[4px]">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <DollarSign className="h-3.5 w-3.5 text-[#D83B01]" />
              <span className="text-xs text-muted-foreground">Total deductions</span>
            </div>
            <div className="mt-1 text-xl font-bold text-[#D83B01]">
              {formatMoney(totals?.totalDeductions || 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-[4px]">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 text-[#605E5C]" />
              <span className="text-xs text-muted-foreground">Records</span>
            </div>
            <div className="mt-1 text-xl font-bold">{totals?.count || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Payroll Records</CardTitle>
          <p className="text-xs text-muted-foreground">
            Latest payroll runs and their statuses
          </p>
        </CardHeader>
        <CardContent className="p-0">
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
                    return (
                      <TableRow key={p.id} className="border-border">
                        <TableCell className="pl-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-7 w-7 rounded-[4px]">
                              <AvatarFallback
                                className="rounded-[4px] text-[10px] font-semibold"
                                style={{
                                  backgroundColor: `${HR_ACCENT}20`,
                                  color: HR_ACCENT,
                                }}
                              >
                                {initialsOf(
                                  `${p.firstName} ${p.lastName}`
                                )}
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
        </CardContent>
      </Card>
    </div>
  );
}

// ============ Add Employee Dialog ============
function AddEmployeeDialog({
  open,
  onOpenChange,
  departments,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  departments: any[];
}) {
  const qc = useQueryClient();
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

  const mutation = useMutation({
    mutationFn: (data: any) => api.post("/api/hr/employees", data),
    onSuccess: () => {
      toast.success("Employee added");
      qc.invalidateQueries({ queryKey: ["hr-employees"] });
      onOpenChange(false);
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
    },
    onError: (e: any) => toast.error(e.message || "Failed to add employee"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto scrollbar-thin rounded-[4px] p-0">
        <DialogHeader className="border-b border-border p-4">
          <DialogTitle>Add new employee</DialogTitle>
          <DialogDescription>
            Fill in the employee details below to create a new record.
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
            <div className="space-y-1.5">
              <Label className="text-xs">First name *</Label>
              <Input
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="rounded-[4px]"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Last name *</Label>
              <Input
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="rounded-[4px]"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Email *</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="rounded-[4px]"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Employee # (auto)</Label>
              <Input
                value={form.employeeNo}
                onChange={(e) => setForm({ ...form, employeeNo: e.target.value })}
                placeholder="Leave empty to auto-generate"
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Department</Label>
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
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Position</Label>
              <Input
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                placeholder="e.g. Senior Engineer"
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Employment type</Label>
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
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Hire date</Label>
              <Input
                type="date"
                value={form.hireDate}
                onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Annual salary (USD)</Label>
              <Input
                type="number"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                placeholder="e.g. 75000"
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Location</Label>
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g. Doha, Qatar"
              className="rounded-[4px]"
            />
          </div>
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
              {mutation.isPending ? "Adding…" : "Add employee"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============ Empty State ============
function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: any;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-[4px] bg-muted/60">
        <Icon className="h-6 w-6 text-muted-foreground" />
      </div>
      <div className="mt-3 text-sm font-medium">{title}</div>
      <div className="mt-1 max-w-xs text-xs text-muted-foreground">{description}</div>
    </div>
  );
}
