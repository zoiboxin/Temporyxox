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
import { Progress } from "@/components/ui/progress";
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
  CheckSquare,
  Plus,
  Search,
  Calendar,
  Flag,
  MoreHorizontal,
  GripVertical,
  LayoutGrid,
  List as ListIcon,
  Trash2,
  Pencil,
  User,
  Clock,
  AlertCircle,
  CheckCircle2,
  CircleDot,
  Filter,
  X,
} from "lucide-react";
import { ModuleHeader } from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";

type Priority = "low" | "medium" | "high" | "critical";
type Status = "todo" | "in-progress" | "review" | "done";

interface Task {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  assignee: { name: string; initials: string; color: string };
  dueDate: string;
  tags: string[];
  subtasks: { id: string; title: string; done: boolean }[];
  createdAt: string;
}

const COLUMNS: { id: Status; label: string; color: string; icon: any }[] = [
  { id: "todo", label: "To Do", color: "#605E5C", icon: CircleDot },
  { id: "in-progress", label: "In Progress", color: "#0078D4", icon: Clock },
  { id: "review", label: "Review", color: "#FFB900", icon: AlertCircle },
  { id: "done", label: "Done", color: "#107C10", icon: CheckCircle2 },
];

const PRIORITY_COLORS: Record<Priority, string> = {
  low: "#605E5C",
  medium: "#0078D4",
  high: "#FFB900",
  critical: "#A4262C",
};

const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

const ASSIGNEES = [
  { name: "Aisha Khan", initials: "AK", color: "#0078D4" },
  { name: "Bilal Rahman", initials: "BR", color: "#5C2D91" },
  { name: "Chen Wei", initials: "CW", color: "#107C10" },
  { name: "Diego Santos", initials: "DS", color: "#D83B01" },
  { name: "Eva Müller", initials: "EM", color: "#008575" },
  { name: "Farah Aziz", initials: "FA", color: "#A4262C" },
];

const TAG_COLORS: Record<string, string> = {
  frontend: "#0078D4",
  backend: "#5C2D91",
  design: "#D83B01",
  bug: "#A4262C",
  feature: "#107C10",
  urgent: "#FFB900",
  docs: "#605E5C",
  api: "#008575",
};

const mockTasks: Task[] = [
  {
    id: "t1",
    title: "Implement OAuth2 login flow",
    description: "Add Google + Microsoft providers using NextAuth.",
    status: "in-progress",
    priority: "high",
    assignee: ASSIGNEES[0],
    dueDate: "2025-12-15",
    tags: ["frontend", "feature"],
    subtasks: [
      { id: "s1", title: "Wire NextAuth config", done: true },
      { id: "s2", title: "Add Google provider", done: true },
      { id: "s3", title: "Add Microsoft provider", done: false },
    ],
    createdAt: "2025-12-01",
  },
  {
    id: "t2",
    title: "Fix payment webhook race condition",
    description: "Stripe webhook sometimes fires twice. Add idempotency.",
    status: "todo",
    priority: "critical",
    assignee: ASSIGNEES[1],
    dueDate: "2025-12-10",
    tags: ["backend", "bug", "urgent"],
    subtasks: [
      { id: "s4", title: "Reproduce in staging", done: false },
      { id: "s5", title: "Add idempotency key", done: false },
    ],
    createdAt: "2025-12-05",
  },
  {
    id: "t3",
    title: "Design new dashboard sidebar",
    description: "Reduce visual clutter, add module switcher.",
    status: "review",
    priority: "medium",
    assignee: ASSIGNEES[2],
    dueDate: "2025-12-12",
    tags: ["design"],
    subtasks: [
      { id: "s6", title: "Mood board", done: true },
      { id: "s7", title: "Wireframes", done: true },
      { id: "s8", title: "High-fidelity mockup", done: true },
    ],
    createdAt: "2025-11-28",
  },
  {
    id: "t4",
    title: "Write API documentation",
    description: "Document all REST endpoints for /api/v1.",
    status: "todo",
    priority: "low",
    assignee: ASSIGNEES[3],
    dueDate: "2025-12-20",
    tags: ["docs", "api"],
    subtasks: [],
    createdAt: "2025-12-03",
  },
  {
    id: "t5",
    title: "Migrate database to Postgres",
    description: "Switch from SQLite to Postgres for production.",
    status: "done",
    priority: "high",
    assignee: ASSIGNEES[4],
    dueDate: "2025-11-30",
    tags: ["backend", "feature"],
    subtasks: [
      { id: "s9", title: "Provision RDS", done: true },
      { id: "s10", title: "Update schema", done: true },
      { id: "s11", title: "Migrate data", done: true },
    ],
    createdAt: "2025-11-10",
  },
  {
    id: "t6",
    title: "Add dark mode toggle",
    description: "Persist theme preference in localStorage.",
    status: "done",
    priority: "low",
    assignee: ASSIGNEES[5],
    dueDate: "2025-12-02",
    tags: ["frontend", "feature"],
    subtasks: [],
    createdAt: "2025-11-25",
  },
  {
    id: "t7",
    title: "Set up CI/CD pipeline",
    description: "GitHub Actions: lint, test, build, deploy.",
    status: "in-progress",
    priority: "medium",
    assignee: ASSIGNEES[0],
    dueDate: "2025-12-18",
    tags: ["backend", "feature"],
    subtasks: [
      { id: "s12", title: "Lint job", done: true },
      { id: "s13", title: "Test job", done: false },
      { id: "s14", title: "Deploy job", done: false },
    ],
    createdAt: "2025-12-04",
  },
  {
    id: "t8",
    title: "Implement rate limiting",
    description: "Protect auth endpoints from brute-force.",
    status: "review",
    priority: "high",
    assignee: ASSIGNEES[1],
    dueDate: "2025-12-14",
    tags: ["backend", "feature", "urgent"],
    subtasks: [
      { id: "s15", title: "Pick library", done: true },
      { id: "s16", title: "Wire middleware", done: true },
    ],
    createdAt: "2025-12-02",
  },
];

