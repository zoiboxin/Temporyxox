# Task VENDOR-MICROSERVICE-1 — Vendor Management Microservice + Module

**Agent:** full-stack-developer (vendor)
**Task:** Build Vendor Management microservice (port 3018), API gateway routes, app-store sub-tab state, rewrite module with 10 store-driven sub-pages, add sidebar submenu.

## Work Log

### Step 1 — Microservice (`mini-services/vendor-service/`)
- Created `package.json` (Bun + `bun --hot index.ts`).
- Created `index.ts` (914 lines) — Bun HTTP server on port **3018**, `bun:sqlite` (`vendors.db`), WAL + FK on.
- **8 tables**: `vendors`, `vendor_contacts`, `vendor_contracts`, `vendor_compliance`, `vendor_payments`, `vendor_performance`, `vendor_documents`, `vendor_categories` — all with `tenantId` isolation + indexes.
- **Seed data (first run)**: 12 vendors, 15 contacts, 8 contracts, 15 compliance items, 12 payments, 8 performance records, 8 documents, 8 categories.
- **REST endpoints**:
  - `GET /api/vendors` (filter by status/category/search), `POST`, `PUT /:id`, `DELETE /:id`
  - `GET /api/contacts` (filter vendorId), `POST`, `DELETE /:id`
  - `GET /api/contracts` (filter vendorId), `POST`, `PUT /:id`
  - `GET /api/compliance` (filter vendorId), `POST`, `PUT /:id`
  - `GET /api/payments` (filter vendorId), `POST`, `PUT /:id`
  - `GET /api/performance` (filter vendorId), `POST`
  - `GET /api/documents` (filter vendorId), `POST`
  - `GET /api/categories`, `POST`
  - `GET /api/dashboard` — aggregated stats (totals, byStatus, byCategory, recentVendors, upcomingExpirations, complianceAlerts, topSpend)
  - `GET /health` → `{"status":"ok","service":"vendor","port":3018}`
- Reads `x-tenant-id` header on every request, filters all queries `WHERE tenantId = ?`.
- CORS headers, polyglot microservice contract comment at top, SIGTERM/SIGINT graceful shutdown.

### Step 2 — API Gateway
- Added `vendor: 3018` to `SERVICE_PORTS` in `src/lib/api-gateway.ts`.
- Created **14 proxy route files** under `src/app/api/vendors/`:
  - `route.ts` (GET+POST), `[id]/route.ts` (PUT+DELETE)
  - `contacts/`, `contacts/[id]/`
  - `contracts/`, `contracts/[id]/`
  - `compliance/`, `compliance/[id]/`
  - `payments/`, `payments/[id]/`
  - `performance/`, `documents/`, `categories/`, `dashboard/`

### Step 3 — App Store
- Added `VendorManagementSubTab` type (10 values: dashboard, directory, contacts, contracts, compliance, payments, performance, documents, reports-print, settings).
- Added `vendorManagementSubTab`/`setVendorManagementSubTab` to AppState + implementation (default `"dashboard"`).

