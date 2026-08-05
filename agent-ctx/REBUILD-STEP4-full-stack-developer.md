# Task REBUILD-STEP4 — Lost Microservices Rebuild

**Agent:** full-stack-developer
**Task ID:** REBUILD-STEP4
**Date:** 2026-08-05
**Status:** ✅ Complete

## Summary

Recreated 5 lost OryxOS microservices (assets, procurement, inventory, vendor, expense) following the exact pattern of `mini-services/hr-service/index.ts`. Each is a standalone Bun HTTP server with its own SQLite database, multi-tenant isolation via `x-tenant-id` header, `/health` endpoint, CORS headers, JSON responses, and a polyglot contract comment block at the top.

Also updated `src/lib/api-gateway.ts` to register the 5 new service ports and created 38 Next.js proxy route files (collection routes + `[id]` routes + dashboard routes) under `src/app/api/{assets,procurement,inventory,vendors,expenses}/`.

## Files Created (44 total)

### Microservices (5 directories, 10 files)

| Service | Port | DB | Tables | Endpoints | Seed |
|---|---|---|---|---|---|
| `assets-service/` | 3015 | assets.db | 4 (assets, asset_categories, asset_locations, asset_maintenance) | 14 (GET/POST/PUT/DELETE on assets+cats+locs+maintenance + dashboard + health) | 15 assets, 5 cats, 4 locs, 6 maintenance |
| `procurement-service/` | 3016 | procurement.db | 5 (procurement_requests, suppliers, purchase_orders, po_items, goods_receipts) | 13 (CRUD on requests+suppliers, GET/POST/PUT on POs, GET/POST on GRNs, dashboard, health) | 12 PRs, 8 suppliers, 6 POs, 4 GRNs |
| `inventory-service/` | 3017 | inventory.db | 5 (products, warehouses, categories, inventory_stocks, stock_movements) | 15 (CRUD on products+warehouses+categories, GET/POST on movements+stocks, dashboard, health) | 15 products, 4 warehouses, 6 cats, 20 stocks, 10 movements |
| `vendor-service/` | 3018 | vendors.db | 7 (vendors, vendor_contacts, vendor_contracts, vendor_compliance, vendor_payments, vendor_performance, vendor_categories) | 21 (CRUD on vendors+contacts+contracts+compliance+payments, GET/POST on performance+categories, dashboard, health) | 10 vendors, 12 contacts, 6 contracts, 8 compliance, 10 payments, 6 performance, 5 cats |
| `expense-service/` | 3019 | expenses.db | 6 (expenses, expense_budgets, expense_recurring, expense_approvals, expense_attachments, expense_categories) | 17 (CRUD on expenses+budgets+recurring+approvals, GET/POST/DELETE on attachments, GET/POST on categories, dashboard, health) | 15 expenses, 5 budgets, 4 recurring, 6 approvals, 8 attachments, 8 cats |

Each microservice has:
- `package.json` with `{"name":"oryxos-XXX-service","type":"module","scripts":{"dev":"bun --hot index.ts"}}`
- `index.ts` (~470-660 lines) following the exact hr-service skeleton

### Proxy Routes (38 files)

Created under `src/app/api/`:
- `assets/route.ts`, `assets/[id]/route.ts`, `assets/categories/route.ts`, `assets/categories/[id]/route.ts`, `assets/locations/route.ts`, `assets/locations/[id]/route.ts`, `assets/maintenance/route.ts`, `assets/maintenance/[id]/route.ts`, `assets/dashboard/route.ts` (9 files)
- `procurement/requests/route.ts`, `procurement/requests/[id]/route.ts`, `procurement/suppliers/route.ts`, `procurement/suppliers/[id]/route.ts`, `procurement/purchase-orders/route.ts`, `procurement/purchase-orders/[id]/route.ts`, `procurement/goods-receipts/route.ts`, `procurement/dashboard/route.ts` (8 files)
- `inventory/products/route.ts`, `inventory/products/[id]/route.ts`, `inventory/warehouses/route.ts`, `inventory/warehouses/[id]/route.ts`, `inventory/categories/route.ts`, `inventory/categories/[id]/route.ts`, `inventory/movements/route.ts`, `inventory/stocks/route.ts`, `inventory/dashboard/route.ts` (9 files)
- `vendors/route.ts`, `vendors/[id]/route.ts`, `vendors/contacts/route.ts`, `vendors/contacts/[id]/route.ts`, `vendors/contracts/route.ts`, `vendors/contracts/[id]/route.ts`, `vendors/compliance/route.ts`, `vendors/compliance/[id]/route.ts`, `vendors/payments/route.ts`, `vendors/payments/[id]/route.ts`, `vendors/performance/route.ts`, `vendors/categories/route.ts`, `vendors/dashboard/route.ts` (13 files — performance and categories have no `[id]` per spec)
- `expenses/route.ts`, `expenses/[id]/route.ts`, `expenses/budgets/route.ts`, `expenses/budgets/[id]/route.ts`, `expenses/recurring/route.ts`, `expenses/recurring/[id]/route.ts`, `expenses/approvals/route.ts`, `expenses/approvals/[id]/route.ts`, `expenses/attachments/route.ts`, `expenses/attachments/[id]/route.ts`, `expenses/categories/route.ts`, `expenses/dashboard/route.ts` (12 files)

Collection routes export `GET` + `POST`; `[id]` routes export `GET` + `PUT` + `DELETE` (or `GET` + `DELETE` for `expenses/attachments/[id]`); dashboard routes export `GET` only. All use `proxyRequest(service, "/api/path", req)` from `@/lib/api-gateway`.

