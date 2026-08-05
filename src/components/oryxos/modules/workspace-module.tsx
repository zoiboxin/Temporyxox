"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppStore, type WorkspaceSubTab } from "@/stores/app-store";
import {
  ModuleHeader,
  ModuleSubTabs,
  StatCard,
  OFFICE,
} from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";
import {
  Layers,
  LayoutDashboard,
  MessagesSquare,
  FolderKanban,
  Workflow,
  Settings as SettingsIcon,
  Plus,
  Search,
  Send,
  Paperclip,
  Smile,
  Phone,
  Video,
  MoreHorizontal,
  Pin,
  Star,
  Archive,
  Trash2,
  Pencil,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  FileCode,
  FileArchive,
  Download,
  Share2,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Users,
  Folder,
  FolderOpen,
  Calendar,
  ChevronRight,
  Hash,
  Bell,
  Save,
  Building2,
  Globe,
  Shield,
  Mail,
  Filter,
  Sparkles,
  ArrowRight,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────
interface Channel {
  id: string;
  name: string;
  unread: number;
  members: number;
  lastMessage: string;
  lastAt: string;
  pinned: boolean;
  private: boolean;
}

interface Message {
  id: string;
  author: string;
  avatarColor: string;
  text: string;
  at: string;
  reactions: { emoji: string; count: number }[];
}

interface WorkspaceFolder {
  id: string;
  name: string;
  color: string;
  files: number;
  size: string;
  sharedWith: number;
  updatedAt: string;
}

interface WorkspaceFile {
  id: string;
  name: string;
  type: "doc" | "sheet" | "image" | "code" | "archive";
  size: string;
  owner: string;
  updatedAt: string;
}

interface Approval {
  id: string;
  title: string;
  type: "leave" | "expense" | "purchase" | "doc" | "access";
  requestedBy: string;
  requestedAt: string;
  amount?: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "pending" | "approved" | "rejected";
  notes: string;
}

interface ActivityItem {
  id: string;
  actor: string;
  avatarColor: string;
  action: string;
  target: string;
  at: string;
  module: string;
}

// ─── Sub-tab definitions ─────────────────────────────────────
const SUB_TABS = [
  { id: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
  { id: "conversations" as const, label: "Conversations", icon: MessagesSquare },
  { id: "documents" as const, label: "Documents", icon: FolderKanban },
  { id: "workflow" as const, label: "Workflow", icon: Workflow },
  { id: "settings" as const, label: "Settings", icon: SettingsIcon },
];

// ─── Mock data ────────────────────────────────────────────────
const MOCK_CHANNELS: Channel[] = [
  { id: "c1", name: "general", unread: 3, members: 24, lastMessage: "Aisha: Standup in 5", lastAt: "2m", pinned: true, private: false },
  { id: "c2", name: "product", unread: 0, members: 12, lastMessage: "Chen: Mocks v3 attached", lastAt: "12m", pinned: true, private: false },
  { id: "c3", name: "engineering", unread: 7, members: 18, lastMessage: "Bilal: PR #421 ready", lastAt: "21m", pinned: false, private: false },
  { id: "c4", name: "design", unread: 0, members: 6, lastMessage: "Grace: Icon set v2", lastAt: "1h", pinned: false, private: false },
  { id: "c5", name: "sales-leads", unread: 2, members: 9, lastMessage: "Jamal: New lead from Acme", lastAt: "3h", pinned: false, private: false },
  { id: "c6", name: "exec-confidential", unread: 1, members: 4, lastMessage: "Ivan: Q3 board pack", lastAt: "5h", pinned: false, private: true },
  { id: "c7", name: "support", unread: 0, members: 7, lastMessage: "Liam: Ticket #1823 resolved", lastAt: "8h", pinned: false, private: false },
  { id: "c8", name: "random", unread: 0, members: 24, lastMessage: "Farouk: Lunch anyone?", lastAt: "1d", pinned: false, private: false },
];

const MOCK_MESSAGES: Record<string, Message[]> = {
  c1: [
    { id: "m1", author: "Aisha Khan", avatarColor: "#0078D4", text: "Morning team! Standup in 5 — please post your updates in the thread.", at: "09:00", reactions: [{ emoji: "👍", count: 4 }] },
    { id: "m2", author: "Bilal Rahman", avatarColor: "#107C10", text: "Yesterday: shipped billing refactor. Today: API rate-limit middleware.", at: "09:02", reactions: [{ emoji: "🔥", count: 3 }] },
    { id: "m3", author: "Chen Wei", avatarColor: "#5C2D91", text: "Design mocks v3 are in `product` channel. Need review by EOD.", at: "09:05", reactions: [{ emoji: "👀", count: 2 }] },
    { id: "m4", author: "Diego Santos", avatarColor: "#D83B01", text: "Blocked: QA env flaky. Will pair with Elena at 11.", at: "09:06", reactions: [] },
    { id: "m5", author: "Grace Mwangi", avatarColor: "#008575", text: "Adding the new dashboards to the BI queue — should be live by Thursday.", at: "09:08", reactions: [{ emoji: "🎉", count: 5 }] },
  ],
  c2: [
    { id: "m1", author: "Chen Wei", avatarColor: "#5C2D91", text: "Mocks v3 attached. We tightened the workspace switcher and added the new QuickDrop dock.", at: "08:42", reactions: [{ emoji: "🚀", count: 6 }] },
    { id: "m2", author: "Aisha Khan", avatarColor: "#0078D4", text: "Looks great! One nit — let's bump the active-tab contrast.", at: "08:51", reactions: [] },
  ],
  c3: [
    { id: "m1", author: "Bilal Rahman", avatarColor: "#107C10", text: "PR #421 ready for review — billing rate-limit + retry logic.", at: "08:21", reactions: [{ emoji: "✅", count: 3 }] },
    { id: "m2", author: "Farouk Idris", avatarColor: "#6264A7", text: "Reviewing now. ETA 30m.", at: "08:25", reactions: [] },
  ],
};

const MOCK_FOLDERS: WorkspaceFolder[] = [
  { id: "f1", name: "Product Specs", color: "#0078D4", files: 24, size: "182 MB", sharedWith: 8, updatedAt: "2h ago" },
  { id: "f2", name: "Engineering", color: "#107C10", files: 56, size: "412 MB", sharedWith: 12, updatedAt: "1h ago" },
  { id: "f3", name: "Design Assets", color: "#5C2D91", files: 142, size: "1.2 GB", sharedWith: 5, updatedAt: "5h ago" },
  { id: "f4", name: "Sales & Marketing", color: "#D83B01", files: 38, size: "256 MB", sharedWith: 9, updatedAt: "yesterday" },
  { id: "f5", name: "HR Policies", color: "#008575", files: 18, size: "42 MB", sharedWith: 24, updatedAt: "3d ago" },
  { id: "f6", name: "Finance Reports", color: "#FFB900", files: 31, size: "98 MB", sharedWith: 6, updatedAt: "1w ago" },
  { id: "f7", name: "Legal Contracts", color: "#A4262C", files: 12, size: "28 MB", sharedWith: 3, updatedAt: "2w ago" },
  { id: "f8", name: "Archive 2024", color: "#605E5C", files: 219, size: "3.4 GB", sharedWith: 1, updatedAt: "1mo ago" },
];

const MOCK_FILES: WorkspaceFile[] = [
  { id: "fl1", name: "Q3-Roadmap.docx", type: "doc", size: "1.2 MB", owner: "Aisha Khan", updatedAt: "2h ago" },
  { id: "fl2", name: "Billing-Audit.xlsx", type: "sheet", size: "842 KB", owner: "Bilal Rahman", updatedAt: "1h ago" },
  { id: "fl3", name: "brand-kit-v3.png", type: "image", size: "4.3 MB", owner: "Chen Wei", updatedAt: "5h ago" },
  { id: "fl4", name: "rate-limiter.ts", type: "code", size: "12 KB", owner: "Farouk Idris", updatedAt: "30m ago" },
  { id: "fl5", name: "release-2024.12.zip", type: "archive", size: "62 MB", owner: "Elena Petrova", updatedAt: "yesterday" },
  { id: "fl6", name: "OKR-2025-Q4.docx", type: "doc", size: "640 KB", owner: "Aisha Khan", updatedAt: "3h ago" },
  { id: "fl7", name: "Sales-Forecast.xlsx", type: "sheet", size: "1.8 MB", owner: "Jamal Edwards", updatedAt: "1d ago" },
  { id: "fl8", name: "onboarding-flow.fig.png", type: "image", size: "2.1 MB", owner: "Chen Wei", updatedAt: "2h ago" },
];

const MOCK_APPROVALS: Approval[] = [
  { id: "a1", title: "Annual leave — Aisha Khan (5 days)", type: "leave", requestedBy: "Aisha Khan", requestedAt: "2h ago", priority: "medium", status: "pending", notes: "Sep 22 – Sep 26. Coverage: Bilal." },
  { id: "a2", title: "Expense: Client dinner — $284", type: "expense", requestedBy: "Jamal Edwards", requestedAt: "5h ago", amount: "$284.00", priority: "low", status: "pending", notes: "Acme Corp kickoff dinner, 4 attendees." },
  { id: "a3", title: "Purchase: New MacBook Pro 16\"", type: "purchase", requestedBy: "Chen Wei", requestedAt: "1d ago", amount: "$2,799.00", priority: "high", status: "pending", notes: "For new designer starting Monday." },
  { id: "a4", title: "Doc: Updated remote work policy v2", type: "doc", requestedBy: "Kavya Nair", requestedAt: "1d ago", priority: "medium", status: "pending", notes: "Reviewed by legal. Ready for sign-off." },
  { id: "a5", title: "Access: Prod DB read-only — Diego", type: "access", requestedBy: "Diego Santos", requestedAt: "3h ago", priority: "critical", status: "pending", notes: "Needed for incident investigation #1823." },
  { id: "a6", title: "Expense: Conference travel — $1,420", type: "expense", requestedBy: "Elena Petrova", requestedAt: "2d ago", amount: "$1,420.00", priority: "medium", status: "approved", notes: "KubeCon London — pre-approved by CFO." },
  { id: "a7", title: "Purchase: Annual Figma seats (5)", type: "purchase", requestedBy: "Chen Wei", requestedAt: "3d ago", amount: "$1,800.00", priority: "low", status: "approved", notes: "Renewal, no net-new cost." },
  { id: "a8", title: "Annual leave — Jamal (2 days)", type: "leave", requestedBy: "Jamal Edwards", requestedAt: "4d ago", priority: "low", status: "rejected", notes: "Conflicts with quarterly review." },
];

const MOCK_ACTIVITIES: ActivityItem[] = [
  { id: "act1", actor: "Aisha Khan", avatarColor: "#0078D4", action: "approved", target: "Q3 roadmap doc", at: "5m ago", module: "Documents" },
  { id: "act2", actor: "Bilal Rahman", avatarColor: "#107C10", action: "merged", target: "PR #421", at: "21m ago", module: "Projects" },
  { id: "act3", actor: "Chen Wei", avatarColor: "#5C2D91", action: "uploaded", target: "brand-kit-v3.png", at: "1h ago", module: "Documents" },
  { id: "act4", actor: "Jamal Edwards", avatarColor: "#D83B01", action: "created", target: "lead: Acme Corp", at: "3h ago", module: "CRM" },
  { id: "act5", actor: "Grace Mwangi", avatarColor: "#008575", action: "scheduled", target: "BI dashboard review", at: "5h ago", module: "Calendar" },
  { id: "act6", actor: "Elena Petrova", avatarColor: "#6264A7", action: "deployed", target: "v2.4.0 to prod", at: "yesterday", module: "Automation" },
  { id: "act7", actor: "Diego Santos", avatarColor: "#A4262C", action: "closed", target: "ticket #1823", at: "yesterday", module: "Support" },
  { id: "act8", actor: "Kavya Nair", avatarColor: "#FFB900", action: "updated", target: "remote work policy v2", at: "1d ago", module: "Knowledge" },
  { id: "act9", actor: "Liam O'Connor", avatarColor: "#008575", action: "resolved", target: "incident #1823", at: "1d ago", module: "Security" },
  { id: "act10", actor: "Farouk Idris", avatarColor: "#6264A7", action: "commented on", target: "PR #419", at: "2d ago", module: "Projects" },
];

const PRIORITY_META: Record<Approval["priority"], { label: string; bg: string; text: string }> = {
  low: { label: "Low", bg: "#EDEBE9", text: "#605E5C" },
  medium: { label: "Medium", bg: "#DEECF9", text: "#0078D4" },
  high: { label: "High", bg: "#FFF4CE", text: "#806B00" },
  critical: { label: "Critical", bg: "#FDE7E9", text: "#A4262C" },
};

const APPROVAL_TYPE_ICON: Record<Approval["type"], any> = {
  leave: Calendar,
  expense: FileSpreadsheet,
  purchase: FileArchive,
  doc: FileText,
  access: Shield,
};

const FILE_ICON: Record<WorkspaceFile["type"], any> = {
  doc: FileText,
  sheet: FileSpreadsheet,
  image: ImageIcon,
  code: FileCode,
  archive: FileArchive,
};

const FILE_COLOR: Record<WorkspaceFile["type"], string> = {
  doc: "#0078D4",
  sheet: "#107C10",
  image: "#5C2D91",
  code: "#D83B01",
  archive: "#605E5C",
};

// ─── Main component ──────────────────────────────────────────
export function WorkspaceModule() {
  const { workspaceSubTab, setWorkspaceSubTab } = useAppStore();
  const [activeChannel, setActiveChannel] = useState<string>("c1");
  const [channelSearch, setChannelSearch] = useState("");
  const [folderSearch, setFolderSearch] = useState("");
  const [approvalFilter, setApprovalFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [approvals, setApprovals] = useState<Approval[]>(MOCK_APPROVALS);
  const [settingsForm, setSettingsForm] = useState({
    workspaceName: "OryxOS Workspace",
    subdomain: "oryxos",
    description: "Cross-module digital workplace hub for our growing team.",
    timezone: "GMT+4 (Dubai)",
    locale: "en-US",
    defaultChannel: "general",
    requireApproval: true,
    autoArchive: true,
    emailDigest: "daily",
    twoFactor: true,
    ssoEnabled: false,
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<WorkspaceFolder | null>(null);

  // Listen for toolbar primary action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "workspace") {
        if (workspaceSubTab === "documents") {
          setEditingFolder(null);
          setDialogOpen(true);
        } else if (workspaceSubTab === "workflow") {
          toast.info("New approval request drafted");
        } else {
          toast.info("New workspace item");
        }
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, [workspaceSubTab]);

  const filteredChannels = useMemo(() => {
    return MOCK_CHANNELS.filter((c) =>
      !channelSearch || c.name.toLowerCase().includes(channelSearch.toLowerCase())
    ).sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [channelSearch]);

  const filteredFolders = useMemo(() => {
    return MOCK_FOLDERS.filter((f) =>
      !folderSearch || f.name.toLowerCase().includes(folderSearch.toLowerCase())
    );
  }, [folderSearch]);

  const filteredApprovals = useMemo(() => {
    if (approvalFilter === "all") return approvals;
    return approvals.filter((a) => a.status === approvalFilter);
  }, [approvals, approvalFilter]);

  const stats = useMemo(() => {
    const pending = approvals.filter((a) => a.status === "pending").length;
    const approved = approvals.filter((a) => a.status === "approved").length;
    const totalFiles = MOCK_FOLDERS.reduce((s, f) => s + f.files, 0);
    const totalMembers = 24;
    return {
      channels: MOCK_CHANNELS.length,
      messagesToday: 142,
      pendingApprovals: pending,
      approvedCount: approved,
      totalFiles,
      totalMembers,
      storageUsed: "6.4 GB",
      storageQuota: "20 GB",
      storagePct: 32,
    };
  }, [approvals]);

  const handleApprove = (id: string) => {
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: "approved" as const } : a))
    );
    toast.success("Approval granted");
  };

  const handleReject = (id: string) => {
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: "rejected" as const } : a))
    );
    toast.success("Approval rejected");
  };

  const handleSaveSettings = () => {
    toast.success("Workspace settings saved");
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={Layers}
        accent={OFFICE.primary}
        title="Workspace"
        description="Your digital workplace hub — conversations, files, approvals & settings."
        actions={
          <Button
            onClick={() => {
              if (workspaceSubTab === "documents") {
                setEditingFolder(null);
                setDialogOpen(true);
              } else {
                toast.info("Primary action triggered");
              }
            }}
            className="rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90"
          >
            <Plus className="h-4 w-4" /> New
          </Button>
        }
      />

      <ModuleSubTabs
        tabs={SUB_TABS}
        value={workspaceSubTab}
        onChange={(t: WorkspaceSubTab) => setWorkspaceSubTab(t)}
        layoutId="workspace-tab-active"
      />

      <motion.div
        key={workspaceSubTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {workspaceSubTab === "dashboard" && (
          <WorkspaceDashboard stats={stats} activities={MOCK_ACTIVITIES} approvals={approvals} />
        )}
        {workspaceSubTab === "conversations" && (
          <ConversationsView
            channels={filteredChannels}
            activeChannel={activeChannel}
            setActiveChannel={setActiveChannel}
            channelSearch={channelSearch}
            setChannelSearch={setChannelSearch}
          />
        )}
        {workspaceSubTab === "documents" && (
          <DocumentsView
            folders={filteredFolders}
            files={MOCK_FILES}
            folderSearch={folderSearch}
            setFolderSearch={setFolderSearch}
            onEditFolder={(f) => {
              setEditingFolder(f);
              setDialogOpen(true);
            }}
            onNewFolder={() => {
              setEditingFolder(null);
              setDialogOpen(true);
            }}
          />
        )}
        {workspaceSubTab === "workflow" && (
          <WorkflowView
            approvals={filteredApprovals}
            filter={approvalFilter}
            setFilter={setApprovalFilter}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        )}
        {workspaceSubTab === "settings" && (
          <SettingsView
            form={settingsForm}
            setForm={setSettingsForm}
            onSave={handleSaveSettings}
          />
        )}
      </motion.div>

      <FolderDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editingFolder}
        onSave={(data) => {
          if (editingFolder) {
            toast.success("Folder updated");
          } else {
            toast.success("Folder created");
          }
          setDialogOpen(false);
        }}
      />
    </div>
  );
}

