"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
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
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  KanbanSquare,
  CheckSquare,
  AlertTriangle,
  ListChecks,
  Plus,
  Search,
  Calendar,
  Flag,
  Bug,
  BookOpen,
  Layers,
  Clock,
  ArrowLeft,
  ChevronDown,
  CircleDot,
  CheckCircle2,
  Pause,
  Eye,
  CalendarDays,
} from "lucide-react";

// ---------- Constants ----------
const PROJECTS_PURPLE = "#5C2D91";
const SUCCESS = "#107C10";
const WARNING = "#FFB900";
const DANGER = "#A4262C";

const COLUMNS: { id: string; label: string; color: string; icon: any }[] = [
  { id: "todo", label: "To Do", color: "#605E5C", icon: CircleDot },
  { id: "in-progress", label: "In Progress", color: "#0078D4", icon: Clock },
  { id: "review", label: "Review", color: "#FFB900", icon: Eye },
  { id: "done", label: "Done", color: "#107C10", icon: CheckCircle2 },
  { id: "blocked", label: "Blocked", color: "#A4262C", icon: Pause },
];

const PRIORITY_META: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  low: { label: "Low", color: "#605E5C", bg: "#F3F2F1" },
  medium: { label: "Medium", color: "#0078D4", bg: "#DEECF9" },
  high: { label: "High", color: "#D83B01", bg: "#FDE7E9" },
  urgent: { label: "Urgent", color: "#A4262C", bg: "#FDE7E9" },
};

const TYPE_META: Record<string, { icon: any; color: string }> = {
  task: { icon: CheckSquare, color: "#0078D4" },
  bug: { icon: Bug, color: "#A4262C" },
  story: { icon: BookOpen, color: "#107C10" },
  epic: { icon: Layers, color: "#5C2D91" },
};

const PROJECT_STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  planning: { label: "Planning", color: "#0078D4", bg: "#DEECF9" },
  active: { label: "Active", color: "#107C10", bg: "#DFF6DD" },
  "on-hold": { label: "On Hold", color: "#FFB900", bg: "#FFF4CE" },
  completed: { label: "Completed", color: "#605E5C", bg: "#F3F2F1" },
  archived: { label: "Archived", color: "#605E5C", bg: "#F3F2F1" },
};

const PROJECT_COLORS = [
  "#5C2D91",
  "#0078D4",
  "#107C10",
  "#D83B01",
  "#6264A7",
  "#008575",
  "#A4262C",
];

// ---------- Helpers ----------
function fmtDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function isOverdue(dueDate?: string | Date | null) {
  if (!dueDate) return false;
  return new Date(dueDate).getTime() < Date.now();
}

function initials(name?: string | null) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function avatarColor(name?: string | null) {
  if (!name) return "#605E5C";
  const colors = [
    "#0078D4",
    "#107C10",
    "#D83B01",
    "#5C2D91",
    "#6264A7",
    "#008575",
    "#A4262C",
  ];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return colors[h % colors.length];
}

