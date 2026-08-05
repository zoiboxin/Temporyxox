# Task MKT-EXTRA — 7 More Marketing Pages + Blogs/Reviews APIs

## What was built
Extended the existing `marketing-pages.tsx` from 5 pages (~1,930 lines) to 12 pages (~3,700 lines), plus two new API routes. All routed through the existing Zustand `view` state + `MARKETING_PAGE_MAP` + `<AnimatePresence mode="wait">` transition wrapper.

## Files touched
- **Created** `src/app/api/blogs/route.ts` — GET with `slug`, `category`, `limit`, `featured` filters; returns 6 posts.
- **Created** `src/app/api/reviews/route.ts` — GET (approved only) + POST (returns pending review).
- **Edited** `src/components/oryxos/landing/marketing-pages.tsx` — added 7 page components + updated `MARKETING_PAGE_MAP` + updated footer link columns to use `setView`.
- **Edited** `src/stores/app-store.ts` — extended `AppView` type with 7 new views.
- **Edited** `src/app/page.tsx` — extended `MARKETING_VIEWS` array; converted all route-level component imports to `next/dynamic` lazy imports with `ssr:false`.

## Architecture decisions

### Why lazy-load every route-level component in page.tsx?
The home route (`/`) eagerly imported `OryxLanding`, `MarketingPages`, `AuthScreen`, `DashboardShell`, `CPanelApp`. With my additions, `marketing-pages.tsx` ballooned to ~3,700 lines with 12 page components, dozens of icons, plus `Table` and `Accordion` shadcn primitives (each pulling in radix-ui). Combined with `DashboardShell` (which transitively imports all 16 module files), Turbopack ran out of memory compiling `/` and the next-server was OOM-killed.

Converting each route-level component to `dynamic(() => import(...), { ssr: false, loading: () => <FullScreenLoader /> })` means:
- The home route bundle only contains the small `Page` router + `FullScreenLoader`.
- Each heavy component compiles in its own chunk on demand.
- The first visit to `/` is fast; navigating to `/dashboard`, `/blog`, etc. shows the loader briefly while the chunk compiles.

This is a strictly additive change — the public API of `page.tsx` is unchanged.

## Pages added

### 6. BlogPage
- Hero "Insights & Resources" + search bar.
- 7 category filter chips (All, AI & Automation, Operations, Engineering, Sales & CRM, People & HR, ERP & Supply).
- Featured post card (large, gradient cover, author avatar, read button) — only shown when no filter/search active.
- 3-col blog post grid with category badge, title, excerpt, author initials, date, read time.
- Pagination (prev/next + numbered, 5 posts per page).
- Newsletter CTA with email input + sonner toast.
- Fetches `/api/blogs` via `useEffect`+`fetch` with `cache: "no-store"`.
- States: skeleton loading (6 cards with `animate-pulse`), error with retry, empty with clear-filters.

### 7. CareersPage
- Hero "Build the Future with ORYXOS".
- 7 department filter chips.
- Jobs table (shadcn `Table`) with Role / Department badge / Location (with MapPin) / Type / Level / Apply button.
- 6-card benefits grid (Health, Remote-First, Learning Budget, Equity, Flexible Hours, Team Retreats).
- "Don't see your role?" CTA.

### 8. SupportPage
- Hero with search bar "How can we help you?".
- 6 category cards (Getting Started, Configuration, Account & Billing, API & Developers, Security, Reports) with article counts.
- Support ticket form (name/email/subject/priority/message) with loading spinner + sonner toast on submit.
- 4 documentation link cards (Documentation, API Reference, Video Library, Status Page).
- 5-question FAQ accordion.

### 9. CommunityPage
- Hero "Join the ORYXOS Community".
- 4 upcoming event cards (date/time/type/attending count).
- 6 forum topic cards with post counts and category-specific icons.
- 4 top contributor cards with role-colored avatar + badge (MVP/Champion/Helper/Rising Star) using `Trophy` icon.

### 10. ResourcesPage
- Hero "Resources to Accelerate Growth".
- Tab filter (All/Guides/Templates/Webinars/Case Studies) as horizontally-scrollable button group.
- Resource cards grouped by category with type-specific icons (BookOpen/FileText/Video/Briefcase).
- Each card has format+size badge and a Download button with sonner toast.

### 11. TermsPage
- Legal layout with `Scale` badge, "Last updated: January 1, 2025".
- 11 numbered sections, each with heading + paragraph.
- `Separator` between sections.
- Email contact footer (`legal@oryxos.com`).

### 12. PrivacyPage
- Legal layout with `Lock` badge, "Last updated: January 1, 2025".
- 11 sections including bullet lists (sections 2, 3, 8 use bullets).
- `Separator` between sections.
- Email contact footer (`privacy@oryxos.com`).

## APIs

### `/api/blogs`
- 6 hardcoded posts across 6 categories.
- Each post: id, slug, title, category, date, readTime, excerpt, HTML content, authorName, authorRole, isFeatured, tags, coverGradient.
- GET query params: `slug`, `category`, `featured`, `limit`.

### `/api/reviews`
- 6 hardcoded approved reviews.
- GET returns `{ success, reviews }` filtered to `status === "approved"`.
- POST accepts JSON body, returns `{ success, review }` with `status: "pending"` and timestamp-based id. Validates body and returns 400 on parse error.

## Quality
- `bun run lint` — 0 errors, 0 warnings.
- `bunx tsc --noEmit -p tsconfig.json` — no errors in any touched file (only pre-existing errors in unrelated files).
- All interactive elements use `rounded-[4px]`.
- All primary buttons use `bg-[#0078D4] hover:bg-[#005A9E] text-white`.
- Framer-motion `whileInView` scroll reveal on every section via shared `fadeUp`/`staggerContainer` variants.
- Hover effects on all cards (`hover:-translate-y-1 hover:shadow-md`).
- Responsive grids throughout (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`).
- Geist Sans retained (no font changes).

## End-to-end smoke test (all passing)
- `GET /api/blogs` → 6 posts
- `GET /api/blogs?slug=building-ai-assistant` → 1 post (correct title)
- `GET /api/blogs?category=Engineering` → 1 post
- `GET /api/blogs?limit=2` → 2 posts
- `GET /api/reviews` → 6 approved reviews
- `POST /api/reviews` → returns review with `status: "pending"` and timestamp id
- `GET /` → HTTP 200, 27 KB HTML, compiles in ~19s on first hit (Turbopack)

## Notes for next agent
- The dev server in this sandbox is fragile under memory pressure. The double-fork pattern (`( setsid bash -c 'exec bunx next dev -p 3000 > /tmp/oryx-dev.log 2>&1' & )`) keeps the process parented to PID 1 and survives across shell sessions. Single `nohup ... &` does NOT survive.
- First compile of `/` takes ~19s due to the size of the transitive import graph (dashboard shell pulls in all 16 module files). Subsequent compiles are cached.
- The `next/dynamic` lazy imports in `page.tsx` are critical — without them, Turbopack OOM-kills while compiling `/`.