export function TasksModule() {
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [detailTask, setDetailTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // Listen for the global toolbar "primary action" event.
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "tasks") {
        setEditing(null);
        setDialogOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase()))
        return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (assigneeFilter !== "all" && t.assignee.name !== assigneeFilter)
        return false;
      return true;
    });
  }, [tasks, search, priorityFilter, assigneeFilter]);

  const byStatus = (s: Status) => filtered.filter((t) => t.status === s);

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === "done").length;
    const progress = total > 0 ? Math.round((done / total) * 100) : 0;
    return {
      total,
      todo: tasks.filter((t) => t.status === "todo").length,
      inProgress: tasks.filter((t) => t.status === "in-progress").length,
      review: tasks.filter((t) => t.status === "review").length,
      done,
      progress,
      overdue: tasks.filter(
        (t) => t.status !== "done" && new Date(t.dueDate) < new Date()
      ).length,
    };
  }, [tasks]);

  const handleDragStart = (e: DragStartEvent) => {
    setActiveId(String(e.active.id));
  };

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const taskId = String(e.active.id);
    const target = e.over?.id as Status | undefined;
    if (!target || !COLUMNS.some((c) => c.id === target)) return;
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: target } : t))
    );
    const t = tasks.find((x) => x.id === taskId);
    if (t && t.status !== target) {
      toast.success(`Moved "${t.title}" to ${COLUMNS.find((c) => c.id === target)?.label}`);
    }
  };

  const handleSave = (data: Partial<Task>) => {
    if (editing) {
      setTasks((prev) =>
        prev.map((t) => (t.id === editing.id ? { ...t, ...data } as Task : t))
      );
      toast.success("Task updated");
    } else {
      const newTask: Task = {
        id: `t${Date.now()}`,
        title: data.title || "Untitled task",
        description: data.description || "",
        status: (data.status as Status) || "todo",
        priority: (data.priority as Priority) || "medium",
        assignee: data.assignee || ASSIGNEES[0],
        dueDate: data.dueDate || new Date().toISOString().slice(0, 10),
        tags: data.tags || [],
        subtasks: [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setTasks((prev) => [newTask, ...prev]);
      toast.success("Task created");
    }
    setDialogOpen(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    toast.success("Task deleted");
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, done: !s.done } : s
              ),
            }
          : t
      )
    );
  };

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : null;

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={CheckSquare}
        accent="#107C10"
        title="Tasks"
        description="Kanban board & task management with priorities, assignees and due dates."
        actions={
          <>
            <div className="flex rounded-[4px] border border-[#EDEBE9] bg-card p-0.5">
              <button
                onClick={() => setView("kanban")}
                className={cn(
                  "flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs font-medium",
                  view === "kanban"
                    ? "bg-[#0078D4] text-white"
                    : "text-[#605E5C] hover:text-[#323130]"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Board
              </button>
              <button
                onClick={() => setView("list")}
                className={cn(
                  "flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs font-medium",
                  view === "list"
                    ? "bg-[#0078D4] text-white"
                    : "text-[#605E5C] hover:text-[#323130]"
                )}
              >
                <ListIcon className="h-3.5 w-3.5" /> List
              </button>
            </div>
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
              className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]"
            >
              <Plus className="h-4 w-4" /> New Task
            </Button>
          </>
        }
      />

      {/* Stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Total", value: stats.total, color: "#0078D4" },
          { label: "To Do", value: stats.todo, color: "#605E5C" },
          { label: "In Progress", value: stats.inProgress, color: "#0078D4" },
          { label: "Review", value: stats.review, color: "#FFB900" },
          { label: "Done", value: stats.done, color: "#107C10" },
          { label: "Overdue", value: stats.overdue, color: "#A4262C" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-[4px] border border-[#EDEBE9] bg-card p-3"
          >
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {s.label}
            </div>
            <div className="mt-1 text-2xl font-bold" style={{ color: s.color }}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <Card className="mb-4 rounded-[4px] border-[#EDEBE9]">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: "#323130" }}>
              Overall completion
            </span>
            <span className="text-sm font-bold text-[#107C10]">{stats.progress}%</span>
          </div>
          <Progress value={stats.progress} className="mt-2 h-2" />
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-[4px] border-[#EDEBE9] pl-8"
          />
        </div>
        <Select value={priorityFilter} onValueChange={(v: any) => setPriorityFilter(v)}>
          <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]">
            <Flag className="mr-1 h-3.5 w-3.5" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
          </SelectContent>
        </Select>
        <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
          <SelectTrigger className="w-[160px] rounded-[4px] border-[#EDEBE9]">
            <User className="mr-1 h-3.5 w-3.5" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All assignees</SelectItem>
            {ASSIGNEES.map((a) => (
              <SelectItem key={a.name} value={a.name}>
                {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(priorityFilter !== "all" || assigneeFilter !== "all" || search) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setPriorityFilter("all");
              setAssigneeFilter("all");
              setSearch("");
            }}
            className="rounded-[4px]"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </div>

      {/* Board / List */}
      {view === "kanban" ? (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((col) => {
              const items = byStatus(col.id);
              return (
                <KanbanColumn
                  key={col.id}
                  column={col}
                  items={items}
                  onEdit={(t) => {
                    setEditing(t);
                    setDialogOpen(true);
                  }}
                  onDelete={handleDelete}
                  onOpen={setDetailTask}
                  onToggleSubtask={handleToggleSubtask}
                />
              );
            })}
          </div>
          <DragOverlay>
            {activeTask ? (
              <div className="w-full max-w-[280px] rotate-2 opacity-90">
                <TaskCard
                  task={activeTask}
                  onEdit={() => {}}
                  onDelete={() => {}}
                  onOpen={() => {}}
                  onToggleSubtask={() => {}}
                  dragging
                />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <TaskListView
          tasks={filtered}
          onEdit={(t) => {
            setEditing(t);
            setDialogOpen(true);
          }}
          onDelete={handleDelete}
          onOpen={setDetailTask}
        />
      )}

      {/* Add/Edit Dialog */}
      <TaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSave={handleSave}
      />

      {/* Detail Drawer */}
      <TaskDetailDialog
        task={detailTask}
        onOpenChange={(o) => !o && setDetailTask(null)}
        onToggleSubtask={handleToggleSubtask}
      />
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Kanban Column
// ────────────────────────────────────────────────────────────────────────────
function KanbanColumn({
  column,
  items,
  onEdit,
  onDelete,
  onOpen,
  onToggleSubtask,
}: {
  column: { id: Status; label: string; color: string; icon: any };
  items: Task[];
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
  onOpen: (t: Task) => void;
  onToggleSubtask: (taskId: string, subId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const Icon = column.icon;
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex max-h-[calc(100vh-340px)] min-h-[200px] flex-col rounded-[4px] border bg-[#FAF9F8] transition-colors",
        isOver ? "border-[#0078D4] bg-[#DEECF9]" : "border-[#EDEBE9]"
      )}
    >
      <div className="flex items-center justify-between border-b border-[#EDEBE9] p-3">
        <div className="flex items-center gap-2">
          <span
            className="flex h-5 w-5 items-center justify-center rounded-[3px]"
            style={{ backgroundColor: column.color }}
          >
            <Icon className="h-3 w-3 text-white" />
          </span>
          <span className="text-sm font-semibold" style={{ color: "#323130" }}>
            {column.label}
          </span>
          <Badge
            variant="secondary"
            className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]"
          >
            {items.length}
          </Badge>
        </div>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-2">
        <AnimatePresence>
          {items.map((t) => (
            <DraggableTask
              key={t.id}
              task={t}
              onEdit={onEdit}
              onDelete={onDelete}
              onOpen={onOpen}
              onToggleSubtask={onToggleSubtask}
            />
          ))}
        </AnimatePresence>
        {items.length === 0 ? (
          <div className="flex h-20 items-center justify-center rounded-[4px] border border-dashed border-[#EDEBE9] text-xs text-muted-foreground">
            Drop tasks here
          </div>
        ) : null}
      </div>
    </div>
  );
}

function DraggableTask({
  task,
  onEdit,
  onDelete,
  onOpen,
  onToggleSubtask,
}: {
  task: Task;
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
  onOpen: (t: Task) => void;
  onToggleSubtask: (taskId: string, subId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
  });
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.15 }}
      ref={setNodeRef}
      {...attributes}
      className={cn(isDragging && "opacity-30")}
    >
      <TaskCard
        task={task}
        onEdit={onEdit}
        onDelete={onDelete}
        onOpen={onOpen}
        onToggleSubtask={onToggleSubtask}
        dragHandle={listeners}
      />
    </motion.div>
  );
}

