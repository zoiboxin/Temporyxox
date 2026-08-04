# DASHBOARD-UPGRADE — full-stack-developer

## Task
Upgrade `/home/z/my-project/src/components/oryxos/dashboard/dashboard-shell.tsx` (was 684 lines) to add a **dock panel** and **universal module toolbar** inspired by Office 365 / reference design.

## What changed

### 1. Dock Panel (48px wide, leftmost)
- Hidden on mobile (`hidden lg:flex`), full-height vertical icon strip
- App "O" icon at top (`gradient-brand`), click → Overview module
- 6 quick-access module icons (Overview, Collaboration, Projects, Calendar, AI Assistant, Reports) with their Office 365 accent colors
- Settings + Logout at the bottom
- Each button: `motion.button` with `whileHover={{ scale: 1.1 }}` / `whileTap={{ scale: 0.9 }}`
- Active module shows a spring-animated left indicator bar (`layoutId="dock-active-indicator"`)
- Radix `Tooltip` on every dock icon (side="right")

### 2. Topbar (48px high, h-12)
- Moved INSIDE the right-of-dock `flex-1 flex flex-col min-w-0` container
- Left: mobile hamburger (Sheet) + "ORYX**OS**" wordmark + divider + company/tenant name (truncated, sm+)
- Right: search trigger (md+, with ⌘K kbd), mobile search icon, theme toggle, notifications dropdown (unchanged), help button, user menu (unchanged)
- Sidebar toggle button removed from topbar → moved to module toolbar

### 3. Universal Module Toolbar (36px high, h-9)
- `motion.div` keyed on `module` so it fades in on module change
- Left: sidebar toggle (`PanelLeft`/`PanelLeftClose`) + mobile Sheet trigger + breadcrumb `Home / [Module]` (label colored with module accent)
- Center: module-specific primary action button (colored with module accent, hover-darken via `shade()` helper). Config in `MODULE_PRIMARY_ACTION` map — e.g. HR → "Add Employee", CRM → "New Lead", Projects → "New Project", Collaboration → "New Channel", Finance → "New Invoice", Calendar → "New Event", Settings → "Save Changes", etc.
- Secondary actions: Filter, Refresh, Export (sm+), More
- Right: module chip (md+) + "⌘ Commands" shortcut (md+)
- Primary + refresh actions dispatch a `oryxos:toolbar-action` CustomEvent so individual modules can react if they wire up a listener (forward-compatible, no coupling)

### 4. Layout restructure
```
flex h-screen overflow-hidden bg-background
├── Dock (48px, hidden on mobile)
└── flex-1 flex flex-col min-w-0
    ├── header h-12 (topbar)
    ├── motion.div h-9 (module toolbar)
    ├── flex flex-1 overflow-hidden
    │   ├── aside (sidebar, existing SidebarContent, unchanged)
    │   └── main flex-1 flex flex-col
    │       ├── h-0.5 gradient accent bar (existing)
    │       ├── flex-1 overflow-y-auto (renderModule, existing)
    │       └── footer h-9 (existing, unchanged)
    ├── CommandPalette (existing)
    └── OnboardingWizard (existing)
```

## Preserved (DO NOT REMOVE — verified intact)
- `SidebarContent` component (logo, nav, cpanel shortcut, plan card) — verbatim
- `renderModule()` switch with all 17 modules
- Notifications dropdown (with mark-read, mark-all-read, icons, timeAgo)
- Command palette + Cmd/Ctrl+K shortcut
- Onboarding wizard auto-show for new users
- User menu dropdown (profile, cpanel, billing, invite, sign out)
- Footer status bar (systems operational, version, © OryxOS, Powered by AI)
- Module gradient accent bar above main content
- Mobile Sheet sidebar
- 4px border radius everywhere, Office 365 colors, Geist Sans (no font changes)

## New helpers
- `DOCK_QUICK_MODULES` — array of 6 quick-access dock entries
- `MODULE_PRIMARY_ACTION` — map of module id → { label, icon, color }
- `shade(hex, amt)` — darken/lighten hex for hover states on dynamic module colors

## Verification
- `bun run lint` → clean, no errors
- Dev server recompiles successfully (`GET / 200`)
- File: 684 → 998 lines

## Worklog
Appended to `/home/z/my-project/worklog.md` under `Task ID: DASHBOARD-UPGRADE`.
