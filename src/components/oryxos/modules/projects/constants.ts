// ============================================================
// Projects module — shared constants, types & helpers
// ============================================================
import {
  CheckSquare,
  Bug,
  BookOpen,
  Layers,
  CircleDot,
  Clock,
  Eye,
  Pause,
  PenLine,
  CheckCircle2,
} from "lucide-react";

export const PROJECTS_PURPLE = "#5C2D91";
export const SUCCESS = "#107C10";
export const WARNING = "#FFB900";
export const DANGER = "#A4262C";
export const INFO = "#0078D4";
export const NEUTRAL = "#605E5C";

export interface Stage {
  id: string;
  label: string;
  color: string;
}

export const DEFAULT_STAGES: Stage[] = [
  { id: "todo", label: "To Do", color: NEUTRAL },
  { id: "in-progress", label: "In Progress", color: INFO },
  { id: "review", label: "Review", color: WARNING },
  { id: "blocked", label: "Blocked", color: DANGER },
  { id: "done", label: "Done", color: SUCCESS },
];

export const WORKFLOW_PRESETS: { name: string; desc: string; stages: Stage[] }[] = [
  { name: "Default", desc: "To Do → In Progress → Review → Done", stages: DEFAULT_STAGES },
  {
    name: "Minimal",
    desc: "To Do → In Progress → Done",
    stages: [
      { id: "todo", label: "To Do", color: NEUTRAL },
      { id: "in-progress", label: "In Progress", color: INFO },
      { id: "done", label: "Done", color: SUCCESS },
    ],
  },
  {
    name: "Agile Sprint",
    desc: "Backlog → To Do → In Progress → Testing → Done",
    stages: [
      { id: "backlog", label: "Backlog", color: "#6264A7" },
      { id: "todo", label: "To Do", color: NEUTRAL },
      { id: "in-progress", label: "In Progress", color: INFO },
      { id: "testing", label: "Testing", color: "#008575" },
      { id: "done", label: "Done", color: SUCCESS },
    ],
  },
  {
    name: "Design",
    desc: "Brief → Concept → Review → Approved",
    stages: [
      { id: "brief", label: "Brief", color: "#6264A7" },
      { id: "concept", label: "Concept", color: INFO },
      { id: "review", label: "Review", color: WARNING },
      { id: "approved", label: "Approved", color: SUCCESS },
    ],
  },
  {
    name: "Content",
    desc: "Draft → In Review → Published",
    stages: [
      { id: "draft", label: "Draft", color: "#6264A7" },
      { id: "in-review", label: "In Review", color: WARNING },
      { id: "published", label: "Published", color: SUCCESS },
    ],
  },
];

export const PRIORITY_META: Record<string, { label: string; color: string; bg: string }> = {
  low: { label: "Low", color: NEUTRAL, bg: "#F3F2F1" },
  medium: { label: "Medium", color: INFO, bg: "#DEECF9" },
  high: { label: "High", color: "#D83B01", bg: "#FDE7E9" },
  urgent: { label: "Urgent", color: DANGER, bg: "#FDE7E9" },
};

export const TYPE_META: Record<string, { icon: any; color: string }> = {
  task: { icon: CheckSquare, color: INFO },
  bug: { icon: Bug, color: DANGER },
  story: { icon: BookOpen, color: SUCCESS },
  epic: { icon: Layers, color: PROJECTS_PURPLE },
};

export const PROJECT_STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  planning: { label: "Planning", color: INFO, bg: "#DEECF9" },
  active: { label: "Active", color: SUCCESS, bg: "#DFF6DD" },
  "on-hold": { label: "On Hold", color: WARNING, bg: "#FFF4CE" },
  completed: { label: "Completed", color: NEUTRAL, bg: "#F3F2F1" },
  archived: { label: "Archived", color: NEUTRAL, bg: "#F3F2F1" },
};