function TaskCard({
  task,
  onEdit,
  onDelete,
  onOpen,
  onToggleSubtask,
  dragging,
  dragHandle,
}: {
  task: Task;
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
  onOpen: (t: Task) => void;
  onToggleSubtask: (taskId: string, subId: string) => void;
  dragging?: boolean;
  dragHandle?: any;
}) {
  const done = task.subtasks.filter((s) => s.done).length;
  const overdue =
    task.status !== "done" && new Date(task.dueDate) < new Date();
  return (
    <div
      className={cn(
        "group cursor-pointer rounded-[4px] border border-[#EDEBE9] bg-card p-3 shadow-sm transition-shadow hover:shadow-md",
        dragging && "shadow-lg"
      )}
      onClick={() => onOpen(task)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="cursor-grab text-[#605E5C] hover:text-[#323130]"
            {...(dragHandle || {})}
            onClick={(e) => e.stopPropagation()}
            aria-label="Drag handle"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: PRIORITY_COLORS[task.priority] }}
            title={`Priority: ${PRIORITY_LABELS[task.priority]}`}
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="opacity-0 transition-opacity group-hover:opacity-100"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="h-3.5 w-3.5 text-[#605E5C]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="rounded-[4px]">
            <DropdownMenuItem onClick={() => onEdit(task)}>
              <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onDelete(task.id)}
              className="text-[#A4262C]"
            >
              <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <h4 className="mt-2 text-sm font-medium leading-tight" style={{ color: "#323130" }}>
        {task.title}
      </h4>
      {task.description ? (
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
          {task.description}
        </p>
      ) : null}
      {task.tags.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-[3px] px-1.5 py-0.5 text-[10px] font-medium"
              style={{
                backgroundColor: `${TAG_COLORS[tag] || "#605E5C"}20`,
                color: TAG_COLORS[tag] || "#605E5C",
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}
      {task.subtasks.length > 0 ? (
        <div className="mt-2">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span>
              Subtasks {done}/{task.subtasks.length}
            </span>
          </div>
          <Progress value={(done / task.subtasks.length) * 100} className="mt-0.5 h-1" />
        </div>
      ) : null}
      <div className="mt-2 flex items-center justify-between">
        <div
          className={cn(
            "flex items-center gap-1 text-[10px]",
            overdue ? "text-[#A4262C]" : "text-muted-foreground"
          )}
        >
          <Calendar className="h-3 w-3" />
          {new Date(task.dueDate).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })}
        </div>
        <Avatar className="h-5 w-5 border border-white">
          <AvatarFallback
            className="rounded-full text-[9px] font-bold text-white"
            style={{ backgroundColor: task.assignee.color }}
          >
            {task.assignee.initials}
          </AvatarFallback>
        </Avatar>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// List View
