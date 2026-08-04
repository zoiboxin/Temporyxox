# Task MKT-PAGES — Marketing Pages

## What was built
A single self-contained `marketing-pages.tsx` component (~1,050 lines) exposing 5 marketing pages routed via Zustand `view` state, plus shared `MarketingNavbar` + `MarketingFooter` + `PageLayout` wrapper.

## Files touched
- **Created** `src/components/oryxos/landing/marketing-pages.tsx` — full implementation
- **Updated** `src/stores/app-store.ts` — extended `AppView` type with `"products" | "pricing" | "solutions" | "company" | "contact"`
- **Updated** `src/app/page.tsx` — added `MarketingPages` import, `MARKETING_VIEWS` array, and routing branch after dashboard/cpanel checks

## Architecture
- View→component map: `MARKETING_PAGE_MAP` + `<AnimatePresence mode="wait">` wraps each page transition with `opacity/y` fade (12px).
- Each page returns `<PageLayout>` (Navbar + main + Footer with `mt-auto`).
- All sections use `whileInView` scroll reveal via shared `fadeUp` / `staggerContainer` variants.
- All cards: `rounded-[4px]` + `hover:-translate-y-1 hover:shadow-md`.
- Primary buttons: `bg-[#0078D4] hover:bg-[#005A9E] text-white`.
- Geist Sans retained (no font changes).

## Pages
1. **ProductsPage** — Hero with search input (filters by label/description), grouped grid (Popular / Modules / Stack-free). Each module card uses MODULES data + per-id feature/price/group metadata. Empty state with clear button. Bottom CTA.
2. **PricingPage** — 3 tiers (Starter $29, Professional $79 popular w/ blue border + badge, Enterprise Custom). 9-row comparison table with horizontal scroll on mobile. 6-question FAQ accordion.
3. **SolutionsPage** — 6 alternating-layout solution sections (Operations, Finance, Sales, HR, Projects, Management). Each has icon, title, description, 3 feature mini-cards, and CTA buttons.
4. **CompanyPage** — About hero, 4-stat row, 4-card values grid, 4-card Trust & Security section, gradient CTA (`from-[#0078D4] via-[#005A9E] to-[#5C2D91]`).
5. **ContactPage** — Hero, contact form (name/email/subject select/message) with submit button + loading spinner + sonner toast, 3 office cards (SF, London, Singapore), 4 social link buttons, contact info card, 3-question FAQ accordion.

## Shared components
- **MarketingNavbar** — sticky, glass blur, Back-to-Home button + OryxLogo, 5 nav items (Products/Pricing/Solutions/Company/Contact), Sign In + Get Started CTAs, mobile menu with animated expand.
- **MarketingFooter** — 4-column links, OryxLogo + description, 4 social icons (Twitter/Github/Linkedin/MessageCircle), SOC 2 / ISO line, `mt-auto` for sticky bottom.
- **PageLayout** — `min-h-screen flex flex-col` wrapper.

## Quality
- `bun run lint` — 0 errors, 0 warnings (only pre-existing warnings in other modules remain).
- Responsive: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` patterns throughout; tables wrapped in `overflow-x-auto`.
- Empty state in ProductsPage when search returns no matches.
- Loading state on contact form submit (spinner + disabled).
- All interactive elements use `rounded-[4px]`.

## View routing in page.tsx
Marketing views are placed AFTER auth guards for dashboard/cpanel, so logged-in users can still view marketing pages. Public access preserved (no auth required).
