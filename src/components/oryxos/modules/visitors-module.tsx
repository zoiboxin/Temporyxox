"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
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
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  UserCheck,
  UserPlus,
  Phone,
  FileText,
  BarChart3,
  LayoutDashboard,
  Plus,
  Search,
  MoreHorizontal,
  Clock,
  MapPin,
  Building2,
  Users,
  Calendar,
  Printer,
  Trash2,
  Pencil,
  LogIn,
  LogOut,
  CheckCircle2,
  XCircle,
  PhoneCall,
  PhoneMissed,
  FileInput,
  Download,
  Filter,
  X,
  QrCode,
  IdCard,
} from "lucide-react";
import { ModuleHeader, ModuleSubTabs, StatCard, OFFICE } from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";

type VisitorStatus = "checked-in" | "checked-out" | "expected" | "no-show";

interface Visitor {
  id: string;
  fullName: string;
  company: string;
  email: string;
  phone: string;
  purpose: string;
  host: string;
  status: VisitorStatus;
  checkInTime: string | null;
  checkOutTime: string | null;
  expectedTime: string;
  badgeNumber: string;
  photo?: string;
  notes: string;
}

interface CallLogEntry {
  id: string;
  callerName: string;
  callerCompany: string;
  callerPhone: string;
  recipient: string;
  direction: "incoming" | "outgoing" | "missed";
  purpose: string;
  duration: number;
  timestamp: string;
  status: "completed" | "missed" | "voicemail";
  notes: string;
}

interface DocumentLogEntry {
  id: string;
  visitorName: string;
  documentType: string;
  documentNumber: string;
  receivedFrom: string;
  handedTo: string;
  timestamp: string;
  status: "received" | "returned" | "filed";
  notes: string;
}

const PURPOSES = ["Meeting", "Delivery", "Interview", "Maintenance", "Tour", "Other"];

const HOSTS = ["Aisha Khan", "Bilal Rahman", "Chen Wei", "Diego Santos", "Eva Müller", "Farah Aziz"];

const VISITOR_COLORS = ["#0078D4", "#5C2D91", "#107C10", "#D83B01", "#008575", "#A4262C"];

const STATUS_META: Record<VisitorStatus, { label: string; bg: string; text: string }> = {
  "checked-in": { label: "Checked In", bg: "#DEECF9", text: "#0078D4" },
  "checked-out": { label: "Checked Out", bg: "#DFF6DD", text: "#107C10" },
  expected: { label: "Expected", bg: "#FFF4CE", text: "#806B00" },
  "no-show": { label: "No Show", bg: "#FDE7E9", text: "#A4262C" },
};

const CALL_DIR_META = {
  incoming: { icon: PhoneCall, color: "#0078D4", label: "Incoming" },
  outgoing: { icon: PhoneCall, color: "#107C10", label: "Outgoing" },
  missed: { icon: PhoneMissed, color: "#A4262C", label: "Missed" },
};

const DOC_STATUS_META = {
  received: { bg: "#DEECF9", text: "#0078D4", label: "Received" },
  returned: { bg: "#DFF6DD", text: "#107C10", label: "Returned" },
  filed: { bg: "#EDEBE9", text: "#605E5C", label: "Filed" },
};

const mockVisitors: Visitor[] = [
  { id: "v1", fullName: "Maria Garcia", company: "Garcia Architects", email: "maria@garcia.com", phone: "+971 50 111 2222", purpose: "Meeting", host: "Aisha Khan", status: "checked-in", checkInTime: "2025-12-09T09:00:00Z", checkOutTime: null, expectedTime: "2025-12-09T09:00:00Z", badgeNumber: "V-001", notes: "Discussing new office design" },
  { id: "v2", fullName: "James Wilson", company: "Wilson Logistics", email: "james@wilsonlog.com", phone: "+971 55 333 4444", purpose: "Delivery", host: "Bilal Rahman", status: "checked-out", checkInTime: "2025-12-09T08:30:00Z", checkOutTime: "2025-12-09T08:55:00Z", expectedTime: "2025-12-09T08:30:00Z", badgeNumber: "V-002", notes: "Office supplies delivery" },
  { id: "v3", fullName: "Yuki Tanaka", company: "Tanaka Engineering", email: "yuki@tanaka.jp", phone: "+81 90 1234 5678", purpose: "Meeting", host: "Chen Wei", status: "expected", checkInTime: null, checkOutTime: null, expectedTime: "2025-12-09T14:00:00Z", badgeNumber: "V-003", notes: "Quarterly review" },
  { id: "v4", fullName: "Sara Ahmed", company: "Freelance", email: "sara@design.com", phone: "+971 56 555 6666", purpose: "Interview", host: "Diego Santos", status: "expected", checkInTime: null, checkOutTime: null, expectedTime: "2025-12-09T11:00:00Z", badgeNumber: "V-004", notes: "UI Designer position" },
  { id: "v5", fullName: "Robert Brown", company: "Brown HVAC", email: "rob@brownhvac.com", phone: "+971 52 777 8888", purpose: "Maintenance", host: "Eva Müller", status: "checked-out", checkInTime: "2025-12-08T10:00:00Z", checkOutTime: "2025-12-08T11:30:00Z", expectedTime: "2025-12-08T10:00:00Z", badgeNumber: "V-005", notes: "AC service" },
  { id: "v6", fullName: "Linda Park", company: "Park Legal", email: "linda@parklegal.com", phone: "+971 54 999 0000", purpose: "Meeting", host: "Farah Aziz", status: "no-show", checkInTime: null, checkOutTime: null, expectedTime: "2025-12-07T15:00:00Z", badgeNumber: "V-006", notes: "Contract review" },
];

