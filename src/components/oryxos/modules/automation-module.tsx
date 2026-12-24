"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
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
import { toast } from "sonner";
import {
  Workflow,
  Plus,
  Play,
  Pause,
  Zap,
  Mail,
  CheckSquare,
  Bell,
  FileText,
  TrendingUp,
  Clock,
  Trash2,
  Pencil,
  Search,
  ArrowRight,
  Settings,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TRIGGERS: Record<string, { label: string; module: string; color: string; icon: string }> = {
  deal_created: { label: "Deal Created", module: "CRM", color: "#0078D4", icon: "TrendingUp" },
  task_completed: { label: "Task Completed", module: "Projects", color: "#5C2D91", icon: "CheckSquare" },
  leave_requested: { label: "Leave Requested", module: "HR", color: "#107C10", icon: "Clock" },
  invoice_overdue: { label: "Invoice Overdue", module: "Finance", color: "#A4262C", icon: "FileText" },
  low_stock: { label: "Low Stock Alert", module: "ERP", color: "#D83B01", icon: "Bell" },
  new_employee: { label: "New Employee", module: "HR", color: "#107C10", icon: "Users" },
  message_received: { label: "Message Received", module: "Collaboration", color: "#6264A7", icon: "Mail" },
  schedule: { label: "Scheduled (Time-based)", module: "System", color: "#605E5C", icon: "Clock" },
};

const ACTION_ICONS: Record<string, any> = {
  send_email: Mail,
  create_task: CheckSquare,
  notify: Bell,
  generate_report: FileText,
  update_metric: TrendingUp,
};

const ACTION_LABELS: Record<string, string> = {
  send_email: "Send Email",
  create_task: "Create Task",
  notify: "Send Notification",
  generate_report: "Generate Report",
  update_metric: "Update Metric",
};

function timeAgo(date: string | Date): string {
  const d = new Date(date);
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function AutomationModule() {
  const { data, isLoading } = useQuery({
    queryKey: ["workflows"],
    queryFn: () => api.get<{ items: any[] }>("/api/workflows"),
  });
  const [addOpen, setAddOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [templatePrefill, setTemplatePrefill] = useState<{
    name: string;
    description: string;
    trigger: string;
    actions: { type: string; config: any }[];
  } | null>(null);
  const [editingWf, setEditingWf] = useState<any>(null);

  const workflows = data?.items || [];
  const active = workflows.filter((w) => w.status === "active");
  const paused = workflows.filter((w) => w.status === "paused");
  const drafts = workflows.filter((w) => w.status === "draft");
  const totalRuns = workflows.reduce((s, w) => s + (w.runsCount || 0), 0);

  const filtered = workflows.filter((w) => {
    if (filter !== "all" && w.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        (w.name || "").toLowerCase().includes(q) ||
        (w.description || "").toLowerCase().includes(q) ||
        (TRIGGERS[w.trigger]?.label || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openNew = (prefill: typeof templatePrefill = null) => {
    setEditingWf(null);
    setTemplatePrefill(prefill);
    setAddOpen(true);
  };

  const openEdit = (wf: any) => {
    setTemplatePrefill(null);
    setEditingWf(wf);
    setAddOpen(true);
  };

  // Listen for toolbar primary action ("New Flow")
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "automation") openNew();
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#008575]">
              <Workflow className="h-4 w-4 text-white" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Flows</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Automate work across modules with triggers & actions
          </p>
        </div>
        <Button
          size="sm"
          className="rounded-[4px] bg-[#008575] hover:bg-[#008575]/90"
          onClick={() => openNew()}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Flow
        </Button>
      </div>
      <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); if (!o) { setEditingWf(null); setTemplatePrefill(null); } }}>
        {addOpen && (
          <AddWorkflowDialog
            editing={editingWf}
            prefill={templatePrefill}
            onClose={() => { setAddOpen(false); setEditingWf(null); setTemplatePrefill(null); }}
          />
        )}
      </Dialog>

      {/* Stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Active", value: active.length, icon: Play, color: "#107C10" },
          { label: "Paused", value: paused.length, icon: Pause, color: "#FFB900" },
          { label: "Drafts", value: drafts.length, icon: Settings, color: "#605E5C" },
          { label: "Total Runs", value: totalRuns, icon: Zap, color: "#0078D4" },
        ].map((s) => (
          <Card key={s.label} className="rounded-[4px]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${s.color}15` }}>
                  <s.icon className="h-4 w-4" style={{ color: s.color }} />
                </div>
              </div>
              <div className="mt-2 text-xl font-bold">{s.value}</div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search + Filter */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search flows…"
            className="h-8 rounded-[4px] pl-8 text-xs"
          />
        </div>
        <div className="flex gap-1.5">
          {["all", "active", "paused", "draft"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-[4px] px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                filter === f
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:bg-accent"
              )}
            >
              {f} ({f === "all" ? workflows.length : workflows.filter((w) => w.status === f).length})
            </button>
          ))}
        </div>
      </div>

      {/* Workflow list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-[4px] border border-border bg-muted/30" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="rounded-[4px]">
          <CardContent className="flex flex-col items-center py-12">
            <Workflow className="h-12 w-12 text-muted-foreground/30" />
            <p className="mt-3 text-sm font-medium text-muted-foreground">No flows found</p>
            <p className="text-xs text-muted-foreground/70">
              {search || filter !== "all" ? "Try clearing the search or filters." : "Create your first automation to save time"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((wf) => (
            <WorkflowCard key={wf.id} workflow={wf} onEdit={() => openEdit(wf)} />
          ))}
        </div>
      )}

      {/* Template suggestions */}
      <div className="mt-6">
        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <Sparkles className="h-3 w-3" />
          Suggested Templates — click to create instantly
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { name: "Birthday Reminder", desc: "Send birthday wishes to employees", trigger: "schedule", icon: "🎂", actions: ["send_email", "notify"] },
            { name: "Deal Stale Alert", desc: "Notify when a deal hasn't updated in 14 days", trigger: "schedule", icon: "⏰", actions: ["notify", "create_task"] },
            { name: "Welcome Series", desc: "Onboarding email sequence for new customers", trigger: "deal_created", icon: "✉️", actions: ["send_email", "create_task"] },
            { name: "Weekly Timesheet", desc: "Remind team to submit timesheets every Friday", trigger: "schedule", icon: "📋", actions: ["notify"] },
            { name: "Inventory Restock", desc: "Auto-create purchase task when stock is low", trigger: "low_stock", icon: "📦", actions: ["create_task", "notify"] },
            { name: "Overdue Invoice Chase", desc: "Follow up when an invoice becomes overdue", trigger: "invoice_overdue", icon: "💳", actions: ["send_email", "notify", "generate_report"] },
          ].map((t) => (
            <button
              key={t.name}
              onClick={() =>
                openNew({
                  name: t.name,
                  description: t.desc,
                  trigger: t.trigger,
                  actions: t.actions.map((type) => ({ type, config: {} })),
                })
              }
              className="group rounded-[4px] border border-border bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">{t.icon}</span>
                <span className="text-sm font-semibold">{t.name}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{t.desc}</p>
              <div className="mt-2 flex items-center gap-1 text-[10px] font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                Use template <ArrowRight className="h-3 w-3" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function WorkflowCard({ workflow, onEdit }: { workflow: any; onEdit: () => void }) {
  const qc = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const actions: any[] = workflow.actionsJson ? JSON.parse(workflow.actionsJson) : [];
  const trigger = TRIGGERS[workflow.trigger] || { label: workflow.trigger, module: "", color: "#605E5C", icon: "Bell" };

  const toggleStatus = async () => {
    const newStatus = workflow.status === "active" ? "paused" : "active";
    try {
      await api.patch("/api/workflows", { id: workflow.id, status: newStatus });
      qc.invalidateQueries({ queryKey: ["workflows"] });
      toast.success(`Workflow ${newStatus === "active" ? "activated" : "paused"}`);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const deleteWf = async () => {
    try {
      await api.delete(`/api/workflows?id=${workflow.id}`);
      qc.invalidateQueries({ queryKey: ["workflows"] });
      toast.success("Flow deleted");
      setConfirmDelete(false);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const runNow = async () => {
    try {
      await api.patch("/api/workflows", {
        id: workflow.id,
        runsCount: (workflow.runsCount || 0) + 1,
        lastRunAt: new Date().toISOString(),
      });
      qc.invalidateQueries({ queryKey: ["workflows"] });
      toast.success("Workflow executed manually ✓");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <Card className="overflow-hidden rounded-[4px]">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {/* Title row */}
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold">{workflow.name}</h3>
              <Badge
                className="rounded-[4px] text-[10px] capitalize"
                style={{
                  backgroundColor: `${workflow.status === "active" ? "#107C10" : workflow.status === "paused" ? "#FFB900" : "#605E5C"}15`,
                  color: workflow.status === "active" ? "#107C10" : workflow.status === "paused" ? "#926800" : "#605E5C",
                }}
              >
                {workflow.status}
              </Badge>
            </div>
            {workflow.description && (
              <p className="mt-1 text-sm text-muted-foreground">{workflow.description}</p>
            )}

            {/* Flow visualization */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {/* Trigger */}
              <div
                className="flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5"
                style={{ borderColor: `${trigger.color}40`, backgroundColor: `${trigger.color}08` }}
              >
                <Zap className="h-3.5 w-3.5" style={{ color: trigger.color }} />
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: trigger.color }}>
                    Trigger
                  </div>
                  <div className="text-xs font-medium">{trigger.label}</div>
                </div>
                <Badge variant="secondary" className="ml-1 rounded-[4px] text-[9px]">
                  {trigger.module}
                </Badge>
              </div>

              {/* Arrow */}
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-1.5">
                {actions.map((action, i) => {
                  const Icon = ACTION_ICONS[action.type] || Bell;
                  const label = ACTION_LABELS[action.type] || action.type;
                  return (
                    <div
                      key={i}
                      className="flex items-center gap-1.5 rounded-[4px] border border-border bg-card px-2 py-1"
                    >
                      <Icon className="h-3 w-3 text-muted-foreground" />
                      <span className="text-[11px] font-medium">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Meta */}
            <div className="mt-3 flex items-center gap-3 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <Zap className="h-3 w-3" />
                {workflow.runsCount || 0} runs
              </span>
              {workflow.lastRunAt && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Last run {timeAgo(workflow.lastRunAt)}
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex shrink-0 flex-col gap-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 rounded-[4px] px-2 text-xs"
              onClick={runNow}
              title="Run now"
            >
              <Play className="h-3.5 w-3.5" />
              Run
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 rounded-[4px] px-2 text-xs"
              onClick={toggleStatus}
              title={workflow.status === "active" ? "Pause" : "Activate"}
            >
              {workflow.status === "active" ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              {workflow.status === "active" ? "Pause" : "Resume"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 rounded-[4px] px-2 text-xs text-muted-foreground"
              onClick={onEdit}
              title="Edit"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className={cn(
                "h-7 rounded-[4px] px-2 text-xs",
                confirmDelete
                  ? "bg-[#A4262C] text-white hover:bg-[#8A2030]"
                  : "text-muted-foreground hover:text-destructive"
              )}
              onClick={() => {
                if (confirmDelete) {
                  deleteWf();
                } else {
                  setConfirmDelete(true);
                  // Generous window so users have time to confirm
                  setTimeout(() => setConfirmDelete(false), 5000);
                }
              }}
              title={confirmDelete ? "Click again to confirm" : "Delete"}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmDelete && <span className="ml-1">Confirm?</span>}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AddWorkflowDialog({
  editing,
  prefill,
  onClose,
}: {
  editing?: any;
  prefill?: {
    name: string;
    description: string;
    trigger: string;
    actions: { type: string; config: any }[];
  } | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState(() => {
    if (editing) {
      return {
        name: editing.name || "",
        description: editing.description || "",
        trigger: editing.trigger || "deal_created",
        actions: editing.actionsJson
          ? JSON.parse(editing.actionsJson)
          : [{ type: "notify", config: {} }],
      };
    }
    if (prefill) {
      return {
        name: prefill.name,
        description: prefill.description,
        trigger: prefill.trigger,
        actions: prefill.actions.length > 0 ? prefill.actions.map((a) => ({ ...a })) : [{ type: "notify", config: {} }],
      };
    }
    return {
      name: "",
      description: "",
      trigger: "deal_created",
      actions: [{ type: "notify", config: {} }],
    };
  });
  const [saving, setSaving] = useState(false);

  const addAction = () => {
    setForm((f) => ({ ...f, actions: [...f.actions, { type: "notify", config: {} }] }));
  };

  const removeAction = (i: number) => {
    setForm((f) => ({ ...f, actions: f.actions.filter((_, idx) => idx !== i) }));
  };

  const updateAction = (i: number, type: string) => {
    setForm((f) => ({
      ...f,
      actions: f.actions.map((a, idx) => (idx === i ? { ...a, type } : a)),
    }));
  };

  const submit = async () => {
    if (!form.name) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      const trigger = TRIGGERS[form.trigger];
      if (editing) {
        await api.patch("/api/workflows", {
          id: editing.id,
          name: form.name,
          description: form.description || undefined,
          trigger: form.trigger,
          triggerModule: trigger?.module?.toLowerCase() || "system",
          actions: form.actions,
        });
        qc.invalidateQueries({ queryKey: ["workflows"] });
        toast.success("Flow updated");
        onClose();
      } else {
        await api.post("/api/workflows", {
          name: form.name,
          description: form.description || undefined,
          trigger: form.trigger,
          triggerModule: trigger?.module?.toLowerCase() || "system",
          actions: form.actions,
          status: "active",
        });
        qc.invalidateQueries({ queryKey: ["workflows"] });
        toast.success(prefill ? `Flow created from "${prefill.name}" template` : "Flow created");
        onClose();
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="rounded-[4px] sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{editing ? `Edit ${editing.name}` : prefill ? `New flow from "${prefill.name}"` : "New Flow"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>Workflow Name</Label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. New Deal Welcome Email"
            className="rounded-[4px]"
            autoFocus
          />
        </div>
        <div className="space-y-1.5">
          <Label>Description</Label>
          <Input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What does this automation do?"
            className="rounded-[4px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Trigger (When)</Label>
          <Select value={form.trigger} onValueChange={(v) => setForm({ ...form, trigger: v })}>
            <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              {Object.entries(TRIGGERS).map(([key, t]) => (
                <SelectItem key={key} value={key} className="rounded-[4px]">
                  {t.label} ({t.module})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label>Actions (Then)</Label>
            <Button size="sm" variant="ghost" className="h-6 rounded-[4px] px-2 text-xs" onClick={addAction}>
              <Plus className="mr-1 h-3 w-3" />
              Add action
            </Button>
          </div>
          <div className="space-y-2">
            {form.actions.map((action, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-muted text-[10px] font-bold">
                  {i + 1}
                </span>
                <Select value={action.type} onValueChange={(v) => updateAction(i, v)}>
                  <SelectTrigger className="flex-1 rounded-[4px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    {Object.entries(ACTION_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key} className="rounded-[4px]">{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.actions.length > 1 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 shrink-0 rounded-[4px] p-0 text-muted-foreground hover:text-destructive"
                    onClick={() => removeAction(i)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={onClose}>Cancel</Button>
          <Button size="sm" className="rounded-[4px] bg-[#008575] hover:bg-[#008575]/90" onClick={submit} disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Create Flow"}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}
