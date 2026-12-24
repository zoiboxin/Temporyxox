"use client";

// ============================================================
// Projects module — project-centric views:
// List (projects grid + detail), Tasks, Milestones, Timeline
// ============================================================
import * as React from "react";
const { useState, useMemo } = React;
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiFetch } from "@/lib/api-client";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Flag,
  FolderKanban,
  ListChecks,
  Pencil,
  Plus,
  Search,
  Trash2,
  Workflow,
} from "lucide-react";
import {
  DEFAULT_STAGES,
  DANGER,
  INFO,
  NEUTRAL,
  PROJECTS_PURPLE,
  PROJECT_STATUS_META,
  PRIORITY_META,
  SUCCESS,
  WARNING,
  doneStageId,
  fmtDate,
  getStages,
  isOverdue,
  parseDate,
  stageIcon,
  WORKFLOW_PRESETS,
} from "./constants";
import { EmptyState, TaskRow } from "./shared";
import { MilestoneFormPage, ProjectFormPage } from "./dialogs";

// ============================================================
// LIST TAB (Projects grid + detail)
// ============================================================
export function ListTab({
  projects, tasks, loading, detailId, setDetailId, onOpenTask, onNewTask, onNewProject,
}: {
  projects: any[];
  tasks: any[];
  loading: boolean;
  detailId: string | null;
  setDetailId: (id: string | null) => void;
  onOpenTask: (t: any) => void;
  onNewTask: (projectId: string) => void;
  /** Open the New Project full-page form (template gallery) */
  onNewProject?: () => void;
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search) return projects;
    const q = search.toLowerCase();
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
    );
  }, [projects, search]);

  if (detailId) {
    const project = projects.find((p) => p.id === detailId);
    return (
      <ProjectDetail
        projectId={detailId}
        project={project}
        tasks={tasks}
        onBack={() => setDetailId(null)}
        onOpenTask={onOpenTask}
        onNewTask={onNewTask}
      />
    );
  }

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects…"
            className="rounded-[4px] pl-8"
          />
        </div>
        <Button
          size="sm"
          className="rounded-[4px] text-white"
          style={{ backgroundColor: PROJECTS_PURPLE }}
          onClick={() => (onNewProject ? onNewProject() : undefined)}
          disabled={!onNewProject}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Project
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-[4px]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects found"
            desc="Try a different search or create a new project."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <ProjectCard key={p.id} project={p} onOpen={() => setDetailId(p.id)} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------- Project card ----------
