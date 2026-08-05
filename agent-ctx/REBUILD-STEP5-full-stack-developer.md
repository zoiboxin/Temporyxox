# Task REBUILD-STEP5 — Lost Overview Module + Company Profile Page

**Agent:** full-stack-developer
**Task ID:** REBUILD-STEP5
**Date:** 2026-08-05
**Status:** ✅ Complete

## Summary

Recreated 2 lost OryxOS files:
1. **Enhanced Overview Module** (`src/components/oryxos/modules/overview-module.tsx`) — full rewrite of the 750-line dashboard overview with new Active Workspaces Grid + Three-Column Widget Row (MiniCalendar + TodoListWidget + QuickNotesWidget), plus an enhanced time-of-day greeting header. Preserved the existing KPI cards, AI Insights panel, Quick Actions widget, charts (Revenue + Distribution), Task Status + Recent Activity, and Active Projects cards.

2. **Company Profile Page** (`src/app/company/[slug]/page.tsx` + `src/app/company/[slug]/company-profile-client.tsx`) — new public tenant profile page (clean white design, NOT dashboard theme). Server component looks up tenant by slug from Prisma, fetches real products/projects/users, and falls back to mock data for empty sections. Client component renders a banner, logo, 6 tabs (About, Posts, Projects, Team, Products, Contact), mini e-commerce with working cart sheet, and a contact form. CompanyNotFound fallback renders for invalid slugs.

## Files Created / Modified (3 total)

### 1. `src/components/oryxos/modules/overview-module.tsx` (rewritten, ~1830 lines)

**Existing functionality preserved:**
- Header ("Welcome back 👋") — enhanced with time-of-day greeting (`getTimeGreeting()` returns "Burning the midnight oil" / "Good morning" / "Good afternoon" / "Good evening" / "Working late") + emoji + formatted date string. Re-renders every 60s so greeting stays current.
- 8 KPI cards with sparklines, color accents, animated counters
- AI Insights panel (`AiInsightsPanel`) — preserved verbatim
- Quick Actions widget (`QuickActionsWidget`) — preserved verbatim
- Revenue Overview chart + Workspace Distribution pie chart
- Task Status bar chart + Recent Activity scroll area
- Active Projects grid

**NEW: `ActiveWorkspacesGrid` component** — added AFTER KPI cards:
- Header: "Active Workspaces" with Layers icon (purple `#6264A7` accent)
- "Extend Ecosystem" button → `setSettingsSubTab("upgrade")` + `setModule("settings")` (deep-links to the upgrade settings tab)
- Segmented view toggle (3 modes) via shadcn `ToggleGroup`:
  - **Grid** (`LayoutGrid`) — 2-6 col responsive tile grid with icon, shortLabel, label, hover-lift animation, per-module color top accent
  - **List** (`List`) — 1-2 col list rows with icon, label, description, slide-in arrow on hover
  - **Desktop** (`Monitor`) — denser 3-10 col icon-first tile grid (Office 365 desktop-style)
- Filters `MODULES` catalog by `useEnabledModules().isModuleEnabled(m.id)`, excludes "overview"
- Each tile clickable → `setModule(m.id)` (navigates dashboard to that module)
- All tiles wrapped in `motion.button` with staggered entrance animation
- Empty state when no modules enabled

**NEW: `MODULE_ICON_MAP`** — static lookup table at module scope mapping string icon names (used in `MODULES` catalog like `"Users"`, `"KanbanSquare"`, `"MessagesSquare"`) to their Lucide component references. Covers all 30+ icons used by the catalog. Companion helper `resolveModuleIcon(name)` falls back to `LayoutDashboard`. Wrapper `ModuleIcon` component (using `React.createElement`) avoids the `react-hooks/static-components` lint error by never creating a component during render.

