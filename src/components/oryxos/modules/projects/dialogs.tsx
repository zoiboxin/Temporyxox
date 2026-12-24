"use client";

// ============================================================
// Projects module — FULL PAGE FORMS (replace modal dialogs)
//
// CRUD for projects, tasks, milestones and time logging now
// opens as a full-page form (FullPageForm shell) instead of a
// modal card. The shell renders inside the module content area
// only — it never covers the left sidebar, top navbar, left
// dock or right icon bar — and stays centered.
//
// - ProjectFormPage   create (template gallery 2-step) / edit
// - TaskFormPage      create task (workflow-aware status)
// - TaskDetailPage    edit task + subtasks + time + comments
// - MilestoneFormPage create milestone
// - LogTimePage       log time against a task
// ============================================================
import * as React from "react";
const { useState, useEffect, useMemo } = React;
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiFetch } from "@/lib/api-client";
import { useAppStore } from "@/stores/app-store";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FolderPlus,
  LayoutTemplate,
  MessageCircle,
  Plus,
  Save,
  Search,
  Send,
  Sparkles,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import {
  DEFAULT_STAGES,
  NEUTRAL,
  PROJECTS_PURPLE,
  PROJECT_COLORS,
  PROJECT_STATUS_META,
  PRIORITY_META,
  SUCCESS,
  TYPE_META,
  actualOf,
  avatarColor,
  estimateOf,
  fmtDate,
  getStages,
  initials,
  isOverdue,
  newId,
  relTime,
  sumEntries,
  toYMD,
  type Stage,
} from "./constants";
import { FullPageForm } from "./full-page-form";
import {
  PROJECT_TEMPLATES,
  TEMPLATE_INDUSTRIES,
  buildSeedPayload,
  type ProjectTemplate,
} from "./templates";

