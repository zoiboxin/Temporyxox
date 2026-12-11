"use client";

// ============================================================
// Projects module — Dashboard & Reports views (recharts)
// ============================================================
import * as React from "react";
const { useMemo } = React;
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  FolderKanban,
  Flag,
  ListChecks,
  Target,
  Timer,
  UserCircle,
  Zap,
} from "lucide-react";
import {
  DANGER,
  DEFAULT_STAGES,
  INFO,
  NEUTRAL,
  PROJECTS_PURPLE,
  STATUS_COLORS,
  SUCCESS,
  WARNING,
  addDays,
  isOverdue,
  parseDate,
  startOfWeek,
  sumEntries,
  toYMD,
} from "./constants";
import { EmptyState, KpiCard } from "./shared";

// ============================================================
// DASHBOARD TAB
// ============================================================
export function DashboardTab({
  projects, tasks, milestones, user, loading, onOpenTask,
}: {
  projects: any[];
  tasks: any[];
  milestones: any[];
  user: any;
  loading: boolean;
  onOpenTask: (t: any) => void;
  onOpenProject: (p: any) => void;
}) {
  const myIds = useMemo(
    () => (user ? [user.id, user.email].filter(Boolean).map(String) : []),
    [user]
  );
  const isMine = (t: any) => {
    const a = String(t.assigneeId || "");
    if (!a) return false;
    return myIds.includes(a) || a.toLowerCase() === String(user?.name || "").toLowerCase();
  };

  const stats = useMemo(() => {
    const completed = projects.filter((p) => p.status === "completed").length;
    const overdue = tasks.filter((t) => t.status !== "done" && isOverdue(t.dueDate)).length;
    const myTasks = tasks.filter((t) => isMine(t) && t.status !== "done").length;
    const weekStart = startOfWeek(new Date()).getTime();
    const hoursWeek = tasks.reduce((s, t) => {
      for (const e of t.timeEntries || []) {
        const d = parseDate(e.date) || new Date(e.date);
        if (d && d.getTime() >= weekStart) s += Number(e.hours) || 0;
      }
      return s;
    }, 0);
    return { completed, overdue, myTasks, hoursWeek: Math.round(hoursWeek * 10) / 10 };
  }, [projects, tasks, myIds, user]);

  const statusData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of tasks) map[t.status] = (map[t.status] || 0) + 1;
    return Object.entries(map)
      .map(([status, count]) => ({
        status,
        name: DEFAULT_STAGES.find((s) => s.id === status)?.label || status,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [tasks]);

  const upcoming = useMemo(() => {
    const now = Date.now();
    const in7 = now + 7 * 86400000;
    return tasks
      .filter((t) => {
        if (t.status === "done" || !t.dueDate) return false;
        const d = parseDate(t.dueDate);
        return d && d.getTime() >= now - 86400000 && d.getTime() <= in7;
      })
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, 6);
  }, [tasks]);

  const activity = useMemo(
    () =>
      [...tasks]
        .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
        .slice(0, 7),
    [tasks]
  );

  const upcomingMilestones = useMemo(
    () => milestones.filter((m) => m.status !== "closed" && m.status !== "done" && m.dueDate).slice(0, 5),
    [milestones]
  );

  const kpis = [
    { label: "Total Projects", value: projects.length, icon: FolderKanban, color: PROJECTS_PURPLE, sub: "all workspaces" },
    { label: "Active", value: projects.filter((p) => p.status === "active").length, icon: Zap, color: INFO, sub: "in flight" },
    { label: "Completed", value: stats.completed, icon: CheckCircle2, color: SUCCESS, sub: "delivered" },
    { label: "Overdue Tasks", value: stats.overdue, icon: AlertTriangle, color: DANGER, sub: "needs attention" },
    { label: "My Tasks", value: stats.myTasks, icon: UserCircle, color: "#6264A7", sub: "assigned to me" },
    { label: "Hours This Week", value: stats.hoursWeek, icon: Timer, color: WARNING, sub: "time logged" },
  ];

  return (
    <div className="space-y-4">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} {...kpi} loading={loading} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Task status donut */}
        <Card className="rounded-[4px]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Task Status Distribution</CardTitle>
            <CardDescription className="text-xs">All tasks across projects</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[220px] w-full rounded-[4px]" />
            ) : statusData.length === 0 ? (
              <EmptyState icon={ListChecks} title="No tasks yet" />
            ) : (
              <>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="count"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={2}
                        strokeWidth={0}
                      >
                        {statusData.map((d) => (
                          <Cell key={d.status} fill={STATUS_COLORS[d.status] || PROJECTS_PURPLE} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 4, fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1">
                  {statusData.map((d) => (
                    <span key={d.status} className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[d.status] || PROJECTS_PURPLE }}
                      />
                      {d.name} · {d.count}
                    </span>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Project progress */}
        <Card className="rounded-[4px] lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Project Progress</CardTitle>
            <CardDescription className="text-xs">Completion per project</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
                ))}
              </div>
            ) : projects.length === 0 ? (
              <EmptyState icon={FolderKanban} title="No projects yet" />
            ) : (
              projects.slice(0, 6).map((p) => (
                <div key={p.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex h-5 w-8 shrink-0 items-center justify-center rounded-[2px] text-[8px] font-bold text-white"
                        style={{ backgroundColor: p.color }}
                      >
                        {p.key}
                      </span>
                      <span className="truncate font-medium">{p.name}</span>
                    </div>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {p.doneTaskCount ?? 0}/{p.taskCount ?? 0} tasks · {p.progress ?? 0}%
                    </span>
                  </div>
                  <Progress
                    value={p.progress ?? 0}
                    className="h-1.5 rounded-[4px]"
                    style={{ "--progress-color": p.color } as React.CSSProperties}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Upcoming deadlines */}
        <Card className="rounded-[4px]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
              <CalendarDays className="h-4 w-4" style={{ color: PROJECTS_PURPLE }} />
              Upcoming Deadlines
            </CardTitle>
            <CardDescription className="text-xs">Due within 7 days</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {loading ? (
              <Skeleton className="h-32 w-full rounded-[4px]" />
            ) : upcoming.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">Nothing due this week 🎉</p>
            ) : (
              upcoming.map((t) => {
                const overdue = isOverdue(t.dueDate);
                return (
                  <div
                    key={t.id}
                    className="flex cursor-pointer items-center gap-2 rounded-[4px] border border-border p-2 hover:shadow-sm"
                    onClick={() => onOpenTask(t)}
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: overdue ? DANGER : WARNING }}
                    />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">{t.title}</span>
                    <span className="shrink-0 text-[10px]" style={{ color: overdue ? DANGER : NEUTRAL }}>
                      {toYMD(parseDate(t.dueDate)!).slice(5)}
                    </span>
                  </div>
                );
              })
            )}
            {upcomingMilestones.length > 0 && (
              <>
                <Separator className="my-2" />
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Milestones
                </p>
                {upcomingMilestones.map((m) => (
                  <div key={m.id} className="flex items-center gap-2 rounded-[4px] border border-dashed border-border p-2">
                    <Flag className="h-3 w-3 shrink-0" style={{ color: m.projectColor || PROJECTS_PURPLE }} />
                    <span className="min-w-0 flex-1 truncate text-xs">{m.title}</span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">{fmtDateS(m.dueDate)}</span>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="rounded-[4px] lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
              <Activity className="h-4 w-4" style={{ color: PROJECTS_PURPLE }} />
              Recent Activity
            </CardTitle>
            <CardDescription className="text-xs">Latest task updates across all projects</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-40 w-full rounded-[4px]" />
            ) : activity.length === 0 ? (
              <EmptyState icon={Activity} title="No activity yet" />
            ) : (
              <div className="relative space-y-2.5 pl-5">
                <div className="absolute bottom-2 left-[7px] top-2 w-px bg-border" />
                {activity.map((t) => {
                  const tmeta = STATUS_COLORS[t.status] || PROJECTS_PURPLE;
                  return (
                    <div key={t.id} className="relative">
                      <span
                        className="absolute -left-5 top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full ring-2 ring-background"
                        style={{ backgroundColor: `${tmeta}20` }}
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tmeta }} />
                      </span>
                      <div
                        className="cursor-pointer rounded-[4px] border border-border bg-card px-2.5 py-1.5 hover:shadow-sm"
                        onClick={() => onOpenTask(t)}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="min-w-0 flex-1 truncate text-xs font-medium">{t.title}</span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">{relTimeS(t.updatedAt)}</span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-muted-foreground">
                          <span className="font-mono font-semibold">{t.projectKey}</span>
                          <span
                            className="rounded-[2px] px-1 font-semibold"
                            style={{ backgroundColor: `${tmeta}15`, color: tmeta }}
                          >
                            {t.status}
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
      </div>
    </div>
  );
}

function fmtDateS(d: any) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function relTimeS(ts?: string | Date | null) {
  if (!ts) return "";
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return fmtDateS(ts);
}

// ============================================================
// REPORTS TAB
// ============================================================
export function ReportsTab({
  projects, tasks, loading,
}: {
  projects: any[];
  tasks: any[];
  loading: boolean;
}) {
  const statusData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of tasks) map[t.status] = (map[t.status] || 0) + 1;
    return Object.entries(map)
      .map(([status, count]) => ({
        status,
        name: DEFAULT_STAGES.find((s) => s.id === status)?.label || status,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [tasks]);

  const perProject = useMemo(() => {
    return projects.map((p) => {
      const pts = tasks.filter((t) => t.projectId === p.id);
      const done = pts.filter((t) => t.status === "done").length;
      const hours = pts.reduce((s, t) => s + sumEntries(t) + Number(t.spent || 0), 0);
      return {
        name: p.key,
        fullName: p.name,
        color: p.color,
        Done: done,
        Open: pts.length - done,
        hours: Math.round(hours * 10) / 10,
        progress: p.progress ?? 0,
      };
    });
  }, [projects, tasks]);

  const hoursByDay = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of tasks) {
      for (const e of t.timeEntries || []) {
        const key = e.date ? String(e.date).slice(0, 10) : null;
        if (key) map[key] = (map[key] || 0) + (Number(e.hours) || 0);
      }
    }
    const days: { day: string; hours: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const key = toYMD(addDays(new Date(), -i));
      days.push({ day: key.slice(5).replace("-", "/"), hours: Math.round((map[key] || 0) * 10) / 10 });
    }
    return days;
  }, [tasks]);

  const totalHours = hoursByDay.reduce((s, d) => s + d.hours, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard label="Total Tasks" value={tasks.length} icon={ListChecks} color={PROJECTS_PURPLE} loading={loading} />
        <KpiCard
          label="Completion Rate"
          value={`${tasks.length ? Math.round((tasks.filter((t) => t.status === "done").length / tasks.length) * 100) : 0}%`}
          icon={Target}
          color={SUCCESS}
          loading={loading}
        />
        <KpiCard
          label="Overdue"
          value={tasks.filter((t) => t.status !== "done" && isOverdue(t.dueDate)).length}
          icon={AlertTriangle}
          color={DANGER}
          loading={loading}
        />
        <KpiCard label="Hours Logged (14d)" value={Math.round(totalHours * 10) / 10} icon={Timer} color={INFO} loading={loading} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Task Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[220px] w-full rounded-[4px]" />
            ) : statusData.length === 0 ? (
              <EmptyState icon={ListChecks} title="No tasks yet" />
            ) : (
              <>
                <div className="h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusData} dataKey="count" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={2} strokeWidth={0}>
                        {statusData.map((d) => (
                          <Cell key={d.status} fill={STATUS_COLORS[d.status] || PROJECTS_PURPLE} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 4, fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap justify-center gap-x-3 gap-y-1">
                  {statusData.map((d) => (
                    <span key={d.status} className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[d.status] || PROJECTS_PURPLE }} />
                      {d.name} · {d.count}
                    </span>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[4px]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Tasks per Project</CardTitle>
            <CardDescription className="text-xs">Done vs open</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[220px] w-full rounded-[4px]" />
            ) : perProject.length === 0 ? (
              <EmptyState icon={FolderKanban} title="No projects yet" />
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={perProject} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: 4, fontSize: 12 }} />
                    <Bar dataKey="Done" stackId="a" fill={SUCCESS} />
                    <Bar dataKey="Open" stackId="a" fill="#D8D8D8" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[4px]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Hours Logged — Last 14 Days</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[200px] w-full rounded-[4px]" />
            ) : (
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hoursByDay} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: 4, fontSize: 12 }} />
                    <Bar dataKey="hours" fill={INFO} radius={[3, 3, 0, 0]} name="hours" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[4px]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Project Completion</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <Skeleton className="h-[200px] w-full rounded-[4px]" />
            ) : perProject.length === 0 ? (
              <EmptyState icon={FolderKanban} title="No projects yet" />
            ) : (
              perProject.map((p) => (
                <div key={p.name}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium">
                      <span
                        className="mr-1.5 inline-block h-2 w-2 rounded-[1px] align-middle"
                        style={{ backgroundColor: p.color }}
                      />
                      {p.fullName}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {p.progress}% · {p.hours}h
                    </span>
                  </div>
                  <Progress
                    value={p.progress}
                    className="h-1.5 rounded-[4px]"
                    style={{ "--progress-color": p.color } as React.CSSProperties}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