const mockCallLogs: CallLogEntry[] = [
  { id: "cl1", callerName: "Maria Garcia", callerCompany: "Garcia Architects", callerPhone: "+971 50 111 2222", recipient: "Aisha Khan", direction: "incoming", purpose: "Meeting confirmation", duration: 180, timestamp: "2025-12-09T08:45:00Z", status: "completed", notes: "Confirmed 9am meeting" },
  { id: "cl2", callerName: "Yuki Tanaka", callerCompany: "Tanaka Engineering", callerPhone: "+81 90 1234 5678", recipient: "Chen Wei", direction: "missed", purpose: "Reschedule", duration: 0, timestamp: "2025-12-09T07:30:00Z", status: "missed", notes: "Called to reschedule" },
  { id: "cl3", callerName: "Bilal Rahman", callerCompany: "Internal", callerPhone: "+971 50 222 3333", recipient: "Wilson Logistics", direction: "outgoing", purpose: "Delivery follow-up", duration: 240, timestamp: "2025-12-09T09:30:00Z", status: "completed", notes: "" },
  { id: "cl4", callerName: "Linda Park", callerCompany: "Park Legal", callerPhone: "+971 54 999 0000", recipient: "Farah Aziz", direction: "incoming", purpose: "Voicemail", duration: 30, timestamp: "2025-12-08T16:20:00Z", status: "voicemail", notes: "Asked to call back" },
  { id: "cl5", callerName: "Robert Brown", callerCompany: "Brown HVAC", callerPhone: "+971 52 777 8888", recipient: "Eva Müller", direction: "incoming", purpose: "Maintenance update", duration: 90, timestamp: "2025-12-08T11:45:00Z", status: "completed", notes: "AC fixed" },
];

const mockDocLogs: DocumentLogEntry[] = [
  { id: "dl1", visitorName: "Maria Garcia", documentType: "ID Card", documentNumber: "ID-784-1985-1234567", receivedFrom: "Maria Garcia", handedTo: "Reception", timestamp: "2025-12-09T09:00:00Z", status: "returned", notes: "Returned on checkout" },
  { id: "dl2", visitorName: "James Wilson", documentType: "Driving License", documentNumber: "DL-UAE-998877", receivedFrom: "James Wilson", handedTo: "Reception", timestamp: "2025-12-09T08:30:00Z", status: "returned", notes: "" },
  { id: "dl3", visitorName: "Yuki Tanaka", documentType: "Passport", documentNumber: "JP-1234567", receivedFrom: "Yuki Tanaka", handedTo: "Security", timestamp: "2025-12-09T14:00:00Z", status: "received", notes: "Awaiting meeting" },
  { id: "dl4", visitorName: "Robert Brown", documentType: "ID Card", documentNumber: "ID-784-1980-9876543", receivedFrom: "Robert Brown", handedTo: "Reception", timestamp: "2025-12-08T10:00:00Z", status: "filed", notes: "Filed for records" },
];

type Tab = "dashboard" | "visitor-log" | "call-log" | "document-log" | "reports";