// ============================================================
// TASK FORM PAGE (create) — full page form
// ============================================================
export function TaskFormPage({
  open, onOpenChange, backLabel, defaultStatus, projectId, projects, assignMe, currentUser, allTasks, team,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** Header back affordance, e.g. "Back to Board" */
  backLabel?: string;
  defaultStatus: string;
  projectId: string;
  projects: any[];
  assignMe?: boolean;
  currentUser: any;
  allTasks: any[];
  team?: any[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<any>({
    projectId: "", title: "", description: "", status: "todo",
    priority: "medium", type: "task", assigneeId: "", dueDate: "",
    estimatedHours: "", dependsOn: "",
  });

  useEffect(() => {
    if (open) {
      setForm({
        projectId: projectId || "",
        title: "",
        description: "",
        status: defaultStatus,
        priority: "medium",
        type: "task",
        assigneeId: assignMe ? currentUser?.id || "" : "",
        dueDate: "",
        estimatedHours: "",
        dependsOn: "",
      });
    }
  }, [open, defaultStatus, projectId, assignMe, currentUser]);

  // Status options follow the workflow of the selected project
  const statusOptions = useMemo(() => {
    const proj = projects.find((p) => p.id === form.projectId);
    return proj ? getStages(proj) : DEFAULT_STAGES;
  }, [form.projectId, projects]);

  // Keep the selected status valid for the project's workflow — if the
  // incoming default (e.g. "todo" from the header button) isn't a stage
  // of this project's custom workflow, fall back to its FIRST stage.
  useEffect(() => {
    if (statusOptions.length && !statusOptions.some((s) => s.id === form.status)) {
      setForm((f: any) => ({ ...f, status: statusOptions[0].id }));
    }
  }, [statusOptions]);

  const projectTasks = useMemo(
    () => allTasks.filter((t) => t.projectId === form.projectId),
    [allTasks, form.projectId]
  );

  // Team directory (id → name) for the assignee picker; falls back to
  // previously-seen assignee ids when the directory is unavailable.
  const assigneeOptions = useMemo(() => {
    if (team && team.length > 0) return team;
    const set = new Set<string>();
    for (const t of allTasks) {
      if (t.assigneeId) set.add(String(t.assigneeId));
    }
    return Array.from(set).slice(0, 20).map((id) => ({ id, name: id, role: "" }));
  }, [team, allTasks]);

  const mut = useMutation({
    mutationFn: (body: any) => api.post("/api/ms/tasks", body),
    onSuccess: () => {
      toast.success("Task created");
      qc.invalidateQueries({ queryKey: ["projects-tasks-all"] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  const fieldLabel = "text-xs font-medium text-muted-foreground";

  return (
    <FullPageForm
      open={open}
      onClose={() => onOpenChange(false)}
      backLabel={backLabel}
      onBack={() => onOpenChange(false)}
      icon={Plus}
      title="New Task"
      subtitle="Add a task to a project board — status options follow the project's workflow."
      footer={
        <>
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-[4px] text-white"
            style={{ backgroundColor: PROJECTS_PURPLE }}
            disabled={!form.projectId || !form.title || mut.isPending}
            onClick={() =>
              mut.mutate({
                projectId: form.projectId,
                title: form.title,
                description: form.description || null,
                status: form.status,
                priority: form.priority,
                type: form.type,
                assigneeId: form.assigneeId || null,
                dueDate: form.dueDate || null,
                estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null,
                estimate: form.estimatedHours ? Number(form.estimatedHours) : null,
                dependsOn: form.dependsOn || null,
                subtasks: [],
                timeEntries: [],
              })
            }
          >
            {mut.isPending ? "Creating…" : "Create task"}
          </Button>
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left — main content */}
        <div className="space-y-3 lg:col-span-2">
          <div className="space-y-1">
            <Label className={fieldLabel}>Project *</Label>
            <Select
              value={form.projectId}
              onValueChange={(v) => {
                const proj = projects.find((p) => p.id === v);
                const stages = proj ? getStages(proj) : DEFAULT_STAGES;
                setForm((f: any) => ({
                  ...f,
                  projectId: v,
                  status: stages.some((s) => s.id === f.status) ? f.status : stages[0]?.id || "todo",
                }));
              }}
            >
              <SelectTrigger className="rounded-[4px]">
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    <span className="mr-2 inline-block h-2 w-2 rounded-[1px]" style={{ backgroundColor: p.color }} />
                    {p.name} ({p.key})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className={fieldLabel}>Title *</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Short, actionable summary — e.g. Draft Q3 launch checklist"
              className="rounded-[4px]"
              autoFocus
            />
          </div>
          <div className="space-y-1">
            <Label className={fieldLabel}>Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={8}
              placeholder="Context, acceptance criteria, links… — the team reads this on the task page."
              className="rounded-[4px]"
            />
          </div>
          {/* Workflow hint for the selected project */}
          {form.projectId && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-[4px] border border-border bg-muted/20 p-2">
              <span className="text-[10px] font-medium text-muted-foreground">Workflow:</span>
              {statusOptions.map((s, i) => (
                <span key={s.id} className="inline-flex items-center gap-1.5">
                  {i > 0 && <span className="text-[9px] text-muted-foreground/60">→</span>}
                  <span
                    className="rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                    style={{ backgroundColor: `${s.color}14`, color: s.color }}
                  >
                    {s.label}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right — properties rail */}
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className={fieldLabel}>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {statusOptions.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                      {s.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className={fieldLabel}>Priority</Label>
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {Object.entries(PRIORITY_META).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className={fieldLabel}>Type</Label>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {Object.entries(TYPE_META).map(([k]) => (
                  <SelectItem key={k} value={k} className="capitalize">{k}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className={fieldLabel}>Due date</Label>
              <Input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className={fieldLabel}>Est. hours</Label>
              <Input
                type="number"
                min="0"
                step="0.5"
                value={form.estimatedHours}
                onChange={(e) => setForm({ ...form, estimatedHours: e.target.value })}
                placeholder="e.g. 8"
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className={fieldLabel}>Assignee</Label>
            <Select
              value={form.assigneeId || "unassigned"}
              onValueChange={(v) => setForm({ ...form, assigneeId: v === "unassigned" ? "" : v })}
            >
              <SelectTrigger className="rounded-[4px]">
                <SelectValue placeholder="Unassigned" />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {currentUser?.id && !assigneeOptions.some((m: any) => m.id === currentUser.id) && (
                  <SelectItem value={currentUser.id}>
                    Me ({currentUser.name || currentUser.email})
                  </SelectItem>
                )}
                {assigneeOptions
                  .map((m: any) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                      {m.role ? ` — ${m.role}` : ""}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className={fieldLabel}>Depends on</Label>
            <Select
              value={form.dependsOn}
              onValueChange={(v) => setForm({ ...form, dependsOn: v === "none" ? "" : v })}
            >
              <SelectTrigger className="rounded-[4px]"><SelectValue placeholder="None" /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="none">None</SelectItem>
                {projectTasks.map((t) => (
                  <SelectItem key={t.id} value={t.id} className="text-xs">
                    {t.title.length > 34 ? `${t.title.slice(0, 34)}…` : t.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </FullPageForm>
  );
}

// ============================================================
// TASK DETAIL PAGE (edit, subtasks, time log, dependency)
// ============================================================
export function TaskDetailPage({
  taskId, tasks, projects, onClose, backLabel, currentUser, team,
}: {
  taskId: string | null;
  tasks: any[];
  projects: any[];
  onClose: () => void;
  /** Header back affordance, e.g. "Back to Board" */
  backLabel?: string;
  currentUser: any;
  team?: any[];
}) {
  const qc = useQueryClient();
  const task = tasks.find((t) => t.id === taskId) || null;
  const [form, setForm] = useState<any>(null);
  const [subInput, setSubInput] = useState("");
  const [logOpen, setLogOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Local subtask drafts — inline title/date/time edits stay local and are
  // committed (PATCH) on blur/Enter so typing never fires a request per key.
  const [subsLocal, setSubsLocal] = useState<any[]>([]);

  useEffect(() => {
    if (task) {
      setSubsLocal(Array.isArray(task.subtasks) ? task.subtasks : []);
      setForm({
        title: task.title || "",
        description: task.description || "",
        status: task.status || "todo",
        priority: task.priority || "medium",
        type: task.type || "task",
        assigneeId: task.assigneeId || "",
        dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : "",
        estimatedHours: estimateOf(task) ?? "",
        dependsOn: task.dependsOn || "",
      });
    }
  }, [taskId]);

  const project = projects.find((p) => p.id === task?.projectId);
  const stages = project ? getStages(project) : DEFAULT_STAGES;
  const projectTasks = useMemo(
    () => tasks.filter((t) => t.projectId === task?.projectId && t.id !== task?.id),
    [tasks, task?.projectId, task?.id]
  );

  // Team directory for the assignee picker (id → name), with graceful fallback
  const assigneeOptions = useMemo(() => {
    if (team && team.length > 0) return team;
    const set = new Set<string>();
    for (const t of tasks) {
      if (t.assigneeId) set.add(String(t.assigneeId));
    }
    return Array.from(set).slice(0, 20).map((id) => ({ id, name: id, role: "" }));
  }, [team, tasks]);

  // ---- Comments (task discussion) ----
  const commentsQ = useQuery({
    queryKey: ["projects-task-comments", taskId],
    queryFn: () =>
      api.get<{ items: any[] }>(
        `/api/ms/comments?targetType=task&targetId=${encodeURIComponent(taskId || "")}`
      ),
    enabled: !!taskId,
  });
  const comments: any[] = commentsQ.data?.items || [];
  const [commentDraft, setCommentDraft] = useState("");
  const postCommentMut = useMutation({
    mutationFn: (body: string) =>
      api.post("/api/ms/comments", {
        targetType: "task",
        targetId: taskId,
        body,
        authorId: currentUser?.id || null,
        authorName: currentUser?.name || currentUser?.email || "You",
      }),
    onSuccess: () => {
      setCommentDraft("");
      qc.invalidateQueries({ queryKey: ["projects-task-comments", taskId] });
    },
    onError: (e: any) => toast.error(e?.message || "Failed to post comment"),
  });
  const deleteCommentMut = useMutation({
    mutationFn: (id: string) =>
      apiFetch("/api/ms/comments", { method: "DELETE", body: JSON.stringify({ id }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects-task-comments", taskId] }),
    onError: (e: any) => toast.error(e?.message || "Failed to delete comment"),
  });

  const mut = useMutation({
    mutationFn: (body: any) => api.patch("/api/ms/tasks", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects-tasks-all"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to save"),
  });

  const deleteTaskMut = useMutation({
    mutationFn: (id: string) =>
      apiFetch("/api/ms/tasks", { method: "DELETE", body: JSON.stringify({ id }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects-tasks-all"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
      toast.success("Task deleted");
      onClose();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to delete task"),
  });

  if (!task || !form) {
    return (
      <FullPageForm
        open={!!taskId}
        onClose={onClose}
        icon={X}
        title="Task"
        subtitle="Task not found — it may have been removed."
        footer={
          <Button variant="outline" className="rounded-[4px]" onClick={onClose}>Close</Button>
        }
      >
        <p className="py-6 text-center text-sm text-muted-foreground">
          Task not found — it may have been removed.
        </p>
      </FullPageForm>
    );
  }

  const entries: any[] = (task.timeEntries || [])
    .slice()
    .sort((a: any, b: any) => (b.date || "").localeCompare(a.date || ""));
  const logged = sumEntries(task);
  const actual = actualOf(task);
  const est = estimateOf(task);
  const tmeta = TYPE_META[task.type] || TYPE_META.task;
  const TIcon = tmeta.icon;
  const pmeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const stageMeta = stages.find((s) => s.id === task.status) || { label: task.status, color: NEUTRAL };
  const overdue = task.status !== "done" && isOverdue(task.dueDate);

  // Subtasks — local drafts + explicit commit helpers
  const subs: any[] = subsLocal;
  const subsDone = subs.filter((s) => s.done).length;
  const patchSubLocal = (idx: number, patch: any) => {
    setSubsLocal((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };
  const commitSubs = (next?: any[]) => {
    mut.mutate({ id: task.id, subtasks: next ?? subsLocal });
  };
  const toggleSub = (idx: number) => {
    const next = subs.map((s, i) => (i === idx ? { ...s, done: !s.done } : s));
    setSubsLocal(next);
    commitSubs(next);
  };
  const addSub = () => {
    const title = subInput.trim();
    if (!title) return;
    const next = [...subs, { id: newId(), title, done: false, dueDate: "", time: "" }];
    setSubsLocal(next);
    commitSubs(next);
    setSubInput("");
  };
  const removeSub = (idx: number) => {
    const next = subs.filter((_, i) => i !== idx);
    setSubsLocal(next);
    commitSubs(next);
  };
  const logTime = (hours: number, date: string, note: string) => {
    const entry = {
      userId: currentUser?.id || "me",
      userName: currentUser?.name || "",
      hours,
      date,
      note: note || undefined,
    };
    mut.mutate({
      id: task.id,
      timeEntries: [...(task.timeEntries || []), entry],
      spent: (Number(task.spent) || 0) + hours,
      actualHours: (actual || 0) + hours,
    });
    setLogOpen(false);
    toast.success(`Logged ${hours}h`);
  };

  const save = () => {
    mut.mutate({
      id: task.id,
      title: form.title,
      description: form.description,
      status: form.status,
      priority: form.priority,
      type: form.type,
      assigneeId: form.assigneeId || null,
      dueDate: form.dueDate || null,
      estimatedHours: form.estimatedHours !== "" ? Number(form.estimatedHours) : null,
      estimate: form.estimatedHours !== "" ? Number(form.estimatedHours) : null,
      dependsOn: form.dependsOn || null,
    });
    toast.success("Task updated");
  };

  const fieldLabel = "text-xs font-medium text-muted-foreground";

  return (
    <>
      <FullPageForm
        open={!!taskId}
        onClose={onClose}
        backLabel={backLabel}
        onBack={onClose}
        icon={TIcon}
        iconColor={tmeta.color}
        title={
          <span className="flex items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">{task.projectKey}</span>
            <span className="truncate">{task.title}</span>
          </span>
        }
        subtitle={`${project?.name || "Project"} · created ${relTime(task.createdAt)}`}
        width="max-w-5xl"
        footer={
          <>
            <Button
              variant="ghost"
              className={`mr-auto rounded-[4px] ${confirmDelete ? "bg-destructive/10 text-destructive" : "text-muted-foreground"}`}
              disabled={deleteTaskMut.isPending}
              onClick={() => {
                if (confirmDelete) deleteTaskMut.mutate(task.id);
                else {
                  setConfirmDelete(true);
                  // Generous window so users have time to confirm
                  setTimeout(() => setConfirmDelete(false), 5000);
                }
              }}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              {confirmDelete ? "Confirm delete?" : "Delete"}
            </Button>
            <Button variant="outline" className="rounded-[4px]" onClick={onClose}>Close</Button>
            <Button
              className="rounded-[4px] text-white"
              style={{ backgroundColor: PROJECTS_PURPLE }}
              disabled={mut.isPending}
              onClick={save}
            >
              <Save className="mr-1.5 h-3.5 w-3.5" />
              {mut.isPending ? "Saving…" : "Save changes"}
            </Button>
          </>
        }
      >
        {/* Stats strip — at-a-glance task facts */}
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-[4px] border border-border bg-muted/20 px-2.5 py-1.5">
            <div className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">Status</div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: stageMeta.color }} />
              {stageMeta.label}
            </div>
          </div>
          <div className="rounded-[4px] border border-border bg-muted/20 px-2.5 py-1.5">
            <div className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">Priority</div>
            <div className="mt-0.5 text-xs font-semibold" style={{ color: pmeta.color }}>{pmeta.label}</div>
          </div>
          <div className="rounded-[4px] border border-border bg-muted/20 px-2.5 py-1.5">
            <div className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">Due date</div>
            <div
              className={`mt-0.5 text-xs font-semibold ${overdue ? "" : "text-foreground"}`}
              style={{ color: overdue ? "#A4262C" : undefined }}
            >
              {task.dueDate ? fmtDate(task.dueDate) : "—"}
              {overdue && " · overdue"}
            </div>
          </div>
          <div className="rounded-[4px] border border-border bg-muted/20 px-2.5 py-1.5">
            <div className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">Subtasks</div>
            <div className="mt-0.5 text-xs font-semibold">{subsDone}/{subs.length}</div>
          </div>
          <div className="rounded-[4px] border border-border bg-muted/20 px-2.5 py-1.5">
            <div className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">Logged</div>
            <div className="mt-0.5 text-xs font-semibold" style={{ color: "#0078D4" }}>{Math.round(logged * 10) / 10}h</div>
          </div>
          <div className="rounded-[4px] border border-border bg-muted/20 px-2.5 py-1.5">
            <div className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">Estimate</div>
            <div className="mt-0.5 text-xs font-semibold">{est != null ? `${est}h` : "—"}</div>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Left: description, subtasks table, time, comments */}
          <div className="space-y-5 lg:col-span-2">
            <div className="space-y-1">
              <Label className={fieldLabel}>Title</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className={fieldLabel}>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={4}
                className="rounded-[4px]"
              />
            </div>

            {/* Subtasks — editable table with due date & time */}
            <div className="rounded-[4px] border border-border">
              <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3 py-2">
                <Label className="flex items-center gap-1.5 text-xs font-semibold">
                  Subtasks
                  {subs.length > 0 && (
                    <span className="rounded-[2px] bg-background px-1 py-0 text-[9px] font-semibold text-muted-foreground ring-1 ring-border">
                      {subsDone}/{subs.length}
                    </span>
                  )}
                </Label>
                {subs.length > 0 && (
                  <Progress
                    value={(subsDone / subs.length) * 100}
                    className="h-1 w-20 rounded-[4px]"
                    style={{ "--progress-color": "#107C10" } as React.CSSProperties}
                  />
                )}
              </div>
              {subs.length === 0 ? (
                <p className="px-3 py-3 text-[11px] text-muted-foreground">
                  No subtasks yet — break the work down below.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-xs">
                    <thead>
                      <tr className="border-b border-border text-left text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
                        <th className="w-10 px-2 py-1.5">Done</th>
                        <th className="px-2 py-1.5">Subtask</th>
                        <th className="w-36 px-2 py-1.5">Due date</th>
                        <th className="w-24 px-2 py-1.5">Time</th>
                        <th className="w-8 px-2 py-1.5"><span className="sr-only">Remove</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {subs.map((s, idx) => (
                        <tr key={s.id || idx} className="group border-b border-border/60 last:border-0 hover:bg-muted/20">
                          <td className="px-2 py-1">
                            <Checkbox
                              checked={!!s.done}
                              onCheckedChange={() => toggleSub(idx)}
                              className="rounded-[3px]"
                              aria-label={`Mark subtask ${idx + 1} done`}
                            />
                          </td>
                          <td className="px-2 py-1">
                            <input
                              value={s.title || ""}
                              onChange={(e) => patchSubLocal(idx, { title: e.target.value })}
                              onBlur={() => commitSubs()}
                              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                              className={`w-full rounded-[3px] border border-transparent bg-transparent px-1 py-0.5 text-xs outline-none transition-colors focus:border-border focus:bg-background ${s.done ? "text-muted-foreground line-through" : ""}`}
                              aria-label="Subtask title"
                            />
                          </td>
                          <td className="px-2 py-1">
                            <input
                              type="date"
                              value={s.dueDate ? String(s.dueDate).slice(0, 10) : ""}
                              onChange={(e) => {
                                patchSubLocal(idx, { dueDate: e.target.value || null });
                                // Date pickers fire once per selection — persist immediately
                                commitSubs(subs.map((x, i) => (i === idx ? { ...x, dueDate: e.target.value || null } : x)));
                              }}
                              className="h-6 w-full rounded-[3px] border border-border/60 bg-background px-1 text-[10px] outline-none focus:border-foreground/30"
                              aria-label="Subtask due date"
                            />
                          </td>
                          <td className="px-2 py-1">
                            <input
                              type="time"
                              value={s.time || ""}
                              onChange={(e) => {
                                patchSubLocal(idx, { time: e.target.value || null });
                                commitSubs(subs.map((x, i) => (i === idx ? { ...x, time: e.target.value || null } : x)));
                              }}
                              className="h-6 w-full rounded-[3px] border border-border/60 bg-background px-1 text-[10px] outline-none focus:border-foreground/30"
                              aria-label="Subtask time"
                            />
                          </td>
                          <td className="px-2 py-1 text-right">
                            <button
                              onClick={() => removeSub(idx)}
                              className="opacity-0 transition-opacity group-hover:opacity-100"
                              title="Remove subtask"
                              aria-label="Remove subtask"
                            >
                              <X className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="border-t border-border/60 px-2.5 py-2">
                <div className="flex items-center gap-1.5">
                  <Input
                    value={subInput}
                    onChange={(e) => setSubInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addSub()}
                    placeholder="Add a subtask and press Enter…"
                    className="h-7 flex-1 rounded-[4px] text-xs"
                  />
                  <Button variant="outline" size="sm" className="h-7 rounded-[4px]" onClick={addSub}>
                    <Plus className="mr-1 h-3 w-3" />
                    Add
                  </Button>
                </div>
              </div>
            </div>

            {/* Time entries — compact log table */}
            <div className="rounded-[4px] border border-border">
              <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3 py-2">
                <Label className="flex items-center gap-1.5 text-xs font-semibold">
                  <Timer className="h-3 w-3" />
                  Time logged
                  {logged > 0 && (
                    <span className="text-[10px] font-normal text-muted-foreground">
                      {Math.round(logged * 10) / 10}h{est ? ` / ${est}h` : ""}
                    </span>
                  )}
                </Label>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-6 rounded-[4px] text-[10px]"
                  onClick={() => setLogOpen(true)}
                >
                  <Timer className="mr-1 h-3 w-3" />
                  Log time
                </Button>
              </div>
              {entries.length === 0 ? (
                <p className="px-3 py-3 text-[11px] text-muted-foreground">No time entries yet.</p>
              ) : (
                <div className="max-h-40 overflow-y-auto scrollbar-thin">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border text-left text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
                        <th className="px-3 py-1.5">Person</th>
                        <th className="px-2 py-1.5">Note</th>
                        <th className="w-20 px-2 py-1.5">Date</th>
                        <th className="w-14 px-3 py-1.5 text-right">Hours</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((e: any, i: number) => (
                        <tr key={i} className="border-b border-border/60 last:border-0">
                          <td className="px-3 py-1 font-medium">{e.userName || e.userId || "User"}</td>
                          <td className="px-2 py-1 text-muted-foreground">{e.note || "—"}</td>
                          <td className="px-2 py-1 text-muted-foreground">{fmtDate(e.date)}</td>
                          <td className="px-3 py-1 text-right font-semibold" style={{ color: "#0078D4" }}>{e.hours}h</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Comments — professional activity thread */}
            <div className="rounded-[4px] border border-border">
              <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3 py-2">
                <Label className="flex items-center gap-1.5 text-xs font-semibold">
                  <MessageCircle className="h-3 w-3" />
                  Comments
                  {comments.length > 0 && (
                    <span className="rounded-[2px] bg-background px-1 py-0 text-[9px] font-semibold text-muted-foreground ring-1 ring-border">
                      {comments.length}
                    </span>
                  )}
                </Label>
                <span className="text-[9px] text-muted-foreground">Enter to post · Shift+Enter for a new line</span>
              </div>
              {comments.length === 0 ? (
                <p className="px-3 py-3 text-[11px] text-muted-foreground">
                  No comments yet — start the conversation.
                </p>
              ) : (
                <div className="max-h-72 space-y-3 overflow-y-auto p-3 scrollbar-thin">
                  {comments.map((c) => (
                    <div key={c.id} className="flex items-start gap-2.5">
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
                        style={{ backgroundColor: avatarColor(c.authorName) }}
                        title={c.authorName || "Unknown"}
                      >
                        {initials(c.authorName)}
                      </span>
                      <div className="group min-w-0 flex-1 rounded-[4px] border border-border bg-muted/20 px-2.5 py-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11px] font-semibold">{c.authorName || "Unknown"}</span>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="text-[9px] text-muted-foreground">{relTime(c.createdAt)}</span>
                            <button
                              onClick={() => deleteCommentMut.mutate(c.id)}
                              className="opacity-0 transition-opacity group-hover:opacity-100"
                              title="Delete comment"
                              aria-label="Delete comment"
                            >
                              <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-foreground/90">{c.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-end gap-2 border-t border-border/60 p-2.5">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
                  style={{ backgroundColor: avatarColor(currentUser?.name || currentUser?.email || "You") }}
                  title={currentUser?.name || currentUser?.email || "You"}
                >
                  {initials(currentUser?.name || currentUser?.email || "You")}
                </span>
                <Textarea
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      const text = commentDraft.trim();
                      if (text) postCommentMut.mutate(text);
                    }
                  }}
                  placeholder="Write a comment…"
                  rows={2}
                  className="min-h-[36px] flex-1 resize-none rounded-[4px] text-xs"
                />
                <Button
                  className="h-9 shrink-0 rounded-[4px] text-white"
                  style={{ backgroundColor: PROJECTS_PURPLE }}
                  disabled={!commentDraft.trim() || postCommentMut.isPending}
                  onClick={() => postCommentMut.mutate(commentDraft.trim())}
                >
                  <Send className="mr-1 h-3.5 w-3.5" />
                  Post
                </Button>
              </div>
            </div>
          </div>

          {/* Right: properties */}
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className={fieldLabel}>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {stages.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                        {s.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className={fieldLabel}>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    {Object.entries(PRIORITY_META).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className={fieldLabel}>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    {Object.entries(TYPE_META).map(([k]) => (
                      <SelectItem key={k} value={k} className="capitalize">{k}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className={fieldLabel}>Due date</Label>
                <Input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  className="rounded-[4px]"
                />
              </div>
              <div className="space-y-1">
                <Label className={fieldLabel}>Estimated hours</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.estimatedHours}
                  onChange={(e) => setForm({ ...form, estimatedHours: e.target.value })}
                  className="rounded-[4px]"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className={fieldLabel}>Depends on</Label>
              <Select
                value={form.dependsOn || "none"}
                onValueChange={(v) => setForm({ ...form, dependsOn: v === "none" ? "" : v })}
              >
                <SelectTrigger className="rounded-[4px]"><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="none">None</SelectItem>
                  {projectTasks.map((t) => (
                    <SelectItem key={t.id} value={t.id} className="text-xs">
                      {t.title.length > 30 ? `${t.title.slice(0, 30)}…` : t.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className={fieldLabel}>Assignee</Label>
              <Select
                value={form.assigneeId || "unassigned"}
                onValueChange={(v) => setForm({ ...form, assigneeId: v === "unassigned" ? "" : v })}
              >
                <SelectTrigger className="rounded-[4px]"><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {currentUser?.id && !assigneeOptions.some((m: any) => m.id === currentUser.id) && (
                    <SelectItem value={currentUser.id}>Me ({currentUser.name || currentUser.email})</SelectItem>
                  )}
                  {task.assigneeId && !assigneeOptions.some((m: any) => m.id === task.assigneeId) && (
                    <SelectItem value={String(task.assigneeId)}>{task.assigneeName || String(task.assigneeId)}</SelectItem>
                  )}
                  {assigneeOptions.map((m: any) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}{m.role ? ` — ${m.role}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-[4px] border border-border bg-muted/20 p-2 text-[10px]">
              <div>
                <div className="text-muted-foreground">Actual hours</div>
                <div className="text-sm font-bold">{Math.round(actual * 10) / 10}h</div>
              </div>
              <div>
                <div className="text-muted-foreground">Logged entries</div>
                <div className="text-sm font-bold">{entries.length}</div>
              </div>
            </div>
            {/* Meta card */}
            <div className="rounded-[4px] border border-border p-2.5 text-[10px]">
              <div className="flex items-center justify-between py-0.5">
                <span className="text-muted-foreground">Project</span>
                <span className="flex items-center gap-1 font-semibold">
                  <span className="h-2 w-2 rounded-[1px]" style={{ backgroundColor: project?.color || NEUTRAL }} />
                  {project?.name || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-0.5">
                <span className="text-muted-foreground">Created</span>
                <span className="font-medium">{relTime(task.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between py-0.5">
                <span className="text-muted-foreground">Updated</span>
                <span className="font-medium">{relTime(task.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </FullPageForm>

      <LogTimePage open={logOpen} onOpenChange={setLogOpen} onSubmit={logTime} />
    </>
  );
}

// ============================================================
// LOG TIME PAGE
// ============================================================
export function LogTimePage({
  open, onOpenChange, onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSubmit: (hours: number, date: string, note: string) => void;
}) {
  const [hours, setHours] = useState("1");
  const [date, setDate] = useState(toYMD(new Date()));
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setHours("1");
      setDate(toYMD(new Date()));
      setNote("");
    }
  }, [open]);

  const parsed = Number(hours);

  return (
    <FullPageForm
      open={open}
      onClose={() => onOpenChange(false)}
      icon={Timer}
      title="Log Time"
      subtitle="Record hours worked on this task."
      width="max-w-md"
      footer={
        <>
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-[4px] text-white"
            style={{ backgroundColor: PROJECTS_PURPLE }}
            disabled={!parsed || parsed <= 0}
            onClick={() => onSubmit(Math.round(parsed * 100) / 100, date, note)}
          >
            <Timer className="mr-1.5 h-3.5 w-3.5" />
            Log {parsed > 0 ? `${parsed}h` : "time"}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Hours *</Label>
            <Input
              type="number"
              min="0.25"
              step="0.25"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="rounded-[4px]"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Date</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-[4px]"
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Note</Label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What did you work on?"
            className="rounded-[4px]"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground">Quick add:</span>
          {[0.5, 1, 2, 4, 8].map((h) => (
            <button
              key={h}
              onClick={() => setHours(String(h))}
              className="rounded-[3px] border border-border px-1.5 py-0.5 text-[10px] hover:bg-muted"
            >
              {h}h
            </button>
          ))}
        </div>
      </div>
    </FullPageForm>
  );
}

// ============================================================
// PROJECT FORM PAGE — create (with TEMPLATE GALLERY) / edit
// ============================================================
export function ProjectFormPage({
  open, onOpenChange, project, onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** When provided, the form edits this project instead of creating one */
  project?: any;
  /** Called after creating a project (with the new id) — used to jump to the board */
  onCreated?: (id: string) => void;
}) {
  const qc = useQueryClient();
  const user = useAppStore((s) => s.user);
  const isEdit = !!project;

  // Step 1 = template gallery (create mode only), step 2 = details
  const [step, setStep] = useState<1 | 2>(1);
  const [template, setTemplate] = useState<ProjectTemplate | null>(null);
  const [industry, setIndustry] = useState<string>("All");
  const [query, setQuery] = useState("");

  const [form, setForm] = useState<any>({
    name: "", key: "", description: "", details: "", status: "planning",
    priority: "medium", startDate: "", dueDate: "", budget: "", color: PROJECT_COLORS[0],
  });

  useEffect(() => {
    if (open) {
      setStep(isEdit ? 2 : 1);
      setTemplate(null);
      setIndustry("All");
      setQuery("");
      setForm(
        isEdit
          ? {
              name: project.name || "",
              key: project.key || "",
              description: project.description || "",
              status: project.status || "planning",
              priority: project.priority || "medium",
              startDate: project.startDate ? String(project.startDate).slice(0, 10) : "",
              dueDate: project.dueDate ? String(project.dueDate).slice(0, 10) : "",
              budget: project.budget != null ? String(project.budget) : "",
              color: project.color || PROJECT_COLORS[0],
            }
          : {
              name: "", key: "", description: "", details: "", status: "planning",
              priority: "medium", startDate: "", dueDate: "", budget: "", color: PROJECT_COLORS[0],
            }
      );
    }
  }, [open, project]);

  /** Apply a template to the details form (step 2 prefill) */
  const applyTemplate = (t: ProjectTemplate | null) => {
    setTemplate(t);
    setForm((f: any) => ({
      ...f,
      name: t ? t.name : "",
      description: t ? t.description : "",
      budget: t?.suggestedBudget != null ? String(t.suggestedBudget) : "",
      color: t ? t.color : PROJECT_COLORS[0],
    }));
    setStep(2);
  };

  const mut = useMutation({
    mutationFn: async (body: any) => {
      if (isEdit) return api.patch(`/api/ms/projects/${project.id}`, body);
      const res: any = await api.post("/api/ms/projects", {
        ...body,
        metadata: { workflowStages: template ? template.workflow : DEFAULT_STAGES },
      });
      // Seed milestones + tasks when created from a template
      const newId = res?.item?.id;
      if (template && newId) {
        await api.post(`/api/ms/projects/${newId}/seed`, buildSeedPayload(template, body.startDate));
      }
      // Project details written at creation become the project's Wiki
      // overview page ("Project Overview" category) — visible in Wiki.
      if (newId && (body.details || "").trim()) {
        try {
          await api.post("/api/ms/wiki", {
            title: `${body.name || "Project"} — Overview`,
            content: body.details.trim(),
            category: "Project Overview",
            projectId: newId,
            authorId: user?.id || null,
            authorName: user?.name || user?.email || "You",
          });
        } catch {
          // Wiki seeding is best-effort — never block project creation
        }
      }
      return res;
    },
    onSuccess: (res: any) => {
      const seeded = template && !isEdit
        ? ` — ${template.tasks.length} tasks & ${template.milestones.length} milestones added`
        : "";
      const wiki = !isEdit && (form.details || "").trim()
        ? " — wiki overview page created"
        : "";
      toast.success(`${isEdit ? "Project updated" : "Project created"}${seeded}${wiki}`);
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
      qc.invalidateQueries({ queryKey: ["projects-tasks-all"] });
      qc.invalidateQueries({ queryKey: ["projects-milestones-all"] });
      qc.invalidateQueries({ queryKey: ["projects-wiki"] });
      if (!isEdit) onCreated?.(res?.item?.id || "");
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  const fieldLabel = "text-xs font-medium text-muted-foreground";

  // Template gallery filtering — search query (name, tagline, description,
  // industry, tags, starter-task titles) + industry chip. Computed BEFORE
  // any early return so hook order stays stable.
  const filteredTemplates = useMemo(() => {
    let l =
      industry === "All"
        ? PROJECT_TEMPLATES
        : PROJECT_TEMPLATES.filter((t) => t.industry === industry);
    const q = query.trim().toLowerCase();
    if (q) {
      l = l.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.tagline.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.industry.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          t.tasks.some((tk) => tk.title.toLowerCase().includes(q))
      );
    }
    return l;
  }, [industry, query]);

  // -------- Step 1: template gallery (create mode) --------
  if (!isEdit && step === 1) {
    const list = filteredTemplates;
    return (
      <FullPageForm
        open={open}
        onClose={() => onOpenChange(false)}
        icon={LayoutTemplate}
        title="New Project — Start from a template"
        subtitle="Pick a ready-to-use industry template (workflow, milestones & starter tasks included) or start blank. Everything is editable after creation."
        variant="page"
        width="max-w-6xl"
        toolbar={
          <div className="flex flex-col gap-2">
            {/* Search + result count */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:max-w-sm">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search templates by name, industry, tag or task…"
                  className="h-8 rounded-[4px] pl-8 text-xs"
                  aria-label="Search templates"
                />
              </div>
              <span className="text-[11px] text-muted-foreground">
                <span className="font-semibold text-foreground">{list.length}</span>
                {" "}of {PROJECT_TEMPLATES.length} templates
                {query && ` matching "${query.trim()}"`}
              </span>
            </div>
            {/* Industry filter chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {["All", ...TEMPLATE_INDUSTRIES].map((ind) => (
                <button
                  key={ind}
                  onClick={() => setIndustry(ind)}
                  className={`rounded-[4px] border px-2 py-1 text-[11px] font-medium transition-colors ${
                    industry === ind
                      ? "border-transparent text-white"
                      : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                  style={industry === ind ? { backgroundColor: PROJECTS_PURPLE } : undefined}
                >
                  {ind}
                </button>
              ))}
            </div>
          </div>
        }
        footer={
          <>
            <span className="mr-auto text-[11px] text-muted-foreground">
              {PROJECT_TEMPLATES.length} templates across {TEMPLATE_INDUSTRIES.length} industries — workflow, milestones & starter tasks preloaded
            </span>
            <Button variant="outline" className="rounded-[4px]" onClick={() => applyTemplate(null)}>
              <FolderPlus className="mr-1.5 h-3.5 w-3.5" />
              Start blank
            </Button>
          </>
        }
      >
        {list.length === 0 ? (
          /* Empty search state */
          <div className="flex flex-col items-center justify-center rounded-[4px] border border-dashed border-border py-16 text-center">
            <Search className="h-6 w-6 text-muted-foreground/50" />
            <p className="mt-2 text-sm font-semibold">No templates match your search</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try a different keyword or industry — or start with a blank project.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-[4px]"
                onClick={() => {
                  setQuery("");
                  setIndustry("All");
                }}
              >
                <X className="mr-1.5 h-3.5 w-3.5" />
                Clear filters
              </Button>
              <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => applyTemplate(null)}>
                <FolderPlus className="mr-1.5 h-3.5 w-3.5" />
                Start blank
              </Button>
            </div>
          </div>
        ) : (
          /* Template cards — full-page grid */
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {list.map((t) => {
              const TIcon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => applyTemplate(t)}
                  className="group flex flex-col rounded-[4px] border border-border bg-background p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-[4px]"
                      style={{ backgroundColor: `${t.color}15` }}
                    >
                      <TIcon className="h-5 w-5" style={{ color: t.color }} />
                    </div>
                    <span className="rounded-[3px] bg-muted px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground">
                      {t.industry}
                    </span>
                  </div>
                  <div className="mt-2.5 text-sm font-semibold leading-tight">{t.name}</div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">{t.tagline}</p>
                  {/* Workflow preview pills */}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {t.workflow.slice(0, 4).map((s) => (
                      <span
                        key={s.id}
                        className="rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                        style={{ backgroundColor: `${s.color}14`, color: s.color }}
                        title={s.label}
                      >
                        {s.label}
                      </span>
                    ))}
                    {t.workflow.length > 4 && (
                      <span className="text-[9px] text-muted-foreground">+{t.workflow.length - 4} more</span>
                    )}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-1 border-t border-border/60 pt-2 text-[9px] text-muted-foreground">
                    <span className="inline-flex items-center gap-0.5">
                      <Sparkles className="h-2.5 w-2.5" />
                      {t.workflow.length} stages
                    </span>
                    <span>· {t.tasks.length} tasks</span>
                    <span>· {t.milestones.length} milestones</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </FullPageForm>
    );
  }

  // -------- Step 2 (create from template/blank) or edit --------
  return (
    <FullPageForm
      open={open}
      onClose={() => onOpenChange(false)}
      icon={isEdit ? Save : FolderPlus}
      title={isEdit ? "Edit Project" : template ? `New Project — ${template.name}` : "New Project"}
      subtitle={
        isEdit
          ? `Update settings for ${project.name}.`
          : template
            ? `${template.industry} template · workflow, milestones & starter tasks will be added. Everything stays editable.`
            : "Set up a new project workspace."
      }
      footer={
        <>
          {!isEdit && (
            <Button
              variant="ghost"
              className="mr-auto rounded-[4px] text-muted-foreground"
              onClick={() => setStep(1)}
            >
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Templates
            </Button>
          )}
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-[4px] text-white"
            style={{ backgroundColor: PROJECTS_PURPLE }}
            disabled={!form.name || mut.isPending}
            onClick={() =>
              mut.mutate(
                isEdit
                  ? {
                      ...form,
                      budget: form.budget ? Number(form.budget) : null,
                      startDate: form.startDate || null,
                      dueDate: form.dueDate || null,
                    }
                  : {
                      ...form,
                      budget: form.budget ? Number(form.budget) : null,
                      startDate: form.startDate || null,
                      dueDate: form.dueDate || null,
                    }
              )
            }
          >
            {mut.isPending
              ? isEdit ? "Saving…" : "Creating…"
              : isEdit ? "Save changes" : "Create project"}
            {!isEdit && !mut.isPending && <ArrowRight className="ml-1.5 h-3.5 w-3.5" />}
          </Button>
        </>
      }
    >
      {/* Template summary banner */}
      {template && !isEdit && (
        <div
          className="mb-4 flex flex-wrap items-center gap-2 rounded-[4px] border p-2.5"
          style={{ borderColor: `${template.color}40`, backgroundColor: `${template.color}0D` }}
        >
          <template.icon className="h-4 w-4 shrink-0" style={{ color: template.color }} />
          <span className="text-xs font-semibold">{template.name}</span>
          <span className="flex-1" />
          <div className="flex flex-wrap items-center gap-1">
            {template.workflow.map((s: Stage) => (
              <span
                key={s.id}
                className="rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                style={{ backgroundColor: `${s.color}14`, color: s.color }}
                title={s.label}
              >
                {s.label}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-3">
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2 space-y-1">
            <Label className={fieldLabel}>Name *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Project name"
              className="rounded-[4px]"
              autoFocus={!isEdit}
            />
          </div>
          <div className="space-y-1">
            <Label className={fieldLabel}>Key</Label>
            <Input
              value={form.key}
              onChange={(e) =>
                setForm({
                  ...form,
                  key: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5),
                })
              }
              placeholder="AUTO"
              className="rounded-[4px]"
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label className={fieldLabel}>Description</Label>
          <Textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            className="rounded-[4px]"
          />
        </div>
        {!isEdit && (
          <div className="space-y-1">
            <Label className={fieldLabel}>
              <span className="inline-flex items-center gap-1">
                <BookOpen className="h-3 w-3" style={{ color: PROJECTS_PURPLE }} />
                Project details — shown in Wiki
              </span>
            </Label>
            <Textarea
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              rows={7}
              placeholder={`# Overview\nWhat this project is about, the problem it solves…\n\n## Goals\n- Primary objective\n- Secondary objective\n\n## Scope\n- In scope: …\n- Out of scope: …\n\n## Stakeholders\n| Name | Role |\n| --- | --- |\n| … | Owner |\n\n## Milestones & risks\n- Key dates, dependencies, open questions…`}
              className="rounded-[4px] font-mono text-xs"
            />
            <p className="text-[10px] text-muted-foreground">
              Markdown supported — after creating the project this becomes its Wiki overview page
              (category “Project Overview”), editable in the Wiki at any time.
            </p>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className={fieldLabel}>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {Object.entries(PROJECT_STATUS_META).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className={fieldLabel}>Priority</Label>
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {Object.entries(PRIORITY_META).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className={fieldLabel}>Start date</Label>
            <Input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="rounded-[4px]"
            />
          </div>
          <div className="space-y-1">
            <Label className={fieldLabel}>Due date</Label>
            <Input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="rounded-[4px]"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className={fieldLabel}>Budget ($)</Label>
            <Input
              type="number"
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
              placeholder="e.g. 50000"
              className="rounded-[4px]"
            />
          </div>
          <div className="space-y-1">
            <Label className={fieldLabel}>Color</Label>
            <div className="flex items-center gap-1.5 pt-1">
              {PROJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className="h-6 w-6 rounded-[4px] transition-transform hover:scale-110"
                  style={{
                    backgroundColor: c,
                    outline: form.color === c ? `2px solid ${c}` : "none",
                    outlineOffset: "2px",
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* What the template will create */}
        {template && !isEdit && (
          <div className="rounded-[4px] border border-border bg-muted/20 p-3">
            <div className="text-xs font-semibold">
              This template will create:
            </div>
            <ul className="mt-1.5 space-y-1 text-[11px] text-muted-foreground">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3 w-3 shrink-0" style={{ color: SUCCESS }} />
                Custom workflow — {template.workflow.map((s) => s.label).join(" → ")} (board columns follow it)
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3 w-3 shrink-0" style={{ color: SUCCESS }} />
                {template.milestones.length} milestones with due dates spread from your start date
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3 w-3 shrink-0" style={{ color: SUCCESS }} />
                {template.tasks.length} starter tasks — {template.tasks.filter((t) => t.subtasks?.length).length} with subtasks
              </li>
              {(form.details || "").trim() && (
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 shrink-0" style={{ color: SUCCESS }} />
                  Wiki overview page seeded from your project details
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
    </FullPageForm>
  );
}

// ============================================================
// MILESTONE FORM PAGE
// ============================================================
export function MilestoneFormPage({
  open, onOpenChange, projectId, projects, projectIdRequired, onPickProject, onSubmit, loading,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  projectId: string;
  projects?: any[];
  projectIdRequired?: boolean;
  onPickProject?: (id: string) => void;
  onSubmit: (body: any) => void;
  loading: boolean;
}) {
  const [form, setForm] = useState<any>({ title: "", description: "", dueDate: "", status: "open" });
  const [picked, setPicked] = useState("");

  useEffect(() => {
    if (open) {
      setForm({ title: "", description: "", dueDate: "", status: "open" });
      setPicked("");
    }
  }, [open]);

  const chosenProjectId = projectIdRequired ? picked : projectId;
  const showProjectPicker = projectIdRequired && !!projects?.length;

  return (
    <FullPageForm
      open={open}
      onClose={() => onOpenChange(false)}
      icon={CheckCircle2}
      title="New Milestone"
      subtitle="Add a milestone to track key dates."
      width="max-w-xl"
      footer={
        <>
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-[4px] text-white"
            style={{ backgroundColor: PROJECTS_PURPLE }}
            disabled={!form.title || loading || (showProjectPicker && !picked)}
            onClick={() =>
              onSubmit({
                projectId: chosenProjectId,
                ...form,
                dueDate: form.dueDate || null,
              })
            }
          >
            {loading ? "Adding…" : "Add milestone"}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        {showProjectPicker && (
          <div className="space-y-1">
            <Label className="text-xs">Project *</Label>
            <Select
              value={picked}
              onValueChange={(v) => {
                setPicked(v);
                onPickProject?.(v);
              }}
            >
              <SelectTrigger className="rounded-[4px]">
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {projects!.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    <span className="mr-2 inline-block h-2 w-2 rounded-[1px]" style={{ backgroundColor: p.color }} />
                    {p.name} ({p.key})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="space-y-1">
          <Label className="text-xs">Title *</Label>
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Beta release"
            className="rounded-[4px]"
            autoFocus
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Description</Label>
          <Textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={2}
            className="rounded-[4px]"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Due date</Label>
            <Input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="rounded-[4px]"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </FullPageForm>
  );
}