### Step 4 — Module Rewrite (`vendor-management-module.tsx`, 1995 → 3132 lines)
- Reads `vendorManagementSubTab`/`setVendorManagementSubTab` from `useAppStore`.
- `<AnimatePresence mode="wait">` wrapping the `switch` statement.
- Horizontal sub-tab bar with all 10 tabs + animated underline (layoutId `vendor-tab-active`, VENDOR_ACCENT #D83B01).
- Header KPI strip (4 cards) loaded via TanStack Query (`/api/vendors/dashboard`).
- Mini Office-365 KPI strip on the header.
- **10 sub-pages** all fetch real data from microservice:
  1. **Dashboard** — 8 KPI cards, status pie chart, spend-by-category bar chart, recently onboarded list, alerts card (compliance/expiring/overdue/blacklist/pending), top spend table, upcoming expirations table.
  2. **Directory** — full vendor table (code, name+avatar, type, category, contact, location, rating stars, spend, status, actions) + search + status filter + category filter + add/edit dialog (17 fields) + delete confirmation.
  3. **Contacts** — table (vendor, name+avatar, position, email, phone, primary badge) + add dialog + delete.
  4. **Contracts** — table (number, vendor, title, start, end+days-left, value, auto-renew check, status, actions) + add/edit dialog + status workflow menu (mark active/expiring/expired/terminated).
  5. **Compliance** — table (vendor, doc type, name, expiry+days, status, actions) + add dialog + status workflow + **"Request Document"** button per row.
  6. **Payments** — 3 summary cards (paid/pending/overdue totals) + table (vendor, invoice, amount, due, paid, method, status) + add dialog + status workflow (mark paid/pending/overdue).
  7. **Performance** — comparison bar chart (4 metrics × vendors) + scorecards grid with PerfBar indicators + add dialog.
  8. **Documents** — grid of document cards (icon, name, vendor, uploaded by, date) + add dialog + view/download/delete menu.
  9. **Reports & Print** — 5 report cards (Vendor Spend, Performance Summary, Compliance Status, Contract Expiry, Risk Assessment) each with Generate/Download/Print + print preview card with formatted report.
  10. **Settings** — Payment & Approval (default terms, auto-approval threshold, blacklist threshold) + Rating & Compliance Policy (rating scale, require compliance docs, require performance, auto-renewal) + Notifications (3 toggles) — saves to `/api/cpanel/settings` with `vendor_*` key prefixes.
- All dialogs use shadcn/ui Dialog/AlertDialog, Select, Switch, Input, Textarea, Label, Badge.
- All mutations invalidate TanStack Query caches (`vendor-dashboard`, `vendors`, `vendor-contacts`, `vendor-contracts`, `vendor-compliance`, `vendor-payments`, `vendor-performance`, `vendor-documents`).
- Office 365 theme: PRIMARY #0078D4, VENDOR_ACCENT #D83B01, TEXT #323130, MUTED #605E5C, BORDER #EDEBE9, SUCCESS #107C10, WARNING #FFB900, DANGER #A4262C.
- 4px border-radius throughout (`rounded-[4px]`).

### Step 5 — Sidebar Submenu (`dashboard-shell.tsx`)
- Imported `VendorManagementSubTab` type from app-store.
- Added `ShieldCheck` to lucide imports (FileCheck and CreditCard already present).
- Defined `VENDOR_MANAGEMENT_SUB_ITEMS` constant (10 items with icons).
- Added `vendorManagementSubTab`/`setVendorManagementSubTab` to destructured store values in `SidebarContent`.
- Added `renderVendorManagementSubItem` helper (uses VENDOR_ACCENT #D83B01 for active state).
- Added inline submenu below Vendor Management nav item in the Business group (where Sales, Contacts, etc. are filtered) when `module === "vendor-management"`.
- The Vendor Management nav item was already in the Business group filter list (`["inventory", "assets", "procurement", "sales", "vendor-management", "contacts", "visitors", "forms"]`).
- `MODULE_PRIMARY_ACTION` already has `"vendor-management": { label: "New Vendor", icon: Plus, color: "#D83B01" }`.

## Verification

1. ✅ Microservice started: `cd mini-services/vendor-service && nohup bun index.ts`
2. ✅ Health check: `curl http://localhost:3018/health` → `{"status":"ok","service":"vendor","port":3018,...}`
3. ✅ Vendors endpoint: `curl -H "x-tenant-id: default-tenant" http://localhost:3018/api/vendors` → JSON with 12 items
4. ✅ Dashboard endpoint returns: totalVendors=12, activeVendors=10, blacklisted=1, totalSpendYTD=$985,700, avgPerformance=86.9
5. ✅ Gateway proxy routes all 14 endpoints tested end-to-end through `http://localhost:3000/api/vendors/...`
6. ✅ Full CRUD verified:
   - POST /api/vendors (create) → 201 with new id
   - PUT /api/vendors/:id (update rating+status) → updated item
   - DELETE /api/vendors/:id → `{"ok":true}`
   - POST /api/vendors/contacts, contracts, compliance, payments, performance, documents, categories → all 201
   - PUT /api/vendors/contracts/:id (status workflow) → updated
   - PUT /api/vendors/compliance/:id → updated
   - PUT /api/vendors/payments/:id → updated
   - DELETE /api/vendors/contacts/:id → `{"ok":true}`
7. ✅ `bun run lint` — **0 errors, 0 warnings**
8. ✅ Root route `http://localhost:3000/` → HTTP 200
9. ✅ Vendor PID alive after verification

## Files Changed

### Created
- `mini-services/vendor-service/package.json` (6 lines)
- `mini-services/vendor-service/index.ts` (914 lines)
- `src/app/api/vendors/route.ts`
- `src/app/api/vendors/[id]/route.ts`
- `src/app/api/vendors/contacts/route.ts`
- `src/app/api/vendors/contacts/[id]/route.ts`
- `src/app/api/vendors/contracts/route.ts`
- `src/app/api/vendors/contracts/[id]/route.ts`
- `src/app/api/vendors/compliance/route.ts`
- `src/app/api/vendors/compliance/[id]/route.ts`
- `src/app/api/vendors/payments/route.ts`
- `src/app/api/vendors/payments/[id]/route.ts`
- `src/app/api/vendors/performance/route.ts`
- `src/app/api/vendors/documents/route.ts`
- `src/app/api/vendors/categories/route.ts`
- `src/app/api/vendors/dashboard/route.ts`

### Edited
- `src/lib/api-gateway.ts` — added `vendor: 3018` to `SERVICE_PORTS`
- `src/stores/app-store.ts` — added `VendorManagementSubTab` type + state
- `src/components/oryxos/modules/vendor-management-module.tsx` — REWRITTEN (1995 → 3132 lines, +1137)
- `src/components/oryxos/dashboard/dashboard-shell.tsx` — added submenu (2401 → 2451 lines, +50)

## Stage Summary

Vendor Management module is now backed by a fully-functional polyglot microservice on port 3018 with its own SQLite database. The module is no longer using mock data — all 10 sub-pages fetch real data through the Next.js API gateway (which resolves tenantId from session cookie and proxies to the microservice). Sidebar inline submenu (10 items) with the VENDOR_ACCENT #D83B01 active state appears below the Vendor Management nav item when the module is active. All 8 tables (vendors, contacts, contracts, compliance, payments, performance, documents, categories) are seeded with realistic mock data on first run. Lint passes cleanly. HTTP 200 on root route.
