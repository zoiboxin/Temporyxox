"use client";

// ============================================================
// Projects module — shared UI components
//
// Navigation model: sections are driven by the LEFT SIDEBAR
// (Modules → Projects → sub-items, PROJECTS_SUB_ITEMS in
// dashboard-shell.tsx). There is deliberately NO in-page tab
// bar — the sidebar is the single source of navigation.
// ============================================================
import * as React from "react";
import {
  BookOpen,
  Calendar,
  CalendarDays,
  CheckSquare,
  Clock,
  Flag,
  GanttChart,
  FolderKanban,
  KanbanSquare,
  LayoutDashboard,
  Link2,
  ListChecks,
  Megaphone,
  MessagesSquare,
  Settings,
  Table2,
  TrendingUp,
  UserCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import type { ProjectsSubTab } from "@/stores/app-store";
import {
  DANGER,
  NEUTRAL,
  PRIORITY_META,
  SUCCESS,
  TYPE_META,
  avatarColor,
  fmtDate,
  initials,
  isOverdue,
  sumEntries,
} from "./constants";

/**
 * PROJECT_SECTIONS — metadata for each sidebar-driven section.
 * ids MUST match ProjectsSubTab in app-store and the ids in
 * PROJECTS_SUB_ITEMS (dashboard-shell.tsx sidebar submenu).
 */
export const PROJECT_SECTIONS: Record<
  ProjectsSubTab,
  { label: string; desc: string; icon: any }
> = {
  dashboard: {
    label: "Dashboard",
    desc: "Portfolio health, workload & everything that needs your attention today.",
    icon: LayoutDashboard,
  },
  list: {
    label: "Projects",
    desc: "Every project in one place — status, progress, members & deadlines.",
    icon: FolderKanban,
  },
  board: {
    label: "Board",
    desc: "Drag & drop kanban across To Do, In Progress, Review, Blocked & Done.",
    icon: KanbanSquare,
  },
  tasks: {
    label: "Tasks",
    desc: "All tasks across projects — filter, sort, complete & reschedule.",
    icon: ListChecks,
  },
  milestones: {
    label: "Milestones",
    desc: "Key deliverables & due dates for every project at a glance.",
    icon: Flag,
  },
  timeline: {
    label: "Timeline",
    desc: "Chronological view of projects, milestones & deadlines.",
    icon: CalendarDays,
  },
  gantt: {
    label: "Gantt",
    desc: "Task bars, dependencies & critical path across the schedule.",
    icon: GanttChart,
  },
  calendar: {
    label: "Calendar",
    desc: "Tasks & milestones laid out on a monthly calendar.",
    icon: Calendar,
  },
  discussions: {
    label: "Discussions",
    desc: "Project discussions & comment threads with your team.",
    icon: MessagesSquare,
  },
  wiki: {
    label: "Wiki",
    desc: "Project knowledge base — docs, guides & reference pages.",
    icon: BookOpen,
  },
  announcements: {
    label: "Announcements",
    desc: "Broadcast news & updates to everyone in the workspace.",
    icon: Megaphone,
  },
  me: {
    label: "Me",
    desc: "Your personal workspace — assigned tasks, mentions & time.",
    icon: UserCircle,
  },
  timesheets: {
    label: "Timesheets",
    desc: "Logged time across projects — review, approve & export.",
    icon: Table2,
  },
  reports: {
    label: "Reports",
    desc: "Utilization, progress & performance analytics.",
    icon: TrendingUp,
  },
  settings: {
    label: "Settings",
    desc: "Workflows, categories, custom fields & module preferences.",
    icon: Settings,
  },
};

export function KpiCard({
  label, value, icon: Icon, color, sub, loading,
}: {
  label: string;
  value: number | string;
  icon: any;
  color: string;
  sub?: string;
  loading?: boolean;
}) {
  return (
    <Card className="overflow-hidden rounded-[4px] border-border transition-all hover:shadow-md">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-[4px]"
            style={{ backgroundColor: `${color}15` }}
          >
            <Icon className="h-4 w-4" style={{ color }} />
          </div>
        </div>
        <div className="mt-3 text-2xl font-bold tracking-tight">
          {loading ? <Skeleton className="h-7 w-16 rounded-[4px]" /> : value}
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground">{label}</div>
        {sub && <div className="mt-1 text-[10px] text-muted-foreground/80">{sub}</div>}
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  icon: Icon, title, desc, action,
}: {
  icon: any;
  title: string;
  desc?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[4px] border border-dashed border-border/70 bg-muted/20 px-6 py-10 text-center">
      <Icon className="h-8 w-8 text-muted-foreground/50" />
      <p className="mt-2 text-sm font-medium">{title}</p>
      {desc && <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function AssigneeAvatar({ name, size = "h-6 w-6" }: { name?: string | null; size?: string }) {
  if (!name) {
    return <div className={`${size} rounded-full border border-dashed border-border`} />;
  }
  return (
    <Avatar className={size}>
      <AvatarFallback
        className="text-[8px] font-bold text-white"
        style={{ backgroundColor: avatarColor(name) }}
      >
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const p = PRIORITY_META[priority] || PRIORITY_META.medium;
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-[2px] px-1 py-0 text-[9px] font-semibold"
      style={{ backgroundColor: p.bg, color: p.color }}
    >
      <Flag className="h-2.5 w-2.5" />
      {p.label}
    </span>
  );
}

export function SubtaskProgress({ task }: { task: any }) {
  const subs: any[] = task.subtasks || [];
  if (subs.length === 0) return null;
  const done = subs.filter((s) => s.done).length;
  return (
    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
      <CheckSquare className="h-3 w-3" style={{ color: done === subs.length ? SUCCESS : NEUTRAL }} />
      {done}/{subs.length}
    </span>
  );
}

export function TimeBadge({ task }: { task: any }) {
  const h = sumEntries(task) || (task?.actualHours != null ? Number(task.actualHours) : task?.spent);
  if (!h) return null;
  return (
    <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
      <Clock className="h-2.5 w-2.5" />
      {Math.round(h * 10) / 10}h
    </span>
  );
}

/** Compact task row — used by Tasks, Me & Calendar panel */
export function TaskRow({
  task, depTitle, onOpen, onComplete, showProject = true,
}: {
  task: any;
  depTitle?: string;
  onOpen: () => void;
  onComplete?: (done: boolean) => void;
  showProject?: boolean;
}) {
  const tmeta = TYPE_META[task.type] || TYPE_META.task;
  const overdue = task.status !== "done" && isOverdue(task.dueDate);
  const TIcon = tmeta.icon;
  const isDone = task.status === "done";
  return (
    <div
      className="flex cursor-pointer items-center gap-2.5 rounded-[4px] border border-border bg-card p-2 transition-all hover:shadow-sm"
      onClick={onOpen}
    >
      {onComplete ? (
        <Checkbox
          checked={isDone}
          onCheckedChange={(v) => onComplete(!!v)}
          onClick={(e) => e.stopPropagation()}
          className="rounded-[3px]"
        />
      ) : (
        <TIcon className="h-3.5 w-3.5 shrink-0" style={{ color: tmeta.color }} />
      )}
      <div className="min-w-0 flex-1">
        <div className={`truncate text-sm font-medium ${isDone ? "text-muted-foreground line-through" : ""}`}>
          {task.title}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
          {showProject && (
            <span className="font-mono font-semibold" style={{ color: task.projectColor || NEUTRAL }}>
              {task.projectKey || "—"}
            </span>
          )}
          <PriorityBadge priority={task.priority} />
          {task.dueDate && (
            <span
              className={`flex items-center gap-0.5 ${overdue ? "font-semibold" : ""}`}
              style={{ color: overdue ? DANGER : undefined }}
            >
              <Calendar className="h-2.5 w-2.5" />
              {fmtDate(task.dueDate)}
              {overdue && " · overdue"}
            </span>
          )}
          <SubtaskProgress task={task} />
          <TimeBadge task={task} />
          {task.dependsOn && depTitle && (
            <span
              className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground"
              title={`Depends on: ${depTitle}`}
            >
              <Link2 className="h-2.5 w-2.5" />
              {depTitle.length > 16 ? `${depTitle.slice(0, 16)}…` : depTitle}
            </span>
          )}
        </div>
      </div>
      <AssigneeAvatar name={task.assigneeName || task.assigneeId} />
    </div>
  );
}
