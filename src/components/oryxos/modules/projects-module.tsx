"use client";

// ============================================================
// PROJECTS MODULE (root)
// ProofHub-inspired project management: dashboard, projects
// list, kanban board, tasks, milestones, timeline, gantt,
// calendar, personal "Me" view, reports & custom workflows.
//
// Parts live in ./projects/ — this file is the shell that
// wires store-driven sub-tabs, queries & shared dialogs.
// ============================================================
import * as React from "react";
const { useState, useMemo } = React;
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/lib/api-client";
import { useAppStore, type ProjectsSubTab } from "@/stores/app-store";
import { Button } from "@/components/ui/button";
import { KanbanSquare, Plus } from "lucide-react";
import { PROJECTS_PURPLE } from "./projects/constants";
import { SUB_TABS, SubTabBar } from "./projects/shared";
import { DashboardTab, ReportsTab } from "./projects/views-dashboard";
import { BoardTab } from "./projects/views-board";
import { ListTab, MilestonesTab, TasksTab, TimelineTab } from "./projects/views-project";
import { CalendarTab, GanttTab, MeTab, TimesheetsTab } from "./projects/views-time";
import { AnnouncementsTab, DiscussionsTab, WikiTab } from "./projects/views-collab";
import { SettingsTab } from "./projects/views-settings";
import { ProjectFormDialog, TaskDetailDialog, TaskFormDialog } from "./projects/dialogs";