export const STATUS_COLORS: Record<string, string> = {
  todo: NEUTRAL,
  "in-progress": INFO,
  review: WARNING,
  blocked: DANGER,
  done: SUCCESS,
  backlog: "#6264A7",
  testing: "#008575",
  brief: "#6264A7",
  concept: INFO,
  approved: SUCCESS,
  draft: "#6264A7",
  "in-review": WARNING,
  published: SUCCESS,
};

export const PROJECT_COLORS = [
  "#5C2D91", "#0078D4", "#107C10", "#D83B01",
  "#6264A7", "#008575", "#A4262C", "#605E5C",
];

// Gantt geometry
export const GANTT_NAME_W = 190;
export const GANTT_DAY_W = 26;
export const GANTT_WEEK_W = 42;
export const GANTT_ROW_H = 36;

// ---------- Helpers ----------
export function fmtDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function fmtDateLong(d: Date | null | undefined) {
  if (!d) return "—";
  return d.toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });
}

export function relTime(ts?: string | Date | null) {
  if (!ts) return "";
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return fmtDate(ts);
}

export function isOverdue(dueDate?: string | Date | null) {
  if (!dueDate) return false;
  const d = new Date(dueDate);
  d.setHours(23, 59, 59, 999);
  return d.getTime() < Date.now();
}

export function initials(name?: string | null) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function avatarColor(name?: string | null) {
  if (!name) return NEUTRAL;
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return [INFO, SUCCESS, "#D83B01", PROJECTS_PURPLE, "#6264A7", "#008575", DANGER][h % 7];
}

/** Parse "YYYY-MM-DD" as a LOCAL date (avoids UTC off-by-one). */
export function parseDate(s?: string | null): Date | null {
  if (!s) return null;
  const m = String(s).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

export function toYMD(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function startOfWeek(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Monday start
  return x;
}

export function sumEntries(task: any): number {
  return (task?.timeEntries || []).reduce(
    (s: number, e: any) => s + (Number(e.hours) || 0), 0
  );
}

export function actualOf(task: any): number {
  if (task?.actualHours != null) return Number(task.actualHours);
  if (task?.spent != null) return Number(task.spent);
  return sumEntries(task);
}

export function estimateOf(task: any): number | null {
  if (task?.estimatedHours != null) return Number(task.estimatedHours);
  if (task?.estimate != null) return Number(task.estimate);
  return null;
}

export function stageIcon(id: string) {
  return STAGE_ICONS[stageIconKey(id)];
}

export function stageIconKey(id: string) {
  if (id.includes("done") || id.includes("approved") || id.includes("published") || id.includes("complete")) return "done";
  if (id.includes("progress")) return "progress";
  if (id.includes("review") || id.includes("test")) return "review";
  if (id.includes("block")) return "blocked";
  if (id.includes("brief") || id.includes("draft") || id.includes("concept") || id.includes("backlog")) return "planning";
  return "generic";
}

/** Static icon map — look up with STAGE_ICONS[stageIconKey(id)] */
export const STAGE_ICONS: Record<string, any> = {
  done: CheckCircle2,
  progress: Clock,
  review: Eye,
  blocked: Pause,
  planning: PenLine,
  generic: CircleDot,
};

export function validStages(raw: any): Stage[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const stages = raw
    .filter((s: any) => s && typeof s.id === "string" && typeof s.label === "string")
    .map((s: any) => ({ id: s.id, label: s.label, color: s.color || NEUTRAL }));
  return stages.length > 0 ? stages : null;
}

export function getStages(project?: any): Stage[] {
  return validStages(project?.metadata?.workflowStages) || DEFAULT_STAGES;
}

export function doneStageId(stages: Stage[]) {
  const done = stages.find(
    (s) => s.id === "done" || s.id === "approved" || s.id === "published" || s.id === "complete"
  );
  return (done || stages[stages.length - 1]).id;
}

export function newId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