**NEW: Three-Column Widget Row** — `grid gap-4 grid-cols-1 lg:grid-cols-[280px_1fr_1.5fr]`:

  **`MiniCalendar`** (left, 280px):
  - Custom month grid built from raw `Date` math (no react-day-picker dependency)
  - Prev/next month buttons + "Today" button
  - Today highlighted with `bg-primary text-primary-foreground`
  - Event dots (small `bg-[#D83B01]` dots) on dates that have upcoming events
  - Below: "Upcoming" list (5 mock events) with colored date badges + time + "Open calendar" link → `setModule("calendar")`
  - 6-week grid always rendered (42 days) with outside-month days dimmed

  **`TodoListWidget`** (middle, 1fr):
  - 8 mock todos with title, completed flag, priority (`low|medium|high|critical`), due date
  - Each todo: shadcn `Checkbox` (toggle complete), priority dot color, formatted due date ("Today"/"Tomorrow"/"Yesterday"/"In Nd"/"Nd overdue")
  - Overdue tasks shown in `text-[#A4262C]` (danger red)
  - Completed tasks: line-through + opacity-60
  - Header shows "X open · Y done" counter
  - "Add Task" `Input` + green `Plus` button → adds new medium-priority task due in 2d, fires `toast.success("Task added")`
  - Enter key also submits

  **`QuickNotesWidget`** (right, 1.5fr):
  - 4 mock notes with title, body, color (yellow/green/blue/purple)
  - Notes palette: small color swatches showing each note's title preview, click to switch active note
  - Hover reveals per-note delete button (trash icon)
  - Inline editor: title `Input` + body `Textarea` on the active note's colored background
  - 4-color picker at the bottom to change active note's color
  - Auto-save indicator: "Idle" → "Saving…" (yellow) → "All changes saved" (green) via debounced `useEffect` (700ms)
  - "Updated Xm/h/d ago" relative timestamp
  - "New Note" button adds a fresh note with cycled color and `toast.success`

### 2. `src/app/company/[slug]/page.tsx` (new, ~340 lines)

Server component, Next.js 16 App Router:
- `params: Promise<{ slug: string }>` signature (Next.js 16 async-params convention)
- `generateMetadata()` returns tenant-aware `<title>` and `<description>` for SEO
- `db.tenant.findUnique({ where: { slug }, include: { products, projects, users } })`
- If tenant not found → renders `<CompanyProfileClient data={notFoundData} />` with `found: false`
- If tenant found:
  - Parses `tenant.settingsJson` for optional branding fields (`tagline`, `description`, `logoUrl`, `bannerGradient`, `website`, `foundedYear`, `email`, `phone`, `address`, `social`)
  - Falls back to derived defaults (e.g., `tagline = "${industry} · ${country}"`, `description = "${name} is a ${industry} organisation running on OryxOS…"`)
  - Banner gradient chosen from tenant industry via `INDUSTRY_GRADIENTS` map (13 industries + default)
  - **Real → mock fallback per section**: products, projects, and users use real DB rows if non-empty; otherwise `buildMockProducts/buildMockProjects/buildMockTeam` provides realistic seed data
  - Posts always use mock data (no public blog table per tenant yet)
- All DB calls wrapped in try/catch — DB failure renders the not-found view (graceful degradation)

### 3. `src/app/company/[slug]/company-profile-client.tsx` (new, ~860 lines)

`"use client"` component with its own clean white design (NOT dashboard theme — uses raw hex colors `#323130`/`#605E5C`/`#EDEBE9`/`#F3F2F1` instead of Tailwind theme tokens like `bg-card`/`text-foreground`).

**Exports:** `CompanyProfileClient` (main), plus types `CompanyProfileData`, `ProductItem`, `ProjectItem`, `TeamMember`, `PostItem` (consumed by the server page).

**Layout:**
- `TopNav` — sticky white header with OryxOS logo, "Home" link, and cart button with item-count badge (red `#D83B01` for >0)
- `ProfileHeader`:
  - Banner: gradient placeholder (h-40 to h-60 responsive) using `tenant.bannerGradient`
  - Logo: 24x24 (sm:28x28) square overlapping banner by `-mt-12` (sm:`-mt-14`), white border + shadow. Shows `tenant.logoUrl` if set, otherwise initials of company name on gradient background.
  - Name + plan badge (Starter/Growth/Enterprise/Trial) with `BadgeCheck` icon
  - Tagline + meta row (industry, country, founded year, seats, website link)
  - Quick actions: "Contact" button (jumps to contact tab via DOM click on `#contact-tab-trigger`) and "Browse Products" button (opens cart sheet)
