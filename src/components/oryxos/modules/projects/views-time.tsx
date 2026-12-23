"use client";

// ============================================================
// Projects module — time & planning views:
// Gantt, Calendar, Me
// ============================================================
import * as React from "react";
const { useState, useMemo } = React;
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Download,
  Flag,
  GanttChart,
  Link2,
  ListChecks,
  Plus,
  Table2,
  Timer,
  UserCircle,
} from "lucide-react";
import {
  DANGER,
  GANTT_DAY_W,
  GANTT_NAME_W,
  GANTT_ROW_H,
  GANTT_WEEK_W,
  INFO,
  NEUTRAL,
  PROJECTS_PURPLE,
  PRIORITY_META,
  SUCCESS,
  WARNING,
  addDays,
  avatarColor,
  doneStageId,
  estimateOf,
  fmtDate,
  fmtDateLong,
  getStages,
  initials,
  isOverdue,
  parseDate,
  startOfWeek,
  sumEntries,
  toYMD,
} from "./constants";
import { EmptyState, KpiCard, TaskRow } from "./shared";

// ============================================================
// GANTT TAB (pure CSS bars + dependency arrows)
// ============================================================
interface GanttRow {
  id: string;
  label: string;
  sub?: string;
  color: string;
  start: Date;
  end: Date;
  progress: number;
  dependsOn?: string;
  kind: "project" | "task";
}