export function ProjectsModule() {
  const projectsSubTab = useAppStore((s) => s.projectsSubTab);
  const setProjectsSubTab = useAppStore((s) => s.setProjectsSubTab);
  const user = useAppStore((s) => s.user);

  // ---- Queries ----
  const projectsQ = useQuery({
    queryKey: ["projects"],
    queryFn: () => api.get<{ items: any[] }>("/api/ms/projects"),
  });
  const tasksQ = useQuery({
    queryKey: ["projects-tasks-all"],
    queryFn: () => api.get<{ items: any[] }>("/api/ms/tasks"),
  });
  const milestonesQ = useQuery({
    queryKey: ["projects-milestones-all"],
    queryFn: () => api.get<{ items: any[] }>("/api/ms/milestones"),
  });
  const teamQ = useQuery({
    queryKey: ["projects-team"],
    queryFn: () => api.get<{ items: any[] }>("/api/ms/team"),
  });

  const projects = projectsQ.data?.items || [];
  const tasks = tasksQ.data?.items || [];
  const milestones = milestonesQ.data?.items || [];
  const team = teamQ.data?.items || [];

  // ---- Shared state ----
  const [detailProjectId, setDetailProjectId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [newTask, setNewTask] = useState<{
    status: string;
    projectId: string;
    assignMe?: boolean;
  } | null>(null);
  const [newProjectOpen, setNewProjectOpen] = useState(false);

  // task id → title, for dependency indicators
  const depTitles = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of tasks) map[t.id] = t.title;
    return map;
  }, [tasks]);

  const openTask = (t: any) => t?.id && setEditingTaskId(t.id);
  const tabsLoading = projectsQ.isLoading || tasksQ.isLoading;

  return (
    <div className="flex h-full flex-col">
      {/* Module header */}
      <div className="border-b border-border bg-background px-4 pb-3 pt-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px]"
              style={{ backgroundColor: `${PROJECTS_PURPLE}15` }}
            >
              <KanbanSquare className="h-5 w-5" style={{ color: PROJECTS_PURPLE }} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Projects</h1>
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground sm:text-sm">
                Plan, track & deliver work — boards, tasks, gantt, calendar, time, discussions, wiki & reports.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="rounded-[4px]"
              onClick={() => setNewTask({ status: "todo", projectId: "" })}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              New Task
            </Button>
            <Button
              size="sm"
              className="rounded-[4px] text-white"
              style={{ backgroundColor: PROJECTS_PURPLE }}
              onClick={() => setNewProjectOpen(true)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              New Project
            </Button>
          </div>
        </div>

        {/* Sub-tab bar (driven by app-store projectsSubTab) */}
        <div className="mt-3">
          <SubTabBar
            tabs={SUB_TABS}
            active={projectsSubTab}
            onSelect={(id: ProjectsSubTab) => setProjectsSubTab(id)}
            accent={PROJECTS_PURPLE}
          />
        </div>
      </div>

      {/* Content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={projectsSubTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            {projectsSubTab === "dashboard" && (
              <DashboardTab
                projects={projects}
                tasks={tasks}
                milestones={milestones}
                user={user}
                loading={tabsLoading}
                onOpenTask={openTask}
                onOpenProject={() => setProjectsSubTab("list")}
              />
            )}
            {projectsSubTab === "list" && (
              <ListTab
                projects={projects}
                tasks={tasks}
                loading={projectsQ.isLoading}
                detailId={detailProjectId}
                setDetailId={setDetailProjectId}
                onOpenTask={openTask}
                onNewTask={(projectId) => setNewTask({ status: "todo", projectId })}
              />
            )}
            {projectsSubTab === "board" && (
              <BoardTab
                projects={projects}
                tasks={tasks}
                loading={tasksQ.isLoading}
                depTitles={depTitles}
                onOpenTask={openTask}
                onNewTask={(status, projectId) => setNewTask({ status, projectId })}
              />
            )}
            {projectsSubTab === "tasks" && (
              <TasksTab
                projects={projects}
                tasks={tasks}
                loading={tasksQ.isLoading}
                depTitles={depTitles}
                onOpenTask={openTask}
                onNewTask={(projectId) => setNewTask({ status: "todo", projectId })}
              />
            )}
            {projectsSubTab === "milestones" && (
              <MilestonesTab
                projects={projects}
                milestones={milestones}
                loading={milestonesQ.isLoading}
              />
            )}
            {projectsSubTab === "timeline" && (
              <TimelineTab projects={projects} loading={projectsQ.isLoading} />
            )}
            {projectsSubTab === "gantt" && (
              <GanttTab
                projects={projects}
                tasks={tasks}
                loading={tabsLoading}
                onOpenTask={openTask}
              />
            )}
            {projectsSubTab === "calendar" && (
              <CalendarTab
                tasks={tasks}
                milestones={milestones}
                loading={tabsLoading}
                onOpenTask={openTask}
              />
            )}
            {projectsSubTab === "discussions" && (
              <DiscussionsTab projects={projects} />
            )}
            {projectsSubTab === "wiki" && (
              <WikiTab projects={projects} />
            )}
            {projectsSubTab === "announcements" && (
              <AnnouncementsTab projects={projects} />
            )}
            {projectsSubTab === "me" && (
              <MeTab
                projects={projects}
                tasks={tasks}
                user={user}
                loading={tabsLoading}
                onOpenTask={openTask}
                onNewTask={(projectId) =>
                  setNewTask({ status: "todo", projectId, assignMe: true })
                }
              />
            )}
            {projectsSubTab === "timesheets" && (
              <TimesheetsTab user={user} />
            )}
            {projectsSubTab === "reports" && (
              <ReportsTab projects={projects} tasks={tasks} loading={tabsLoading} />
            )}
            {projectsSubTab === "settings" && (
              <SettingsTab projects={projects} loading={projectsQ.isLoading} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Shared dialogs */}
      <TaskFormDialog
        open={!!newTask}
        onOpenChange={(o) => !o && setNewTask(null)}
        defaultStatus={newTask?.status || "todo"}
        projectId={newTask?.projectId || ""}
        projects={projects}
        assignMe={newTask?.assignMe}
        currentUser={user}
        allTasks={tasks}
        team={team}
      />
      <ProjectFormDialog open={newProjectOpen} onOpenChange={setNewProjectOpen} />
      <TaskDetailDialog
        taskId={editingTaskId}
        tasks={tasks}
        projects={projects}
        onClose={() => setEditingTaskId(null)}
        currentUser={user}
        team={team}
      />
    </div>
  );
}