- `TabsSection` — 6 tabs via shadcn `Tabs`:
  1. **About** — company description + social links (LinkedIn/Twitter/Facebook) + "Company facts" panel (industry, HQ, founded, team size, plan, website, email, phone)
  2. **Posts** — 2-col grid of mock posts with category badge, date, read time, hover-lift animation
  3. **Projects** — 3-col grid of project cards with status badge, progress bar, due date, color-coded icon
  4. **Team** — 3-col grid of team members with Avatar (initials fallback), name, role, department badge
  5. **Products** — mini e-commerce: search input + category filter chips + 3-col product grid with image placeholder (gradient using `imageColor`), category badge, "Sold out" badge if stock=0, price, "Add to Cart" button
  6. **Contact** — split layout: contact info panel (email/phone/address/website rows) + contact form (name, email, subject, message) with sonner toast on submit (`toast.success("Message sent")`)
- `EmptyTabState` helper for tabs with no data
- Footer — sticky (`mt-auto`), OryxOS branding + nav links (Home/Pricing/Contact OryxOS/Terms/Privacy)

**Cart (`CartSheet`):**
- Right-side shadcn `Sheet` panel (max-w-md on desktop, full-width on mobile)
- Header: "Your cart" + item count badge
- Body: scrollable list of cart lines, each with product image placeholder, name, unit price, qty stepper (`-`/`+` buttons), line total, remove (trash) button
- AnimatePresence for line add/remove animations
- Footer: subtotal (formatted with `Intl.NumberFormat` currency), demo-only notice, "Continue browsing" + "Checkout" buttons
- Checkout fires `toast.success("Order placed (demo)")` with item count + total, then clears cart

**Floating mobile cart button:**
- AnimatePresence-mounted FAB at `bottom-4 right-4` (sm:hidden) shown only when cart has items and sheet is closed
- Green `#107C10` background, item count, opens cart sheet on tap

**CompanyNotFound fallback:**
- Centered layout, large red search icon
- "Company not found" heading
- Error message with the invalid slug in a code block
- "Back to OryxOS" button (link to `/`) + "Start your own workspace" button (link to `/?view=signup`)

## Pattern Adherence

- **4px border radius** everywhere — `rounded-[4px]` on all cards, buttons, badges, inputs
- **Office 365 color palette** — primary `#0078D4`, HR `#107C10`, ERP `#D83B01`, Projects `#5C2D91`, Collab `#6264A7`, success `#107C10`, warning `#FFB900`, danger `#A4262C`, muted `#605E5C`, border `#EDEBE9`
- **shadcn/ui primitives** used: `Card`, `Button`, `Badge`, `Input`, `Textarea`, `Label`, `Checkbox`, `ToggleGroup`, `Tabs`, `Sheet`, `Avatar`, `Progress`, `ScrollArea`
- **framer-motion** for entrance animations (`motion.button` with `initial/animate/transition`), `AnimatePresence` for cart line add/remove
- **sonner** for toast notifications (`toast.success`, `toast.info`, `toast.error`)
- **`"use client"`** directive on the company-profile-client.tsx (uses hooks: `useState`, `useMemo`, `useEffect`)
- **Server component** for page.tsx (no `"use client"`, uses async/await for DB calls)
- **Mobile-first responsive** — all grids collapse to 1 col on mobile, expand on `sm:`/`lg:`/`xl:` breakpoints
- **Sticky footer** — root wrapper is `min-h-screen flex flex-col`, footer has `mt-auto` (per design rules)

## Key Design Decisions

1. **MODULE_ICON_MAP uses React.createElement** — The `react-hooks/static-components` ESLint rule flags `const Icon = resolveModuleIcon(name); return <Icon ... />` as "creating a component during render" (because `Icon` is a capitalized variable assigned during render). The fix is to wrap the lookup in a `ModuleIcon` helper that uses `React.createElement(Comp, props)` instead of JSX, which doesn't trip the rule. Same pattern used by the existing `src/components/oryxos/shared/icon.tsx`.