// ────────────────────────────────────────────────────────────────────────────
function TaskListView({
  tasks,
  onEdit,
  onDelete,
  onOpen,
}: {
  tasks: Task[];
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
  onOpen: (t: Task) => void;
}) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Task</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Priority</th>
                <th className="px-3 py-2 font-medium">Assignee</th>
                <th className="px-3 py-2 font-medium">Due</th>
                <th className="px-3 py-2 font-medium">Tags</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                const overdue =
                  t.status !== "done" && new Date(t.dueDate) < new Date();
                return (
                  <tr
                    key={t.id}
                    className="cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]"
                    onClick={() => onOpen(t)}
                  >
                    <td className="px-3 py-2.5">
                      <div className="font-medium" style={{ color: "#323130" }}>
                        {t.title}
                      </div>
                      <div className="text-xs text-muted-foreground line-clamp-1">
                        {t.description}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge
                        variant="secondary"
                        className="rounded-[3px]"
                        style={{
                          backgroundColor: `${
                            COLUMNS.find((c) => c.id === t.status)?.color
                          }20`,
                          color: COLUMNS.find((c) => c.id === t.status)?.color,
                        }}
                      >
                        {COLUMNS.find((c) => c.id === t.status)?.label}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: PRIORITY_COLORS[t.priority] }}
                        />
                        <span className="text-xs">{PRIORITY_LABELS[t.priority]}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarFallback
                            className="rounded-full text-[10px] font-bold text-white"
                            style={{ backgroundColor: t.assignee.color }}
                          >
                            {t.assignee.initials}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs">{t.assignee.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          "text-xs",
                          overdue ? "font-medium text-[#A4262C]" : "text-muted-foreground"
                        )}
                      >
                        {new Date(t.dueDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {t.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-[3px] px-1.5 py-0.5 text-[10px]"
                            style={{
                              backgroundColor: `${TAG_COLORS[tag] || "#605E5C"}20`,
                              color: TAG_COLORS[tag] || "#605E5C",
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            onClick={(e) => e.stopPropagation()}
                            className="text-[#605E5C] hover:text-[#323130]"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-[4px]">
                          <DropdownMenuItem onClick={() => onEdit(t)}>
                            <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onDelete(t.id)}
                            className="text-[#A4262C]"
                          >
                            <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">
                    <Filter className="mx-auto mb-2 h-6 w-6" />
                    No tasks match your filters.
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
// Add/Edit Dialog
// ────────────────────────────────────────────────────────────────────────────
function TaskDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Task | null;
  onSave: (data: Partial<Task>) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<Status>("todo");
  const [priority, setPriority] = useState<Priority>("medium");
  const [assigneeIdx, setAssigneeIdx] = useState(0);
  const [dueDate, setDueDate] = useState("");
  const [tags, setTags] = useState("");

  useEffect(() => {
    if (open) {
      setTitle(editing?.title || "");
      setDescription(editing?.description || "");
      setStatus(editing?.status || "todo");
      setPriority(editing?.priority || "medium");
      const idx = ASSIGNEES.findIndex((a) => a.name === editing?.assignee?.name);
      setAssigneeIdx(idx >= 0 ? idx : 0);
      setDueDate(editing?.dueDate || new Date().toISOString().slice(0, 10));
      setTags(editing?.tags.join(", ") || "");
    }
  }, [open, editing]);

  const handleSubmit = () => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    onSave({
      title,
      description,
      status,
      priority,
      assignee: ASSIGNEES[assigneeIdx],
      dueDate,
      tags: tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Task" : "New Task"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Update the details of this task."
              : "Create a new task and assign it to a team member."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Title *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Implement login flow"
              className="rounded-[4px]"
            />
          </div>
          <div>
            <Label className="text-xs">Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Add more details..."
              className="rounded-[4px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Status</Label>
              <Select value={status} onValueChange={(v: any) => setStatus(v)}>
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COLUMNS.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Priority</Label>
              <Select value={priority} onValueChange={(v: any) => setPriority(v)}>
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => (
                    <SelectItem key={p} value={p}>
                      <span className="flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: PRIORITY_COLORS[p] }}
                        />
                        {PRIORITY_LABELS[p]}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Assignee</Label>
              <Select
                value={String(assigneeIdx)}
                onValueChange={(v) => setAssigneeIdx(Number(v))}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSIGNEES.map((a, i) => (
                    <SelectItem key={a.name} value={String(i)}>
                      <span className="flex items-center gap-2">
                        <Avatar className="h-4 w-4">
                          <AvatarFallback
                            className="rounded-full text-[8px] font-bold text-white"
                            style={{ backgroundColor: a.color }}
                          >
                            {a.initials}
                          </AvatarFallback>
                        </Avatar>
                        {a.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Due Date</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="rounded-[4px]"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs">Tags (comma-separated)</Label>
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="frontend, bug, urgent"
              className="rounded-[4px]"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-[4px]"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]"
          >
            {editing ? "Save Changes" : "Create Task"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Detail Drawer
// ────────────────────────────────────────────────────────────────────────────
function TaskDetailDialog({
  task,
  onOpenChange,
  onToggleSubtask,
}: {
  task: Task | null;
  onOpenChange: (o: boolean) => void;
  onToggleSubtask: (taskId: string, subId: string) => void;
}) {
  if (!task) return null;
  const done = task.subtasks.filter((s) => s.done).length;
  return (
    <Dialog open={!!task} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="text-xl">{task.title}</DialogTitle>
          <DialogDescription>{task.description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Priority
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: PRIORITY_COLORS[task.priority] }}
                />
                {PRIORITY_LABELS[task.priority]}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Status
              </div>
              <div className="mt-1">
                <Badge
                  variant="secondary"
                  className="rounded-[3px]"
                  style={{
                    backgroundColor: `${
                      COLUMNS.find((c) => c.id === task.status)?.color
                    }20`,
                    color: COLUMNS.find((c) => c.id === task.status)?.color,
                  }}
                >
                  {COLUMNS.find((c) => c.id === task.status)?.label}
                </Badge>
              </div>
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Assignee
              </div>
              <div className="mt-1 flex items-center gap-2">
                <Avatar className="h-6 w-6">
                  <AvatarFallback
                    className="rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: task.assignee.color }}
                  >
                    {task.assignee.initials}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm">{task.assignee.name}</span>
              </div>
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Due Date
              </div>
              <div className="mt-1 flex items-center gap-1 text-sm">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(task.dueDate).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </div>
            </div>
          </div>
          {task.tags.length > 0 ? (
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Tags
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {task.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[3px] px-1.5 py-0.5 text-[10px] font-medium"
                    style={{
                      backgroundColor: `${TAG_COLORS[tag] || "#605E5C"}20`,
                      color: TAG_COLORS[tag] || "#605E5C",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          {task.subtasks.length > 0 ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Subtasks
                </div>
                <span className="text-xs text-muted-foreground">
                  {done}/{task.subtasks.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {task.subtasks.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => onToggleSubtask(task.id, s.id)}
                    className="flex w-full items-center gap-2 rounded-[3px] border border-[#EDEBE9] p-2 text-left hover:bg-[#FAF9F8]"
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 items-center justify-center rounded border",
                        s.done
                          ? "border-[#107C10] bg-[#107C10] text-white"
                          : "border-[#605E5C]"
                      )}
                    >
                      {s.done ? <CheckCircle2 className="h-3 w-3" /> : null}
                    </span>
                    <span
                      className={cn(
                        "text-sm",
                        s.done ? "text-muted-foreground line-through" : ""
                      )}
                    >
                      {s.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
