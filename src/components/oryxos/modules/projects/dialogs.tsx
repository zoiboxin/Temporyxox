"use client";

// ============================================================
// Projects module — dialogs (task create/edit, time log,
// project create, milestone create)
// ============================================================
import * as React from "react";
const { useState, useEffect, useMemo } = React;
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiFetch } from "@/lib/api-client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Plus, Save, Send, Timer, Trash2, X, MessageCircle } from "lucide-react";
import {
  DEFAULT_STAGES,
  PROJECTS_PURPLE,
  PROJECT_COLORS,
  PROJECT_STATUS_META,
  PRIORITY_META,
  TYPE_META,
  estimateOf,
  fmtDate,
  getStages,
  newId,
  relTime,
  sumEntries,
  actualOf,
  toYMD,
} from "./constants";

// ============================================================
// TASK FORM DIALOG (create)
// ============================================================
export function TaskFormDialog({
  open, onOpenChange, defaultStatus, projectId, projects, assignMe, currentUser, allTasks, team,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-[4px]">
        <DialogHeader>
          <DialogTitle>New Task</DialogTitle>
          <DialogDescription>Add a task to a project board.</DialogDescription>
        </DialogHeader>
        <div className="grid max-h-[60vh] gap-3 overflow-y-auto py-1 pr-1">
          <div className="space-y-1">
            <Label className="text-xs">Project *</Label>
            <Select
              value={form.projectId}
              onValueChange={(v) => setForm({ ...form, projectId: v, status: defaultStatus })}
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
            <Label className="text-xs">Title *</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Task title"
              className="rounded-[4px]"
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
              <Label className="text-xs">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {statusOptions.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Priority</Label>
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
              <Label className="text-xs">Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {Object.entries(TYPE_META).map(([k]) => (
                    <SelectItem key={k} value={k} className="capitalize">{k}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Due date</Label>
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
              <Label className="text-xs">Estimated hours</Label>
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
            <div className="space-y-1">
              <Label className="text-xs">Depends on</Label>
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
          <div className="space-y-1">
            <Label className="text-xs">Assignee</Label>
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
        </div>
        <DialogFooter>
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// TASK DETAIL DIALOG (edit, subtasks, time log, dependency)
// ============================================================
export function TaskDetailDialog({
  taskId, tasks, projects, onClose, currentUser, team,
}: {
  taskId: string | null;
  tasks: any[];
  projects: any[];
  onClose: () => void;
  currentUser: any;
  team?: any[];
}) {
  const qc = useQueryClient();
  const task = tasks.find((t) => t.id === taskId) || null;
  const [form, setForm] = useState<any>(null);
  const [subInput, setSubInput] = useState("");
  const [logOpen, setLogOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (task) {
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
      <Dialog open={!!taskId} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-lg rounded-[4px]">
          <DialogHeader>
            <DialogTitle>Task</DialogTitle>
            <DialogDescription>Task not found — it may have been removed.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="rounded-[4px]" onClick={onClose}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  const subs: any[] = task.subtasks || [];
  const entries: any[] = (task.timeEntries || [])
    .slice()
    .sort((a: any, b: any) => (b.date || "").localeCompare(a.date || ""));
  const logged = sumEntries(task);
  const actual = actualOf(task);
  const est = estimateOf(task);
  const tmeta = TYPE_META[task.type] || TYPE_META.task;
  const TIcon = tmeta.icon;

  const toggleSub = (idx: number) => {
    const next = subs.map((s, i) => (i === idx ? { ...s, done: !s.done } : s));
    mut.mutate({ id: task.id, subtasks: next });
  };
  const addSub = () => {
    const title = subInput.trim();
    if (!title) return;
    mut.mutate({ id: task.id, subtasks: [...subs, { id: newId(), title, done: false }] });
    setSubInput("");
  };
  const removeSub = (idx: number) => {
    mut.mutate({ id: task.id, subtasks: subs.filter((_, i) => i !== idx) });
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
      <Dialog open={!!taskId} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-2xl rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <TIcon className="h-4 w-4 shrink-0" style={{ color: tmeta.color }} />
              <span className="font-mono text-xs text-muted-foreground">{task.projectKey}</span>
              <span className="truncate">{task.title}</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              {project?.name} · created {relTime(task.createdAt)}
            </DialogDescription>
          </DialogHeader>

          <div className="grid max-h-[62vh] gap-4 overflow-y-auto py-1 pr-1 md:grid-cols-2">
            {/* Left: description, subtasks, time */}
            <div className="space-y-4">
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
                  rows={3}
                  className="rounded-[4px]"
                />
              </div>

              {/* Subtasks */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className={fieldLabel}>
                    Subtasks {subs.length > 0 && `(${subs.filter((s) => s.done).length}/${subs.length})`}
                  </Label>
                  {subs.length > 0 && (
                    <Progress
                      value={(subs.filter((s) => s.done).length / subs.length) * 100}
                      className="h-1 w-16 rounded-[4px]"
                      style={{ "--progress-color": "#107C10" } as React.CSSProperties}
                    />
                  )}
                </div>
                {subs.map((s, idx) => (
                  <div key={s.id || idx} className="group flex items-center gap-2 rounded-[4px] border border-border px-2 py-1">
                    <Checkbox checked={!!s.done} onCheckedChange={() => toggleSub(idx)} className="rounded-[3px]" />
                    <span className={`min-w-0 flex-1 truncate text-xs ${s.done ? "text-muted-foreground line-through" : ""}`}>
                      {s.title}
                    </span>
                    <button onClick={() => removeSub(idx)} className="opacity-0 transition-opacity group-hover:opacity-100">
                      <X className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                ))}
                <div className="flex items-center gap-1.5">
                  <Input
                    value={subInput}
                    onChange={(e) => setSubInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addSub()}
                    placeholder="Add a subtask…"
                    className="h-7 flex-1 rounded-[4px] text-xs"
                  />
                  <Button variant="outline" size="sm" className="h-7 rounded-[4px]" onClick={addSub}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Time entries */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className={fieldLabel}>
                    Time Logged {logged > 0 && `(${Math.round(logged * 10) / 10}h${est ? ` / ${est}h` : ""})`}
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
                  <p className="text-[10px] text-muted-foreground">No time entries yet.</p>
                ) : (
                  <div className="max-h-28 space-y-1 overflow-y-auto pr-1">
                    {entries.map((e: any, i: number) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-[4px] border border-border bg-muted/20 px-2 py-1 text-[10px]"
                      >
                        <span className="min-w-0 flex-1 truncate">
                          <span className="font-semibold">{e.userName || e.userId || "User"}</span>
                          {e.note && <span className="text-muted-foreground"> — {e.note}</span>}
                        </span>
                        <span className="shrink-0 text-muted-foreground">{fmtDate(e.date)}</span>
                        <span className="ml-2 shrink-0 font-semibold" style={{ color: "#0078D4" }}>
                          {e.hours}h
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Comments */}
              <div className="space-y-1.5">
                <Label className={fieldLabel}>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="h-3 w-3" />
                    Comments {comments.length > 0 && `(${comments.length})`}
                  </span>
                </Label>
                {comments.length === 0 ? (
                  <p className="text-[10px] text-muted-foreground">
                    No comments yet — start the conversation.
                  </p>
                ) : (
                  <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1 scrollbar-thin">
                    {comments.map((c) => (
                      <div key={c.id} className="group rounded-[4px] border border-border bg-muted/20 px-2 py-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[10px] font-semibold">{c.authorName || "Unknown"}</span>
                          <div className="flex shrink-0 items-center gap-1">
                            <span className="text-[9px] text-muted-foreground">{relTime(c.createdAt)}</span>
                            <button
                              onClick={() => deleteCommentMut.mutate(c.id)}
                              className="opacity-0 transition-opacity group-hover:opacity-100"
                              title="Delete comment"
                            >
                              <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-0.5 whitespace-pre-wrap break-words text-[11px] text-foreground/90">{c.body}</p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-end gap-1.5">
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
                    placeholder="Write a comment… (Enter to post)"
                    rows={2}
                    className="min-h-[36px] flex-1 resize-none rounded-[4px] text-xs"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 shrink-0 rounded-[4px]"
                    disabled={!commentDraft.trim() || postCommentMut.isPending}
                    onClick={() => postCommentMut.mutate(commentDraft.trim())}
                  >
                    <Send className="h-3.5 w-3.5" />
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
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              className={`mr-auto rounded-[4px] ${confirmDelete ? "bg-destructive/10 text-destructive" : "text-muted-foreground"}`}
              disabled={deleteTaskMut.isPending}
              onClick={() => {
                if (confirmDelete) deleteTaskMut.mutate(task.id);
                else {
                  setConfirmDelete(true);
                  setTimeout(() => setConfirmDelete(false), 2500);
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
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <LogTimeDialog open={logOpen} onOpenChange={setLogOpen} onSubmit={logTime} />
    </>
  );
}

// ============================================================
// LOG TIME DIALOG
// ============================================================
export function LogTimeDialog({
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-[4px]">
        <DialogHeader>
          <DialogTitle>Log Time</DialogTitle>
          <DialogDescription>Record hours worked on this task.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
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
        <DialogFooter>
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// PROJECT FORM DIALOG
// ============================================================
export function ProjectFormDialog({
  open, onOpenChange, project,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** When provided, the dialog edits this project instead of creating one */
  project?: any;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<any>({
    name: "", key: "", description: "", status: "planning",
    priority: "medium", startDate: "", dueDate: "", budget: "", color: PROJECT_COLORS[0],
  });

  useEffect(() => {
    if (open) {
      setForm(
        project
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
              name: "", key: "", description: "", status: "planning",
              priority: "medium", startDate: "", dueDate: "", budget: "", color: PROJECT_COLORS[0],
            }
      );
    }
  }, [open, project]);

  const mut = useMutation({
    mutationFn: (body: any) =>
      project
        ? api.patch(`/api/ms/projects/${project.id}`, body)
        : api.post("/api/ms/projects", body),
    onSuccess: () => {
      toast.success(project ? "Project updated" : "Project created");
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-[4px]">
        <DialogHeader>
          <DialogTitle>{project ? "Edit Project" : "New Project"}</DialogTitle>
          <DialogDescription>
            {project ? `Update settings for ${project.name}.` : "Set up a new project workspace."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1">
              <Label className="text-xs">Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Project name"
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Key</Label>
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
              <Label className="text-xs">Status</Label>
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
              <Label className="text-xs">Priority</Label>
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
              <Label className="text-xs">Start date</Label>
              <Input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Due date</Label>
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
              <Label className="text-xs">Budget ($)</Label>
              <Input
                type="number"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                placeholder="e.g. 50000"
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Color</Label>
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
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-[4px] text-white"
            style={{ backgroundColor: PROJECTS_PURPLE }}
            disabled={!form.name || mut.isPending}
            onClick={() =>
              mut.mutate(
                project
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
                      metadata: { workflowStages: DEFAULT_STAGES },
                    }
              )
            }
          >
            {mut.isPending ? "Saving…" : project ? "Save changes" : "Create project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// MILESTONE FORM DIALOG
// ============================================================
export function MilestoneFormDialog({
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-[4px]">
        <DialogHeader>
          <DialogTitle>New Milestone</DialogTitle>
          <DialogDescription>Add a milestone to track key dates.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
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
        <DialogFooter>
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
