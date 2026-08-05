# REBUILD-STEP3 — Dashboard Shell Rebuild

**Agent:** full-stack-developer
**Task ID:** REBUILD-STEP3
**Date:** 2026-08-05
**File:** `src/components/oryxos/dashboard/dashboard-shell.tsx` (rewritten from 1020 → 2004 lines)

## Context
The previous dashboard-shell.tsx was missing imports and render cases for 16 newly created modules. It also lacked sidebar grouping, right sidebar dock, report issue modal, logout confirmation, user panel sheet, floating QuickDrop, and the 3-state sidebar toggle.

The `app-store.ts` was already updated with all SubTab types (HRMSubTab, CRMSubTab, ERPSubTab, ProjectsSubTab, FinanceSubTab, AssetsSubTab, ProcurementSubTab, InventorySubTab, VendorManagementSubTab, ExpensesSubTab, WorkspaceSubTab, SettingsSubTab) + dock state (quickDropDocked, stickyNotesDocked, dockedNoteIds) + sidebarHidden + a 3-state toggleSidebar.

The `modules.ts` catalog has 33 modules. The `use-enabled-modules` hook filters navItems + DOCK_QUICK_MODULES.

## What Was Done
Rewrote `dashboard-shell.tsx` to deliver:

1. **All 33 module imports + render cases** in `renderModule()` switch
2. **Sidebar grouping** — 5 groups (Workspace / Modules / Business / Productivity / Insights & Tools) with uppercase label headers + inline submenus (`ml-3 border-l border-border pl-3`) shown below the active module
3. **Left Dock Panel (48px)** — App logo, 8 DOCK_QUICK_MODULES icons, bottom row: Settings gear (floating Popover with 7 sub-pages), Report Issue (Bug, amber), Logout (red)
4. **Right Sidebar Dock (40px)** — `<RightSidebar />` wrapped in a `relative` div (so its absolute drop-zone overlay works)
5. **Report Issue Modal** — Dialog with title, module dropdown, priority, description, attachment, submit → `POST /api/cpanel/issues`
6. **Logout Confirmation Modal** — Dialog with Cancel + Logout
7. **User Panel Sheet** — Slides from right: avatar (with upload), name, email, role, plan, status selector (4 options), profile info, 4 quick actions, quiet mode switch, workspace info, sign out
8. **Floating QuickDrop Panel** — Conditional on `isModuleEnabled("quickdrop")`
9. **3-State Sidebar Toggle** — Uses existing `toggleSidebar` (expanded → collapsed → hidden → expanded). Toggle icon: PanelLeftClose / PanelLeft / PanelLeftOpen
10. **Topbar** — Mobile menu, app name, clickable company name (opens `/company/{slug}` new tab), search, notifications, theme toggle, user avatar dropdown (My Account, My Profile, Settings, Control Panel, Subscription, Invite, Sign Out)
11. **Module Toolbar (36px)** — 3-state toggle + breadcrumb + primary action (MODULE_PRIMARY_ACTION for all 33 modules) + secondary actions + module chip + Commands shortcut. Dispatches `oryxos:toolbar-action` event.
12. **Sub-tab Navigation** — 12 `XXX_SUB_ITEMS` constants + `renderSubmenu()` helper

## Architecture Notes
- `SidebarContent` reads sub-tab state directly from `useAppStore` (avoids prop-drilling 12 setters)
- Settings Popover uses `useAppStore.getState()` to set sub-tab without re-rendering the dock
- `sidebarHidden` hides the aside entirely (no w-0 overflow-hidden transition needed)
- Right sidebar wrapped in `relative` div for its absolute overlay to work

## Verification
- `bun run lint`: **0 errors, 0 warnings** ✓
- Root route (`GET /`): HTTP 200 ✓
- Dev server stable ✓
- All existing features preserved (command palette, onboarding wizard, notifications, theme toggle) ✓

## Files Changed
- **REWRITTEN** `src/components/oryxos/dashboard/dashboard-shell.tsx`