export function GanttTab({
  projects, tasks, loading, onOpenTask,
}: {
  projects: any[];
  tasks: any[];
  loading: boolean;
  onOpenTask: (t: any) => void;
}) {
  const [mode, setMode] = useState<"projects" | "tasks">("projects");
  const [projectId, setProjectId] = useState("all");

  const rows: GanttRow[] = useMemo(() => {
    if (mode === "projects") {
      return projects
        .filter((p) => (projectId === "all" || p.id === projectId) && p.startDate && p.dueDate)
        .map((p) => ({
          id: p.id,
          label: p.name,
          sub: `${p.key} · ${p.progress ?? 0}%`,
          color: p.color || PROJECTS_PURPLE,
          start: parseDate(p.startDate)!,
          end: parseDate(p.dueDate)!,
          progress: p.progress ?? 0,
          kind: "project" as const,
        }))
        .sort((a, b) => a.start.getTime() - b.start.getTime());
    }
    // Tasks: start derived from estimate (8h/day), end = due date
    return tasks
      .filter((t) => (projectId === "all" || t.projectId === projectId) && t.dueDate)
      .map((t) => {
        const end = parseDate(t.dueDate)!;
        const est = estimateOf(t);
        const dur = Math.min(14, Math.max(1, Math.ceil((est ?? 16) / 8)));
        const proj = projects.find((p) => p.id === t.projectId);
        const done = t.status === doneStageId(getStages(proj));
        return {
          id: t.id,
          label: t.title,
          sub: t.projectKey,
          color: proj?.color || PROJECTS_PURPLE,
          start: addDays(end, -dur),
          end,
          progress: done
            ? 100
            : Math.min(90, Math.round((sumEntries(t) / Math.max(1, est ?? 16)) * 100)) || 0,
          dependsOn: t.dependsOn || undefined,
          kind: "task" as const,
        };
      })
      .sort((a, b) => a.start.getTime() - b.start.getTime());
  }, [mode, projects, tasks, projectId]);

  const range = useMemo(() => {
    if (rows.length === 0) return null;
    const min = new Date(Math.min(...rows.map((r) => r.start.getTime())));
    const max = new Date(Math.max(...rows.map((r) => r.end.getTime())));
    const start = addDays(min, -3);
    const end = addDays(max, 3);
    const days = Math.round((end.getTime() - start.getTime()) / 86400000);
    return { start, end, days, weekMode: days > 60 };
  }, [rows]);

  const dayWidth = range ? (range.weekMode ? GANTT_WEEK_W / 7 : GANTT_DAY_W) : 0;
  const chartW = range ? range.days * dayWidth : 0;
  const todayX = range
    ? ((new Date(new Date().setHours(0, 0, 0, 0)).getTime() - range.start.getTime()) / 86400000) * dayWidth
    : 0;
  const todayInRange = range
    ? Date.now() >= range.start.getTime() && Date.now() <= range.end.getTime() + 86400000
    : false;

  const xOf = (d: Date) => ((d.getTime() - (range?.start.getTime() || 0)) / 86400000) * dayWidth;

  // Month header spans
  const monthSpans = useMemo(() => {
    if (!range) return [];
    const spans: { label: string; left: number; width: number }[] = [];
    let cur = new Date(range.start.getFullYear(), range.start.getMonth(), 1);
    while (cur <= range.end) {
      const mStart = new Date(Math.max(cur.getTime(), range.start.getTime()));
      const mEnd = new Date(
        Math.min(new Date(cur.getFullYear(), cur.getMonth() + 1, 0, 23, 59, 59).getTime(), range.end.getTime())
      );
      const left = xOf(mStart);
      const width = Math.max(24, xOf(addDays(mEnd, 1)) - left);
      spans.push({
        label: cur.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
        left,
        width,
      });
      cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
    }
    return spans;
  }, [range, dayWidth]);

  // Dependency arrows (tasks mode only)
  const arrows = useMemo(() => {
    if (mode !== "tasks" || !range) return [];
    const rowIndex: Record<string, number> = {};
    rows.forEach((r, i) => (rowIndex[r.id] = i));
    const out: { d: string }[] = [];
    for (const r of rows) {
      if (!r.dependsOn || rowIndex[r.dependsOn] === undefined) continue;
      const from = rows[rowIndex[r.dependsOn]];
      const x1 = xOf(from.end) + GANTT_NAME_W;
      const y1 = rowIndex[from.id] * GANTT_ROW_H + GANTT_ROW_H / 2;
      const x2 = xOf(r.start) + GANTT_NAME_W;
      const y2 = rowIndex[r.id] * GANTT_ROW_H + GANTT_ROW_H / 2;
      const midX = x1 + 8;
      const d =
        x2 > midX + 4
          ? `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`
          : `M ${x1} ${y1} H ${midX} V ${(y1 + y2) / 2} H ${midX + 12} V ${y2} H ${x2}`;
      out.push({ d });
    }
    return out;
  }, [mode, rows, range, dayWidth]);

  if (loading) {
    return <Skeleton className="h-96 w-full rounded-[4px]" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-[4px] border border-border bg-muted/40 p-1">
          {(["projects", "tasks"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-[3px] px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === m ? "text-white" : "text-muted-foreground hover:text-foreground"
              }`}
              style={mode === m ? { backgroundColor: PROJECTS_PURPLE } : undefined}
            >
              {m === "projects" ? "By Project" : "By Task"}
            </button>
          ))}
        </div>
        <Select value={projectId} onValueChange={setProjectId}>
          <SelectTrigger className="w-full rounded-[4px] sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-[4px]">
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="rounded-[4px] text-[10px]">
          {rows.length} {mode} · {range?.weekMode ? "weeks" : "days"}
        </Badge>
        {mode === "tasks" && (
          <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
            <Link2 className="h-3 w-3" /> arrows show dependencies
          </span>
        )}
      </div>

      {rows.length === 0 || !range ? (
        <EmptyState
          icon={GanttChart}
          title={mode === "projects" ? "No projects with start & due dates" : "No tasks with due dates"}
          desc="Add dates to visualize work on the gantt chart."
        />
      ) : (
        <div className="overflow-x-auto rounded-[4px] border border-border">
          <div style={{ width: GANTT_NAME_W + chartW }}>
            {/* Header */}
            <div className="flex border-b border-border bg-muted/40">
              <div
                className="sticky left-0 z-20 flex shrink-0 items-end border-r border-border bg-muted/95 px-3 py-2 text-xs font-semibold"
                style={{ width: GANTT_NAME_W }}
              >
                {mode === "projects" ? "Project" : "Task"}
              </div>
              <div className="relative" style={{ width: chartW }}>
                <div className="relative h-6 border-b border-border/60">
                  {monthSpans.map((m, i) => (
                    <div
                      key={i}
                      className="absolute top-0 flex h-6 items-center justify-center border-l border-border/60 text-[10px] font-semibold text-muted-foreground"
                      style={{ left: m.left, width: m.width }}
                    >
                      {m.label}
                    </div>
                  ))}
                </div>
                <div className="relative h-6">
                  {range.weekMode
                    ? Array.from({ length: Math.ceil(range.days / 7) }).map((_, i) => (
                        <div
                          key={i}
                          className="absolute top-0 flex h-6 items-center justify-center border-l border-border/40 text-[9px] text-muted-foreground"
                          style={{ left: i * GANTT_WEEK_W, width: GANTT_WEEK_W }}
                        >
                          {fmtDate(addDays(range.start, i * 7))}
                        </div>
                      ))
                    : Array.from({ length: range.days }).map((_, i) => {
                        const d = addDays(range.start, i);
                        const weekend = d.getDay() === 0 || d.getDay() === 6;
                        return (
                          <div
                            key={i}
                            className="absolute top-0 flex h-6 items-center justify-center border-l border-border/40 text-[9px]"
                            style={{
                              left: i * GANTT_DAY_W,
                              width: GANTT_DAY_W,
                              backgroundColor: weekend ? "rgba(0,0,0,0.035)" : undefined,
                              color: weekend ? "#b0aeab" : undefined,
                            }}
                          >
                            {d.getDate()}
                          </div>
                        );
                      })}
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="relative">
              {/* Overlay: today marker + dependency arrows */}
              <svg
                className="pointer-events-none absolute inset-0 z-10"
                width={GANTT_NAME_W + chartW}
                height={rows.length * GANTT_ROW_H}
              >
                <defs>
                  <marker id="gantt-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                    <path d="M0,0 L8,4 L0,8 z" fill={NEUTRAL} />
                  </marker>
                </defs>
                {todayInRange && (
                  <line
                    x1={GANTT_NAME_W + todayX}
                    x2={GANTT_NAME_W + todayX}
                    y1={0}
                    y2={rows.length * GANTT_ROW_H}
                    stroke={DANGER}
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                  />
                )}
                {arrows.map((a, i) => (
                  <path
                    key={i}
                    d={a.d}
                    fill="none"
                    stroke={NEUTRAL}
                    strokeWidth={1.2}
                    markerEnd="url(#gantt-arrow)"
                    opacity={0.65}
                  />
                ))}
              </svg>

              {rows.map((r) => {
                const left = xOf(r.start);
                const width = Math.max(8, xOf(addDays(r.end, 1)) - left);
                const open = (t: any) => {
                  if (r.kind === "task") {
                    const task = tasks.find((x) => x.id === r.id);
                    if (task) onOpenTask(task);
                  }
                };
                return (
                  <div key={r.id} className="flex border-b border-border/40" style={{ height: GANTT_ROW_H }}>
                    <div
                      className="sticky left-0 z-20 flex shrink-0 items-center gap-2 border-r border-border bg-background px-3"
                      style={{ width: GANTT_NAME_W }}
                    >
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] text-[8px] font-bold text-white"
                        style={{ backgroundColor: r.color }}
                      >
                        {r.kind === "project" ? r.label.slice(0, 1).toUpperCase() : "•"}
                      </span>
                      <button
                        className={`min-w-0 flex-1 truncate text-left text-xs ${r.kind === "task" ? "hover:underline" : "font-medium"}`}
                        title={r.label}
                        onClick={open}
                      >
                        {r.label}
                      </button>
                    </div>
                    <div className="relative flex-1" style={{ minWidth: chartW }}>
                      <div
                        className="absolute top-[7px] flex h-[22px] items-center overflow-hidden rounded-[3px] shadow-sm"
                        style={{
                          left,
                          width,
                          backgroundColor: `${r.color}CC`,
                          cursor: r.kind === "task" ? "pointer" : "default",
                        }}
                        title={`${r.label}: ${fmtDate(r.start)} → ${fmtDate(r.end)} · ${r.progress}%`}
                        onClick={open}
                      >
                        <div
                          className="absolute left-0 top-0 h-full rounded-[3px]"
                          style={{ width: `${Math.min(100, r.progress)}%`, backgroundColor: r.color }}
                        />
                        <span className="relative z-10 truncate px-1.5 text-[9px] font-semibold text-white">
                          {r.sub}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// CALENDAR TAB (monthly grid, priority-coded, day panel)
// ============================================================
export function CalendarTab({
  tasks, milestones, loading, onOpenTask,
}: {
  tasks: any[];
  milestones: any[];
  loading: boolean;
  onOpenTask: (t: any) => void;
}) {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState<Date>(today);

  const tasksByDay = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const t of tasks) {
      const d = parseDate(t.dueDate);
      if (!d) continue;
      const key = toYMD(d);
      if (!map[key]) map[key] = [];
      map[key].push(t);
    }
    return map;
  }, [tasks]);

  const milestonesByDay = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const m of milestones) {
      const d = parseDate(m.dueDate);
      if (!d) continue;
      const key = toYMD(d);
      if (!map[key]) map[key] = [];
      map[key].push(m);
    }
    return map;
  }, [milestones]);

  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const lead = first.getDay(); // Sunday start
    const out: (Date | null)[] = [];
    for (let i = 0; i < lead; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) out.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [cursor]);

  const selKey = toYMD(selectedDay);
  const selTasks = (tasksByDay[selKey] || []).sort(
    (a, b) => (a.status === "done" ? 1 : 0) - (b.status === "done" ? 1 : 0)
  );
  const selMilestones = milestonesByDay[selKey] || [];
  const monthLabel = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
      <Card className="rounded-[4px]">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base font-semibold">{monthLabel}</CardTitle>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-7 w-7 rounded-[4px] p-0"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 rounded-[4px] text-xs"
              onClick={() => {
                const now = new Date();
                setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                setSelectedDay(now);
              }}
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 w-7 rounded-[4px] p-0"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-[420px] w-full rounded-[4px]" />
          ) : (
            <>
              <div className="grid grid-cols-7 border-b border-border pb-1">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d} className="text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {cells.map((d, i) => {
                  if (!d)
                    return (
                      <div
                        key={i}
                        className="min-h-[72px] border-b border-r border-border/40 bg-muted/20 sm:min-h-[84px]"
                      />
                    );
                  const key = toYMD(d);
                  const dayTasks = tasksByDay[key] || [];
                  const dayMilestones = milestonesByDay[key] || [];
                  const isToday = key === toYMD(today);
                  const isSel = key === selKey;
                  const openCount = dayTasks.filter((t) => t.status !== "done").length;
                  return (
                    <div
                      key={i}
                      onClick={() => setSelectedDay(d)}
                      className={`min-h-[72px] cursor-pointer border-b border-r border-border/40 p-1 transition-colors sm:min-h-[84px] ${
                        isSel ? "bg-muted" : "hover:bg-muted/50"
                      }`}
                      style={isSel ? { outline: `1.5px solid ${PROJECTS_PURPLE}`, outlineOffset: "-1.5px" } : undefined}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                            isToday ? "text-white" : d.getDay() === 0 ? "text-muted-foreground/70" : ""
                          }`}
                          style={isToday ? { backgroundColor: PROJECTS_PURPLE } : undefined}
                        >
                          {d.getDate()}
                        </span>
                        {openCount > 0 && (
                          <span className="text-[8px] font-semibold" style={{ color: DANGER }}>
                            {openCount}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 space-y-0.5">
                        {dayTasks.slice(0, 2).map((t) => {
                          const pri = PRIORITY_META[t.priority] || PRIORITY_META.medium;
                          const done = t.status === "done";
                          return (
                            <div
                              key={t.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenTask(t);
                              }}
                              className="flex items-center gap-0.5 truncate rounded-[2px] px-0.5 py-[1px] text-[9px] leading-tight hover:opacity-80"
                              style={{ backgroundColor: done ? "#F3F2F1" : `${pri.color}14`, color: done ? "#999" : undefined }}
                              title={t.title}
                            >
                              <span
                                className="h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{ backgroundColor: done ? "#999" : pri.color }}
                              />
                              <span className={`truncate ${done ? "line-through" : ""}`}>{t.title}</span>
                            </div>
                          );
                        })}
                        {dayTasks.length > 2 && (
                          <div className="px-0.5 text-[8px] text-muted-foreground">+{dayTasks.length - 2} more</div>
                        )}
                        {dayMilestones.slice(0, 1).map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center gap-0.5 truncate rounded-[2px] px-0.5 py-[1px] text-[9px] font-semibold"
                            style={{
                              backgroundColor: `${m.projectColor || PROJECTS_PURPLE}18`,
                              color: m.projectColor || PROJECTS_PURPLE,
                            }}
                            title={`Milestone: ${m.title}`}
                          >
                            <Flag className="h-2 w-2 shrink-0" />
                            <span className="truncate">{m.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground">
                {Object.entries(PRIORITY_META).map(([k, v]) => (
                  <span key={k} className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: v.color }} />
                    {v.label}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1">
                  <Flag className="h-2.5 w-2.5" style={{ color: PROJECTS_PURPLE }} />
                  Milestone
                </span>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Day panel */}
      <Card className="rounded-[4px]">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">{fmtDateLong(selectedDay)}</CardTitle>
          <CardDescription className="text-xs">
            {selTasks.length} task{selTasks.length === 1 ? "" : "s"} · {selMilestones.length} milestone
            {selMilestones.length === 1 ? "" : "s"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {selTasks.length === 0 && selMilestones.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">Nothing scheduled for this day.</p>
          ) : (
            <>
              {selTasks.map((t) => (
                <TaskRow key={t.id} task={t} onOpen={() => onOpenTask(t)} />
              ))}
              {selMilestones.map((m) => (
                <div key={m.id} className="flex items-center gap-2 rounded-[4px] border border-dashed border-border bg-card p-2">
                  <Flag className="h-3.5 w-3.5 shrink-0" style={{ color: m.projectColor || PROJECTS_PURPLE }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{m.title}</div>
                    <div className="text-[10px] text-muted-foreground">{m.projectName || "Milestone"}</div>
                  </div>
                </div>
              ))}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================
// ME TAB (personal summary across all projects)
// ============================================================
export function MeTab({
  projects, tasks, user, loading, onOpenTask, onNewTask,
}: {
  projects: any[];
  tasks: any[];
  user: any;
  loading: boolean;
  onOpenTask: (t: any) => void;
  onNewTask: (projectId: string) => void;
}) {
  const qc = useQueryClient();
  const myIds = useMemo(
    () => (user ? [user.id, user.email].filter(Boolean).map(String) : []),
    [user]
  );
  const myName = String(user?.name || "").toLowerCase();

  const isMine = (t: any) => {
    const a = String(t.assigneeId || "");
    if (!a) return false;
    return myIds.includes(a) || a.toLowerCase() === myName;
  };
  const isMyEntry = (e: any) => {
    const u = String(e.userId || "");
    const n = String(e.userName || "").toLowerCase();
    return myIds.includes(u) || (!!n && n === myName);
  };

  const myTasks = useMemo(() => tasks.filter(isMine), [tasks, myIds, myName]);

  const groups = useMemo(() => {
    const open = myTasks.filter((t) => t.status !== "done");
    const weekStart = startOfWeek(new Date()).getTime();
    const weekEnd = addDays(startOfWeek(new Date()), 7).getTime();
    const todayKey = toYMD(new Date());
    return {
      overdue: open.filter((t) => isOverdue(t.dueDate)),
      today: open.filter((t) => t.dueDate && toYMD(parseDate(t.dueDate)!) === todayKey),
      week: open.filter((t) => {
        if (!t.dueDate) return false;
        const d = parseDate(t.dueDate)!;
        return d.getTime() > Date.now() && d.getTime() <= weekEnd && d.getTime() >= weekStart;
      }),
      upcoming: open.filter((t) => t.dueDate && parseDate(t.dueDate)!.getTime() > weekEnd),
      noDue: open.filter((t) => !t.dueDate),
    };
  }, [myTasks]);

  const timeStats = useMemo(() => {
    const todayKey = toYMD(new Date());
    const weekStart = startOfWeek(new Date()).getTime();
    let todayH = 0;
    let weekH = 0;
    let totalH = 0;
    const byProject: Record<string, number> = {};
    for (const t of tasks) {
      for (const e of t.timeEntries || []) {
        if (!isMyEntry(e)) continue;
        const h = Number(e.hours) || 0;
        totalH += h;
        const d = parseDate(e.date) || new Date(e.date);
        if (d && toYMD(d) === todayKey) todayH += h;
        if (d && d.getTime() >= weekStart) weekH += h;
        const proj = projects.find((p) => p.id === t.projectId);
        const label = proj ? proj.name : "Other";
        byProject[label] = (byProject[label] || 0) + h;
      }
    }
    const byProjectData = Object.entries(byProject)
      .map(([name, hours]) => ({ name, hours: Math.round(hours * 10) / 10 }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 5);
    return {
      todayH: Math.round(todayH * 10) / 10,
      weekH: Math.round(weekH * 10) / 10,
      totalH: Math.round(totalH * 10) / 10,
      byProjectData,
    };
  }, [tasks, projects, myIds, myName]);

  const completeMut = useMutation({
    mutationFn: (body: { id: string; status: string }) => api.patch("/api/ms/tasks", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects-tasks-all"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  const renderGroup = (label: string, items: any[], color: string, icon: any) =>
    items.length > 0 ? (
      <div key={label}>
        <div className="mb-1.5 flex items-center gap-1.5">
          <GroupIcon icon={icon} color={color} />
          <span className="text-xs font-semibold" style={{ color }}>
            {label}
          </span>
          <span className="rounded-full bg-muted px-1.5 text-[9px] font-semibold text-muted-foreground">
            {items.length}
          </span>
        </div>
        <div className="space-y-1.5">
          {items.slice(0, 8).map((t) => (
            <TaskRow
              key={t.id}
              task={t}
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
      </div>
    ) : null;

  return (
    <div className="space-y-4">
      {/* Identity header */}
      <Card className="overflow-hidden rounded-[4px]">
        <div className="h-1 w-full" style={{ backgroundColor: PROJECTS_PURPLE }} />
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              {user?.avatarUrl && <AvatarImage src={user.avatarUrl} />}
              <AvatarFallback
                className="text-sm font-bold text-white"
                style={{ backgroundColor: avatarColor(user?.name) }}
              >
                {initials(user?.name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="text-lg font-bold tracking-tight">{user?.name || "My Workspace"}</div>
              <div className="text-xs text-muted-foreground">
                {user?.jobTitle || user?.role || "Team member"} · {user?.email}
              </div>
            </div>
          </div>
          <Button
            size="sm"
            className="rounded-[4px] text-white"
            style={{ backgroundColor: PROJECTS_PURPLE }}
            onClick={() => onNewTask("")}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Quick Add Task
          </Button>
        </CardContent>
      </Card>

      {/* Time summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard
          label="My Open Tasks"
          value={myTasks.filter((t) => t.status !== "done").length}
          icon={ListChecks}
          color={PROJECTS_PURPLE}
          loading={loading}
        />
        <KpiCard label="Overdue" value={groups.overdue.length} icon={AlertTriangle} color={DANGER} loading={loading} />
        <KpiCard
          label="Hours Today"
          value={timeStats.todayH}
          icon={Timer}
          color={INFO}
          sub={`of ${timeStats.weekH}h this week`}
          loading={loading}
        />
        <KpiCard
          label="Hours This Week"
          value={timeStats.weekH}
          icon={Clock}
          color={SUCCESS}
          sub={`${timeStats.totalH}h all time`}
          loading={loading}
        />
      </div>

      {/* Time by project */}
      {timeStats.byProjectData.length > 0 && (
        <Card className="rounded-[4px]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">My Logged Hours by Project</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {timeStats.byProjectData.map((d) => (
              <div key={d.name}>
                <div className="mb-0.5 flex justify-between text-xs">
                  <span className="font-medium">{d.name}</span>
                  <span className="text-muted-foreground">{d.hours}h</span>
                </div>
                <Progress
                  value={(d.hours / Math.max(...timeStats.byProjectData.map((x) => x.hours))) * 100}
                  className="h-1.5 rounded-[4px]"
                  style={{ "--progress-color": PROJECTS_PURPLE } as React.CSSProperties}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* My tasks grouped */}
      <Card className="rounded-[4px]">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">My Tasks</CardTitle>
          <CardDescription className="text-xs">Across all projects</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {myTasks.length === 0 ? (
            <EmptyState
              icon={UserCircle}
              title="No tasks assigned to you"
              desc="Quick add a task for yourself, or open any task and assign it to you."
              action={
                <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => onNewTask("")}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Quick add task
                </Button>
              }
            />
          ) : (
            <>
              {renderGroup("Overdue", groups.overdue, DANGER, AlertTriangle)}
              {renderGroup("Due Today", groups.today, "#D83B01", Calendar)}
              {renderGroup("Due This Week", groups.week, WARNING, CalendarDays)}
              {renderGroup("Upcoming", groups.upcoming, INFO, CalendarDays)}
              {renderGroup("No Due Date", groups.noDue, NEUTRAL, CircleDot)}
              {myTasks.filter((t) => t.status === "done").length > 0 && (
                <p className="text-[10px] text-muted-foreground">
                  {myTasks.filter((t) => t.status === "done").length} completed task(s) — visible in the Tasks view.
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// tiny helper so group headers can render a dynamic icon
function GroupIcon({ icon: Icon, color }: { icon: any; color: string }) {
  return <Icon className="h-3.5 w-3.5" style={{ color }} />;
}

// ============================================================
// TIMESHEETS — weekly grid of logged time per person per day
// ============================================================
export function TimesheetsTab({ user }: { user: any }) {
  const q = useQuery({
    queryKey: ["projects-timesheets"],
    queryFn: () => api.get<{ items: any[] }>("/api/ms/timesheets"),
  });
  const entries: any[] = q.data?.items || [];

  const [weekOffset, setWeekOffset] = useState(0);
  const [person, setPerson] = useState("all");

  const weekStart = addDays(startOfWeek(new Date()), weekOffset * 7);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );
  const weekEnd = addDays(weekStart, 7);

  const people = useMemo(
    () => Array.from(new Set(entries.map((e) => e.userName || "Unassigned"))).sort(),
    [entries]
  );

  const filtered = useMemo(
    () => (person === "all" ? entries : entries.filter((e) => (e.userName || "Unassigned") === person)),
    [entries, person]
  );

  const inWeek = useMemo(() => {
    const start = weekStart.getTime();
    const end = weekEnd.getTime();
    return filtered.filter((e) => {
      if (!e.date) return false;
      const d = parseDate(e.date);
      return d ? d.getTime() >= start && d.getTime() < end : false;
    });
  }, [filtered, weekStart, weekEnd]);

  // matrix[row=person][col=day] → hours
  const matrix = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const e of inWeek) {
      const p = e.userName || "Unassigned";
      const d = parseDate(e.date);
      if (!d) continue;
      const col = Math.floor((d.getTime() - weekStart.getTime()) / 86400000);
      if (col < 0 || col > 6) continue;
      if (!map.has(p)) map.set(p, Array(7).fill(0));
      map.get(p)![col] += Number(e.hours) || 0;
    }
    return Array.from(map.entries())
      .map(([name, days7]) => ({ name, days7 }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [inWeek, weekStart]);

  const dayTotals = useMemo(
    () => Array.from({ length: 7 }, (_, i) => matrix.reduce((s, m) => s + (m.days7[i] || 0), 0)),
    [matrix]
  );
  const weekTotal = dayTotals.reduce((s, v) => s + v, 0);
  const isCurrentWeek = weekOffset === 0;

  const weekLabel = `${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${addDays(weekStart, 6).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

  const exportCsv = () => {
    const header = "Date,Person,Project,Task,Hours,Note";
    const rows = inWeek.map((e) =>
      [e.date || "", e.userName || "Unassigned", e.projectKey || "", (e.taskTitle || "").replace(/"/g, '""'), String(e.hours), (e.note || "").replace(/"/g, '""')]
        .map((v) => `"${v}"`)
        .join(",")
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `timesheets-${toYMD(weekStart)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Timesheet exported as CSV");
  };

  if (q.isLoading) return <Skeleton className="h-[420px] rounded-[4px]" />;

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card className="rounded-[4px]">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-[4px]"
              onClick={() => setWeekOffset((w) => w - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="min-w-[170px] text-center">
              <p className="text-sm font-semibold">
                {isCurrentWeek ? "This week" : weekOffset === -1 ? "Last week" : weekOffset === 1 ? "Next week" : `Week ${weekOffset >= 0 ? "+" : ""}${weekOffset}`}
              </p>
              <p className="text-[10px] text-muted-foreground">{weekLabel}</p>
            </div>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-[4px]"
              disabled={weekOffset >= 0}
              onClick={() => setWeekOffset((w) => w + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            {!isCurrentWeek && (
              <Button variant="ghost" size="sm" className="h-8 rounded-[4px] text-xs" onClick={() => setWeekOffset(0)}>
                Today
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Select value={person} onValueChange={setPerson}>
              <SelectTrigger className="h-8 w-[190px] rounded-[4px] text-xs">
                <SelectValue placeholder="All members" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All members ({people.length})</SelectItem>
                {people.map((p) => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-[4px] text-xs"
              onClick={exportCsv}
              disabled={inWeek.length === 0}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard label="Hours this week" value={Math.round(weekTotal * 10) / 10} icon={Timer} color={PROJECTS_PURPLE} loading={q.isLoading} />
        <KpiCard label="People logged" value={matrix.length} icon={UserCircle} color={INFO} loading={q.isLoading} />
        <KpiCard label="Avg per person" value={matrix.length ? Math.round((weekTotal / matrix.length) * 10) / 10 : 0} icon={Clock} color={SUCCESS} sub="hours" loading={q.isLoading} />
        <KpiCard label="Entries" value={inWeek.length} icon={Table2} color={WARNING} loading={q.isLoading} />
      </div>

      {/* Weekly grid */}
      <Card className="overflow-hidden rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Table2 className="h-4 w-4" style={{ color: PROJECTS_PURPLE }} />
            Weekly grid
          </CardTitle>
          <CardDescription className="text-xs">
            Logged hours per person per day — Mon start. Log time from any task dialog.
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto scrollbar-thin">
          <div className="min-w-[680px]">
            {/* Header row */}
            <div className="flex border-b border-border bg-muted/30">
              <div className="w-[170px] shrink-0 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Member</div>
              {days.map((d, i) => {
                const isToday = toYMD(d) === toYMD(new Date());
                return (
                  <div
                    key={i}
                    className={`flex-1 px-2 py-2 text-center text-[10px] font-semibold uppercase tracking-wide ${
                      isToday ? "text-white" : "text-muted-foreground"
                    }`}
                    style={isToday ? { backgroundColor: PROJECTS_PURPLE } : undefined}
                  >
                    {d.toLocaleDateString("en-US", { weekday: "short" })}
                    <span className="ml-1 font-normal normal-case opacity-70">{d.getDate()}</span>
                  </div>
                );
              })}
              <div className="w-[64px] shrink-0 px-2 py-2 text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Total</div>
            </div>
            {/* Rows */}
            {matrix.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={Timer}
                  title="No time logged this week"
                  desc="Open any task and use Log Time to record hours."
                />
              </div>
            ) : (
              matrix.map((m) => {
                const rowTotal = m.days7.reduce((s, v) => s + v, 0);
                const isMe = !!user && (user.name === m.name || user.email === m.name);
                return (
                  <div key={m.name} className="flex border-b border-border/60 last:border-0">
                    <div className="flex w-[170px] shrink-0 items-center gap-2 px-3 py-2">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-[8px] font-bold text-white" style={{ backgroundColor: isMe ? PROJECTS_PURPLE : avatarColor(m.name) }}>
                          {initials(m.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="truncate text-xs font-medium" title={m.name}>
                        {m.name}
                        {isMe && <span className="ml-1 rounded-[2px] px-1 py-0 text-[9px] font-semibold" style={{ backgroundColor: `${PROJECTS_PURPLE}18`, color: PROJECTS_PURPLE }}>you</span>}
                      </span>
                    </div>
                    {m.days7.map((h, i) => {
                      const isToday = toYMD(days[i]) === toYMD(new Date());
                      const intensity = h === 0 ? 0 : Math.min(h / 8, 1);
                      return (
                        <div key={i} className="flex flex-1 items-center justify-center px-2 py-1.5">
                          {h > 0 ? (
                            <span
                              className="flex h-7 w-full max-w-[56px] items-center justify-center rounded-[3px] text-[11px] font-semibold"
                              style={{
                                backgroundColor: `${PROJECTS_PURPLE}${intensity > 0.66 ? "2E" : intensity > 0.33 ? "22" : "16"}`,
                                color: PROJECTS_PURPLE,
                                outline: isToday ? `1px solid ${PROJECTS_PURPLE}55` : undefined,
                              }}
                              title={`${m.name} · ${days[i].toLocaleDateString()} · ${h}h`}
                            >
                              {Math.round(h * 10) / 10}h
                            </span>
                          ) : (
                            <span className={`h-7 w-full max-w-[56px] rounded-[3px] border border-dashed border-border/60 ${isToday ? "border-solid border-primary/30" : ""}`} />
                          )}
                        </div>
                      );
                    })}
                    <div className="flex w-[64px] shrink-0 items-center justify-center px-2">
                      <span className="text-xs font-bold">{Math.round(rowTotal * 10) / 10}h</span>
                    </div>
                  </div>
                );
              })
            )}
            {/* Totals row */}
            {matrix.length > 0 && (
              <div className="flex border-t-2 border-border bg-muted/30">
                <div className="w-[170px] shrink-0 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Total</div>
                {dayTotals.map((h, i) => (
                  <div key={i} className="flex flex-1 items-center justify-center px-2 py-2">
                    <span className="text-[11px] font-bold">{h ? `${Math.round(h * 10) / 10}h` : "—"}</span>
                  </div>
                ))}
                <div className="flex w-[64px] shrink-0 items-center justify-center px-2">
                  <span className="text-[11px] font-bold" style={{ color: PROJECTS_PURPLE }}>{Math.round(weekTotal * 10) / 10}h</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Entry detail list */}
      {inWeek.length > 0 && (
        <Card className="overflow-hidden rounded-[4px]">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="text-sm font-semibold">Entries — {weekLabel}</CardTitle>
            <CardDescription className="text-xs">{inWeek.length} time entries</CardDescription>
          </CardHeader>
          <div className="max-h-[360px] overflow-y-auto scrollbar-thin">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-card">
                <tr className="border-b border-border">
                  <th className="px-4 py-2 font-semibold text-muted-foreground">Date</th>
                  <th className="px-4 py-2 font-semibold text-muted-foreground">Member</th>
                  <th className="px-4 py-2 font-semibold text-muted-foreground">Project</th>
                  <th className="px-4 py-2 font-semibold text-muted-foreground">Task</th>
                  <th className="px-4 py-2 font-semibold text-muted-foreground">Note</th>
                  <th className="px-4 py-2 text-right font-semibold text-muted-foreground">Hours</th>
                </tr>
              </thead>
              <tbody>
                {inWeek
                  .slice()
                  .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
                  .map((e, i) => (
                    <tr key={i} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-2 text-muted-foreground">{fmtDate(e.date)}</td>
                      <td className="whitespace-nowrap px-4 py-2">
                        <span className="flex items-center gap-1.5">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: avatarColor(e.userName) }} />
                          {e.userName || "Unassigned"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2">
                        <span className="font-mono font-semibold" style={{ color: PROJECTS_PURPLE }}>{e.projectKey || "—"}</span>
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-2" title={e.taskTitle}>{e.taskTitle}</td>
                      <td className="max-w-[180px] truncate px-4 py-2 text-muted-foreground" title={e.note}>{e.note || "—"}</td>
                      <td className="whitespace-nowrap px-4 py-2 text-right font-semibold">{e.hours}h</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