// ============================================================
// PROJECTS MODULE
// ============================================================
export function ProjectsModule() {
  const [tab, setTab] = useState("board");

  // ---- Queries ----
  const projectsQ = useQuery({
    queryKey: ["projects"],
    queryFn: () => api.get<{ items: any[] }>("/api/projects"),
  });
  const tasksQ = useQuery({
    queryKey: ["projects-tasks-all"],
    queryFn: () => api.get<{ items: any[] }>("/api/projects/tasks"),
  });

  const projects = projectsQ.data?.items || [];
  const tasks = tasksQ.data?.items || [];

  // ---- Stats ----
  const stats = useMemo(() => {
    const active = projects.filter((p) => p.status === "active").length;
    const totalTasks = tasks.length;
    const done = tasks.filter((t) => t.status === "done").length;
    const completionRate = totalTasks
      ? Math.round((done / totalTasks) * 100)
      : 0;
    const overdue = tasks.filter(
      (t) => t.status !== "done" && isOverdue(t.dueDate)
    ).length;
    return { active, totalTasks, completionRate, overdue };
  }, [projects, tasks]);

  const kpis = [
    {
      label: "Active Projects",
      value: stats.active,
      icon: KanbanSquare,
      color: PROJECTS_PURPLE,
      sub: `${projects.length} total`,
    },
    {
      label: "Total Tasks",
      value: stats.totalTasks,
      icon: ListChecks,
      color: "#0078D4",
      sub: "across projects",
    },
    {
      label: "Completion Rate",
      value: `${stats.completionRate}%`,
      icon: CheckCircle2,
      color: SUCCESS,
      sub: "tasks done",
    },
    {
      label: "Overdue Tasks",
      value: stats.overdue,
      icon: AlertTriangle,
      color: DANGER,
      sub: "needs attention",
    },
  ];

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-[4px]"
            style={{ backgroundColor: `${PROJECTS_PURPLE}15` }}
          >
            <KanbanSquare
              className="h-5 w-5"
              style={{ color: PROJECTS_PURPLE }}
            />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Plan, track & deliver projects with kanban boards, milestones &
              timelines.
            </p>
          </div>
        </div>
        <Button
          size="sm"
          className="rounded-[4px]"
          style={{ backgroundColor: PROJECTS_PURPLE }}
          onClick={() => setTab("projects")}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Project
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((kpi) => (
          <Card
            key={kpi.label}
            className="overflow-hidden rounded-[4px] border-border transition-all hover:shadow-md"
          >
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${kpi.color}15` }}
                >
                  <kpi.icon className="h-4 w-4" style={{ color: kpi.color }} />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight">
                {projectsQ.isLoading ? (
                  <Skeleton className="h-7 w-16 rounded-[4px]" />
                ) : (
                  kpi.value
                )}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">{kpi.label}</div>
              <div className="mt-1 text-[10px] text-muted-foreground/80">{kpi.sub}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="mt-5">
        <TabsList className="rounded-[4px] bg-muted/60 p-[3px]">
          <TabsTrigger value="board" className="rounded-[3px]">
            Board
          </TabsTrigger>
          <TabsTrigger value="projects" className="rounded-[3px]">
            Projects
          </TabsTrigger>
          <TabsTrigger value="timeline" className="rounded-[3px]">
            Timeline
          </TabsTrigger>
        </TabsList>

        <TabsContent value="board" className="mt-4">
          <BoardTab projects={projects} tasks={tasks} loading={tasksQ.isLoading} />
        </TabsContent>

        <TabsContent value="projects" className="mt-4">
          <ProjectsTab projects={projects} loading={projectsQ.isLoading} />
        </TabsContent>

        <TabsContent value="timeline" className="mt-4">
          <TimelineTab projects={projects} loading={projectsQ.isLoading} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============================================================
// BOARD TAB (Kanban with @dnd-kit)
// ============================================================
function BoardTab({
  projects,
  tasks,
  loading,
}: {
  projects: any[];
  tasks: any[];
  loading: boolean;
}) {
  const qc = useQueryClient();
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [addStatus, setAddStatus] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const filteredTasks = useMemo(() => {
    if (selectedProjectId === "all") return tasks;
    return tasks.filter((t) => t.projectId === selectedProjectId);
  }, [tasks, selectedProjectId]);

  const tasksByCol = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const c of COLUMNS) map[c.id] = [];
    for (const t of filteredTasks) {
      if (map[t.status]) map[t.status].push(t);
    }
    for (const c of COLUMNS) {
      map[c.id].sort((a, b) => (a.order || 0) - (b.order || 0));
    }
    return map;
  }, [filteredTasks]);

  const updateMut = useMutation({
    mutationFn: (body: { id: string; status: string }) =>
      api.patch("/api/projects/tasks", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects-tasks-all"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed to move task"),
  });

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }
  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;
    const taskId = String(active.id);
    const targetCol = String(over.id); // column id or task id

    // If over is a task, find which column it belongs to
    let newStatus = targetCol;
    if (!COLUMNS.find((c) => c.id === targetCol)) {
      const overTask = filteredTasks.find((t) => t.id === targetCol);
      if (overTask) newStatus = overTask.status;
      else return;
    }
    const task = filteredTasks.find((t) => t.id === taskId);
    if (!task || task.status === newStatus) return;

    updateMut.mutate({ id: taskId, status: newStatus });
    toast.success(`Moved to ${COLUMNS.find((c) => c.id === newStatus)?.label}`);
  }

  const activeTask = filteredTasks.find((t) => t.id === activeId);

  return (
    <div className="space-y-3">
      {/* Project selector */}
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={selectedProjectId}
          onValueChange={setSelectedProjectId}
        >
          <SelectTrigger className="w-full rounded-[4px] sm:w-64">
            <KanbanSquare
              className="mr-1.5 h-3.5 w-3.5"
              style={{ color: PROJECTS_PURPLE }}
            />
            <SelectValue placeholder="All projects" />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                <span
                  className="mr-2 inline-block h-2 w-2 rounded-[1px]"
                  style={{ backgroundColor: p.color }}
                />
                {p.name} ({p.key})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">
          {filteredTasks.length} tasks
        </Badge>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {COLUMNS.map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-[4px]" />
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col.id}
                col={col}
                tasks={tasksByCol[col.id] || []}
                onAddClick={() => setAddStatus(col.id)}
                projectId={
                  selectedProjectId === "all" ? "" : selectedProjectId
                }
                projects={projects}
              />
            ))}
          </div>
          <DragOverlay>
            {activeTask ? (
              <div className="rotate-2 opacity-90">
                <TaskCard task={activeTask} dragging />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <TaskFormDialog
        open={!!addStatus}
        onOpenChange={(o) => !o && setAddStatus(null)}
        defaultStatus={addStatus || "todo"}
        projectId={selectedProjectId === "all" ? "" : selectedProjectId}
        projects={projects}
      />
    </div>
  );
}

// ---------- Kanban column ----------
function KanbanColumn({
  col,
  tasks,
  onAddClick,
  projectId,
  projects,
}: {
  col: { id: string; label: string; color: string; icon: any };
  tasks: any[];
  onAddClick: () => void;
  projectId: string;
  projects: any[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id });
  return (
    <div
      ref={setNodeRef}
      className="flex flex-col rounded-[4px] border border-border bg-muted/30 transition-colors"
      style={{
        backgroundColor: isOver ? `${col.color}10` : undefined,
      }}
    >
      <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
        <div className="flex items-center gap-2">
          <col.icon className="h-3.5 w-3.5" style={{ color: col.color }} />
          <span className="text-sm font-semibold">{col.label}</span>
          <Badge
            variant="secondary"
            className="rounded-[4px] px-1.5 py-0 text-[9px]"
          >
            {tasks.length}
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 rounded-[4px] p-0"
          onClick={onAddClick}
          disabled={projectId === ""}
          title={projectId === "" ? "Select a project first" : "Add task"}
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>
      <ScrollArea className="max-h-[28rem] flex-1">
        <div className="space-y-2 p-2">
          {tasks.length === 0 ? (
            <div className="rounded-[4px] border border-dashed border-border/60 p-4 text-center text-[10px] text-muted-foreground">
              Drop tasks here
            </div>
          ) : (
            tasks.map((t) => <TaskCard key={t.id} task={t} />)
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

// ---------- Task card (draggable) ----------
function TaskCard({ task, dragging }: { task: any; dragging?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: task.id });
  const style: React.CSSProperties = {
    transform: transform
      ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
      : undefined,
    opacity: isDragging ? 0.4 : 1,
    cursor: dragging ? "grabbing" : "grab",
  };
  const pri = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const tmeta = TYPE_META[task.type] || TYPE_META.task;
  const overdue = task.status !== "done" && isOverdue(task.dueDate);
  const TypeIcon = tmeta.icon;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="group rounded-[4px] border border-border bg-background p-2.5 shadow-sm transition-all hover:border-foreground/20 hover:shadow-md"
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <TypeIcon
            className="h-3 w-3 shrink-0"
            style={{ color: tmeta.color }}
          />
          <span
            className="text-[9px] font-mono text-muted-foreground"
            title={task.project?.name}
          >
            {task.project?.key || "—"}
          </span>
        </div>
        <span
          className="inline-flex items-center gap-0.5 rounded-[2px] px-1 py-0 text-[9px] font-semibold"
          style={{ backgroundColor: pri.bg, color: pri.color }}
        >
          <Flag className="h-2.5 w-2.5" />
          {pri.label}
        </span>
      </div>
      <div className="line-clamp-2 text-xs font-medium leading-snug">
        {task.title}
      </div>
      {task.description && (
        <div className="mt-1 line-clamp-1 text-[10px] text-muted-foreground">
          {task.description}
        </div>
      )}
      <div className="mt-2 flex items-center justify-between">
        {task.dueDate ? (
          <span
            className={`flex items-center gap-1 text-[10px] ${
              overdue ? "font-semibold" : "text-muted-foreground"
            }`}
            style={{ color: overdue ? DANGER : undefined }}
          >
            <Calendar className="h-2.5 w-2.5" />
            {fmtDate(task.dueDate)}
            {overdue && " · overdue"}
          </span>
        ) : (
          <span />
        )}
        {task.assignee ? (
          <Avatar className="h-5 w-5">
            {task.assignee.avatarUrl && (
              <AvatarImage src={task.assignee.avatarUrl} />
            )}
            <AvatarFallback
              className="text-[8px] font-bold text-white"
              style={{ backgroundColor: avatarColor(task.assignee.name) }}
            >
              {initials(task.assignee.name)}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className="h-5 w-5 rounded-full border border-dashed border-border" />
        )}
      </div>
      {task.estimate != null && (
        <div className="mt-1.5 flex items-center gap-1 text-[9px] text-muted-foreground">
          <Clock className="h-2.5 w-2.5" />
          {task.spent || 0}h / {task.estimate}h
        </div>
      )}
    </div>
  );
}

// ============================================================
// PROJECTS TAB (grid + detail)
// ============================================================
function ProjectsTab({
  projects,
  loading,
}: {
  projects: any[];
  loading: boolean;
}) {
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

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
    return (
      <ProjectDetail
        projectId={detailId}
        onBack={() => setDetailId(null)}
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
          className="rounded-[4px]"
          style={{ backgroundColor: PROJECTS_PURPLE }}
          onClick={() => setAddOpen(true)}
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
          <div className="py-12 text-center">
            <KanbanSquare className="mx-auto h-8 w-8 text-muted-foreground/50" />
            <p className="mt-2 text-sm font-medium">No projects found</p>
            <p className="text-xs text-muted-foreground">
              Try a different search or create a new project.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <ProjectCard key={p.id} project={p} onOpen={() => setDetailId(p.id)} />
            ))}
          </div>
        )}
      </CardContent>

      <ProjectFormDialog open={addOpen} onOpenChange={setAddOpen} />
    </Card>
  );
}

// ---------- Project card ----------
function ProjectCard({
  project,
  onOpen,
}: {
  project: any;
  onOpen: () => void;
}) {
  const smeta = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.planning;
  const pri = PRIORITY_META[project.priority] || PRIORITY_META.medium;
  const overdue = isOverdue(project.dueDate) && project.status !== "completed";

  return (
    <div
      onClick={onOpen}
      className="cursor-pointer overflow-hidden rounded-[4px] border border-border bg-card transition-all hover:shadow-md"
    >
      {/* Color bar */}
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
              <div className="text-sm font-semibold leading-tight">
                {project.name}
              </div>
              <div className="text-[10px] text-muted-foreground">
                {project.taskCount || 0} tasks ·{" "}
                {project.milestoneCount || 0} milestones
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
          <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
            {project.description}
          </p>
        )}

        <div className="mt-3">
          <div className="mb-1 flex justify-between text-[10px]">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-semibold">
              {project.completionRate ?? project.progress}%
            </span>
          </div>
          <Progress
            value={project.completionRate ?? project.progress}
            className="h-1.5 rounded-[4px]"
            style={
              { "--progress-color": project.color } as React.CSSProperties
            }
          />
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span
            className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[9px] font-semibold"
            style={{ backgroundColor: pri.bg, color: pri.color }}
          >
            <Flag className="h-2.5 w-2.5" />
            {pri.label}
          </span>
          {project.dueDate && (
            <span
              className={`flex items-center gap-1 text-[10px] ${
                overdue ? "font-semibold" : "text-muted-foreground"
              }`}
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
  projectId,
  onBack,
}: {
  projectId: string;
  onBack: () => void;
}) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["project-detail", projectId],
    queryFn: () => api.get<{ item: any }>(`/api/projects/${projectId}`),
  });
  const project = data?.item;

  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [addMilestoneOpen, setAddMilestoneOpen] = useState(false);

  const msMut = useMutation({
    mutationFn: (body: any) => api.post("/api/projects/milestones", body),
    onSuccess: () => {
      toast.success("Milestone added");
      qc.invalidateQueries({ queryKey: ["project-detail", projectId] });
      setAddMilestoneOpen(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  const msStatusMut = useMutation({
    mutationFn: (body: any) =>
      api.patch("/api/projects/milestones", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-detail", projectId] });
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  if (isLoading || !project) {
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

  const tasks = project.tasks || [];
  const milestones = project.milestones || [];
  const smeta = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.planning;
  const pri = PRIORITY_META[project.priority] || PRIORITY_META.medium;

  return (
    <div className="space-y-4">
      {/* Back + header */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="rounded-[4px]"
          onClick={onBack}
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to projects
        </Button>
      </div>

      <Card className="overflow-hidden rounded-[4px]">
        <div className="h-1 w-full" style={{ backgroundColor: project.color }} />
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-[4px] text-xs font-bold text-white"
                style={{ backgroundColor: project.color }}
              >
                {project.key}
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight">{project.name}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{ backgroundColor: smeta.bg, color: smeta.color }}
                  >
                    {smeta.label}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{ backgroundColor: pri.bg, color: pri.color }}
                  >
                    <Flag className="h-2.5 w-2.5" />
                    {pri.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    · Due {fmtDate(project.dueDate)}
                  </span>
                </div>
                {project.description && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {project.description}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">
                {project.progress}%
              </div>
              <div className="text-[10px] text-muted-foreground">complete</div>
            </div>
          </div>

          <div className="mt-4">
            <Progress
              value={project.progress}
              className="h-2 rounded-[4px]"
              style={
                { "--progress-color": project.color } as React.CSSProperties
              }
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DetailStat label="Tasks" value={tasks.length} />
            <DetailStat
              label="Done"
              value={tasks.filter((t: any) => t.status === "done").length}
              color={SUCCESS}
            />
            <DetailStat
              label="In progress"
              value={tasks.filter((t: any) => t.status === "in-progress").length}
              color="#0078D4"
            />
            <DetailStat
              label="Blocked"
              value={tasks.filter((t: any) => t.status === "blocked").length}
              color={DANGER}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Tasks list */}
        <Card className="rounded-[4px] lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">
              Tasks ({tasks.length})
            </CardTitle>
            <Button
              size="sm"
              className="rounded-[4px]"
              style={{ backgroundColor: PROJECTS_PURPLE }}
              onClick={() => setAddTaskOpen(true)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add task
            </Button>
          </CardHeader>
          <CardContent>
            {tasks.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No tasks yet
              </div>
            ) : (
              <div className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
                {tasks.map((t: any) => {
                  const tmeta = TYPE_META[t.type] || TYPE_META.task;
                  const tpri = PRIORITY_META[t.priority] || PRIORITY_META.medium;
                  const overdue = t.status !== "done" && isOverdue(t.dueDate);
                  const TIcon = tmeta.icon;
                  return (
                    <div
                      key={t.id}
                      className="flex items-center gap-3 rounded-[4px] border border-border bg-card p-2.5"
                    >
                      <TIcon
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: tmeta.color }}
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate text-sm font-medium ${
                            t.status === "done"
                              ? "text-muted-foreground line-through"
                              : ""
                          }`}
                        >
                          {t.title}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                          <span
                            className="rounded-[2px] px-1 py-0 font-semibold"
                            style={{ backgroundColor: tpri.bg, color: tpri.color }}
                          >
                            {tpri.label}
                          </span>
                          {t.dueDate && (
                            <span
                              className={`flex items-center gap-0.5 ${
                                overdue ? "font-semibold" : ""
                              }`}
                              style={{ color: overdue ? DANGER : undefined }}
                            >
                              <Calendar className="h-2.5 w-2.5" />
                              {fmtDate(t.dueDate)}
                            </span>
                          )}
                        </div>
                      </div>
                      {t.assignee && (
                        <Avatar className="h-6 w-6">
                          {t.assignee.avatarUrl && (
                            <AvatarImage src={t.assignee.avatarUrl} />
                          )}
                          <AvatarFallback
                            className="text-[8px] font-bold text-white"
                            style={{
                              backgroundColor: avatarColor(t.assignee.name),
                            }}
                          >
                            {initials(t.assignee.name)}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Milestones */}
        <Card className="rounded-[4px]">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">
              Milestones
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              className="h-7 rounded-[4px]"
              onClick={() => setAddMilestoneOpen(true)}
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add
            </Button>
          </CardHeader>
          <CardContent>
            {milestones.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No milestones
              </div>
            ) : (
              <div className="relative space-y-3 pl-4">
                <div className="absolute bottom-1 left-[5px] top-1 w-px bg-border" />
                {milestones.map((m: any) => {
                  const closed = m.status === "closed";
                  const overdue = !closed && isOverdue(m.dueDate);
                  return (
                    <div key={m.id} className="relative">
                      <span
                        className="absolute -left-4 top-1 h-2.5 w-2.5 rounded-full ring-2 ring-background"
                        style={{
                          backgroundColor: closed ? SUCCESS : WARNING,
                        }}
                      />
                      <div
                        className="cursor-pointer rounded-[4px] border border-border bg-card p-2 transition-all hover:shadow-sm"
                        onClick={() =>
                          msStatusMut.mutate({
                            id: m.id,
                            status: closed ? "open" : "closed",
                          })
                        }
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-sm font-medium ${
                              closed ? "text-muted-foreground line-through" : ""
                            }`}
                          >
                            {m.title}
                          </span>
                          {closed ? (
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              style={{ color: SUCCESS }}
                            />
                          ) : (
                            <CircleDot
                              className="h-3.5 w-3.5"
                              style={{ color: WARNING }}
                            />
                          )}
                        </div>
                        {m.dueDate && (
                          <div
                            className={`mt-1 flex items-center gap-1 text-[10px] ${
                              overdue ? "font-semibold" : "text-muted-foreground"
                            }`}
                            style={{ color: overdue ? DANGER : undefined }}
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

      <TaskFormDialog
        open={addTaskOpen}
        onOpenChange={setAddTaskOpen}
        defaultStatus="todo"
        projectId={projectId}
        projects={[project]}
      />

      <MilestoneFormDialog
        open={addMilestoneOpen}
        onOpenChange={setAddMilestoneOpen}
        projectId={projectId}
        onSubmit={(body) => msMut.mutate(body)}
        loading={msMut.isPending}
      />
    </div>
  );
}

function DetailStat({
  label,
  value,
  color,
}: {
  label: string;
  value: number | string;
  color?: string;
}) {
  return (
    <div className="rounded-[4px] border border-border bg-muted/30 p-3">
      <div className="text-xl font-bold" style={{ color }}>
        {value}
      </div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}

// ============================================================
// TIMELINE TAB
// ============================================================
function TimelineTab({
  projects,
  loading,
}: {
  projects: any[];
  loading: boolean;
}) {
  const [milestonesQ] = useMilestonesQuery();

  const milestones = milestonesQ.data?.items || [];

  // Group by month
  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const m of milestones) {
      const d = m.dueDate ? new Date(m.dueDate) : new Date();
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

  // Compute project timeline ranges (start → due)
  const today = new Date();
  const ranges = projects
    .filter((p) => p.startDate && p.dueDate)
    .map((p) => ({
      ...p,
      start: new Date(p.startDate),
      due: new Date(p.dueDate),
    }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  // Find earliest start & latest due
  const minStart = ranges.length
    ? new Date(Math.min(...ranges.map((r) => r.start.getTime())))
    : today;
  const maxDue = ranges.length
    ? new Date(Math.max(...ranges.map((r) => r.due.getTime())))
    : today;
  const span = Math.max(
    1,
    maxDue.getTime() - minStart.getTime()
  );

  return (
    <div className="space-y-4">
      {/* Gantt-like project timeline */}
      <Card className="rounded-[4px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Project Timelines
          </CardTitle>
        </CardHeader>
        <CardContent>
          {ranges.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No projects with start & due dates
            </div>
          ) : (
            <div className="space-y-3">
              {ranges.map((r) => {
                const left = ((r.start.getTime() - minStart.getTime()) / span) * 100;
                const width = Math.max(
                  2,
                  ((r.due.getTime() - r.start.getTime()) / span) * 100
                );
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
                        style={{
                          left: `${left}%`,
                          width: `${width}%`,
                          backgroundColor: r.color,
                          opacity: 0.85,
                        }}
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

      {/* Milestones by month */}
      <Card className="rounded-[4px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Upcoming Milestones
          </CardTitle>
        </CardHeader>
        <CardContent>
          {milestonesQ.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
              ))}
            </div>
          ) : grouped.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No milestones scheduled
            </div>
          ) : (
            <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
              {grouped.map(([month, items]) => {
                const d = new Date(month + "-01");
                return (
                  <div key={month}>
                    <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {d.toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                      })}
                    </div>
                    <div className="space-y-1.5">
                      {items.map((m) => {
                        const closed = m.status === "closed";
                        const overdue =
                          !closed && isOverdue(m.dueDate);
                        return (
                          <div
                            key={m.id}
                            className="flex items-center gap-3 rounded-[4px] border border-border bg-card p-2"
                          >
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] text-[9px] font-bold text-white"
                              style={{
                                backgroundColor: m.project?.color || PROJECTS_PURPLE,
                              }}
                            >
                              {m.project?.key || "—"}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div
                                className={`truncate text-sm font-medium ${
                                  closed
                                    ? "text-muted-foreground line-through"
                                    : ""
                                }`}
                              >
                                {m.title}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {m.project?.name || ""}
                              </div>
                            </div>
                            <div className="text-right">
                              <div
                                className={`text-[10px] font-medium ${
                                  overdue ? "" : "text-muted-foreground"
                                }`}
                                style={{ color: overdue ? DANGER : undefined }}
                              >
                                {fmtDate(m.dueDate)}
                              </div>
                              <span
                                className="inline-flex items-center rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                                style={
                                  closed
                                    ? {
                                        backgroundColor: "#DFF6DD",
                                        color: SUCCESS,
                                      }
                                    : {
                                        backgroundColor: "#FFF4CE",
                                        color: "#806B00",
                                      }
                                }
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

// small hook wrapper to keep code tidy
function useMilestonesQuery() {
  return useQuery({
    queryKey: ["projects-milestones-all"],
    queryFn: () => api.get<{ items: any[] }>("/api/projects/milestones"),
  });
}

// ============================================================
// TASK FORM DIALOG
// ============================================================
function TaskFormDialog({
  open,
  onOpenChange,
  defaultStatus,
  projectId,
  projects,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  defaultStatus: string;
  projectId: string;
  projects: any[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<any>({
    projectId: "",
    title: "",
    description: "",
    status: "todo",
    priority: "medium",
    type: "task",
    assigneeId: "",
    dueDate: "",
    estimate: "",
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
        assigneeId: "",
        dueDate: "",
        estimate: "",
      });
    }
  }, [open, defaultStatus, projectId]);

  const mut = useMutation({
    mutationFn: (body: any) => api.post("/api/projects/tasks", body),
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
          <DialogDescription>
            Add a task to a project board.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
          <div className="space-y-1">
            <Label className="text-xs">Project *</Label>
            <Select
              value={form.projectId}
              onValueChange={(v) => setForm({ ...form, projectId: v })}
            >
              <SelectTrigger className="rounded-[4px]">
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    <span
                      className="mr-2 inline-block h-2 w-2 rounded-[1px]"
                      style={{ backgroundColor: p.color }}
                    />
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
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              rows={2}
              className="rounded-[4px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {COLUMNS.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Priority</Label>
              <Select
                value={form.priority}
                onValueChange={(v) => setForm({ ...form, priority: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {Object.entries(PRIORITY_META).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm({ ...form, type: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {Object.entries(TYPE_META).map(([k]) => (
                    <SelectItem key={k} value={k} className="capitalize">
                      {k}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Due date</Label>
              <Input
                type="date"
                value={form.dueDate}
                onChange={(e) =>
                  setForm({ ...form, dueDate: e.target.value })
                }
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Estimate (hours)</Label>
            <Input
              type="number"
              value={form.estimate}
              onChange={(e) =>
                setForm({ ...form, estimate: e.target.value })
              }
              placeholder="e.g. 8"
              className="rounded-[4px]"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-[4px]"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="rounded-[4px]"
            style={{ backgroundColor: PROJECTS_PURPLE }}
            disabled={!form.projectId || !form.title || mut.isPending}
            onClick={() =>
              mut.mutate({
                ...form,
                estimate: form.estimate ? Number(form.estimate) : null,
                dueDate: form.dueDate || null,
                assigneeId: form.assigneeId || null,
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
// PROJECT FORM DIALOG
// ============================================================
function ProjectFormDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<any>({
    name: "",
    key: "",
    description: "",
    status: "planning",
    priority: "medium",
    startDate: "",
    dueDate: "",
    budget: "",
    color: PROJECT_COLORS[0],
  });

  useEffect(() => {
    if (open) {
      setForm({
        name: "",
        key: "",
        description: "",
        status: "planning",
        priority: "medium",
        startDate: "",
        dueDate: "",
        budget: "",
        color: PROJECT_COLORS[0],
      });
    }
  }, [open]);

  const mut = useMutation({
    mutationFn: (body: any) => api.post("/api/projects", body),
    onSuccess: () => {
      toast.success("Project created");
      qc.invalidateQueries({ queryKey: ["projects"] });
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-[4px]">
        <DialogHeader>
          <DialogTitle>New Project</DialogTitle>
          <DialogDescription>
            Set up a new project workspace.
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
                    key: e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, "")
                      .slice(0, 5),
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
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              rows={2}
              className="rounded-[4px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {Object.entries(PROJECT_STATUS_META).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Priority</Label>
              <Select
                value={form.priority}
                onValueChange={(v) => setForm({ ...form, priority: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {Object.entries(PRIORITY_META).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v.label}
                    </SelectItem>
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
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Due date</Label>
              <Input
                type="date"
                value={form.dueDate}
                onChange={(e) =>
                  setForm({ ...form, dueDate: e.target.value })
                }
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
                onChange={(e) =>
                  setForm({ ...form, budget: e.target.value })
                }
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
                      outline:
                        form.color === c
                          ? `2px solid ${c}`
                          : "none",
                      outlineOffset: "2px",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-[4px]"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="rounded-[4px]"
            style={{ backgroundColor: PROJECTS_PURPLE }}
            disabled={!form.name || mut.isPending}
            onClick={() =>
              mut.mutate({
                ...form,
                budget: form.budget ? Number(form.budget) : null,
                startDate: form.startDate || null,
                dueDate: form.dueDate || null,
              })
            }
          >
            {mut.isPending ? "Creating…" : "Create project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// MILESTONE FORM DIALOG
// ============================================================
function MilestoneFormDialog({
  open,
  onOpenChange,
  projectId,
  onSubmit,
  loading,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  projectId: string;
  onSubmit: (body: any) => void;
  loading: boolean;
}) {
  const [form, setForm] = useState<any>({
    title: "",
    description: "",
    dueDate: "",
    status: "open",
  });

  useEffect(() => {
    if (open) {
      setForm({ title: "", description: "", dueDate: "", status: "open" });
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-[4px]">
        <DialogHeader>
          <DialogTitle>New Milestone</DialogTitle>
          <DialogDescription>
            Add a milestone to track key dates.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-1">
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
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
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
                onChange={(e) =>
                  setForm({ ...form, dueDate: e.target.value })
                }
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-[4px]"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="rounded-[4px]"
            style={{ backgroundColor: PROJECTS_PURPLE }}
            disabled={!form.title || loading}
            onClick={() =>
              onSubmit({
                projectId,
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
