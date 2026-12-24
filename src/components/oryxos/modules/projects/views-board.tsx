"use client";

// ============================================================
// Projects module — Board view (Kanban with @dnd-kit,
// custom workflow stages, enriched task cards)
// ============================================================
import * as React from "react";
const { useState, useMemo, useEffect } = React;
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Calendar, Hourglass, KanbanSquare, Link2, Plus, Workflow } from "lucide-react";
import {
  DEFAULT_STAGES,
  PROJECTS_PURPLE,
  STAGE_ICONS,
  TYPE_META,
  estimateOf,
  fmtDate,
  getStages,
  isOverdue,
  stageIconKey,
} from "./constants";
import { AssigneeAvatar, PriorityBadge, TimeBadge } from "./shared";

// ============================================================
// BOARD TAB (Kanban with @dnd-kit, custom workflow stages)
//
// Columns follow the SELECTED project's custom workflow (set in
// Settings → Workflow). The selection lives in the app store so
// it survives switching between Board ↔ Settings sections —
// change a workflow there and this board reflects it instantly.
// ============================================================
export function BoardTab({
  projects, tasks, loading, depTitles, onOpenTask, onNewTask, onEditWorkflow,
}: {
  projects: any[];
  tasks: any[];
  loading: boolean;
  depTitles: Record<string, string>;
  onOpenTask: (t: any) => void;
  onNewTask: (status: string, projectId: string) => void;
  /** Jump to Settings → Workflow with this project preselected */
  onEditWorkflow?: (projectId: string) => void;
}) {
  const qc = useQueryClient();
  // Store-driven selection — survives section switches & refresh
  const selectedProjectId = useAppStore((s) => s.projectsBoardProject);
  const setSelectedProjectId = useAppStore((s) => s.setProjectsBoardProject);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  // If the stored selection points to a project that no longer exists
  // (e.g. deleted in another section), fall back to "All projects" so
  // the selector never renders empty and tasks never silently vanish.
  useEffect(() => {
    if (
      selectedProjectId &&
      selectedProjectId !== "all" &&
      projects.length > 0 &&
      !projects.some((p) => p.id === selectedProjectId)
    ) {
      setSelectedProjectId("all");
    }
  }, [projects, selectedProjectId, setSelectedProjectId]);

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const stages = useMemo(
    () => (selectedProjectId === "all" ? DEFAULT_STAGES : getStages(selectedProject)),
    [selectedProjectId, selectedProject]
  );

  const filteredTasks = useMemo(() => {
    if (selectedProjectId === "all") return tasks;
    return tasks.filter((t) => t.projectId === selectedProjectId);
  }, [tasks, selectedProjectId]);

  // Tasks whose status is not one of the visible stages (e.g. workflow
  // changed after tasks existed) — surfaced in an "Other" column so
  // nothing silently disappears, on the all-projects AND project boards.
  const hasOther = useMemo(
    () => filteredTasks.some((t) => !stages.find((s) => s.id === t.status)),
    [filteredTasks, stages]
  );

  const tasksByCol = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const s of stages) map[s.id] = [];
    if (hasOther) map["other"] = [];
    for (const t of filteredTasks) {
      if (map[t.status]) map[t.status].push(t);
      else if (hasOther) map["other"].push(t);
    }
    for (const k of Object.keys(map)) {
      map[k].sort((a, b) => (a.order || 0) - (b.order || 0));
    }
    return map;
  }, [filteredTasks, stages, hasOther]);

  const updateMut = useMutation({
    mutationFn: (body: { id: string; status: string }) => api.patch("/api/ms/tasks", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects-tasks-all"] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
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
    const targetCol = String(over.id);
    let newStatus = targetCol;
    if (targetCol === "other") {
      toast.info("Move the task via its detail page or re-add the stage in Settings → Workflow");
      return;
    }
    if (!stages.find((s) => s.id === targetCol)) {
      const overTask = filteredTasks.find((t) => t.id === targetCol);
      if (overTask) newStatus = overTask.status;
      else return;
    }
    const task = filteredTasks.find((t) => t.id === taskId);
    if (!task || task.status === newStatus) return;
    updateMut.mutate({ id: taskId, status: newStatus });
    const st = stages.find((s) => s.id === newStatus) || { label: newStatus };
    toast.success(`Moved to ${st.label}`);
  }

  const activeTask = filteredTasks.find((t) => t.id === activeId);
  const canAdd = selectedProjectId !== "all";
  const colCount = stages.length + (hasOther ? 1 : 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
          <SelectTrigger className="w-full rounded-[4px] sm:w-64">
            <KanbanSquare className="mr-1.5 h-3.5 w-3.5" style={{ color: PROJECTS_PURPLE }} />
            <SelectValue placeholder="All projects" />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                <span className="mr-2 inline-block h-2 w-2 rounded-[1px]" style={{ backgroundColor: p.color }} />
                {p.name} ({p.key})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">
          {filteredTasks.length} tasks
        </Badge>
        <Badge
          variant="outline"
          className="gap-1 rounded-[4px] text-[10px]"
          title={`Workflow: ${stages.map((s) => s.label).join(" → ")}`}
        >
          <Workflow className="h-3 w-3" style={{ color: PROJECTS_PURPLE }} />
          {stages.map((s) => s.label).join(" → ")}
        </Badge>
        {selectedProjectId !== "all" && onEditWorkflow && (
          <Button
            variant="outline"
            size="sm"
            className="h-7 rounded-[4px] text-[11px]"
            onClick={() => onEditWorkflow(selectedProjectId)}
            title="Edit this project's workflow in Settings"
          >
            <Workflow className="mr-1 h-3 w-3" style={{ color: PROJECTS_PURPLE }} />
            Edit workflow
          </Button>
        )}
        <span className="flex-1" />
        {/* Explicit New Task entry — opens the full-page task form */}
        <Button
          size="sm"
          className="rounded-[4px] text-white"
          style={{ backgroundColor: PROJECTS_PURPLE }}
          onClick={() =>
            onNewTask(stages[0]?.id || "todo", selectedProjectId === "all" ? "" : selectedProjectId)
          }
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          New Task
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {stages.map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-[4px]" />
          ))}
        </div>
      ) : (
        <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
          <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${colCount > 4 ? "lg:grid-cols-5" : "lg:grid-cols-3"}`}>
            {stages.map((stage) => (
              <KanbanColumn
                key={stage.id}
                stage={stage}
                tasks={tasksByCol[stage.id] || []}
                onAddClick={() => onNewTask(stage.id, selectedProjectId === "all" ? "" : selectedProjectId)}
                canAdd={canAdd}
                depTitles={depTitles}
                onOpenTask={onOpenTask}
              />
            ))}
            {hasOther && (
              <KanbanColumn
                stage={{ id: "other", label: "Other (custom)", color: PROJECTS_PURPLE }}
                tasks={tasksByCol["other"] || []}
                canAdd={false}
                canDrop={false}
                depTitles={depTitles}
                onOpenTask={onOpenTask}
                onAddClick={() => {}}
              />
            )}
          </div>
          <DragOverlay>
            {activeTask ? (
              <div className="rotate-2 opacity-90">
                <TaskCard task={activeTask} dragging depTitle={depTitles[activeTask.dependsOn]} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}

// ---------- Kanban column ----------
function KanbanColumn({
  stage, tasks, onAddClick, canAdd, canDrop = true, depTitles, onOpenTask,
}: {
  stage: { id: string; label: string; color: string };
  tasks: any[];
  onAddClick: () => void;
  canAdd: boolean;
  canDrop?: boolean;
  depTitles: Record<string, string>;
  onOpenTask: (t: any) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id, disabled: !canDrop });
  const Icon = STAGE_ICONS[stageIconKey(stage.id)];
  return (
    <div
      ref={canDrop ? setNodeRef : undefined}
      className="flex flex-col rounded-[4px] border border-border bg-muted/30 transition-colors"
      style={{ backgroundColor: isOver ? `${stage.color}10` : undefined }}
    >
      <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
        <div className="flex items-center gap-2">
          <Icon className="h-3.5 w-3.5" style={{ color: stage.color }} />
          <span className="text-sm font-semibold">{stage.label}</span>
          <Badge variant="secondary" className="rounded-[4px] px-1.5 py-0 text-[9px]">
            {tasks.length}
          </Badge>
        </div>
        {canAdd && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 rounded-[4px] p-0"
            onClick={onAddClick}
            title="Add task"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      <ScrollArea className="max-h-[28rem] flex-1">
        <div className="space-y-2 p-2">
          {tasks.length === 0 ? (
            <div className="rounded-[4px] border border-dashed border-border/60 p-4 text-center text-[10px] text-muted-foreground">
              {canDrop ? "Drop tasks here" : "Tasks with custom stages"}
            </div>
          ) : (
            tasks.map((t) => (
              <TaskCard key={t.id} task={t} depTitle={depTitles[t.dependsOn]} onOpen={() => onOpenTask(t)} />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

// ---------- Task card (draggable) ----------
function TaskCard({
  task, dragging, depTitle, onOpen,
}: {
  task: any;
  dragging?: boolean;
  depTitle?: string;
  onOpen?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id });
  const style: React.CSSProperties = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.4 : 1,
    cursor: dragging ? "grabbing" : "grab",
  };
  const tmeta = TYPE_META[task.type] || TYPE_META.task;
  const overdue = task.status !== "done" && isOverdue(task.dueDate);
  const TypeIcon = tmeta.icon;
  const subs: any[] = task.subtasks || [];
  const subsDone = subs.filter((s) => s.done).length;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onOpen}
      className="group rounded-[4px] border border-border bg-background p-2.5 shadow-sm transition-all hover:border-foreground/20 hover:shadow-md"
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <TypeIcon className="h-3 w-3 shrink-0" style={{ color: tmeta.color }} />
          <span className="text-[9px] font-mono text-muted-foreground" title={task.projectName}>
            {task.projectKey || "—"}
          </span>
        </div>
        <PriorityBadge priority={task.priority} />
      </div>
      <div className="line-clamp-2 text-xs font-medium leading-snug">{task.title}</div>
      {task.description && (
        <div className="mt-1 line-clamp-1 text-[10px] text-muted-foreground">{task.description}</div>
      )}

      {/* Subtask progress bar */}
      {subs.length > 0 && (
        <div className="mt-1.5 flex items-center gap-1.5">
          <Progress
            value={(subsDone / subs.length) * 100}
            className="h-1 flex-1 rounded-[4px]"
            style={{ "--progress-color": "#107C10" } as React.CSSProperties}
          />
          <span className="text-[9px] text-muted-foreground">{subsDone}/{subs.length}</span>
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {task.dependsOn && (
          <span
            className="inline-flex items-center gap-0.5 rounded-[2px] bg-muted px-1 py-0 text-[9px] text-muted-foreground"
            title={depTitle ? `Depends on: ${depTitle}` : "Has dependency"}
          >
            <Link2 className="h-2.5 w-2.5" />
            dep
          </span>
        )}
        <TimeBadge task={task} />
        {estimateOf(task) != null && (
          <span className="inline-flex items-center gap-0.5 text-[9px] text-muted-foreground/80">
            <Hourglass className="h-2.5 w-2.5" />
            est {estimateOf(task)}h
          </span>
        )}
        <span className="flex-1" />
        {task.dueDate ? (
          <span
            className={`flex items-center gap-1 text-[10px] ${overdue ? "font-semibold" : "text-muted-foreground"}`}
            style={{ color: overdue ? "#A4262C" : undefined }}
          >
            <Calendar className="h-2.5 w-2.5" />
            {fmtDate(task.dueDate)}
            {overdue && " · overdue"}
          </span>
        ) : (
          <span />
        )}
        <AssigneeAvatar name={task.assigneeName || task.assigneeId} size="h-5 w-5" />
      </div>
    </div>
  );
}
