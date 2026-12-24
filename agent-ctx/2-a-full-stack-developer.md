# Task 2-a — DiscussionsTab & WikiTab improvements (views-collab.tsx)

Agent: full-stack-developer
Scope: `/home/z/my-project/src/components/oryxos/modules/projects/views-collab.tsx` ONLY (single file).
Status: DONE. ESLint on the file: CLEAN (exit 0, no output). No TS errors attributable to this file (checked via `tsc --noEmit`; remaining project errors are pre-existing in other files). Dev server compiled OK.

## What changed

### Shared helpers added (module level)
- `FilterChip` — compact purple-when-active filter chip (aria-pressed, `rounded-[3px]`, text-[10px]); now reused by Discussions status/category rows AND Wiki category row (removed duplicated chip markup there).
- `categoryColor(cat)` + `DISCUSSION_CATEGORY_COLORS` — stable hash-based pick from [PROJECTS_PURPLE, INFO, SUCCESS, WARNING, DANGER, "#6264A7", "#008575"].
- `lastActivityTs(d)` / `lastActivityMs(d)` — latest of OP createdAt and all reply createdAts.

### DiscussionsTab
1. Search input in thread-list header ("Search threads…", aria-label) — case-insensitive match on title + body.
2. Second chip row with categories ["All", ...DISCUSSION_CATEGORIES] (small "Category" label prefix); active chip = PROJECTS_PURPLE. AND-combined with status filter and search.
3. Sort: pinned first, then latest activity (last reply else createdAt) desc — list renders from new `sorted` memo; `filtered` kept for filtering only.
4. Richer rows: author avatar (AuthorAvatar h-7), reply count with MessageCircle icon + title tooltip, "· active {relTime(lastActivity)}" meta; `aria-current` on selected row.
5. Reply box: current user's avatar (from `useAppStore` user) beside textarea; Enter-to-send unchanged.
6. Thread header: category now a colored badge (tinted bg `{color}1A`, colored text) via categoryColor.
7. Empty state now distinguishes "No matching threads" (filters active) vs "No discussions". KPI strip + compose Dialog untouched. API contract untouched.

### WikiTab
1. Template picker replaces viewer on "New" (new `picking` state): grid (1/2/3 cols responsive) of 5 framer-motion cards with tinted icon chips — Blank page (FileText/NEUTRAL/General), Meeting notes (ClipboardList/INFO/Meetings, prefills today's date), How-to guide (GraduationCap/SUCCESS/Guides), Project brief (Briefcase/PROJECTS_PURPLE/Planning), FAQ (HelpCircle/WARNING/FAQ). Skeletons use only MiniMarkdown-supported syntax (##/###, **bold**, `code`, -, 1., - [ ]). "Back to pages" restores the previously selected page (saved in `prevSelRef`).
2. Editor: Edit|Preview segmented toggle (Pencil/Eye, aria-pressed) above content; Preview renders `<MiniMarkdown text={draft.content}/>` in a bordered padded area; inline markdown hint replaces old tip paragraph.
3. Editor: category is now a Select (union of existing page categories + "General" + current draft/template value → `editorCatOptions`), prefilled from template's suggested category; project Select unchanged; header shows "New page — {template}" and a Back-to-templates button for the new flow; Cancel/X → viewer for existing pages, → picker for new pages.
4. Viewer polish: title text-lg font-bold, category badge now hash-colored, project key chip (adds `selProject?.color` fallback — wiki GET returns no projectColor), author avatar + name, "updated {relTime}", word/char count meta row. Edit/Pin/Delete actions kept.
5. saveMut.onSuccess now selects the created page (POST /api/ms/wiki returns `{item}`); auto-select effect guarded by `!picking && !editing`; list item click clears picking. Search + category chips + KPI strip kept working.

### Exports/props unchanged
`MiniMarkdown`, `DiscussionsTab({ projects })`, `WikiTab({ projects })`, `AnnouncementsTab({ projects })` — callers unaffected. AnnouncementsTab and MiniMarkdown internals untouched. No new deps/files.

## Trade-offs
- Editor category is a Select only (no free-text entry) — but options union always includes the current value, so PATCH payloads remain valid; categories grow organically from template suggestions + existing pages.
- Discussions auto-select still picks `discussions[0]` (API order) rather than `sorted[0]` — pre-existing behavior left as-is.
- `relTime` on SQLite "YYYY-MM-DD HH:MM:SS" timestamps parses as local time — pre-existing quirk across the module, not changed here.
- Template "today" date is computed once per component mount (memoized) — fine for session use.

## Verification
- `bunx eslint src/components/oryxos/modules/projects/views-collab.tsx` → clean (exit 0, zero output).
- `tsc --noEmit` → no errors referencing views-collab (2044 errors all pre-existing elsewhere: assets/crm/hr modules, upload/extracted).
- Dev log: "✓ Compiled", no errors. Dev server NOT run/modified by this agent; nothing committed.