const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "visitor-log", label: "Visitor Log", icon: UserCheck },
  { id: "call-log", label: "Call Log", icon: Phone },
  { id: "document-log", label: "Document Log", icon: FileText },
  { id: "reports", label: "Reports", icon: BarChart3 },
];

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatDuration(s: number): string {
  if (s === 0) return "—";
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}m ${sec}s`;
}

export function VisitorsModule() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [visitors, setVisitors] = useState<Visitor[]>(mockVisitors);
  const [callLogs, setCallLogs] = useState<CallLogEntry[]>(mockCallLogs);
  const [docLogs, setDocLogs] = useState<DocumentLogEntry[]>(mockDocLogs);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [preRegOpen, setPreRegOpen] = useState(false);
  const [callDialogOpen, setCallDialogOpen] = useState(false);
  const [docDialogOpen, setDocDialogOpen] = useState(false);
  const [editingCall, setEditingCall] = useState<CallLogEntry | null>(null);
  const [editingDoc, setEditingDoc] = useState<DocumentLogEntry | null>(null);
  const [badgeVisitor, setBadgeVisitor] = useState<Visitor | null>(null);

  // Toolbar primary action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "visitors") setCheckInOpen(true);
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const todayVisitors = visitors.filter(
      (v) => v.expectedTime.slice(0, 10) === today || v.checkInTime?.slice(0, 10) === today
    );
    return {
      totalToday: todayVisitors.length,
      checkedIn: visitors.filter((v) => v.status === "checked-in").length,
      expected: visitors.filter((v) => v.status === "expected").length,
      noShow: visitors.filter((v) => v.status === "no-show").length,
      totalCalls: callLogs.length,
      missedCalls: callLogs.filter((c) => c.direction === "missed").length,
      docsHeld: docLogs.filter((d) => d.status === "received").length,
    };
  }, [visitors, callLogs, docLogs]);

  const handleCheckIn = (v: Visitor) => {
    setVisitors((prev) =>
      prev.map((x) =>
        x.id === v.id
          ? { ...x, status: "checked-in", checkInTime: new Date().toISOString() }
          : x
      )
    );
    toast.success(`${v.fullName} checked in`);
    setBadgeVisitor({ ...v, status: "checked-in", checkInTime: new Date().toISOString() });
  };

  const handleCheckOut = (v: Visitor) => {
    setVisitors((prev) =>
      prev.map((x) =>
        x.id === v.id
          ? { ...x, status: "checked-out", checkOutTime: new Date().toISOString() }
          : x
      )
    );
    toast.success(`${v.fullName} checked out`);
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={UserCheck}
        accent={OFFICE.success}
        title="Visitors"
        description="Visitor registration, check-in, call logs and document tracking."
        actions={
          <>
            <Button
              variant="outline"
              className="rounded-[4px] border-[#EDEBE9]"
              onClick={() => setPreRegOpen(true)}
            >
              <UserPlus className="h-4 w-4" /> Pre-register
            </Button>
            <Button
              className="rounded-[4px] bg-[#107C10] hover:bg-[#0B5A0B]"
              onClick={() => setCheckInOpen(true)}
            >
              <LogIn className="h-4 w-4" /> Check In
            </Button>
          </>
        }
      />

      <ModuleSubTabs
        tabs={TABS}
        value={tab}
        onChange={(t: Tab) => setTab(t)}
        layoutId="visitors-tab-active"
      />

      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {tab === "dashboard" && (
          <VisitorDashboard
            visitors={visitors}
            callLogs={callLogs}
            docLogs={docLogs}
            stats={stats}
            onCheckIn={handleCheckIn}
            onCheckOut={handleCheckOut}
            onBadge={setBadgeVisitor}
          />
        )}
        {tab === "visitor-log" && (
          <VisitorLog
            visitors={visitors}
            onCheckIn={handleCheckIn}
            onCheckOut={handleCheckOut}
            onBadge={setBadgeVisitor}
          />
        )}
        {tab === "call-log" && (
          <CallLog
            logs={callLogs}
            onAdd={() => {
              setEditingCall(null);
              setCallDialogOpen(true);
            }}
            onEdit={(c) => {
              setEditingCall(c);
              setCallDialogOpen(true);
            }}
            onDelete={(id) => {
              setCallLogs((prev) => prev.filter((c) => c.id !== id));
              toast.success("Call log deleted");
            }}
          />
        )}
        {tab === "document-log" && (
          <DocumentLog
            logs={docLogs}
            onAdd={() => {
              setEditingDoc(null);
              setDocDialogOpen(true);
            }}
            onEdit={(d) => {
              setEditingDoc(d);
              setDocDialogOpen(true);
            }}
            onDelete={(id) => {
              setDocLogs((prev) => prev.filter((d) => d.id !== id));
              toast.success("Document log deleted");
            }}
          />
        )}
        {tab === "reports" && <VisitorReports visitors={visitors} callLogs={callLogs} docLogs={docLogs} />}
      </motion.div>

      {/* Check-in dialog */}
      <CheckInDialog
        open={checkInOpen}
        onOpenChange={setCheckInOpen}
        visitors={visitors}
        onCheckIn={(v) => {
          handleCheckIn(v);
          setCheckInOpen(false);
        }}
      />

      {/* Pre-register dialog */}
      <PreRegisterDialog
        open={preRegOpen}
        onOpenChange={setPreRegOpen}
        onRegister={(v) => {
          setVisitors((prev) => [{ ...v, id: `v${Date.now()}`, status: "expected" }, ...prev]);
          toast.success("Visitor pre-registered");
          setPreRegOpen(false);
        }}
      />

      {/* Call log dialog */}
      <CallLogDialog
        open={callDialogOpen}
        onOpenChange={setCallDialogOpen}
        editing={editingCall}
        onSave={(data) => {
          if (editingCall) {
            setCallLogs((prev) => prev.map((c) => (c.id === editingCall.id ? (data as CallLogEntry) : c)));
            toast.success("Call log updated");
          } else {
            setCallLogs((prev) => [{ ...data, id: `cl${Date.now()}` } as CallLogEntry, ...prev]);
            toast.success("Call log added");
          }
          setCallDialogOpen(false);
          setEditingCall(null);
        }}
      />

      {/* Doc log dialog */}
      <DocLogDialog
        open={docDialogOpen}
        onOpenChange={setDocDialogOpen}
        editing={editingDoc}
        onSave={(data) => {
          if (editingDoc) {
            setDocLogs((prev) => prev.map((d) => (d.id === editingDoc.id ? (data as DocumentLogEntry) : d)));
            toast.success("Document log updated");
          } else {
            setDocLogs((prev) => [{ ...data, id: `dl${Date.now()}` } as DocumentLogEntry, ...prev]);
            toast.success("Document log added");
          }
          setDocDialogOpen(false);
          setEditingDoc(null);
        }}
      />

      {/* Badge preview */}
      <Sheet open={!!badgeVisitor} onOpenChange={(o) => !o && setBadgeVisitor(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[400px]">
          {badgeVisitor ? <BadgePreview visitor={badgeVisitor} onClose={() => setBadgeVisitor(null)} /> : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Dashboard
// ────────────────────────────────────────────────────────────────────────────
function VisitorDashboard({
  visitors,
  callLogs,
  docLogs,
  stats,
  onCheckIn,
  onCheckOut,
  onBadge,
}: {
  visitors: Visitor[];
  callLogs: CallLogEntry[];
  docLogs: DocumentLogEntry[];
  stats: any;
  onCheckIn: (v: Visitor) => void;
  onCheckOut: (v: Visitor) => void;
  onBadge: (v: Visitor) => void;
}) {
  const todayVisitors = visitors.slice(0, 5);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={UserCheck} label="Visitors Today" value={stats.totalToday} accent={OFFICE.primary} />
        <StatCard icon={LogIn} label="Currently In" value={stats.checkedIn} accent={OFFICE.success} />
        <StatCard icon={Clock} label="Expected" value={stats.expected} accent={OFFICE.warning} />
        <StatCard icon={XCircle} label="No Shows" value={stats.noShow} accent={OFFICE.danger} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="rounded-[4px] border-[#EDEBE9] lg:col-span-2">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
              Today&apos;s Visitors
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-3">
            {todayVisitors.map((v) => (
              <div key={v.id} className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2">
                <Avatar className="h-9 w-9">
                  <AvatarFallback
                    className="rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: VISITOR_COLORS[v.id.charCodeAt(2) % VISITOR_COLORS.length] }}
                  >
                    {v.fullName.split(" ").map((p) => p[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{v.fullName}</div>
                  <div className="text-xs text-muted-foreground">
                    {v.company} • {v.purpose} • {v.host}
                  </div>
                </div>
                <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: STATUS_META[v.status].bg, color: STATUS_META[v.status].text }}>
                  {STATUS_META[v.status].label}
                </Badge>
                {v.status === "expected" ? (
                  <Button size="sm" className="rounded-[4px] bg-[#107C10] hover:bg-[#0B5A0B]" onClick={() => onCheckIn(v)}>
                    <LogIn className="h-3 w-3" /> Check In
                  </Button>
                ) : v.status === "checked-in" ? (
                  <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => onCheckOut(v)}>
                    <LogOut className="h-3 w-3" /> Check Out
                  </Button>
                ) : null}
                <Button size="sm" variant="ghost" className="rounded-[4px]" onClick={() => onBadge(v)}>
                  <IdCard className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
              Activity Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-3">
            <div className="rounded-[4px] border border-[#EDEBE9] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Total Calls</span>
                <Phone className="h-3.5 w-3.5 text-[#0078D4]" />
              </div>
              <div className="mt-1 text-2xl font-bold" style={{ color: OFFICE.text }}>{callLogs.length}</div>
              <div className="text-xs text-[#A4262C]">{stats.missedCalls} missed</div>
            </div>
            <div className="rounded-[4px] border border-[#EDEBE9] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Documents Held</span>
                <FileText className="h-3.5 w-3.5 text-[#5C2D91]" />
              </div>
              <div className="mt-1 text-2xl font-bold" style={{ color: OFFICE.text }}>{stats.docsHeld}</div>
              <div className="text-xs text-muted-foreground">{docLogs.length} total entries</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Visitor Log
// ────────────────────────────────────────────────────────────────────────────
function VisitorLog({
  visitors,
  onCheckIn,
  onCheckOut,
  onBadge,
}: {
  visitors: Visitor[];
  onCheckIn: (v: Visitor) => void;
  onCheckOut: (v: Visitor) => void;
  onBadge: (v: Visitor) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<VisitorStatus | "all">("all");
  const filtered = visitors.filter((v) => {
    if (search) {
      const q = search.toLowerCase();
      if (!v.fullName.toLowerCase().includes(q) && !v.company.toLowerCase().includes(q) && !v.host.toLowerCase().includes(q))
        return false;
    }
    if (statusFilter !== "all" && v.status !== statusFilter) return false;
    return true;
  });

  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search visitors..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-[4px] border-[#EDEBE9] pl-8"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
            <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(STATUS_META).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Visitor</th>
                <th className="px-3 py-2 font-medium">Company</th>
                <th className="px-3 py-2 font-medium">Purpose</th>
                <th className="px-3 py-2 font-medium">Host</th>
                <th className="px-3 py-2 font-medium">Expected</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Badge</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => (
                <tr key={v.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback
                          className="rounded-full text-[10px] font-bold text-white"
                          style={{ backgroundColor: VISITOR_COLORS[v.id.charCodeAt(2) % VISITOR_COLORS.length] }}
                        >
                          {v.fullName.split(" ").map((p) => p[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium" style={{ color: OFFICE.text }}>{v.fullName}</div>
                        <div className="text-xs text-muted-foreground">{v.phone}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{v.company}</td>
                  <td className="px-3 py-2.5 text-xs">{v.purpose}</td>
                  <td className="px-3 py-2.5 text-xs">{v.host}</td>
                  <td className="px-3 py-2.5 text-xs">{new Date(v.expectedTime).toLocaleString()}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: STATUS_META[v.status].bg, color: STATUS_META[v.status].text }}>
                      {STATUS_META[v.status].label}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge variant="outline" className="rounded-[3px] font-mono text-[10px]">
                      {v.badgeNumber}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="text-[#605E5C] hover:text-[#323130]">
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-[4px]">
                        <DropdownMenuItem onClick={() => onBadge(v)}>
                          <IdCard className="mr-2 h-3.5 w-3.5" /> View Badge
                        </DropdownMenuItem>
                        {v.status === "expected" ? (
                          <DropdownMenuItem onClick={() => onCheckIn(v)}>
                            <LogIn className="mr-2 h-3.5 w-3.5" /> Check In
                          </DropdownMenuItem>
                        ) : null}
                        {v.status === "checked-in" ? (
                          <DropdownMenuItem onClick={() => onCheckOut(v)}>
                            <LogOut className="mr-2 h-3.5 w-3.5" /> Check Out
                          </DropdownMenuItem>
                        ) : null}
                        <DropdownMenuItem onClick={() => toast.success("Printing...")}>
                          <Printer className="mr-2 h-3.5 w-3.5" /> Print Badge
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
                    <Filter className="mx-auto mb-2 h-6 w-6" />
                    No visitors found.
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

// ────────────────────────────────────────────────────────────────────────────
// Call Log
// ────────────────────────────────────────────────────────────────────────────
function CallLog({
  logs,
  onAdd,
  onEdit,
  onDelete,
}: {
  logs: CallLogEntry[];
  onAdd: () => void;
  onEdit: (c: CallLogEntry) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardHeader className="flex flex-row items-center justify-between p-3">
        <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
          Call Log ({logs.length})
        </CardTitle>
        <Button size="sm" className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]" onClick={onAdd}>
          <Plus className="h-3.5 w-3.5" /> Add Call
        </Button>
      </CardHeader>
      <CardContent className="space-y-2 p-3">
        {logs.map((c) => {
          const meta = CALL_DIR_META[c.direction];
          const Icon = meta.icon;
          return (
            <div key={c.id} className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${meta.color}15` }}>
                <Icon className="h-4 w-4" style={{ color: meta.color }} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium" style={{ color: OFFICE.text }}>{c.callerName}</span>
                  <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: `${meta.color}20`, color: meta.color }}>
                    {meta.label}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  {c.callerCompany} • {c.callerPhone} • to {c.recipient}
                </div>
                <div className="text-xs text-muted-foreground">{c.purpose}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground">{timeAgo(c.timestamp)}</div>
                <div className="text-xs font-mono">{formatDuration(c.duration)}</div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="text-[#605E5C] hover:text-[#323130]">
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-[4px]">
                  <DropdownMenuItem onClick={() => onEdit(c)}>
                    <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDelete(c.id)} className="text-[#A4262C]">
                    <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Document Log
