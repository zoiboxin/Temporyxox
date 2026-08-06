# Task: SETTINGS-EXPAND-1 — Expand tenant Settings module to 7 sub-pages

## Task ID
SETTINGS-EXPAND-1

## Agent
full-stack-developer

## Task
Rewrite `/home/z/my-project/src/components/oryxos/modules/settings-module.tsx` (was 1196 lines, 5 simple tabs) into the reference 7-sub-page structure, and update the dashboard sidebar Settings gear to open a floating popover menu.

## Work Log

### 1. Reference study
- Read worklog (last 200 lines) to absorb Office 365 theme conventions:
  - `#0078D4` primary, `#323130` text, `#605E5C` muted, `#EDEBE9` borders, `#107C10` success, `#A4262C` danger, `#FF8C00` warning
  - `rounded-[4px]` everywhere
  - Uppercase tracking-tight headers
  - Save buttons styled `bg-[#0078D4] hover:bg-[#005A9E] text-white rounded-[4px]`
  - Toasts via `sonner`
- Read existing `settings-module.tsx` (5 simple shadcn Tabs: Profile/Workspace/Notifications/Security/Appearance) — confirmed far less capable than reference.
- Verified `useAppStore` already exposes `SettingsSubTab` type (`"system" | "configuration" | "users" | "roles" | "appearance" | "backup" | "upgrade"`) + `settingsSubTab`/`setSettingsSubTab` — default `"configuration"`.
- Confirmed `/api/cpanel/settings` (GET/PUT/POST) already exists with CPanelSetting model, in-memory cache, and bulk upsert pattern.

### 2. Rewrote `src/components/oryxos/modules/settings-module.tsx` (1196 → 2883 lines)
Single-file `"use client"` module with the full reference structure:

**Left sub-page nav** (`w-56` sidebar, 7 items):
- System (Monitor) · Configuration (Settings) · Users (Users) · Roles (Shield) · Appearance (Palette) · Backup (HardDrive) · Upgrade (Zap)
- Active item highlighted with `#0078D4` background, white text, 4px radius
- Mobile fallback button to open nav (md:hidden)

**`useTenantSettings` hook** (shared): GET `/api/cpanel/settings` on mount → hydrate; `save(group, fields)` PUTs with `{ settings: prefixedFields, scope: "tenant" }` and merges into local state.

**System sub-page** (`SystemSubPage`):
- 3 info cards (Company, Current plan, Domain with status dot)
- License key card with masked display + copy button (uses `navigator.clipboard`, sonner toast)
- Storage usage card with progress bar (red > 80%)
- Quick actions grid (module count, register domain, view license, delete account)
- `DeleteAccountDialog` AlertDialog requiring user to type DELETE

**Configuration sub-page** (`ConfigurationSubPage`) — 9 horizontal tab triggers in a `TabsList`:
1. **Organization** (`OrganizationTab`) — logo upload area, legal name, trade name, CR #, tax ID, industry dropdown, country, phone, email, website, address (Textarea)
2. **Regional** (`RegionalTab`) — country dropdown (25 countries in `COUNTRY_DATA` map); changing country auto-fills `currency`, `currencySymbol`, `dialingCode`, `locale`, `language`. Plus number format, decimal places, measurement system, tax ID label, tax rate, tax type, fiscal year end.
3. **Temporal** (`TemporalTab`) — timezone (27 entries), date format, time format, calendar start day, week numbering, fiscal year start; live preview line shows current time in chosen locale/timezone
4. **Billing** (`BillingTab`) — invoice prefix, next number, quotation prefix, payment terms, late fee %, tax lines, invoice notes (Textarea), invoice footer (Textarea), show tax breakdown toggle, enable discount toggle
5. **Notifications** (`NotificationsTab`) — 10 toggle rows: system maintenance, email alerts, desktop alerts, push, weekly digest, mentions, task reminders, security alerts, module updates, billing alerts
6. **Branding** (`BrandingTab`) — primary/accent/sidebar/header colors (native color picker + hex input via `ColorField`), border radius, font family, logo URL, animations/glassmorphism/compact toggles
7. **Security** (`SecurityTab`) — password min length, require upper/lower/digit/special toggles, lockout threshold + duration, 2FA, login alerts, session timeout, auto logout, IP blocking, audit log
8. **Masters** (`MastersTab`) — default currency, UoM, warehouse, tax category, payment method, shipping method, status, priority
9. **Delete** (`DeleteTab`) — auto purge toggle, purge days, require confirmation, allow restore; danger zone card with "Purge now" AlertDialog

