"use client";

// ============================================================
// Projects module — project-centric views:
// List (projects grid + detail), Tasks, Milestones, Timeline
// ============================================================
import * as React from "react";
const { useEffect, useMemo, useState } = React;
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
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Flag,
  FolderKanban,
  GanttChart,
  LayoutDashboard,
  List,
  ListChecks,
  Pencil,
  Play,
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
  addDays,
  doneStageId,
  fmtDate,
  getStages,
  isOverdue,
  parseDate,
  startOfWeek,
  stageIcon,
  toYMD,
  WORKFLOW_PRESETS,
} from "./constants";
import { EmptyState, KpiCard, TaskRow } from "./shared";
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
// TASKS TAB (all tasks with filters + optional grouping)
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
  const [groupBy, setGroupBy] = useState("none");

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

  const renderTaskRow = (t: any) => (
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
  );

  // ── Optional grouping: Project / Status / Priority ──
  const taskGroups = useMemo(() => {
    if (groupBy === "none") return null;
    const map: Record<
      string,
      { key: string; dim: string; label: string; color?: string; square?: boolean; items: any[] }
    > = {};
    for (const t of filtered) {
      if (groupBy === "project") {
        const p = projects.find((x) => x.id === t.projectId);
        const key = p?.id || "__none";
        if (!map[key]) {
          map[key] = {
            key,
            dim: "Project",
            label: p ? `${p.key} ${p.name}` : "No project",
            color: p?.color,
            square: true,
            items: [],
          };
        }
        map[key].items.push(t);
      } else if (groupBy === "status") {
        const st = DEFAULT_STAGES.find((x) => x.id === t.status);
        const key = t.status || "__none";
        if (!map[key]) {
          map[key] = {
            key,
            dim: "Status",
            label: st?.label || t.status || "No status",
            color: st?.color || NEUTRAL,
            items: [],
          };
        }
        map[key].items.push(t);
      } else {
        const pri = PRIORITY_META[t.priority] || PRIORITY_META.medium;
        const key = t.priority || "__none";
        if (!map[key]) {
          map[key] = { key, dim: "Priority", label: pri.label, color: pri.color, items: [] };
        }
        map[key].items.push(t);
      }
    }
    // Keep groups in their canonical order (projects list, workflow stages, priority ladder)
    const order =
      groupBy === "project"
        ? [...projects.map((p) => p.id), "__none"]
        : groupBy === "status"
          ? [...DEFAULT_STAGES.map((s) => s.id), "__none"]
          : [...Object.keys(PRIORITY_META), "__none"];
    return Object.values(map).sort((a, b) => {
      const ia = order.indexOf(a.key);
      const ib = order.indexOf(b.key);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }, [filtered, groupBy, projects]);

  // ── Quick counts for the summary chips (null dueDates guarded) ──
  const todayKey = toYMD(new Date());
  const overdueCount = filtered.filter((t) => t.status !== "done" && isOverdue(t.dueDate)).length;
  const dueTodayCount = filtered.filter((t) => {
    if (t.status === "done" || !t.dueDate) return false;
    const d = parseDate(t.dueDate);
    return !!d && toYMD(d) === todayKey;
  }).length;
  const completedCount = filtered.filter((t) => t.status === "done").length;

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
        <Select value={groupBy} onValueChange={setGroupBy}>
          <SelectTrigger className="w-full rounded-[4px] sm:w-40" aria-label="Group tasks by">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="none">No grouping</SelectItem>
            <SelectItem value="project">Group: project</SelectItem>
            <SelectItem value="status">Group: status</SelectItem>
            <SelectItem value="priority">Group: priority</SelectItem>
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

      {/* Summary: count + quick chips */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <span>
          {filtered.length} of {tasks.length} tasks
        </span>
        {overdueCount > 0 && (
          <span
            className="rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold"
            style={{ backgroundColor: "#FDE7E9", color: DANGER }}
          >
            {overdueCount} overdue
          </span>
        )}
        <span
          className="rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold"
          style={{ backgroundColor: "#FFF4CE", color: "#806B00" }}
        >
          {dueTodayCount} due today
        </span>
        <span
          className="rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold"
          style={{ backgroundColor: "#DFF6DD", color: SUCCESS }}
        >
          {completedCount} completed
        </span>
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
      ) : taskGroups ? (
        <div className="space-y-4">
          {taskGroups.map((g) => (
            <div key={g.key} className="space-y-1.5">
              <div className="sticky top-0 z-10 flex items-center gap-2 rounded-[4px] border border-border/60 bg-background/95 px-2 py-1.5 backdrop-blur-sm">
                <span
                  className={g.square ? "h-2 w-2 rounded-[2px]" : "h-2 w-2 rounded-full"}
                  style={{ backgroundColor: g.color || NEUTRAL }}
                />
                <span className="text-xs font-semibold text-muted-foreground">
                  {g.dim} — {g.label}
                </span>
                <span className="rounded-full bg-muted px-1.5 py-0 text-[9px] font-normal">
                  {g.items.length}
                </span>
              </div>
              {g.items.map(renderTaskRow)}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1.5">{filtered.map(renderTaskRow)}</div>
      )}
    </div>
  );
}

// ---------- Milestone status chip helpers (shared by Milestones & Timeline) ----------
function msChipStyle(closed: boolean, overdue: boolean): React.CSSProperties {
  if (closed) return { backgroundColor: "#DFF6DD", color: SUCCESS };
  if (overdue) return { backgroundColor: "#FDE7E9", color: DANGER };
  return { backgroundColor: "#FFF4CE", color: "#806B00" };
}

function msChipLabel(closed: boolean, overdue: boolean) {
  return closed ? "closed" : overdue ? "overdue" : "open";
}

// ============================================================
// MILESTONES TAB — Overview (analytics) + Details (per project)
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
  const [view, setView] = useState<"overview" | "details">("overview");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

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

  // ── Overall stats across ALL milestones (null dueDates guarded) ──
  const stats = useMemo(() => {
    const closed = milestones.filter((m) => m.status === "closed" || m.status === "done").length;
    const open = milestones.length - closed;
    const overdue = milestones.filter(
      (m) => m.status !== "closed" && m.status !== "done" && isOverdue(m.dueDate)
    ).length;
    const startOfToday = new Date().setHours(0, 0, 0, 0);
    const limit = startOfToday + 30 * 24 * 60 * 60 * 1000;
    const dueSoon = milestones.filter((m) => {
      if (m.status === "closed" || m.status === "done") return false;
      const d = parseDate(m.dueDate);
      if (!d) return false;
      const t = d.getTime();
      return t >= startOfToday && t <= limit;
    }).length;
    return { total: milestones.length, closed, open, overdue, dueSoon };
  }, [milestones]);

  // Donut segments — overdue ⊂ open, so every milestone is counted exactly once
  const donut = useMemo(
    () => [
      { label: "Overdue", value: stats.overdue, color: DANGER },
      { label: "Open", value: Math.max(0, stats.open - stats.overdue), color: WARNING },
      { label: "Closed", value: stats.closed, color: SUCCESS },
    ],
    [stats]
  );

  // ── Milestones per month: next 12 months from the earliest upcoming month ──
  const monthBars = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of milestones) {
      const d = parseDate(m.dueDate);
      if (!d) continue;
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      counts[k] = (counts[k] || 0) + 1;
    }
    const now = new Date();
    const base = new Date(now.getFullYear(), now.getMonth(), 1);
    let earliest: Date | null = null;
    for (const m of milestones) {
      const d = parseDate(m.dueDate);
      if (!d) continue;
      const md = new Date(d.getFullYear(), d.getMonth(), 1);
      if (md.getTime() >= base.getTime() && (earliest === null || md.getTime() < earliest.getTime())) {
        earliest = md;
      }
    }
    const bars: { key: string; label: string; count: number }[] = [];
    const cur = new Date((earliest || base).getTime());
    for (let i = 0; i < 12; i++) {
      const k = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}`;
      bars.push({
        key: k,
        label: cur.toLocaleDateString("en-US", { month: "short" }),
        count: counts[k] || 0,
      });
      cur.setMonth(cur.getMonth() + 1);
    }
    return bars;
  }, [milestones]);

  // ── Per-project milestone summaries (all projects, 0 totals included) ──
  const projectSummaries = useMemo(() => {
    return projects.map((p) => {
      const ms = milestones.filter((m) => m.projectId === p.id);
      const closed = ms.filter((m) => m.status === "closed" || m.status === "done").length;
      const overdue = ms.filter(
        (m) => m.status !== "closed" && m.status !== "done" && isOverdue(m.dueDate)
      ).length;
      return { project: p, total: ms.length, closed, overdue };
    });
  }, [projects, milestones]);
  const withMilestones = useMemo(
    () => projectSummaries.filter((s) => s.total > 0),
    [projectSummaries]
  );

  // ── Auto-select the first project for the Details panel ──
  useEffect(() => {
    if (projects.length === 0) return;
    if (!selectedProjectId || !projects.some((p) => p.id === selectedProjectId)) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  // ── Milestones of the selected project, sorted by due date (nulls last) ──
  const projectMilestones = useMemo(() => {
    if (!selectedProjectId) return [];
    return [...milestones]
      .filter((m) => m.projectId === selectedProjectId)
      .sort((a, b) => {
        const ta = parseDate(a.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        const tb = parseDate(b.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        return ta - tb;
      });
  }, [milestones, selectedProjectId]);

  const selectedProject = selectedProjectId
    ? projects.find((p) => p.id === selectedProjectId) || null
    : null;
  const selMeta = selectedProject
    ? PROJECT_STATUS_META[selectedProject.status] || PROJECT_STATUS_META.planning
    : null;
  const selStats =
    (selectedProject && projectSummaries.find((s) => s.project.id === selectedProject.id)) ||
    { total: 0, closed: 0, overdue: 0 };

  // Donut geometry (r=40 → circumference 2πr); offsets computed with a plain loop
  const DONUT_R = 40;
  const DONUT_C = 2 * Math.PI * DONUT_R;
  const donutSegments: { label: string; value: number; color: string; dash: number; offset: number }[] = [];
  let donutAcc = 0;
  for (const s of donut) {
    if (s.value <= 0) continue;
    const dash = (s.value / Math.max(1, stats.total)) * DONUT_C;
    donutSegments.push({ ...s, dash, offset: donutAcc });
    donutAcc += dash;
  }

  const maxMonthCount = Math.max(1, ...monthBars.map((b) => b.count));

  const openNewMilestone = () => {
    setProjectId("");
    setAddOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Top bar: badges left · view switcher + New Milestone right */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="rounded-[4px] text-[10px]">
            {stats.open} open
          </Badge>
          {stats.overdue > 0 && (
            <Badge className="rounded-[4px] text-[10px]" style={{ backgroundColor: `${DANGER}15`, color: DANGER }}>
              {stats.overdue} overdue
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setView("overview")}
              aria-pressed={view === "overview"}
              className={`inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                view === "overview"
                  ? "text-white"
                  : "border border-border text-muted-foreground hover:bg-muted/40 hover:text-foreground"
              }`}
              style={view === "overview" ? { backgroundColor: PROJECTS_PURPLE } : undefined}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Overview
            </button>
            <button
              type="button"
              onClick={() => setView("details")}
              aria-pressed={view === "details"}
              className={`inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                view === "details"
                  ? "text-white"
                  : "border border-border text-muted-foreground hover:bg-muted/40 hover:text-foreground"
              }`}
              style={view === "details" ? { backgroundColor: PROJECTS_PURPLE } : undefined}
            >
              <ListChecks className="h-3.5 w-3.5" />
              Details
            </button>
          </div>
          <Button
            size="sm"
            className="rounded-[4px] text-white"
            style={{ backgroundColor: PROJECTS_PURPLE }}
            onClick={openNewMilestone}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            New Milestone
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-[4px]" />
          ))}
        </div>
      ) : view === "overview" ? (
        stats.total === 0 ? (
          <EmptyState
            icon={Flag}
            title="No milestones scheduled"
            desc="Track key dates and releases with milestones."
            action={
              <Button size="sm" variant="outline" className="rounded-[4px]" onClick={openNewMilestone}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add milestone
              </Button>
            }
          />
        ) : (
          <>
            {/* KPI row */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <KpiCard label="Total milestones" value={stats.total} icon={Flag} color={PROJECTS_PURPLE} sub="across all projects" />
              <KpiCard label="Open" value={stats.open} icon={CircleDot} color={WARNING} sub="not yet closed" />
              <KpiCard
                label="Closed"
                value={stats.closed}
                icon={CheckCircle2}
                color={SUCCESS}
                sub={`${stats.total ? Math.round((stats.closed / stats.total) * 100) : 0}% complete`}
              />
              <KpiCard label="Overdue" value={stats.overdue} icon={AlertTriangle} color={DANGER} sub="past due, still open" />
              <KpiCard label="Due next 30 days" value={stats.dueSoon} icon={CalendarClock} color={INFO} sub="open & upcoming" />
            </div>

            {/* Charts row */}
            <div className="grid gap-4 md:grid-cols-2">
              {/* Status donut (pure SVG, stroke-dasharray) */}
              <Card className="rounded-[4px]">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Status breakdown</CardTitle>
                  <CardDescription className="text-xs">Every milestone, counted once</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center gap-6">
                  <div className="relative h-36 w-36 shrink-0">
                    <svg
                      viewBox="0 0 100 100"
                      className="h-36 w-36 -rotate-90"
                      role="img"
                      aria-label="Milestone status donut chart"
                    >
                      <circle
                        cx="50"
                        cy="50"
                        r={DONUT_R}
                        fill="none"
                        strokeWidth="13"
                        stroke="currentColor"
                        className="text-muted-foreground/15"
                      />
                      {donutSegments.map((s) => (
                        <circle
                          key={s.label}
                          cx="50"
                          cy="50"
                          r={DONUT_R}
                          fill="none"
                          strokeWidth="13"
                          stroke={s.color}
                          strokeDasharray={`${s.dash} ${DONUT_C - s.dash}`}
                          strokeDashoffset={-s.offset}
                        />
                      ))}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold tracking-tight">{stats.total}</span>
                      <span className="text-[10px] text-muted-foreground">total</span>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    {donut.map((s) => (
                      <div key={s.label} className="flex items-center gap-2 text-xs">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: s.color }} />
                        <span className="min-w-0 flex-1 text-muted-foreground">{s.label}</span>
                        <span className="font-semibold">{s.value}</span>
                        <span className="w-8 text-right text-[10px] text-muted-foreground">
                          {stats.total ? Math.round((s.value / stats.total) * 100) : 0}%
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Milestones by month */}
              <Card className="rounded-[4px]">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Milestones by month</CardTitle>
                  <CardDescription className="text-xs">Due dates over the next 12 months</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end gap-1.5">
                    {monthBars.map((b) => (
                      <div key={b.key} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                        <span
                          className="text-[9px] font-semibold"
                          style={{ color: b.count ? PROJECTS_PURPLE : undefined }}
                        >
                          {b.count || ""}
                        </span>
                        <div className="flex h-28 w-full items-end justify-center">
                          <div
                            className={`w-full max-w-6 rounded-t-[2px] transition-all ${b.count ? "" : "bg-muted/40"}`}
                            style={{
                              height: `${Math.max(b.count ? 10 : 3, (b.count / maxMonthCount) * 100)}%`,
                              backgroundColor: b.count ? PROJECTS_PURPLE : undefined,
                            }}
                            title={`${b.label}: ${b.count} milestone${b.count === 1 ? "" : "s"}`}
                          />
                        </div>
                        <span className="text-[9px] uppercase tracking-wide text-muted-foreground">{b.label}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Per-project completion */}
            <Card className="rounded-[4px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Per-project completion</CardTitle>
                <CardDescription className="text-xs">Closed milestones vs. total, per project</CardDescription>
              </CardHeader>
              <CardContent>
                {withMilestones.length === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground">No project milestones yet</div>
                ) : (
                  <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                    {withMilestones.map((s) => (
                      <div key={s.project.id} className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: s.project.color }} />
                          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{s.project.key}</span>
                          <span className="min-w-0 flex-1 truncate font-medium">{s.project.name}</span>
                          {s.overdue > 0 && (
                            <span
                              className="shrink-0 rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                              style={{ backgroundColor: "#FDE7E9", color: DANGER }}
                            >
                              {s.overdue} overdue
                            </span>
                          )}
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {s.closed}/{s.total} closed
                          </span>
                        </div>
                        <Progress
                          value={(s.closed / s.total) * 100}
                          className="h-1.5 rounded-[4px]"
                          style={{ "--progress-color": s.project.color } as React.CSSProperties}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )
      ) : (
        /* ── Details: left project panel + right full details ── */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
          {/* Left panel */}
          <Card className="rounded-[4px]">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-sm font-semibold">Projects</CardTitle>
              <Badge variant="outline" className="rounded-[4px] text-[10px]">
                {projects.length}
              </Badge>
            </CardHeader>
            <CardContent className="p-2">
              {projects.length === 0 ? (
                <div className="px-2 py-6 text-center text-xs text-muted-foreground">No projects yet</div>
              ) : (
                <div className="max-h-[560px] space-y-1 overflow-y-auto">
                  {projectSummaries.map((s) => {
                    const selected = s.project.id === selectedProjectId;
                    return (
                      <button
                        key={s.project.id}
                        type="button"
                        onClick={() => setSelectedProjectId(s.project.id)}
                        aria-pressed={selected}
                        className={`w-full rounded-[4px] px-2 py-2 text-left transition-colors ${
                          selected ? "bg-muted/60" : "hover:bg-muted/30"
                        } ${s.total === 0 ? "opacity-60" : ""}`}
                        style={{ borderLeft: `2px solid ${selected ? s.project.color : "transparent"}` }}
                      >
                        <div className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: s.project.color }} />
                          <span className="min-w-0 flex-1 truncate text-xs font-medium">{s.project.name}</span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {s.closed}/{s.total}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 pl-[18px]">
                          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{s.project.key}</span>
                          <Progress
                            value={s.total ? (s.closed / s.total) * 100 : 0}
                            className="h-0.5 flex-1 rounded-[2px]"
                            style={{ "--progress-color": s.project.color } as React.CSSProperties}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Right panel */}
          <Card className="rounded-[4px]">
            {!selectedProject ? (
              <CardContent className="p-6">
                <EmptyState
                  icon={FolderKanban}
                  title="No project selected"
                  desc="Create a project to start tracking milestones."
                />
              </CardContent>
            ) : (
              <>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]"
                        style={{ backgroundColor: `${selectedProject.color}15` }}
                      >
                        <Flag className="h-4 w-4" style={{ color: selectedProject.color }} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold tracking-tight">{selectedProject.name}</h3>
                          <span className="font-mono text-[10px] text-muted-foreground">{selectedProject.key}</span>
                          {selMeta && (
                            <span
                              className="rounded-[4px] px-1.5 py-0.5 text-[9px] font-semibold"
                              style={{ backgroundColor: selMeta.bg, color: selMeta.color }}
                            >
                              {selMeta.label}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[10px] text-muted-foreground">
                          {selStats.closed} of {selStats.total} milestones closed
                          {selStats.overdue > 0 ? ` · ${selStats.overdue} overdue` : ""}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 shrink-0 rounded-[4px] text-xs"
                      onClick={() => {
                        setProjectId(selectedProject.id);
                        setAddOpen(true);
                      }}
                    >
                      <Plus className="mr-1 h-3 w-3" />
                      Add milestone
                    </Button>
                  </div>
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[10px]">
                      <span className="text-muted-foreground">Milestone completion</span>
                      <span className="font-semibold">
                        {selStats.total ? Math.round((selStats.closed / selStats.total) * 100) : 0}%
                      </span>
                    </div>
                    <Progress
                      value={selStats.total ? (selStats.closed / selStats.total) * 100 : 0}
                      className="h-1.5 rounded-[4px]"
                      style={{ "--progress-color": selectedProject.color } as React.CSSProperties}
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {projectMilestones.length === 0 ? (
                    <div className="rounded-[4px] border border-dashed border-border/70 bg-muted/20 px-4 py-8 text-center">
                      <p className="text-sm font-medium">No milestones in this project</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">Add one to start tracking key dates.</p>
                    </div>
                  ) : (
                    <div className="max-h-[440px] space-y-1.5 overflow-y-auto pr-1">
                      {projectMilestones.map((m) => {
                        const closed = m.status === "closed" || m.status === "done";
                        const mOverdue = !closed && isOverdue(m.dueDate);
                        return (
                          <div
                            key={m.id}
                            className="flex cursor-pointer items-start gap-3 rounded-[4px] border border-border bg-card p-2.5 transition-all hover:shadow-sm"
                            title={closed ? "Click to reopen" : "Click to mark closed"}
                            onClick={() => toggleMut.mutate({ id: m.id, status: closed ? "open" : "closed" })}
                          >
                            {closed ? (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: SUCCESS }} />
                            ) : (
                              <CircleDot className="mt-0.5 h-4 w-4 shrink-0" style={{ color: mOverdue ? DANGER : WARNING }} />
                            )}
                            <div className="min-w-0 flex-1">
                              <div
                                className={`truncate text-sm font-medium ${closed ? "text-muted-foreground line-through" : ""}`}
                              >
                                {m.title}
                              </div>
                              {m.description && (
                                <div className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">
                                  {m.description}
                                </div>
                              )}
                              <div className="mt-1 flex items-center gap-1.5">
                                {m.dueDate && (
                                  <span
                                    className={`flex items-center gap-0.5 text-[10px] ${mOverdue ? "font-semibold" : "text-muted-foreground"}`}
                                    style={{ color: mOverdue ? DANGER : undefined }}
                                  >
                                    <Calendar className="h-2.5 w-2.5" />
                                    {fmtDate(m.dueDate)}
                                  </span>
                                )}
                                {mOverdue && (
                                  <span
                                    className="rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                                    style={{ backgroundColor: "#FDE7E9", color: DANGER }}
                                  >
                                    overdue
                                  </span>
                                )}
                              </div>
                            </div>
                            <span
                              className="inline-flex shrink-0 items-center rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                              style={msChipStyle(closed, mOverdue)}
                            >
                              {msChipLabel(closed, mOverdue)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </>
            )}
          </Card>
        </div>
      )}

      <MilestoneFormPage
        open={addOpen}
        onOpenChange={setAddOpen}
        projectId={projectId}
        projects={projects}
        projectIdRequired={!projectId}
        onPickProject={setProjectId}
        onSubmit={(body) => createMut.mutate(body)}
        loading={createMut.isPending}
      />
    </div>
  );
}

// ============================================================
// TIMELINE TAB — Gantt / Calendar / List / Milestones modes
// ============================================================
const TIMELINE_MODES: {
  id: "gantt" | "calendar" | "list" | "milestones";
  title: string;
  desc: string;
  icon: any;
}[] = [
  { id: "gantt", title: "Gantt view", desc: "Project bars across the schedule with a today marker.", icon: GanttChart },
  { id: "calendar", title: "Calendar view", desc: "Milestones & project dates on a month grid.", icon: CalendarDays },
  { id: "list", title: "List view", desc: "Every date event in one chronological list.", icon: List },
  { id: "milestones", title: "Milestones view", desc: "Milestone-only timeline sorted by due date.", icon: Flag },
];

export function TimelineTab({ projects, loading }: { projects: any[]; loading: boolean }) {
  const milestonesQ = useQuery({
    queryKey: ["projects-milestones-all"],
    queryFn: () => api.get<{ items: any[] }>("/api/ms/milestones"),
  });
  const milestones = milestonesQ.data?.items || [];

  const [mode, setMode] = useState<"gantt" | "calendar" | "list" | "milestones">("gantt");
  const [calRef, setCalRef] = useState(() => new Date());

  // Month-grouped milestones (Upcoming Milestones card in gantt mode)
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

  // ── Calendar lookups: milestones by day ──
  const msByDay = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const m of milestones) {
      const d = parseDate(m.dueDate);
      if (!d) continue;
      const k = toYMD(d);
      if (!map[k]) map[k] = [];
      map[k].push(m);
    }
    return map;
  }, [milestones]);

  // ── Calendar lookups: project start/due dates by day ──
  const projByDay = useMemo(() => {
    const map: Record<string, { project: any; kind: "start" | "due" }[]> = {};
    const push = (d: Date | null, project: any, kind: "start" | "due") => {
      if (!d) return;
      const k = toYMD(d);
      if (!map[k]) map[k] = [];
      map[k].push({ project, kind });
    };
    for (const p of projects) {
      push(parseDate(p.startDate), p, "start");
      push(parseDate(p.dueDate), p, "due");
    }
    return map;
  }, [projects]);

  // ── Calendar cells (Monday-start month grid) ──
  const calCells = useMemo(() => {
    const y = calRef.getFullYear();
    const mo = calRef.getMonth();
    const first = new Date(y, mo, 1);
    const gridStart = startOfWeek(first);
    const daysInMonth = new Date(y, mo + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7;
    const total = Math.ceil((lead + daysInMonth) / 7) * 7;
    const cells: { date: Date; inMonth: boolean }[] = [];
    for (let i = 0; i < total; i++) {
      const d = addDays(gridStart, i);
      cells.push({ date: d, inMonth: d.getMonth() === mo });
    }
    return cells;
  }, [calRef]);

  // ── List mode: every date event, grouped by month ──
  const listGroups = useMemo(() => {
    const evts: {
      date: Date;
      kind: "start" | "due" | "milestone";
      label: string;
      sub: string;
      projectKey?: string;
      projectColor?: string;
      overdue?: boolean;
      closed?: boolean;
    }[] = [];
    for (const p of projects) {
      const s = parseDate(p.startDate);
      if (s) {
        evts.push({ date: s, kind: "start", label: p.name, sub: "Project start", projectKey: p.key, projectColor: p.color });
      }
      const dd = parseDate(p.dueDate);
      if (dd) {
        evts.push({
          date: dd,
          kind: "due",
          label: p.name,
          sub: "Project due",
          projectKey: p.key,
          projectColor: p.color,
          overdue: p.status !== "completed" && isOverdue(p.dueDate),
        });
      }
    }
    for (const m of milestones) {
      const d = parseDate(m.dueDate);
      if (!d) continue;
      const closed = m.status === "closed" || m.status === "done";
      evts.push({
        date: d,
        kind: "milestone",
        label: m.title,
        sub: m.projectName || "Milestone",
        projectKey: m.projectKey,
        projectColor: m.projectColor,
        overdue: !closed && isOverdue(m.dueDate),
        closed,
      });
    }
    evts.sort((a, b) => a.date.getTime() - b.date.getTime());
    const map: Record<string, typeof evts> = {};
    for (const e of evts) {
      const k = `${e.date.getFullYear()}-${String(e.date.getMonth() + 1).padStart(2, "0")}`;
      if (!map[k]) map[k] = [];
      map[k].push(e);
    }
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [projects, milestones]);

  // ── Milestones mode: sorted by due date (nulls last) ──
  const sortedMilestones = useMemo(() => {
    return [...milestones].sort((a, b) => {
      const ta = parseDate(a.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const tb = parseDate(b.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return ta - tb;
    });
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
  const todayKey = toYMD(today);
  const ranges = projects
    .filter((p) => p.startDate && p.dueDate)
    .map((p) => ({ ...p, start: parseDate(p.startDate)!, due: parseDate(p.dueDate)! }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const minStart = ranges.length ? new Date(Math.min(...ranges.map((r) => r.start.getTime()))) : today;
  const maxDue = ranges.length ? new Date(Math.max(...ranges.map((r) => r.due.getTime()))) : today;
  const span = Math.max(1, maxDue.getTime() - minStart.getTime());
  const todayPct = ((today.getTime() - minStart.getTime()) / span) * 100;

  // Month labels evenly spread across the gantt range (sampled when very long)
  let ganttMonths: string[] = [];
  if (ranges.length > 0) {
    const labels: string[] = [];
    const cur = new Date(minStart.getFullYear(), minStart.getMonth(), 1);
    let guard = 0;
    while (cur.getTime() <= maxDue.getTime() && guard < 240) {
      labels.push(cur.toLocaleDateString("en-US", { month: "short" }));
      cur.setMonth(cur.getMonth() + 1);
      guard++;
    }
    if (labels.length > 12) {
      const step = Math.ceil(labels.length / 12);
      ganttMonths = labels.filter((_, i) => i % step === 0);
      if (ganttMonths[ganttMonths.length - 1] !== labels[labels.length - 1]) {
        ganttMonths.push(labels[labels.length - 1]);
      }
    } else {
      ganttMonths = labels;
    }
  }

  const hasCalData = projects.some((p) => p.startDate || p.dueDate) || milestones.length > 0;
  const activeMode = TIMELINE_MODES.find((m) => m.id === mode) || TIMELINE_MODES[0];

  return (
    <div className="space-y-4">
      {/* View mode toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">View</span>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Timeline view mode">
          {TIMELINE_MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                title={m.title}
                aria-label={m.title}
                aria-pressed={active}
                onClick={() => setMode(m.id)}
                className={`flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors ${
                  active
                    ? "text-white"
                    : "border border-border bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                }`}
                style={active ? { backgroundColor: PROJECTS_PURPLE } : undefined}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </div>
        <span className="text-[10px] text-muted-foreground">{activeMode.desc}</span>
      </div>

      {mode === "gantt" && (
        <>
          <Card className="rounded-[4px]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Project Timelines</CardTitle>
              <CardDescription className="text-xs">Start → due date for every project</CardDescription>
            </CardHeader>
            <CardContent>
              {ranges.length === 0 ? (
                <EmptyState icon={CalendarDays} title="No projects with start & due dates" />
              ) : (
                <div>
                  {/* Month header strip */}
                  <div className="mb-2 flex justify-between text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                    {ganttMonths.map((label, i) => (
                      <span key={`${label}-${i}`}>{label}</span>
                    ))}
                  </div>
                  <div className="relative pt-4">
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
                    {/* Today marker */}
                    {todayPct >= 0 && todayPct <= 100 && (
                      <div
                        className="pointer-events-none absolute bottom-0 top-0 z-10 w-px"
                        style={{ left: `${todayPct}%`, backgroundColor: DANGER }}
                      >
                        <span
                          className="absolute left-1 top-0 whitespace-nowrap rounded-[2px] px-1 text-[9px] font-semibold"
                          style={{ backgroundColor: `${DANGER}12`, color: DANGER }}
                        >
                          Today
                        </span>
                      </div>
                    )}
                  </div>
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
                                    style={msChipStyle(closed, mOverdue)}
                                  >
                                    {msChipLabel(closed, mOverdue)}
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
        </>
      )}

      {mode === "calendar" && (
        <Card className="rounded-[4px]">
          <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 rounded-[4px] p-0"
                aria-label="Previous month"
                onClick={() => setCalRef(new Date(calRef.getFullYear(), calRef.getMonth() - 1, 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 rounded-[4px] p-0"
                aria-label="Next month"
                onClick={() => setCalRef(new Date(calRef.getFullYear(), calRef.getMonth() + 1, 1))}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
            <CardTitle className="text-sm font-semibold">
              {calRef.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              className="h-7 rounded-[4px] text-xs"
              onClick={() => setCalRef(new Date())}
            >
              Today
            </Button>
          </CardHeader>
          <CardContent>
            {!hasCalData ? (
              <EmptyState
                icon={CalendarDays}
                title="Nothing on the calendar"
                desc="Add project dates or milestones to see them here."
              />
            ) : (
              <>
                <div className="mb-1 grid grid-cols-7 gap-1">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                    <div
                      key={d}
                      className="text-center text-[9px] font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {calCells.map((c) => {
                    const dayKey = toYMD(c.date);
                    const ms = msByDay[dayKey] || [];
                    const pevts = projByDay[dayKey] || [];
                    const chips = [
                      ...ms.map((m) => ({ key: `m-${m.id}`, label: m.title, color: m.projectColor || PROJECTS_PURPLE })),
                      ...pevts.map((e, i) => ({
                        key: `p-${e.kind}-${i}`,
                        label: `${e.kind === "start" ? "Start" : "Due"}: ${e.project.name}`,
                        color: e.project.color || NEUTRAL,
                      })),
                    ];
                    const isToday = dayKey === todayKey;
                    return (
                      <div
                        key={dayKey}
                        className={`min-h-[76px] rounded-[4px] border p-1 ${
                          c.inMonth ? "border-border/70 bg-card" : "border-border/40 bg-muted/20 opacity-60"
                        }`}
                        style={
                          isToday
                            ? { borderColor: PROJECTS_PURPLE, boxShadow: `inset 0 0 0 1px ${PROJECTS_PURPLE}40` }
                            : undefined
                        }
                      >
                        <div className="mb-0.5 flex items-center justify-between">
                          <span className={`text-[10px] font-semibold ${c.inMonth ? "" : "text-muted-foreground/60"}`}>
                            {c.date.getDate()}
                          </span>
                          {isToday && (
                            <span
                              className="rounded-[2px] px-1 text-[8px] font-bold"
                              style={{ backgroundColor: PROJECTS_PURPLE, color: "#fff" }}
                            >
                              Today
                            </span>
                          )}
                        </div>
                        <div className="space-y-0.5">
                          {chips.slice(0, 3).map((ch) => (
                            <div
                              key={ch.key}
                              className="flex min-w-0 items-center gap-1 rounded-[2px] px-1 py-[1px]"
                              style={{ backgroundColor: `${ch.color}12` }}
                              title={ch.label}
                            >
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: ch.color }} />
                              <span className="truncate text-[9px] leading-tight">{ch.label}</span>
                            </div>
                          ))}
                          {chips.length > 3 && (
                            <div className="px-1 text-[8px] font-semibold text-muted-foreground">
                              +{chips.length - 3} more
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {mode === "list" && (
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Chronological list</CardTitle>
            <CardDescription className="text-xs">
              Project start/due dates & milestone due dates, earliest first
            </CardDescription>
          </CardHeader>
          <CardContent>
            {listGroups.length === 0 ? (
              <EmptyState
                icon={List}
                title="No dated items yet"
                desc="Add project dates or milestones to build the timeline."
              />
            ) : (
              <div className="max-h-[560px] space-y-4 overflow-y-auto pr-1">
                {listGroups.map(([month, evts]) => {
                  const d = parseDate(`${month}-01`)!;
                  return (
                    <div key={month}>
                      <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {d.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                        <span className="rounded-full bg-muted px-1.5 py-0 text-[9px] font-normal">{evts.length}</span>
                      </div>
                      <div className="space-y-1.5">
                        {evts.map((e, i) => (
                          <div
                            key={`${e.kind}-${i}`}
                            className="flex items-center gap-3 rounded-[4px] border bg-card p-2"
                            style={e.overdue ? { borderColor: `${DANGER}55` } : undefined}
                          >
                            {e.kind === "start" ? (
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px]"
                                style={{ backgroundColor: `${e.projectColor || NEUTRAL}15` }}
                              >
                                <Play className="h-3.5 w-3.5" style={{ color: e.projectColor || NEUTRAL }} />
                              </span>
                            ) : e.kind === "milestone" ? (
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px]"
                                style={{ backgroundColor: e.closed ? "#DFF6DD" : e.overdue ? "#FDE7E9" : "#FFF4CE" }}
                              >
                                <CheckCircle2
                                  className="h-3.5 w-3.5"
                                  style={{ color: e.closed ? SUCCESS : e.overdue ? DANGER : "#806B00" }}
                                />
                              </span>
                            ) : (
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px]"
                                style={{ backgroundColor: `${e.projectColor || NEUTRAL}15` }}
                              >
                                <Calendar className="h-3.5 w-3.5" style={{ color: e.projectColor || NEUTRAL }} />
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <div
                                className={`truncate text-sm font-medium ${e.closed ? "text-muted-foreground line-through" : ""}`}
                              >
                                {e.label}
                              </div>
                              <div className="text-[10px] text-muted-foreground">{e.sub}</div>
                            </div>
                            {e.projectKey && (
                              <span
                                className="shrink-0 rounded-[2px] px-1 py-0 text-[9px] font-bold text-white"
                                style={{ backgroundColor: e.projectColor || NEUTRAL }}
                              >
                                {e.projectKey}
                              </span>
                            )}
                            <div className="shrink-0 text-right">
                              <div
                                className={`text-[10px] font-medium ${e.overdue ? "" : "text-muted-foreground"}`}
                                style={{ color: e.overdue ? DANGER : undefined }}
                              >
                                {fmtDate(e.date)}
                              </div>
                              {e.overdue && (
                                <span
                                  className="inline-flex items-center rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                                  style={{ backgroundColor: "#FDE7E9", color: DANGER }}
                                >
                                  overdue
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {mode === "milestones" && (
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Milestone timeline</CardTitle>
            <CardDescription className="text-xs">All milestones sorted by due date</CardDescription>
          </CardHeader>
          <CardContent>
            {sortedMilestones.length === 0 ? (
              <EmptyState icon={Flag} title="No milestones scheduled" />
            ) : (
              <div className="relative max-h-[560px] space-y-3 overflow-y-auto py-1 pl-4 pr-1">
                <div className="absolute bottom-1 left-[5px] top-1 w-px bg-border" />
                {sortedMilestones.map((m) => {
                  const closed = m.status === "closed" || m.status === "done";
                  const mOverdue = !closed && isOverdue(m.dueDate);
                  return (
                    <div key={m.id} className="relative">
                      <span
                        className="absolute -left-4 top-3 h-2.5 w-2.5 rounded-full ring-2 ring-background"
                        style={{ backgroundColor: closed ? SUCCESS : mOverdue ? DANGER : WARNING }}
                      />
                      <div className="flex items-center gap-3 rounded-[4px] border border-border bg-card p-2">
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
                        <div className="shrink-0 text-right">
                          <div
                            className={`text-[10px] font-medium ${mOverdue ? "" : "text-muted-foreground"}`}
                            style={{ color: mOverdue ? DANGER : undefined }}
                          >
                            {fmtDate(m.dueDate)}
                          </div>
                          <span
                            className="inline-flex items-center rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                            style={msChipStyle(closed, mOverdue)}
                          >
                            {msChipLabel(closed, mOverdue)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