## Files Updated (1)

### `src/lib/api-gateway.ts`

Added 5 new ports to `SERVICE_PORTS`:
```typescript
assets: 3015,
procurement: 3016,
inventory: 3017,
vendor: 3018,
expense: 3019,
```

Also updated the doc comment at the top of the file to list all 12 microservice ports (HR/CRM/ERP/Projects/Finance + Assets/Procurement/Inventory/Vendor/Expense + Notification/Messaging).

## Pattern Adherence

All 5 microservices follow the exact `mini-services/hr-service/index.ts` pattern:

1. **Top polyglot contract comment** — documents every route, method, path
2. `import { createServer } from "http"` + `import { Database } from "bun:sqlite"`
3. `PORT` and `DB_PATH` constants
4. `db.exec("PRAGMA journal_mode = WAL")` + `PRAGMA foreign_keys = ON`
5. `CREATE TABLE IF NOT EXISTS` with `id TEXT PRIMARY KEY, tenantId TEXT NOT NULL, createdAt TEXT DEFAULT (datetime('now'))` columns
6. `CREATE INDEX IF NOT EXISTS` on tenantId + foreign keys
7. Helper functions: `corsHeaders()`, `json()`, `getId()` (service-prefixed), `parseBody()`, `getTenantId()` (reads `x-tenant-id` header)
8. `seedIfEmpty()` — checks count, seeds if 0, logs seed count to console
9. `createServer(async (req, res) => { ... })` with:
   - OPTIONS preflight → 204 + CORS headers
   - GET `/health` → `{ status: "ok", service, port, uptime }`
   - Try/catch wrapping all routes; 404 fallback `{ error: "Not found", path }`; 500 `{ error: err.message }`
10. `server.listen(PORT, ...)` with startup log
11. `process.on("SIGTERM"/"SIGINT", ...)` graceful shutdown (close server + db + exit)

Additional patterns shared across services (beyond hr-service):
- `buildUpdateQuery(fields, body)` — builds dynamic partial-update SQL (like hr-service's PATCH handler, but for PUT)
- `sendResponse(res, payload)` — DRY wrapper for `res.writeHead + res.end`
- Foreign-key joins on GET single (e.g., vendor → contacts/contracts/compliance/payments/performance)

## Business Logic Highlights

- **Inventory `applyMovement(tid, productId, warehouseId, type, quantity, ...)`** — creates stock row if missing, adjusts quantity by delta (in=+qty, out=-qty, adjust=signed), records movement with `balanceAfter` snapshot. Triggered on POST `/api/movements`.
- **Expense approval cascade** — PUT `/api/approvals/:id` with status=`approved`/`rejected` updates the parent expense's status AND calls `recalcBudgetSpent()` for any matching budgets (by categoryId or department).
- **Procurement PO totals** — POST `/api/purchase-orders` accepts `items[]` and auto-computes `subtotal`/`taxAmount`/`total` via `computeTotals(items, taxRate)`. PUT can replace items and recomputes totals.
- **Expense budget utilization** — GET `/api/budgets` returns `remaining = amount - spent` and `utilization = (spent/amount) * 100` for each budget.
- **Vendor GET single** — returns nested `contacts[]`, `contracts[]`, `compliance[]`, `payments[]`, `performance[]` in a single response (avoids N+1 from frontend).

## Verification

- ✅ `bun run lint` — 0 errors, 0 warnings
- ✅ All 5 microservices started successfully (ports 3015-3019 listening, verified via `ss -tlnp`)
- ✅ All `/health` endpoints return `{ status: "ok", service, port, uptime }` with HTTP 200
- ✅ All collection GET endpoints return seeded data with correct counts (verified via curl + Python json parser)
- ✅ CRUD tested on assets: POST → 201, GET single → 200, PUT → 200 with `updatedAt` updated, DELETE → `{ ok: true }`
- ✅ Inventory movement tested: POST with type=in qty=10 → stock quantity auto-increments (580→590), movement recorded with `balanceAfter: 590`
- ✅ Expense approval cascade tested: PUT approval status=approved → parent expense status flips pending→approved, budget spent recalculated
- ✅ Proxy route pattern matches existing `src/app/api/fin/invoices/route.ts` and `src/app/api/fin/invoices/[id]/route.ts`

## Notes for Downstream Agents

- All 5 microservices are currently running in the background (started via `(bun index.ts &)` for testing). The system's auto-restarter may pick them up via their `package.json` `dev` script (`bun --hot index.ts`).
- DB files (`assets.db`, `procurement.db`, `inventory.db`, `vendors.db`, `expenses.db`) are persisted in each service directory. If a clean re-seed is needed, delete the `.db`, `.db-wal`, `.db-shm` files and restart the service.
- A few test artifacts exist in the databases from CRUD testing (e.g., one test asset was added then a different asset was deleted — net count still matches spec). For pristine seed data, delete the DB files before next service start.
- The frontend modules `src/components/oryxos/modules/assets-module.tsx`, `procurement-module.tsx`, `inventory-module.tsx`, `vendor-management-module.tsx`, `expenses-module.tsx` already exist — they can now be wired to call `/api/assets`, `/api/procurement`, etc. (no `XTransformPort` needed in frontend; Next.js proxy routes handle port mapping automatically).
- `useEnabledModules` in `src/hooks/use-enabled-modules.ts` already includes the new module IDs — no change needed there.