Each tab: local `useState` from hydrated settings, independent `SaveButton` calling `useTenantSettings.save(group, form)`, sonner toast on success/error.

**Users sub-page** (`UsersSubPage`): searchable table (Name+email, Role badge, Status with colored dot, Last active) over 6 mock users, "Add user" button.

**Roles sub-page** (`RolesSubPage`): 4 role cards (Admin/Manager/Member/Viewer) each with a permissions matrix (View/Edit/Delete × 6 modules: HR/CRM/ERP/Projects/Finance/Reports). Clickable perm cells with colored check.

**Appearance sub-page** (`AppearanceSubPage`): 3 theme buttons (Light/Dark/System) using `next-themes` `useTheme`; accent color picker (6 presets + native input); font-size slider (12–18px); compact mode + animations toggles.

**Backup sub-page** (`BackupSubPage`): auto-backup toggle + frequency select; backup table (Name, Date, Size, Type, Status, Restore action) with 6 mock snapshots. "Create backup" creates an "In progress" row that flips to "Completed" after 1.4s with random size. "Restore" shows spinner for 1.2s then toasts.

**Upgrade sub-page** (`UpgradeSubPage`): current plan card + 4 pricing tiers (Starter $29, Growth $99 highlighted, Scale $299, Enterprise $999) with feature lists + upgrade buttons; marketplace teaser with 3 add-on modules.

**Shared building blocks**: `SectionHeader`, `FieldLabel`, `SaveButton`, `ToggleRow`, `FormSkeleton`, `ColorField` — all Office365-styled.

### 3. Updated `src/components/oryxos/dashboard/dashboard-shell.tsx` (999 → 1072 lines)
- Added `Monitor`, `Palette`, `HardDrive` to lucide-react imports
- Destructured `settingsSubTab` + `setSettingsSubTab` from `useAppStore`
- Added `settingsMenuOpen` state
- Added outside-click + Escape handler via `useEffect` (uses `data-settings-menu` + `data-settings-trigger` attributes for closest() check)
- Replaced the bottom Settings gear click handler: now toggles `settingsMenuOpen` (was `setModule("settings")`)
- Added floating popover (`absolute left-12 bottom-0 z-50 w-56`) with 7 sub-page items, each calling `setModule("settings") + setSettingsSubTab(item.id) + setSettingsMenuOpen(false)`
- Active sub-tab highlighted with `text-[#0078D4]` + `bg-primary/10`
- The "Profile & settings" item in the user dropdown menu still works (calls `setModule("settings")` — opens with whatever sub-tab is currently selected)

### 4. Verification
- `bun run lint` — **0 errors, 0 warnings** ✓ (EXIT: 0)
- `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/` → **200** ✓
- Dev log shows: `GET / 200 in 215ms (compile: 85ms, render: 129ms)` ✓ (no compile errors after rewrite)
- `/api/cpanel/settings` GET returns existing settings JSON (smtp_host, branding_leadership_team, etc.) — the new `useTenantSettings` hook hydrates from this ✓

## Stage Summary
- Replaced a 5-tab shadcn-Tabs settings page with the reference 7-sub-page structure (System / Configuration / Users / Roles / Appearance / Backup / Upgrade).
- The Configuration sub-page contains all 9 reference config tabs with full form fields, auto-fill behavior on country change, and independent save per tab.
- All persistence flows through the existing `/api/cpanel/settings` API (GET to load, PUT with `{ settings, scope: "tenant" }` to save), using prefixed keys (`org_name`, `regional_currency`, `billing_invoicePrefix`, `security_twoFactor`, `notifications_emailAlerts`, etc.).
- Dashboard sidebar Settings gear now opens a floating popover menu (right of the gear icon, `left-12 bottom-0`) with all 7 sub-pages, matching the reference RAR dashboard behavior.
- All styling uses the Office 365 theme constants, 4px border-radius everywhere, uppercase tracking-tight headers, and the prescribed Save button styling.

## Files Changed
- **REWRITTEN** `src/components/oryxos/modules/settings-module.tsx` (1196 → 2883 lines)
- **EDITED** `src/components/oryxos/dashboard/dashboard-shell.tsx` (999 → 1072 lines; added imports, state, outside-click handler, floating popover)
