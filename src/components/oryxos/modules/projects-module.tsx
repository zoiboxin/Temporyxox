"use client";

// ============================================================
// PROJECTS MODULE (root)
// ProofHub-inspired project management: dashboard, projects
// list, kanban board, tasks, milestones, timeline, gantt,
// calendar, personal "Me" view, reports & custom workflows.
//
// NAVIGATION MODEL — sidebar-driven, like HRM:
// All sections (Dashboard, Projects, Board, Tasks, Milestones,
// Timeline, Gantt, Calendar, Discussions, Wiki, Announcements,
// Me, Timesheets, Reports, Settings) live in the LEFT SIDEBAR
// under Modules → Projects (PROJECTS_SUB_ITEMS in
// dashboard-shell.tsx → app-store projectsSubTab).
// There is NO in-page tab bar — this file renders a
// section-aware header (breadcrumb + contextual actions) and
// the active section's content only.
//
// Parts live in ./projects/ — this file is the shell that
// wires store-driven sections, queries & shared dialogs.
// ============================================================
import * as React from "react";
const { useState, useMemo, useEffect, useRef } = React;
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/lib/api-client";
import { useAppStore } from "@/stores/app-store";
import { Button } from "@/components/ui/button";
import { ChevronRight, KanbanSquare, Plus } from "lucide-react";
import { PROJECTS_PURPLE } from "./projects/constants";
import { PROJECT_SECTIONS } from "./projects/shared";
import { DashboardTab, ReportsTab } from "./projects/views-dashboard";
import { BoardTab } from "./projects/views-board";
import { ListTab, MilestonesTab, TasksTab, TimelineTab } from "./projects/views-project";
import { CalendarTab, GanttTab, MeTab, TimesheetsTab } from "./projects/views-time";
import { AnnouncementsTab, DiscussionsTab, WikiTab } from "./projects/views-collab";
import { SettingsTab } from "./projects/views-settings";
import { ProjectFormPage, TaskDetailPage, TaskFormPage } from "./projects/dialogs";

/** Which global header actions each section exposes */
const SECTION_ACTIONS: Record<string, { newTask?: boolean; newProject?: boolean }> = {
  dashboard: { newTask: true, newProject: true },
  list: { newProject: true },
  board: { newTask: true },
  tasks: { newTask: true },
  milestones: { newTask: true },
  timeline: { newTask: true },
  gantt: { newTask: true },
  calendar: { newTask: true },
  me: { newTask: true },
};

export function ProjectsModule() {
  const projectsSubTab = useAppStore((s) => s.projectsSubTab);
  const setProjectsSubTab = useAppStore((s) => s.setProjectsSubTab);
  const setBoardProject = useAppStore((s) => s.setProjectsBoardProject);
  const setSettingsProject = useAppStore((s) => s.setProjectsSettingsProject);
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

  // Active section meta (sidebar-driven)
  const section = PROJECT_SECTIONS[projectsSubTab] || PROJECT_SECTIONS.dashboard;
  const actions = SECTION_ACTIONS[projectsSubTab] || {};
  const SectionIcon = section.icon;

  // Reset content scroll when switching sections via the sidebar
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [projectsSubTab]);

  // Universal toolbar "New Project" button (top navbar) opens the
  // full-page New Project form (template gallery)
  useEffect(() => {
    const onToolbar = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      if (detail.module === "projects" && detail.action === "primary") {
        setNewProjectOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", onToolbar);
    return () => window.removeEventListener("oryxos:toolbar-action", onToolbar);
  }, []);

  return (
    <div className="relative flex h-full flex-col">
      {/* Section-aware header — navigation lives in the LEFT SIDEBAR */}
      <div className="border-b border-border bg-background px-4 pb-3 pt-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px]"
              style={{ backgroundColor: `${PROJECTS_PURPLE}15` }}
            >
              <SectionIcon className="h-5 w-5" style={{ color: PROJECTS_PURPLE }} />
            </div>
            <div>
              {/* Breadcrumb mirrors the sidebar path: Projects › <section> */}
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                <KanbanSquare className="h-3 w-3" style={{ color: PROJECTS_PURPLE }} />
                <span>Projects</span>
                <ChevronRight className="h-3 w-3 opacity-50" />
                <span style={{ color: PROJECTS_PURPLE }}>{section.label}</span>
              </div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{section.label}</h1>
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground sm:text-sm">
                {section.desc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {actions.newTask && (
              <Button
                size="sm"
                variant="outline"
                className="rounded-[4px]"
                onClick={() => setNewTask({ status: "todo", projectId: "" })}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                New Task
              </Button>
            )}
            {actions.newProject && (
              <Button
                size="sm"
                className="rounded-[4px] text-white"
                style={{ backgroundColor: PROJECTS_PURPLE }}
                onClick={() => setNewProjectOpen(true)}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                New Project
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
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
                onNewProject={() => setNewProjectOpen(true)}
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
                onEditWorkflow={(projectId) => {
                  setSettingsProject(projectId);
                  setProjectsSubTab("settings");
                }}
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
              <TimelineTab
                projects={projects}
                tasks={tasks}
                loading={projectsQ.isLoading}
                onOpenTask={openTask}
              />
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
              <SettingsTab
                projects={projects}
                loading={projectsQ.isLoading}
                onViewBoard={(projectId) => {
                  setBoardProject(projectId);
                  setProjectsSubTab("board");
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Full-page CRUD forms (render inside the module area only) */}
      {/* "Back to <section>" reads as page navigation from Board/Tasks/… */}
      <TaskFormPage
        open={!!newTask}
        onOpenChange={(o) => !o && setNewTask(null)}
        backLabel={`Back to ${section.label}`}
        defaultStatus={newTask?.status || "todo"}
        projectId={newTask?.projectId || ""}
        projects={projects}
        assignMe={newTask?.assignMe}
        currentUser={user}
        allTasks={tasks}
        team={team}
      />
      <ProjectFormPage
        open={newProjectOpen}
        onOpenChange={setNewProjectOpen}
        onCreated={(id) => {
          if (!id) return;
          // Jump straight to the new project's board so the template
          // workflow & seeded tasks are visible immediately
          setBoardProject(id);
          setProjectsSubTab("board");
        }}
      />
      <TaskDetailPage
        taskId={editingTaskId}
        tasks={tasks}
        projects={projects}
        onClose={() => setEditingTaskId(null)}
        backLabel={`Back to ${section.label}`}
        currentUser={user}
        team={team}
      />
    </div>
  );
}