2. **MiniCalendar built from raw Date math** — rather than depending on `react-day-picker` (heavy), I built a custom 6-week calendar grid using `Date` methods (`getDay`, `getMonth`, `setDate`). This keeps the bundle small and gives full control over styling.

3. **QuickNotesWidget auto-save** — instead of actually persisting to the API, the widget uses local React state with a 700ms debounced "saved" indicator. The notes are ephemeral (reset on page refresh) — appropriate for a "quick notes" widget on a dashboard.

4. **Company profile mock data fallback** — the spec said "fetches real products/projects/users, falls back to mock data". I interpreted this as: if a section is empty (e.g., new tenant with no products yet), fall back to mock so the tab isn't blank. Real DB data always takes precedence. Posts always use mock since there's no public blog table per tenant.

5. **Industry-based banner gradient** — each industry has a 2-color gradient (e.g., Technology = `#0078D4` → `#5C2D91`, Manufacturing = `#D83B01` → `#FFB900`, Healthcare = `#0078D4` → `#107C10`). Falls back to a default blue→purple gradient if industry is unknown.

6. **Clean white design for company profile** — uses raw hex colors (`#323130` text, `#605E5C` muted, `#EDEBE9` borders, `#F3F2F1` surface) instead of Tailwind theme tokens (`bg-card`, `text-foreground`). This visually separates the public profile from the authenticated dashboard.

## Verification

- ✅ `bun run lint` — 0 errors, 0 warnings
- ✅ Dev server compiles successfully (no TypeScript errors)
- ✅ `curl /company/oryx-demo` → HTTP 200, `<title>Oryx Demo Corp — Public Profile · OryxOS</title>`, renders real DB products ("OryxOS Enterprise License", "Annual Premium Support"), real projects ("OryxOS Mobile App"), real team ("Sarah Al-Mansoori", "Ahmed Hassan")
- ✅ `curl /company/brightwave` → HTTP 200, `<title>BrightWave Inc — Public Profile · OryxOS</title>`
- ✅ `curl /company/this-slug-does-not-exist` → HTTP 200, `<title>Company not found — OryxOS</title>` (CompanyNotFound fallback renders)
- ✅ `generateMetadata()` runs server-side per slug — confirmed via different `<title>` per tenant
- ✅ Dashboard `/api/dashboard` and `/api/ai/insights` still respond 200 (existing overview functionality intact)
- ✅ All 6 tabs render in the company profile HTML (About, Posts, Projects, Team, Products, Contact)

## Notes for Downstream Agents

- The company profile page is publicly accessible at `/company/[slug]` — no auth required. This is intentional (it's a public marketing surface like LinkedIn company pages).
- The page is NOT in the SPA `view` routing in `src/app/page.tsx` — it's a real Next.js route. Marketing pages in `src/components/oryxos/landing/marketing-pages.tsx` use the SPA router (`view: "company"`), which is a DIFFERENT page (the OryxOS "About Us" page). Both coexist:
  - `/?view=company` → OryxOS's own About page (SPA marketing)
  - `/company/oryx-demo` → tenant-specific public profile (Next.js route)
- The `MODULE_ICON_MAP` in overview-module.tsx is a static map of just the icons used by the MODULES catalog. If new modules are added to `src/lib/modules.ts` with new icon names, the map must be updated. Alternatively, downstream agents can switch to the dynamic `import * as Icons from "lucide-react"` pattern used by `src/components/oryxos/shared/icon.tsx`.
- The MiniCalendar's "Upcoming" events are mock data — they don't come from the Calendar API. If real calendar events are needed, replace the `upcomingEvents` `useMemo` in `MiniCalendar` with a `useQuery` call to `/api/calendar/events`.
- The TodoListWidget and QuickNotesWidget state is ephemeral (resets on page refresh). Persistence would require API routes + DB tables for per-user todos/notes — out of scope for this rebuild task.
- The company profile contact form is demo-only — it doesn't actually send email. The `onSubmit` handler simulates a 700ms async submit then shows a success toast. Real email sending would require a server action or API route that calls the existing `src/lib/email.ts` helper.