// ────────────────────────────────────────────────────────────────────────────
function DocumentLog({
  logs,
  onAdd,
  onEdit,
  onDelete,
}: {
  logs: DocumentLogEntry[];
  onAdd: () => void;
  onEdit: (d: DocumentLogEntry) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardHeader className="flex flex-row items-center justify-between p-3">
        <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
          Document Log ({logs.length})
        </CardTitle>
        <Button size="sm" className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]" onClick={onAdd}>
          <Plus className="h-3.5 w-3.5" /> Add Entry
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Visitor</th>
                <th className="px-3 py-2 font-medium">Document Type</th>
                <th className="px-3 py-2 font-medium">Number</th>
                <th className="px-3 py-2 font-medium">Received From</th>
                <th className="px-3 py-2 font-medium">Handed To</th>
                <th className="px-3 py-2 font-medium">Time</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {logs.map((d) => (
                <tr key={d.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                  <td className="px-3 py-2.5 text-xs font-medium" style={{ color: OFFICE.text }}>{d.visitorName}</td>
                  <td className="px-3 py-2.5 text-xs">{d.documentType}</td>
                  <td className="px-3 py-2.5 text-xs font-mono">{d.documentNumber}</td>
                  <td className="px-3 py-2.5 text-xs">{d.receivedFrom}</td>
                  <td className="px-3 py-2.5 text-xs">{d.handedTo}</td>
                  <td className="px-3 py-2.5 text-xs">{timeAgo(d.timestamp)}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: DOC_STATUS_META[d.status as keyof typeof DOC_STATUS_META].bg, color: DOC_STATUS_META[d.status as keyof typeof DOC_STATUS_META].text }}>
                      {DOC_STATUS_META[d.status as keyof typeof DOC_STATUS_META].label}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="text-[#605E5C] hover:text-[#323130]">
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-[4px]">
                        <DropdownMenuItem onClick={() => onEdit(d)}>
                          <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onDelete(d.id)} className="text-[#A4262C]">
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
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Reports
// ────────────────────────────────────────────────────────────────────────────
function VisitorReports({
  visitors,
  callLogs,
  docLogs,
}: {
  visitors: Visitor[];
  callLogs: CallLogEntry[];
  docLogs: DocumentLogEntry[];
}) {
  const byPurpose = PURPOSES.map((p) => ({
    name: p,
    value: visitors.filter((v) => v.purpose === p).length,
  })).filter((p) => p.value > 0);

  const byDirection = [
    { name: "Incoming", value: callLogs.filter((c) => c.direction === "incoming").length },
    { name: "Outgoing", value: callLogs.filter((c) => c.direction === "outgoing").length },
    { name: "Missed", value: callLogs.filter((c) => c.direction === "missed").length },
  ];

  const PIE_COLORS = ["#0078D4", "#107C10", "#A4262C", "#FFB900", "#5C2D91", "#008575"];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
              Visitors by Purpose
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={byPurpose} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {byPurpose.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
              Call Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byDirection}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#605E5C" }} />
                <YAxis tick={{ fontSize: 11, fill: "#605E5C" }} />
                <Tooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Bar dataKey="value" fill="#0078D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="flex flex-row items-center justify-between p-3">
          <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Summary</CardTitle>
          <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => toast.success("Report exported")}>
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
        </CardHeader>
        <CardContent className="p-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
              <div className="text-2xl font-bold" style={{ color: OFFICE.primary }}>{visitors.length}</div>
              <div className="text-xs text-muted-foreground">Total visitors</div>
            </div>
            <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
              <div className="text-2xl font-bold" style={{ color: OFFICE.success }}>{visitors.filter((v) => v.status === "checked-out").length}</div>
              <div className="text-xs text-muted-foreground">Completed visits</div>
            </div>
            <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
              <div className="text-2xl font-bold" style={{ color: OFFICE.warning }}>{callLogs.length}</div>
              <div className="text-xs text-muted-foreground">Calls logged</div>
            </div>
            <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
              <div className="text-2xl font-bold" style={{ color: OFFICE.purple }}>{docLogs.length}</div>
              <div className="text-xs text-muted-foreground">Documents logged</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Check-in Dialog
// ────────────────────────────────────────────────────────────────────────────
function CheckInDialog({
  open,
  onOpenChange,
  visitors,
  onCheckIn,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  visitors: Visitor[];
  onCheckIn: (v: Visitor) => void;
}) {
  const expected = visitors.filter((v) => v.status === "expected");
  const [selectedId, setSelectedId] = useState<string>("");
  const [walkInName, setWalkInName] = useState("");
  const [walkInCompany, setWalkInCompany] = useState("");
  const [walkInPurpose, setWalkInPurpose] = useState("Meeting");
  const [walkInHost, setWalkInHost] = useState(HOSTS[0]);
  const [mode, setMode] = useState<"expected" | "walk-in">("expected");

  useEffect(() => {
    if (open) {
      setMode(expected.length > 0 ? "expected" : "walk-in");
      setSelectedId(expected[0]?.id || "");
      setWalkInName("");
      setWalkInCompany("");
      setWalkInPurpose("Meeting");
      setWalkInHost(HOSTS[0]);
    }
  }, [open]);

  const handleSubmit = () => {
    if (mode === "expected") {
      const v = visitors.find((x) => x.id === selectedId);
      if (v) onCheckIn(v);
    } else {
      if (!walkInName.trim()) {
        toast.error("Visitor name is required");
        return;
      }
      const newVisitor: Visitor = {
        id: `v${Date.now()}`,
        fullName: walkInName,
        company: walkInCompany,
        email: "",
        phone: "",
        purpose: walkInPurpose,
        host: walkInHost,
        status: "checked-in",
        checkInTime: new Date().toISOString(),
        checkOutTime: null,
        expectedTime: new Date().toISOString(),
        badgeNumber: `V-${String(Math.floor(Math.random() * 999)).padStart(3, "0")}`,
        notes: "",
      };
      onCheckIn(newVisitor);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Check In Visitor</DialogTitle>
          <DialogDescription>Check in a pre-registered visitor or a walk-in.</DialogDescription>
        </DialogHeader>
        <div className="flex rounded-[4px] border border-[#EDEBE9] p-0.5">
          <button
            onClick={() => setMode("expected")}
            className={cn("flex-1 rounded-[3px] py-1.5 text-sm font-medium", mode === "expected" ? "bg-[#0078D4] text-white" : "text-[#605E5C]")}
          >
            Pre-registered
          </button>
          <button
            onClick={() => setMode("walk-in")}
            className={cn("flex-1 rounded-[3px] py-1.5 text-sm font-medium", mode === "walk-in" ? "bg-[#0078D4] text-white" : "text-[#605E5C]")}
          >
            Walk-in
          </button>
        </div>
        {mode === "expected" ? (
          <div className="space-y-2">
            {expected.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-6 text-center text-sm text-muted-foreground">
                No expected visitors. Try a walk-in.
              </div>
            ) : (
              expected.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setSelectedId(v.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-[4px] border p-3 text-left",
                    selectedId === v.id ? "border-[#0078D4] bg-[#DEECF9]" : "border-[#EDEBE9] hover:bg-[#FAF9F8]"
                  )}
                >
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="rounded-full text-[10px] font-bold text-white" style={{ backgroundColor: VISITOR_COLORS[v.id.charCodeAt(2) % VISITOR_COLORS.length] }}>
                      {v.fullName.split(" ").map((p) => p[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{v.fullName}</div>
                    <div className="text-xs text-muted-foreground">{v.company} • {v.host}</div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(v.expectedTime).toLocaleTimeString()}
                  </div>
                </button>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Full Name *</Label>
              <Input value={walkInName} onChange={(e) => setWalkInName(e.target.value)} className="rounded-[4px]" />
            </div>
            <div>
              <Label className="text-xs">Company</Label>
              <Input value={walkInCompany} onChange={(e) => setWalkInCompany(e.target.value)} className="rounded-[4px]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Purpose</Label>
                <Select value={walkInPurpose} onValueChange={setWalkInPurpose}>
                  <SelectTrigger className="rounded-[4px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PURPOSES.map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Host</Label>
                <Select value={walkInHost} onValueChange={setWalkInHost}>
                  <SelectTrigger className="rounded-[4px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HOSTS.map((h) => (
                      <SelectItem key={h} value={h}>{h}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">Cancel</Button>
          <Button onClick={handleSubmit} className="rounded-[4px] bg-[#107C10] hover:bg-[#0B5A0B]">
            <LogIn className="h-4 w-4" /> Check In & Generate Badge
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Pre-register Dialog
// ────────────────────────────────────────────────────────────────────────────
function PreRegisterDialog({
  open,
  onOpenChange,
  onRegister,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onRegister: (v: Visitor) => void;
}) {
  const [form, setForm] = useState<Partial<Visitor>>({});

  useEffect(() => {
    if (open) {
      setForm({
        purpose: "Meeting",
        host: HOSTS[0],
        expectedTime: new Date().toISOString().slice(0, 16),
      });
    }
  }, [open]);

  const handleSubmit = () => {
    if (!form.fullName?.trim()) {
      toast.error("Full name is required");
      return;
    }
    onRegister({
      id: "",
      fullName: form.fullName!,
      company: form.company || "",
      email: form.email || "",
      phone: form.phone || "",
      purpose: form.purpose || "Meeting",
      host: form.host || HOSTS[0],
      status: "expected",
      checkInTime: null,
      checkOutTime: null,
      expectedTime: form.expectedTime ? new Date(form.expectedTime).toISOString() : new Date().toISOString(),
      badgeNumber: `V-${String(Math.floor(Math.random() * 999)).padStart(3, "0")}`,
      notes: form.notes || "",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Pre-register Visitor</DialogTitle>
          <DialogDescription>Schedule an expected visitor ahead of time.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label className="text-xs">Full Name *</Label>
            <Input value={form.fullName || ""} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Company</Label>
            <Input value={form.company || ""} onChange={(e) => setForm({ ...form, company: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Phone</Label>
            <Input value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Email</Label>
            <Input value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Expected Time</Label>
            <Input type="datetime-local" value={form.expectedTime || ""} onChange={(e) => setForm({ ...form, expectedTime: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Purpose</Label>
            <Select value={form.purpose} onValueChange={(v) => setForm({ ...form, purpose: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PURPOSES.map((p) => (<SelectItem key={p} value={p}>{p}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Host</Label>
            <Select value={form.host} onValueChange={(v) => setForm({ ...form, host: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {HOSTS.map((h) => (<SelectItem key={h} value={h}>{h}</SelectItem>))}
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
          <Button onClick={handleSubmit} className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]">
            <UserPlus className="h-4 w-4" /> Pre-register
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Call Log Dialog
// ────────────────────────────────────────────────────────────────────────────
function CallLogDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: CallLogEntry | null;
  onSave: (data: CallLogEntry) => void;
}) {
  const [form, setForm] = useState<Partial<CallLogEntry>>({});

  useEffect(() => {
    if (open) {
      setForm(
        editing || {
          callerName: "",
          callerCompany: "",
          callerPhone: "",
          recipient: HOSTS[0],
          direction: "incoming",
          purpose: "",
          duration: 0,
          timestamp: new Date().toISOString(),
          status: "completed",
          notes: "",
        }
      );
    }
  }, [open, editing]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Call" : "Add Call"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Caller Name *</Label>
            <Input value={form.callerName || ""} onChange={(e) => setForm({ ...form, callerName: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Company</Label>
            <Input value={form.callerCompany || ""} onChange={(e) => setForm({ ...form, callerCompany: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Phone</Label>
            <Input value={form.callerPhone || ""} onChange={(e) => setForm({ ...form, callerPhone: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Recipient</Label>
            <Select value={form.recipient} onValueChange={(v) => setForm({ ...form, recipient: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {HOSTS.map((h) => (<SelectItem key={h} value={h}>{h}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Direction</Label>
            <Select value={form.direction} onValueChange={(v: any) => setForm({ ...form, direction: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="incoming">Incoming</SelectItem>
                <SelectItem value="outgoing">Outgoing</SelectItem>
                <SelectItem value="missed">Missed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Duration (sec)</Label>
            <Input type="number" value={form.duration || 0} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Purpose</Label>
            <Input value={form.purpose || ""} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="rounded-[4px]" />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="rounded-[4px]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">Cancel</Button>
          <Button
            onClick={() => {
              if (!form.callerName?.trim()) {
                toast.error("Caller name is required");
                return;
              }
              onSave({ ...(form as CallLogEntry), id: editing?.id || "" });
            }}
            className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]"
          >
            {editing ? "Save Changes" : "Add Call"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Doc Log Dialog
// ────────────────────────────────────────────────────────────────────────────
function DocLogDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: DocumentLogEntry | null;
  onSave: (data: DocumentLogEntry) => void;
}) {
  const [form, setForm] = useState<Partial<DocumentLogEntry>>({});

  useEffect(() => {
    if (open) {
      setForm(
        editing || {
          visitorName: "",
          documentType: "ID Card",
          documentNumber: "",
          receivedFrom: "",
          handedTo: "Reception",
          timestamp: new Date().toISOString(),
          status: "received",
          notes: "",
        }
      );
    }
  }, [open, editing]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Document" : "Add Document"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Visitor Name *</Label>
            <Input value={form.visitorName || ""} onChange={(e) => setForm({ ...form, visitorName: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Document Type</Label>
            <Select value={form.documentType} onValueChange={(v) => setForm({ ...form, documentType: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ID Card">ID Card</SelectItem>
                <SelectItem value="Passport">Passport</SelectItem>
                <SelectItem value="Driving License">Driving License</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Document Number</Label>
            <Input value={form.documentNumber || ""} onChange={(e) => setForm({ ...form, documentNumber: e.target.value })} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Received From</Label>
            <Input value={form.receivedFrom || ""} onChange={(e) => setForm({ ...form, receivedFrom: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Handed To</Label>
            <Input value={form.handedTo || ""} onChange={(e) => setForm({ ...form, handedTo: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v: any) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="received">Received</SelectItem>
                <SelectItem value="returned">Returned</SelectItem>
                <SelectItem value="filed">Filed</SelectItem>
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
          <Button
            onClick={() => {
              if (!form.visitorName?.trim()) {
                toast.error("Visitor name is required");
                return;
              }
              onSave({ ...(form as DocumentLogEntry), id: editing?.id || "" });
            }}
            className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]"
          >
            {editing ? "Save Changes" : "Add Entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Badge Preview
// ────────────────────────────────────────────────────────────────────────────
function BadgePreview({ visitor, onClose }: { visitor: Visitor; onClose: () => void }) {
  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold" style={{ color: OFFICE.text }}>Visitor Badge</h2>
        <Button size="sm" variant="ghost" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="mx-auto w-full max-w-[280px] overflow-hidden rounded-[8px] border-2 border-[#0078D4]">
        <div className="bg-[#0078D4] p-3 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-white">OryxOS Visitor Pass</div>
        </div>
        <div className="bg-white p-4 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full" style={{ backgroundColor: VISITOR_COLORS[visitor.id.charCodeAt(2) % VISITOR_COLORS.length] }}>
            <span className="text-2xl font-bold text-white">
              {visitor.fullName.split(" ").map((p) => p[0]).join("")}
            </span>
          </div>
          <div className="mt-2 text-base font-bold" style={{ color: OFFICE.text }}>{visitor.fullName}</div>
          <div className="text-xs text-muted-foreground">{visitor.company}</div>
          <div className="mt-3 rounded-[4px] border border-[#EDEBE9] p-2 text-left text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Badge:</span>
              <span className="font-mono font-semibold">{visitor.badgeNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Host:</span>
              <span>{visitor.host}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Purpose:</span>
              <span>{visitor.purpose}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">In:</span>
              <span>
                {visitor.checkInTime ? new Date(visitor.checkInTime).toLocaleTimeString() : "—"}
              </span>
            </div>
          </div>
          <div className="mt-3 flex justify-center">
            <div className="grid grid-cols-8 gap-px bg-black p-1">
              {Array.from({ length: 32 }).map((_, i) => (
                <div
                  key={i}
                  className="h-2 w-2"
                  style={{ backgroundColor: (visitor.id.charCodeAt(2) + i) % 2 === 0 ? "black" : "white" }}
                />
              ))}
            </div>
          </div>
          <div className="mt-1 font-mono text-[10px] text-muted-foreground">*{visitor.badgeNumber}*</div>
        </div>
      </div>
      <Button className="w-full rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]" onClick={() => toast.success("Printing badge...")}>
        <Printer className="h-4 w-4" /> Print Badge
      </Button>
    </div>
  );
}
