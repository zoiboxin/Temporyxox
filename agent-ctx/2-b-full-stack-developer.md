# Task 2-b — Projects module views (Milestones / Timeline / Tasks polish)

**File touched:** `src/components/oryxos/modules/projects/views-project.tsx` (1083 → 2136 lines; ONLY the three in-scope functions rewritten + imports + two tiny module-level helpers. `ListTab`, `ProjectCard`, `ProjectDetail`, `DetailStat` untouched — verified by line-shift audit, +10 lines exactly matching the added imports.)

## MilestonesTab
- Local `view: "overview" | "details"` state (default `overview`), pill switcher top-right (LayoutDashboard / ListChecks, active = white on PROJECTS_PURPLE, inactive = bordered muted, `rounded-[4px] px-3 py-1.5 text-xs font-semibold`), open/overdue badges kept top-left.
- **Overview:** 5 `KpiCard`s (Total/Flag/PURPLE, Open/CircleDot/WARNING, Closed/CheckCircle2/SUCCESS, Overdue/AlertTriangle/DANGER, Due-next-30/CalendarClock/INFO; due-today counts toward the 30-day window). Charts row (md:grid-cols-2): SVG donut (r=40, stroke-dasharray segments Overdue DANGER → Open WARNING → Closed SUCCESS so each milestone counts once; muted track via `currentColor`; center total + legend with counts/%) and a 12-month bar chart (flex items-end, purple bars, month MMM labels, window starts at earliest upcoming month or current month). Third card: per-project completion rows (color square + key + name + closed/total + overdue badge + colored Progress, `max-h-80 overflow-y-auto`). Empty state when no milestones at all.
- **Details:** `grid lg:grid-cols-[280px_1fr]`. Left panel lists ALL projects (0-milestone ones muted, "0"), each row = color square + name + closed/total + mono key + h-0.5 Progress, selected = `bg-muted/60` + 2px left border in project color; auto-selects first project via `useEffect` (falls back if project deleted). Right panel = Flag chip in 15% project tint, name + key + `PROJECT_STATUS_META` badge + "X of Y milestones closed · N overdue", completion Progress, milestones sorted by dueDate (nulls last), rows click-toggle via existing `toggleMut` (line-through when closed, description `line-clamp-1`, red due date + overdue chip, shared status chip). Outline "Add milestone" preselects the project.
- Single `MilestoneFormPage` instance kept; now `projectIdRequired={!projectId}` so the top button / empty-state action resets `projectId=""` (picker shown, old behavior) while the Details button sets the project id (picker hidden). `toggleMut`/`createMut` unchanged.

## TimelineTab
- `mode: "gantt" | "calendar" | "list" | "milestones"` (default gantt) with icon segmented control (GanttChart/CalendarDays/List/Flag, `h-8 w-8 rounded-[4px]`, title + aria-label + aria-pressed, active purple) and a description of the active mode.
- **gantt:** existing bars preserved + month header strip (justify-between labels, sampled to ≤12 on long ranges with a 240-iteration guard) + absolute DANGER 1px "Today" marker at today's % position; Upcoming Milestones card kept below.
- **calendar:** Monday-start month grid via imported `startOfWeek`/`addDays`/`toYMD` (rows computed, no fixed 42 cells), prev/next/Today controls, day cells with ≤3 chips (milestone dots in project color, "Start:/Due: project" chips) + "+N more", today highlighted in purple; EmptyState when no dated data.
- **list:** merged project start/due + milestone events sorted ascending, grouped under month headers with counts; icons Play (start) / CheckCircle2 (milestone) / Calendar (due), project key chip, red date + overdue chip + red border on overdue.
- **milestones:** vertical timeline (left line + colored dots) of all milestones sorted by dueDate with project chip, date, status chip.
- All hooks before the loading early-return; `grouped` memo retained for gantt.

## TasksTab
- "Group by" Select (None / Project / Status / Priority, default None) → groups rendered with sticky headers (`sticky top-0 bg-background/95 backdrop-blur-sm`, e.g. "Project — ORYX OryxOS Platform v2" + count pill, project = color square, status/priority = dot), groups ordered canonically (projects order / DEFAULT_STAGES / PRIORITY_META, "No …" last). Flat list preserved for None; single `renderTaskRow` helper keeps filters, Add Task and `completeMut` byte-identical behavior.
- Summary line now: "X of Y tasks" + chips Overdue (red, only if >0), Due today (amber), Completed (green); due-today computed via `parseDate`+`toYMD` with null guards.

## Shared
- Module-level `msChipStyle` / `msChipLabel` helpers dedupe the closed/overdue/open chip (used by Milestones details, Timeline list + milestones + upcoming card). No new deps, no new files; charts are pure SVG/CSS.

## Verification
- `bunx eslint src/components/oryxos/modules/projects/views-project.tsx` → **0 problems** (fixed one `react-hooks/immutability` error by replacing the `.map` accumulator with a plain for-loop for donut offsets).
- `bunx tsc --noEmit` → no errors in views-project.tsx (remaining pre-existing errors are in unrelated `upload/extracted/*` files).
- Dev log shows `✓ Compiled` with no errors after the change.

## Trade-offs
- Donut "Open" slice excludes overdue (overdue drawn as its own DANGER slice) so the donut sums to total instead of double counting.
- Month-bar window shows only months ≥ current month (per spec "next 12 months"), so past-due milestones appear in the donut/overdue KPI but not in the bars.
- Calendar uses inline purple ring/boxShadow for "today" instead of a Tailwind ring class to avoid hard-coded blue/indigo and keep the 4px-corner Fluent look.
- Gantt "Today" label sits in a reserved `pt-4` strip above the bars to avoid overlapping row text.