function ProjectCard({ project, onOpen }: { project: any; onOpen: () => void }) {
  const smeta = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.planning;
  const stages = getStages(project);
  const overdue = isOverdue(project.dueDate) && project.status !== "completed";

  return (
    <div
      onClick={onOpen}
      className="cursor-pointer overflow-hidden rounded-[4px] border border-border bg-card transition-all hover:shadow-md"
    >
      <div className="h-1 w-full" style={{ backgroundColor: project.color }} />
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[10px] font-bold text-white"
              style={{ backgroundColor: project.color }}
            >
              {project.key}
            </span>
            <div>
              <div className="text-sm font-semibold leading-tight">{project.name}</div>
              <div className="text-[10px] text-muted-foreground">
                {project.taskCount || 0} tasks · {project.milestoneCount || 0} milestones
              </div>
            </div>
          </div>
          <span
            className="rounded-[4px] px-1.5 py-0.5 text-[9px] font-semibold"
            style={{ backgroundColor: smeta.bg, color: smeta.color }}
          >
            {smeta.label}
          </span>
        </div>

        {project.description && (
          <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{project.description}</p>
        )}

        <div className="mt-3">
          <div className="mb-1 flex justify-between text-[10px]">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-semibold">{project.completionRate ?? project.progress}%</span>
          </div>
          <Progress
            value={project.completionRate ?? project.progress}
            className="h-1.5 rounded-[4px]"
            style={{ "--progress-color": project.color } as React.CSSProperties}
          />
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span
            className="inline-flex items-center gap-1 text-[9px] text-muted-foreground"
            title={stages.map((s) => s.label).join(" → ")}
          >
            <Workflow className="h-2.5 w-2.5" />
            {stages.length} stages
          </span>
          {project.dueDate && (
            <span
              className={`flex items-center gap-1 text-[10px] ${overdue ? "font-semibold" : "text-muted-foreground"}`}
              style={{ color: overdue ? DANGER : undefined }}
            >
              <Calendar className="h-3 w-3" />
              {fmtDate(project.dueDate)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// PROJECT DETAIL VIEW
// ============================================================
function ProjectDetail({
  projectId, project, tasks, onBack, onOpenTask, onNewTask,
}: {
  projectId: string;
  project?: any;
  tasks: any[];
  onBack: () => void;
  onOpenTask: (t: any) => void;
  onNewTask: (projectId: string) => void;
}) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["project-detail", projectId],
    queryFn: () => api.get<{ item: any; tasks: any[]; milestones: any[] }>(`/api/ms/projects/${projectId}`),
  });
  const proj = data?.item || project;
  const detailTasks = data?.tasks || tasks.filter((t) => t.projectId === projectId);
  const milestones = data?.milestones || [];
  const [addMilestoneOpen, setAddMilestoneOpen] = useState(false);

  const msMut = useMutation({
    mutationFn: (body: any) => api.post("/api/ms/milestones", body),
    onSuccess: () => {
      toast.success("Milestone added");
      qc.invalidateQueries({ queryKey: ["project-detail", projectId] });
      qc.invalidateQueries({ queryKey: ["projects-milestones-all"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      setAddMilestoneOpen(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  const msStatusMut = useMutation({
    mutationFn: (body: any) => api.patch("/api/ms/milestones", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-detail", projectId] });
      qc.invalidateQueries({ queryKey: ["projects-milestones-all"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  const workflowMut = useMutation({
    mutationFn: (body: any) => api.patch(`/api/ms/projects/${projectId}`, body),
    onSuccess: () => {
      toast.success("Workflow updated");
      qc.invalidateQueries({ queryKey: ["project-detail", projectId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  // ── Project edit & delete ──
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteMut = useMutation({
    mutationFn: () =>
      apiFetch(`/api/ms/projects/${projectId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Project deleted");
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["projects-tasks-all"] });
      qc.invalidateQueries({ queryKey: ["projects-milestones-all"] });
      onBack();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to delete project"),
  });

  if (isLoading || !proj) {
    return (
      <Card className="rounded-[4px]">
        <CardContent className="space-y-3 p-4">
          <Skeleton className="h-6 w-1/2 rounded-[4px]" />
          <Skeleton className="h-32 rounded-[4px]" />
          <Skeleton className="h-48 rounded-[4px]" />
        </CardContent>
      </Card>
    );
  }

  const smeta = PROJECT_STATUS_META[proj.status] || PROJECT_STATUS_META.planning;
  const pri = PRIORITY_META[proj.priority] || PRIORITY_META.medium;
  const stages = getStages(proj);
  const currentPreset = WORKFLOW_PRESETS.find(
    (p) => JSON.stringify(p.stages) === JSON.stringify(stages)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" className="rounded-[4px]" onClick={onBack}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to projects
        </Button>
      </div>

      <Card className="overflow-hidden rounded-[4px]">
        <div className="h-1 w-full" style={{ backgroundColor: proj.color }} />
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-[4px] text-xs font-bold text-white"
                style={{ backgroundColor: proj.color }}
              >
                {proj.key}
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight">{proj.name}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: smeta.bg, color: smeta.color }}>
                    {smeta.label}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: pri.bg, color: pri.color }}>
                    <Flag className="h-2.5 w-2.5" />
                    {pri.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground">· Due {fmtDate(proj.dueDate)}</span>
                </div>
                {proj.description && (
                  <p className="mt-2 text-sm text-muted-foreground">{proj.description}</p>
                )}
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 rounded-[4px] text-xs"
                  onClick={() => setEditOpen(true)}
                >
                  <Pencil className="mr-1 h-3 w-3" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className={`h-7 rounded-[4px] text-xs ${confirmDelete ? "bg-destructive/10 text-destructive" : "text-muted-foreground"}`}
                  disabled={deleteMut.isPending}
                  onClick={() => {
                    if (confirmDelete) deleteMut.mutate();
                    else {
                      setConfirmDelete(true);
                      // Generous window so users have time to confirm
                      setTimeout(() => setConfirmDelete(false), 5000);
                    }
                  }}
                >
                  <Trash2 className="mr-1 h-3 w-3" />
                  {confirmDelete ? "Confirm?" : "Delete"}
                </Button>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">{proj.progress}%</div>
                <div className="text-[10px] text-muted-foreground">complete</div>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <Progress
              value={proj.progress}
              className="h-2 rounded-[4px]"
              style={{ "--progress-color": proj.color } as React.CSSProperties}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DetailStat label="Tasks" value={detailTasks.length} />
            <DetailStat label="Done" value={detailTasks.filter((t: any) => t.status === doneStageId(stages)).length} color={SUCCESS} />
            <DetailStat label="In progress" value={detailTasks.filter((t: any) => t.status === "in-progress").length} color={INFO} />
            <DetailStat label="Overdue" value={detailTasks.filter((t: any) => t.status !== "done" && isOverdue(t.dueDate)).length} color={DANGER} />
          </div>
        </CardContent>
      </Card>

      {/* Workflow selector */}
      <Card className="rounded-[4px]">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
            <Workflow className="h-4 w-4" style={{ color: PROJECTS_PURPLE }} />
            Workflow
          </CardTitle>
          <CardDescription className="text-xs">
            Choose how work moves through this project — board columns follow these stages.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {stages.map((s, i) => {
              const Icon = stageIcon(s.id);
              return (
                <React.Fragment key={s.id}>
                  {i > 0 && <ChevronRight className="h-3 w-3 text-muted-foreground/50" />}
                  <span
                    className="inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[10px] font-semibold"
                    style={{ backgroundColor: `${s.color}12`, color: s.color }}
                  >
                    <Icon className="h-3 w-3" />
                    {s.label}
                  </span>
                </React.Fragment>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            {WORKFLOW_PRESETS.map((preset) => (
              <Button
                key={preset.name}
                variant={currentPreset?.name === preset.name ? "default" : "outline"}
                size="sm"
                className="h-7 rounded-[4px] text-[11px]"
                style={
                  currentPreset?.name === preset.name
                    ? { backgroundColor: PROJECTS_PURPLE, color: "#fff" }
                    : undefined
                }
                disabled={(!!currentPreset && currentPreset.name === preset.name) || workflowMut.isPending}
                title={preset.desc}
                onClick={() => workflowMut.mutate({ metadata: { ...proj.metadata, workflowStages: preset.stages } })}
              >
                {preset.name}
              </Button>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">
            Full customization available in Settings → Workflow.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Tasks list */}
        <Card className="rounded-[4px] lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">Tasks ({detailTasks.length})</CardTitle>
            <Button
              size="sm"
              className="rounded-[4px] text-white"
              style={{ backgroundColor: PROJECTS_PURPLE }}
              onClick={() => onNewTask(projectId)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add task
            </Button>
          </CardHeader>
          <CardContent>
            {detailTasks.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No tasks yet</div>
            ) : (
              <div className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
                {detailTasks.map((t: any) => (
                  <TaskRow key={t.id} task={t} showProject={false} onOpen={() => onOpenTask(t)} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Milestones */}
        <Card className="rounded-[4px]">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">Milestones</CardTitle>
            <Button variant="outline" size="sm" className="h-7 rounded-[4px]" onClick={() => setAddMilestoneOpen(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add
            </Button>
          </CardHeader>
          <CardContent>
            {milestones.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No milestones</div>
            ) : (
              <div className="relative space-y-3 pl-4">
                <div className="absolute bottom-1 left-[5px] top-1 w-px bg-border" />
                {milestones.map((m: any) => {
                  const closed = m.status === "closed" || m.status === "done";
                  const mOverdue = !closed && isOverdue(m.dueDate);
                  return (
                    <div key={m.id} className="relative">
                      <span
                        className="absolute -left-4 top-1 h-2.5 w-2.5 rounded-full ring-2 ring-background"
                        style={{ backgroundColor: closed ? SUCCESS : mOverdue ? DANGER : WARNING }}
                      />
                      <div
                        className="cursor-pointer rounded-[4px] border border-border bg-card p-2 transition-all hover:shadow-sm"
                        onClick={() => msStatusMut.mutate({ id: m.id, status: closed ? "open" : "closed" })}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-sm font-medium ${closed ? "text-muted-foreground line-through" : ""}`}>
                            {m.title}
                          </span>
                          {closed ? (
                            <CheckCircle2 className="h-3.5 w-3.5" style={{ color: SUCCESS }} />
                          ) : (
                            <CircleDot className="h-3.5 w-3.5" style={{ color: mOverdue ? DANGER : WARNING }} />
                          )}
                        </div>
                        {m.dueDate && (
                          <div
                            className={`mt-1 flex items-center gap-1 text-[10px] ${mOverdue ? "font-semibold" : "text-muted-foreground"}`}
                            style={{ color: mOverdue ? DANGER : undefined }}
                          >
                            <Calendar className="h-2.5 w-2.5" />
                            {fmtDate(m.dueDate)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <MilestoneFormPage
        open={addMilestoneOpen}
        onOpenChange={setAddMilestoneOpen}
        projectId={projectId}
        onSubmit={(body) => msMut.mutate(body)}
        loading={msMut.isPending}
      />
      <ProjectFormPage
        open={editOpen}
        onOpenChange={setEditOpen}
        project={proj}
      />
    </div>
  );
}

function DetailStat({
  label, value, color,
}: {
  label: string;
  value: number | string;
  color?: string;
}) {
  return (
    <div className="rounded-[4px] border border-border bg-muted/30 p-3">
      <div className="text-xl font-bold" style={{ color }}>{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}

// ============================================================
// TASKS TAB (all tasks with filters)
// ============================================================
export function TasksTab({
  projects, tasks, loading, depTitles, onOpenTask, onNewTask,
}: {
  projects: any[];
  tasks: any[];
  loading: boolean;
  depTitles: Record<string, string>;
  onOpenTask: (t: any) => void;
  onNewTask: (projectId: string) => void;
}) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const allStatuses = useMemo(() => {
    const set = new Set<string>(DEFAULT_STAGES.map((s) => s.id));
    for (const t of tasks) set.add(t.status);
    return Array.from(set);
  }, [tasks]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (projectFilter !== "all" && t.projectId !== projectFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!t.title.toLowerCase().includes(q) && !(t.description || "").toLowerCase().includes(q))
          return false;
      }
      return true;
    });
  }, [tasks, projectFilter, statusFilter, priorityFilter, search]);

  const completeMut = useMutation({
    mutationFn: (body: { id: string; status: string }) => api.patch("/api/ms/tasks", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects-tasks-all"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks…"
            className="rounded-[4px] pl-8"
          />
        </div>
        <Select value={projectFilter} onValueChange={setProjectFilter}>
          <SelectTrigger className="w-full rounded-[4px] sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full rounded-[4px] sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All statuses</SelectItem>
            {allStatuses.map((s) => {
              const st = DEFAULT_STAGES.find((x) => x.id === s);
              return (
                <SelectItem key={s} value={s}>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: st?.color || NEUTRAL }}
                    />
                    {st?.label || s}
                  </span>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-full rounded-[4px] sm:w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All priorities</SelectItem>
            {Object.entries(PRIORITY_META).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          size="sm"
          className="rounded-[4px] text-white"
          style={{ backgroundColor: PROJECTS_PURPLE }}
          onClick={() => onNewTask(projectFilter === "all" ? "" : projectFilter)}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add Task
        </Button>
      </div>

      <div className="text-xs text-muted-foreground">
        {filtered.length} of {tasks.length} tasks ·{" "}
        {filtered.filter((t) => t.status !== "done" && isOverdue(t.dueDate)).length} overdue
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-[4px]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No tasks match your filters"
          desc="Adjust filters or add a new task."
          action={
            <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => onNewTask("")}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add task
            </Button>
          }
        />
      ) : (
        <div className="space-y-1.5">
          {filtered.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              depTitle={depTitles[t.dependsOn]}
              onOpen={() => onOpenTask(t)}
              onComplete={(done) =>
                completeMut.mutate({
                  id: t.id,
                  status: done
                    ? doneStageId(getStages(projects.find((p) => p.id === t.projectId)))
                    : "todo",
                })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// MILESTONES TAB
// ============================================================
export function MilestonesTab({
  projects, milestones, loading,
}: {
  projects: any[];
  milestones: any[];
  loading: boolean;
}) {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [projectId, setProjectId] = useState("");

  const toggleMut = useMutation({
    mutationFn: (body: any) => api.patch("/api/ms/milestones", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects-milestones-all"] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  const createMut = useMutation({
    mutationFn: (body: any) => api.post("/api/ms/milestones", body),
    onSuccess: () => {
      toast.success("Milestone added");
      qc.invalidateQueries({ queryKey: ["projects-milestones-all"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
      setAddOpen(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const m of milestones) {
      const d = parseDate(m.dueDate) || new Date();
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!map[key]) map[key] = [];
      map[key].push(m);
    }
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [milestones]);

  const openCount = milestones.filter((m) => m.status !== "closed" && m.status !== "done").length;
  const overdueCount = milestones.filter(
    (m) => m.status !== "closed" && m.status !== "done" && isOverdue(m.dueDate)
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="rounded-[4px] text-[10px]">
            {openCount} open
          </Badge>
          {overdueCount > 0 && (
            <Badge className="rounded-[4px] text-[10px]" style={{ backgroundColor: `${DANGER}15`, color: DANGER }}>
              {overdueCount} overdue
            </Badge>
          )}
        </div>
        <Button
          size="sm"
          className="rounded-[4px] text-white"
          style={{ backgroundColor: PROJECTS_PURPLE }}
          onClick={() => setAddOpen(true)}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Milestone
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-[4px]" />
          ))}
        </div>
      ) : grouped.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="No milestones scheduled"
          desc="Track key dates and releases with milestones."
          action={
            <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => setAddOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add milestone
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {grouped.map(([month, items]) => {
            const d = parseDate(`${month}-01`)!;
            return (
              <div key={month}>
                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {d.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                  <span className="rounded-full bg-muted px-1.5 py-0 text-[9px] font-normal">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {items.map((m) => {
                    const closed = m.status === "closed" || m.status === "done";
                    const mOverdue = !closed && isOverdue(m.dueDate);
                    return (
                      <div
                        key={m.id}
                        className="flex cursor-pointer items-center gap-3 rounded-[4px] border border-border bg-card p-2.5 transition-all hover:shadow-sm"
                        onClick={() => toggleMut.mutate({ id: m.id, status: closed ? "open" : "closed" })}
                      >
                        <span
                          className="flex h-7 w-8 shrink-0 items-center justify-center rounded-[4px] text-[9px] font-bold text-white"
                          style={{ backgroundColor: m.projectColor || PROJECTS_PURPLE }}
                        >
                          {m.projectKey || "—"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className={`truncate text-sm font-medium ${closed ? "text-muted-foreground line-through" : ""}`}>
                            {m.title}
                          </div>
                          <div className="text-[10px] text-muted-foreground">{m.projectName || ""}</div>
                        </div>
                        <div className="flex items-center gap-3 text-right">
                          <div>
                            <div
                              className={`text-[10px] font-medium ${mOverdue ? "" : "text-muted-foreground"}`}
                              style={{ color: mOverdue ? DANGER : undefined }}
                            >
                              {fmtDate(m.dueDate)}
                            </div>
                            <span
                              className="inline-flex items-center rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                              style={
                                closed
                                  ? { backgroundColor: "#DFF6DD", color: SUCCESS }
                                  : mOverdue
                                    ? { backgroundColor: "#FDE7E9", color: DANGER }
                                    : { backgroundColor: "#FFF4CE", color: "#806B00" }
                              }
                            >
                              {closed ? "closed" : mOverdue ? "overdue" : "open"}
                            </span>
                          </div>
                          {closed ? (
                            <CheckCircle2 className="h-4 w-4" style={{ color: SUCCESS }} />
                          ) : (
                            <CircleDot className="h-4 w-4" style={{ color: mOverdue ? DANGER : WARNING }} />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <MilestoneFormPage
        open={addOpen}
        onOpenChange={setAddOpen}
        projectId={projectId}
        projects={projects}
        projectIdRequired
        onPickProject={setProjectId}
        onSubmit={(body) => createMut.mutate(body)}
        loading={createMut.isPending}
      />
    </div>
  );
}

// ============================================================
// TIMELINE TAB (project ranges + milestones by month)
// ============================================================
export function TimelineTab({ projects, loading }: { projects: any[]; loading: boolean }) {
  const milestonesQ = useQuery({
    queryKey: ["projects-milestones-all"],
    queryFn: () => api.get<{ items: any[] }>("/api/ms/milestones"),
  });
  const milestones = milestonesQ.data?.items || [];

  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const m of milestones) {
      const d = parseDate(m.dueDate) || new Date();
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!map[key]) map[key] = [];
      map[key].push(m);
    }
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [milestones]);

  if (loading) {
    return (
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-[4px] lg:col-span-2" />
        <Skeleton className="h-72 rounded-[4px]" />
      </div>
    );
  }

  const today = new Date();
  const ranges = projects
    .filter((p) => p.startDate && p.dueDate)
    .map((p) => ({ ...p, start: parseDate(p.startDate)!, due: parseDate(p.dueDate)! }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const minStart = ranges.length ? new Date(Math.min(...ranges.map((r) => r.start.getTime()))) : today;
  const maxDue = ranges.length ? new Date(Math.max(...ranges.map((r) => r.due.getTime()))) : today;
  const span = Math.max(1, maxDue.getTime() - minStart.getTime());

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Project Timelines</CardTitle>
          <CardDescription className="text-xs">Start → due date for every project</CardDescription>
        </CardHeader>
        <CardContent>
          {ranges.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No projects with start & due dates" />
          ) : (
            <div className="space-y-3">
              {ranges.map((r) => {
                const left = ((r.start.getTime() - minStart.getTime()) / span) * 100;
                const width = Math.max(2, ((r.due.getTime() - r.start.getTime()) / span) * 100);
                return (
                  <div key={r.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-[2px] text-[8px] font-bold text-white"
                          style={{ backgroundColor: r.color }}
                        >
                          {r.key}
                        </span>
                        <span className="font-medium">{r.name}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {fmtDate(r.start)} → {fmtDate(r.due)}
                      </span>
                    </div>
                    <div className="relative h-5 w-full rounded-[4px] bg-muted/50">
                      <div
                        className="absolute top-0 h-5 rounded-[4px]"
                        style={{ left: `${left}%`, width: `${width}%`, backgroundColor: r.color, opacity: 0.85 }}
                        title={`${r.name}: ${fmtDate(r.start)} → ${fmtDate(r.due)}`}
                      >
                        <div className="flex h-full items-center justify-center text-[9px] font-semibold text-white">
                          {r.progress}%
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Upcoming Milestones</CardTitle>
        </CardHeader>
        <CardContent>
          {milestonesQ.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
              ))}
            </div>
          ) : grouped.length === 0 ? (
            <EmptyState icon={Flag} title="No milestones scheduled" />
          ) : (
            <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
              {grouped.map(([month, items]) => {
                const d = parseDate(`${month}-01`)!;
                return (
                  <div key={month}>
                    <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {d.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                    </div>
                    <div className="space-y-1.5">
                      {items.map((m) => {
                        const closed = m.status === "closed" || m.status === "done";
                        const mOverdue = !closed && isOverdue(m.dueDate);
                        return (
                          <div key={m.id} className="flex items-center gap-3 rounded-[4px] border border-border bg-card p-2">
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] text-[9px] font-bold text-white"
                              style={{ backgroundColor: m.projectColor || PROJECTS_PURPLE }}
                            >
                              {m.projectKey || "—"}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className={`truncate text-sm font-medium ${closed ? "text-muted-foreground line-through" : ""}`}>
                                {m.title}
                              </div>
                              <div className="text-[10px] text-muted-foreground">{m.projectName || ""}</div>
                            </div>
                            <div className="text-right">
                              <div
                                className={`text-[10px] font-medium ${mOverdue ? "" : "text-muted-foreground"}`}
                                style={{ color: mOverdue ? DANGER : undefined }}
                              >
                                {fmtDate(m.dueDate)}
                              </div>
                              <span
                                className="inline-flex items-center rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                                style={closed ? { backgroundColor: "#DFF6DD", color: SUCCESS } : { backgroundColor: "#FFF4CE", color: "#806B00" }}
                              >
                                {closed ? "closed" : "open"}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