// ─── Dashboard ───────────────────────────────────────────────
function WorkspaceDashboard({
  stats,
  activities,
  approvals,
}: {
  stats: any;
  activities: ActivityItem[];
  approvals: Approval[];
}) {
  const kpis = [
    { label: "Active Channels", value: stats.channels, hint: "across all teams", icon: Hash, accent: OFFICE.primary },
    { label: "Messages Today", value: stats.messagesToday, hint: "+18% vs yesterday", icon: MessagesSquare, accent: OFFICE.teal },
    { label: "Pending Approvals", value: stats.pendingApprovals, hint: "needs action", icon: Clock, accent: OFFICE.warning },
    { label: "Approved (7d)", value: stats.approvedCount, hint: "this week", icon: CheckCircle2, accent: OFFICE.success },
    { label: "Files Stored", value: stats.totalFiles, hint: stats.storageUsed + " / " + stats.storageQuota, icon: FolderKanban, accent: OFFICE.purple },
    { label: "Workspace Members", value: stats.totalMembers, hint: "12 online now", icon: Users, accent: OFFICE.orange },
  ];

  const pendingApprovals = approvals.filter((a) => a.status === "pending").slice(0, 4);

  return (
    <div className="space-y-4">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <StatCard
            key={k.label}
            icon={k.icon}
            label={k.label}
            value={k.value}
            hint={k.hint}
            accent={k.accent}
          />
        ))}
      </div>

      {/* Storage + Pending approvals row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <FolderKanban className="h-4 w-4" style={{ color: OFFICE.primary }} />
              Storage Usage
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold" style={{ color: OFFICE.text }}>{stats.storageUsed}</div>
                <div className="text-xs text-muted-foreground">of {stats.storageQuota} used</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold" style={{ color: OFFICE.success }}>{stats.storagePct}%</div>
                <div className="text-[10px] text-muted-foreground">utilization</div>
              </div>
            </div>
            <Progress value={stats.storagePct} className="mt-3 h-2 rounded-[2px]" style={{ background: "#EDEBE9" } as any} />
            <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Documents 41%</span>
              <span>Media 38%</span>
              <span>Archive 21%</span>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9] lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <Clock className="h-4 w-4" style={{ color: OFFICE.warning }} />
              Pending Approvals
            </CardTitle>
            <Button variant="ghost" size="sm" className="h-7 rounded-[4px] text-[11px] text-muted-foreground">
              View all <ChevronRight className="ml-1 h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 p-3 pt-0">
            {pendingApprovals.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-6 text-center text-sm text-muted-foreground">
                <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-[#107C10]" />
                All caught up — no pending approvals.
              </div>
            ) : (
              pendingApprovals.map((a) => {
                const Icon = APPROVAL_TYPE_ICON[a.type];
                return (
                  <div
                    key={a.id}
                    className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2.5 hover:bg-[#FAF9F8]"
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-[4px]"
                      style={{ backgroundColor: `${PRIORITY_META[a.priority].text}15` }}
                    >
                      <Icon className="h-4 w-4" style={{ color: PRIORITY_META[a.priority].text }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium" style={{ color: OFFICE.text }}>
                        {a.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {a.requestedBy} · {a.requestedAt}
                      </div>
                    </div>
                    <Badge
                      variant="secondary"
                      className="rounded-[3px]"
                      style={{
                        backgroundColor: PRIORITY_META[a.priority].bg,
                        color: PRIORITY_META[a.priority].text,
                      }}
                    >
                      {PRIORITY_META[a.priority].label}
                    </Badge>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Activity feed */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="flex flex-row items-center justify-between p-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <Sparkles className="h-4 w-4" style={{ color: OFFICE.primary }} />
            Activity Feed
          </CardTitle>
          <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">
            Last 48h
          </Badge>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <ScrollArea className="max-h-[420px] pr-2">
            <ol className="relative space-y-3 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-[#EDEBE9]">
              {activities.map((a) => (
                <li key={a.id} className="relative flex items-start gap-3">
                  <Avatar className="h-8 w-8 shrink-0 ring-2 ring-card">
                    <AvatarFallback
                      className="rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: a.avatarColor }}
                    >
                      {a.actor.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 pt-0.5">
                    <p className="text-sm leading-snug" style={{ color: OFFICE.text }}>
                      <span className="font-semibold">{a.actor}</span>{" "}
                      <span className="text-muted-foreground">{a.action}</span>{" "}
                      <span className="font-medium">{a.target}</span>
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {a.module}
                      </span>
                      <span>·</span>
                      <span>{a.at}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Conversations ───────────────────────────────────────────
function ConversationsView({
  channels,
  activeChannel,
  setActiveChannel,
  channelSearch,
  setChannelSearch,
}: {
  channels: Channel[];
  activeChannel: string;
  setActiveChannel: (id: string) => void;
  channelSearch: string;
  setChannelSearch: (s: string) => void;
}) {
  const [messages, setMessages] = useState<Message[]>(MOCK_MESSAGES["c1"] || []);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    setMessages(MOCK_MESSAGES[activeChannel] || MOCK_MESSAGES["c1"]);
  }, [activeChannel]);

  const active = MOCK_CHANNELS.find((c) => c.id === activeChannel)!;

  const handleSend = () => {
    if (!draft.trim()) return;
    const msg: Message = {
      id: `m_${Date.now()}`,
      author: "You",
      avatarColor: "#0078D4",
      text: draft.trim(),
      at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      reactions: [],
    };
    setMessages((prev) => [...prev, msg]);
    setDraft("");
    toast.success("Message sent");
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
      {/* Channel list */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <Hash className="h-4 w-4" style={{ color: OFFICE.primary }} />
            Channels
          </CardTitle>
          <div className="relative mt-2">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search channels…"
              value={channelSearch}
              onChange={(e) => setChannelSearch(e.target.value)}
              className="h-8 rounded-[4px] border-[#EDEBE9] pl-8 text-xs"
            />
          </div>
        </CardHeader>
        <CardContent className="p-1.5 pt-0">
          <ScrollArea className="max-h-[560px]">
            {channels.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                No channels found.
              </div>
            ) : (
              <div className="space-y-0.5">
                {channels.map((c) => {
                  const isActive = c.id === activeChannel;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveChannel(c.id)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-[4px] px-2 py-1.5 text-left transition-colors",
                        isActive ? "bg-[#0078D4]/10" : "hover:bg-[#FAF9F8]"
                      )}
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: isActive ? "#0078D4" : "#EDEBE9" }}>
                        {c.private ? (
                          <Shield className="h-3.5 w-3.5" style={{ color: isActive ? "#fff" : "#605E5C" }} />
                        ) : (
                          <Hash className="h-3.5 w-3.5" style={{ color: isActive ? "#fff" : "#605E5C" }} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span
                            className={cn("truncate text-xs font-medium", isActive ? "text-[#0078D4]" : "")}
                            style={{ color: isActive ? "#0078D4" : OFFICE.text }}
                          >
                            {c.name}
                          </span>
                          {c.pinned ? <Pin className="h-2.5 w-2.5 text-muted-foreground" /> : null}
                        </div>
                        <div className="truncate text-[10px] text-muted-foreground">{c.lastMessage}</div>
                      </div>
                      {c.unread > 0 ? (
                        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#A4262C] px-1 text-[9px] font-bold text-white">
                          {c.unread}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Chat panel */}
      <Card className="flex flex-col rounded-[4px] border-[#EDEBE9]" style={{ height: 640 }}>
        {/* Chat header */}
        <div className="flex items-center justify-between border-b border-[#EDEBE9] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#0078D4]">
              {active.private ? (
                <Shield className="h-3.5 w-3.5 text-white" />
              ) : (
                <Hash className="h-3.5 w-3.5 text-white" />
              )}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold" style={{ color: OFFICE.text }}>{active.name}</h3>
                <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">
                  {active.members} members
                </Badge>
              </div>
              <div className="text-[11px] text-muted-foreground">
                {active.private ? "Private channel" : "Public channel"} · last activity {active.lastAt} ago
              </div>
            </div>
          </div>
          <div className="flex items-center gap-0.5">
            <Button variant="ghost" size="sm" className="h-8 w-8 rounded-[4px] p-0" title="Call">
              <Phone className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 rounded-[4px] p-0" title="Video">
              <Video className="h-4 w-4" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 rounded-[4px] p-0">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-[4px]">
                <DropdownMenuItem><Pin className="mr-2 h-3.5 w-3.5" /> Pin channel</DropdownMenuItem>
                <DropdownMenuItem><Star className="mr-2 h-3.5 w-3.5" /> Star</DropdownMenuItem>
                <DropdownMenuItem><Bell className="mr-2 h-3.5 w-3.5" /> Notification settings</DropdownMenuItem>
                <DropdownMenuItem className="text-[#A4262C]"><Archive className="mr-2 h-3.5 w-3.5" /> Archive</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 px-4 py-3">
          <div className="space-y-3">
            {messages.map((m, idx) => {
              const prev = messages[idx - 1];
              const grouped = prev && prev.author === m.author;
              return (
                <div key={m.id} className={cn("flex gap-2.5", grouped ? "mt-0.5" : "mt-3")}>
                  {grouped ? (
                    <div className="w-8 shrink-0" />
                  ) : (
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback
                        className="rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: m.avatarColor }}
                      >
                        {m.author.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div className="min-w-0 flex-1">
                    {!grouped ? (
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs font-semibold" style={{ color: OFFICE.text }}>{m.author}</span>
                        <span className="text-[10px] text-muted-foreground">{m.at}</span>
                      </div>
                    ) : null}
                    <p className="text-sm leading-snug" style={{ color: OFFICE.text }}>{m.text}</p>
                    {m.reactions.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {m.reactions.map((r, i) => (
                          <button
                            key={i}
                            type="button"
                            className="flex items-center gap-1 rounded-full border border-[#EDEBE9] bg-[#FAF9F8] px-1.5 py-0.5 text-[10px] hover:border-[#0078D4]"
                          >
                            <span>{r.emoji}</span>
                            <span className="font-medium text-muted-foreground">{r.count}</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>

        {/* Composer */}
        <div className="border-t border-[#EDEBE9] p-2.5">
          <div className="flex items-end gap-1.5 rounded-[4px] border border-[#EDEBE9] bg-card p-1.5">
            <Button variant="ghost" size="sm" className="h-7 w-7 shrink-0 rounded-[4px] p-0" title="Attach">
              <Paperclip className="h-4 w-4" />
            </Button>
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={`Message #${active.name}…`}
              rows={1}
              className="min-h-[32px] flex-1 resize-none border-0 px-1 text-sm shadow-none focus-visible:ring-0"
            />
            <Button variant="ghost" size="sm" className="h-7 w-7 shrink-0 rounded-[4px] p-0" title="Emoji">
              <Smile className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              onClick={handleSend}
              disabled={!draft.trim()}
              className="h-7 shrink-0 rounded-[4px] bg-[#0078D4] px-2 hover:bg-[#0078D4]/90"
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="mt-1 px-1 text-[10px] text-muted-foreground">
            Press <kbd className="rounded-[2px] bg-[#EDEBE9] px-1">Enter</kbd> to send, <kbd className="rounded-[2px] bg-[#EDEBE9] px-1">Shift+Enter</kbd> for new line
          </div>
        </div>
      </Card>
    </div>
  );
}

// ─── Documents ───────────────────────────────────────────────
function DocumentsView({
  folders,
  files,
  folderSearch,
  setFolderSearch,
  onEditFolder,
  onNewFolder,
}: {
  folders: WorkspaceFolder[];
  files: WorkspaceFile[];
  folderSearch: string;
  setFolderSearch: (s: string) => void;
  onEditFolder: (f: WorkspaceFolder) => void;
  onNewFolder: () => void;
}) {
  const [view, setView] = useState<"grid" | "list">("grid");

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search folders…"
            value={folderSearch}
            onChange={(e) => setFolderSearch(e.target.value)}
            className="rounded-[4px] border-[#EDEBE9] pl-8"
          />
        </div>
        <Select value={view} onValueChange={(v: any) => setView(v)}>
          <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]">
            <Filter className="mr-1.5 h-3.5 w-3.5" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="grid">Grid view</SelectItem>
            <SelectItem value="list">List view</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={onNewFolder} className="rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90">
          <Plus className="h-4 w-4" /> New Folder
        </Button>
      </div>

      {/* Folders grid */}
      {view === "grid" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {folders.map((f) => (
            <Card
              key={f.id}
              className="group cursor-pointer rounded-[4px] border-[#EDEBE9] transition-shadow hover:shadow-md"
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-[4px]"
                    style={{ backgroundColor: `${f.color}15` }}
                  >
                    <Folder className="h-5 w-5" style={{ color: f.color }} />
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-[4px] p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-accent group-hover:opacity-100"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-[4px]">
                      <DropdownMenuItem onClick={() => onEditFolder(f)}>
                        <Pencil className="mr-2 h-3.5 w-3.5" /> Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Share2 className="mr-2 h-3.5 w-3.5" /> Share
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Download className="mr-2 h-3.5 w-3.5" /> Download
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-[#A4262C]">
                        <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="mt-3">
                  <div className="flex items-center gap-1.5">
                    <FolderOpen className="h-3.5 w-3.5 text-muted-foreground" />
                    <h3 className="truncate text-sm font-semibold" style={{ color: OFFICE.text }}>{f.name}</h3>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>{f.files} files</span>
                    <span>·</span>
                    <span>{f.size}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Users className="h-3 w-3" />
                      {f.sharedWith} shared
                    </div>
                    <span className="text-[10px] text-muted-foreground">{f.updatedAt}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Files</th>
                  <th className="px-3 py-2 font-medium">Size</th>
                  <th className="px-3 py-2 font-medium">Shared</th>
                  <th className="px-3 py-2 font-medium">Updated</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {folders.map((f) => (
                  <tr key={f.id} className="cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${f.color}15` }}>
                          <Folder className="h-4 w-4" style={{ color: f.color }} />
                        </span>
                        <span className="font-medium" style={{ color: OFFICE.text }}>{f.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{f.files}</td>
                    <td className="px-3 py-2.5 text-xs">{f.size}</td>
                    <td className="px-3 py-2.5 text-xs">{f.sharedWith}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{f.updatedAt}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button onClick={() => onEditFolder(f)} className="text-muted-foreground hover:text-foreground">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Recent files */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="flex flex-row items-center justify-between p-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <FileText className="h-4 w-4" style={{ color: OFFICE.primary }} />
            Recent Files
          </CardTitle>
          <Button variant="ghost" size="sm" className="h-7 rounded-[4px] text-[11px] text-muted-foreground">
            View all <ChevronRight className="ml-1 h-3 w-3" />
          </Button>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {files.slice(0, 9).map((f) => {
              const Icon = FILE_ICON[f.type];
              return (
                <div
                  key={f.id}
                  className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2.5 hover:bg-[#FAF9F8]"
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px]"
                    style={{ backgroundColor: `${FILE_COLOR[f.type]}15` }}
                  >
                    <Icon className="h-4 w-4" style={{ color: FILE_COLOR[f.type] }} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium" style={{ color: OFFICE.text }}>{f.name}</div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {f.owner} · {f.size} · {f.updatedAt}
                    </div>
                  </div>
                  <button className="rounded-[4px] p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
                    <Download className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Workflow ────────────────────────────────────────────────
function WorkflowView({
  approvals,
  filter,
  setFilter,
  onApprove,
  onReject,
}: {
  approvals: Approval[];
  filter: "all" | "pending" | "approved" | "rejected";
  setFilter: (f: "all" | "pending" | "approved" | "rejected") => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  return (
    <div className="space-y-4">
      {/* Filter chips */}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "pending", "approved", "rejected"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-[4px] border px-3 py-1 text-xs font-medium capitalize transition-colors",
              filter === f
                ? "border-[#0078D4] bg-[#0078D4]/10 text-[#0078D4]"
                : "border-[#EDEBE9] bg-card text-muted-foreground hover:bg-[#FAF9F8]"
            )}
          >
            {f} ({f === "all" ? approvals.length : approvals.filter((a) => a.status === f).length})
          </button>
        ))}
      </div>

      {/* Approval cards */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {approvals.map((a) => {
          const Icon = APPROVAL_TYPE_ICON[a.type];
          const isPending = a.status === "pending";
          return (
            <Card key={a.id} className="rounded-[4px] border-[#EDEBE9]">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px]"
                    style={{ backgroundColor: `${PRIORITY_META[a.priority].text}15` }}
                  >
                    <Icon className="h-5 w-5" style={{ color: PRIORITY_META[a.priority].text }} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold leading-snug" style={{ color: OFFICE.text }}>
                        {a.title}
                      </h3>
                      <Badge
                        variant="secondary"
                        className="shrink-0 rounded-[3px]"
                        style={{
                          backgroundColor: PRIORITY_META[a.priority].bg,
                          color: PRIORITY_META[a.priority].text,
                        }}
                      >
                        {PRIORITY_META[a.priority].label}
                      </Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Avatar className="h-4 w-4">
                          <AvatarFallback className="rounded-full bg-[#0078D4] text-[8px] font-bold text-white">
                            {a.requestedBy.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                          </AvatarFallback>
                        </Avatar>
                        {a.requestedBy}
                      </span>
                      <span>·</span>
                      <span>{a.requestedAt}</span>
                      {a.amount ? (
                        <>
                          <span>·</span>
                          <span className="font-semibold" style={{ color: OFFICE.text }}>{a.amount}</span>
                        </>
                      ) : null}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{a.notes}</p>

                    {/* Status / actions */}
                    <div className="mt-3 flex items-center justify-between">
                      {a.status === "pending" ? (
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => onApprove(a.id)}
                            className="h-7 rounded-[4px] bg-[#107C10] px-3 hover:bg-[#107C10]/90"
                          >
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onReject(a.id)}
                            className="h-7 rounded-[4px] border-[#A4262C] text-[#A4262C] hover:bg-[#A4262C]/5"
                          >
                            <XCircle className="mr-1 h-3.5 w-3.5" /> Reject
                          </Button>
                        </div>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="rounded-[3px]"
                          style={{
                            backgroundColor: a.status === "approved" ? "#DFF6DD" : "#FDE7E9",
                            color: a.status === "approved" ? "#107C10" : "#A4262C",
                          }}
                        >
                          {a.status === "approved" ? (
                            <><CheckCircle2 className="mr-1 h-3 w-3" /> Approved</>
                          ) : (
                            <><XCircle className="mr-1 h-3 w-3" /> Rejected</>
                          )}
                        </Badge>
                      )}
                      <Button variant="ghost" size="sm" className="h-7 rounded-[4px] text-[11px] text-muted-foreground">
                        View details <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {approvals.length === 0 ? (
        <Card className="rounded-[4px] border-dashed border-[#EDEBE9]">
          <CardContent className="p-12 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-[#107C10]" />
            <h3 className="text-base font-semibold" style={{ color: OFFICE.text }}>No approvals in this view</h3>
            <p className="mt-1 text-sm text-muted-foreground">Try a different filter.</p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

// ─── Settings ────────────────────────────────────────────────
function SettingsView({
  form,
  setForm,
  onSave,
}: {
  form: any;
  setForm: (f: any) => void;
  onSave: () => void;
}) {
  const [local, setLocal] = useState(form);
  useEffect(() => setLocal(form), [form]);

  const update = (k: string, v: any) => setLocal((p: any) => ({ ...p, [k]: v }));

  return (
    <div className="space-y-4">
      {/* Workspace identity */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <Building2 className="h-4 w-4" style={{ color: OFFICE.primary }} />
            Workspace Identity
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 p-4 pt-0 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Workspace Name</Label>
            <Input
              value={local.workspaceName}
              onChange={(e) => update("workspaceName", e.target.value)}
              className="rounded-[4px]"
            />
          </div>
          <div>
            <Label className="text-xs">Subdomain</Label>
            <div className="flex items-center gap-1">
              <Input
                value={local.subdomain}
                onChange={(e) => update("subdomain", e.target.value)}
                className="rounded-[4px]"
              />
              <span className="text-xs text-muted-foreground">.oryxos.io</span>
            </div>
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Description</Label>
            <Textarea
              value={local.description}
              onChange={(e) => update("description", e.target.value)}
              rows={2}
              className="rounded-[4px]"
            />
          </div>
          <div>
            <Label className="text-xs"><Globe className="mr-1 inline h-3 w-3" />Timezone</Label>
            <Select value={local.timezone} onValueChange={(v) => update("timezone", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="GMT+4 (Dubai)">GMT+4 (Dubai)</SelectItem>
                <SelectItem value="GMT+0 (London)">GMT+0 (London)</SelectItem>
                <SelectItem value="GMT-5 (New York)">GMT-5 (New York)</SelectItem>
                <SelectItem value="GMT-8 (San Francisco)">GMT-8 (San Francisco)</SelectItem>
                <SelectItem value="GMT+8 (Singapore)">GMT+8 (Singapore)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Locale</Label>
            <Select value={local.locale} onValueChange={(v) => update("locale", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="en-US">English (US)</SelectItem>
                <SelectItem value="en-GB">English (UK)</SelectItem>
                <SelectItem value="ar-AE">العربية (UAE)</SelectItem>
                <SelectItem value="fr-FR">Français</SelectItem>
                <SelectItem value="de-DE">Deutsch</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Workspace behavior */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <Workflow className="h-4 w-4" style={{ color: OFFICE.primary }} />
            Workspace Behavior
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <div>
            <Label className="text-xs">Default landing channel</Label>
            <Select value={local.defaultChannel} onValueChange={(v) => update("defaultChannel", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="general">#general</SelectItem>
                <SelectItem value="product">#product</SelectItem>
                <SelectItem value="engineering">#engineering</SelectItem>
                <SelectItem value="design">#design</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between rounded-[4px] border border-[#EDEBE9] p-3">
            <div>
              <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Require approval for documents</div>
              <div className="text-xs text-muted-foreground">New docs in shared folders require admin sign-off.</div>
            </div>
            <Switch checked={local.requireApproval} onCheckedChange={(v) => update("requireApproval", v)} />
          </div>
          <div className="flex items-center justify-between rounded-[4px] border border-[#EDEBE9] p-3">
            <div>
              <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Auto-archive inactive channels</div>
              <div className="text-xs text-muted-foreground">Channels with no activity for 30 days are archived.</div>
            </div>
            <Switch checked={local.autoArchive} onCheckedChange={(v) => update("autoArchive", v)} />
          </div>
          <div>
            <Label className="text-xs"><Mail className="mr-1 inline h-3 w-3" />Email digest frequency</Label>
            <Select value={local.emailDigest} onValueChange={(v) => update("emailDigest", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="realtime">Real-time</SelectItem>
                <SelectItem value="hourly">Hourly</SelectItem>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="off">Off</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <Shield className="h-4 w-4" style={{ color: OFFICE.primary }} />
            Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex items-center justify-between rounded-[4px] border border-[#EDEBE9] p-3">
            <div>
              <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Two-factor authentication</div>
              <div className="text-xs text-muted-foreground">Require 2FA for all workspace members.</div>
            </div>
            <Switch checked={local.twoFactor} onCheckedChange={(v) => update("twoFactor", v)} />
          </div>
          <div className="flex items-center justify-between rounded-[4px] border border-[#EDEBE9] p-3">
            <div>
              <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Single Sign-On (SSO)</div>
              <div className="text-xs text-muted-foreground">Enable SAML/OIDC SSO for enterprise plans.</div>
            </div>
            <Switch checked={local.ssoEnabled} onCheckedChange={(v) => update("ssoEnabled", v)} />
          </div>
        </CardContent>
      </Card>

      {/* Save bar */}
      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-[#EDEBE9] bg-card/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Button variant="outline" className="rounded-[4px]" onClick={() => setLocal(form)}>
          Reset
        </Button>
        <Button
          className="rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90"
          onClick={() => {
            setForm(local);
            onSave();
          }}
        >
          <Save className="mr-1.5 h-4 w-4" /> Save changes
        </Button>
      </div>
    </div>
  );
}

// ─── Folder dialog ───────────────────────────────────────────
function FolderDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: WorkspaceFolder | null;
  onSave: (data: Partial<WorkspaceFolder>) => void;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#0078D4");

  useEffect(() => {
    if (open) {
      setName(editing?.name || "");
      setColor(editing?.color || "#0078D4");
    }
  }, [open, editing]);

  const COLORS = ["#0078D4", "#107C10", "#5C2D91", "#D83B01", "#008575", "#FFB900", "#A4262C", "#605E5C"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Rename folder" : "New folder"}</DialogTitle>
          <DialogDescription>
            {editing ? "Update folder name and color." : "Create a new folder to organize your files."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Folder name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Q4 Marketing"
              className="rounded-[4px]"
              autoFocus
            />
          </div>
          <div>
            <Label className="text-xs">Color</Label>
            <div className="flex flex-wrap gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn(
                    "h-7 w-7 rounded-[4px] transition-transform",
                    color === c ? "ring-2 ring-offset-2 ring-offset-card" : ""
                  )}
                  style={{ backgroundColor: c, boxShadow: color === c ? `0 0 0 2px ${c}` : undefined }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            className="rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90"
            onClick={() => onSave({ name, color })}
            disabled={!name.trim()}
          >
            {editing ? "Save changes" : "Create folder"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
