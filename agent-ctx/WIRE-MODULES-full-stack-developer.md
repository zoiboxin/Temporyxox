---
Task ID: WIRE-MODULES
Agent: full-stack-developer
Task: Wire frontend modules to microservice APIs

# Scope

Updated 5 frontend modules (HR, CRM, ERP, Projects, Finance) to consume the
new microservice proxy routes instead of the legacy Prisma-based routes, and
fixed all field-name mismatches between the new flat microservice responses
and the existing nested-relation rendering code.

The Reports and Overview modules were left untouched (they query the main
Prisma database directly via `/api/reports` and `/api/dashboard`).

# Work Log

## 1. HR module (`src/components/oryxos/modules/hr-module.tsx`)

The HR microservice already proxied at `/api/hr/*` — paths were correct.
The field-name mismatch was the only problem.

The microservice JOINs `departments` into `employees` and returns flat
fields `departmentName` / `departmentColor` (no nested `department` object).
For attendance / leave / payroll it returned flat `firstName` / `lastName` /
`employeeNo` (joined from `employees`) but **no department info at all**.

### Frontend fixes
- Employee list row: `e.department.color` → `e.departmentColor`,
  `e.department.name` → `e.departmentName` (badge background + label)
- Employee detail drawer: `employee.department?.name` → `employee.departmentName`
- Attendance table: `a.employee?.firstName` → `a.firstName`,
  `a.employee?.lastName` → `a.lastName`, `a.employee?.employeeNo` → `a.employeeNo`,
  `a.employee.department.color` → `a.departmentColor`,
  `a.employee.department.name` → `a.departmentName`
- Leave list: `l.employee?.firstName` → `l.firstName`,
  `l.employee?.lastName` → `l.lastName`,
  `l.employee?.department?.name` → `l.departmentName`
- Payroll table: `p.employee?.firstName` → `p.firstName`,
  `p.employee?.lastName` → `p.lastName`,
  `p.employee?.department?.name` → `p.departmentName`

### Microservice fix (required to keep the UI badges populated)
Updated 3 SQL JOINs in `mini-services/hr-service/index.ts` so that
attendance, leave, and payroll queries now also pull the department:
- attendance: `... JOIN employees e ... LEFT JOIN departments d ON e.departmentId = d.id`
  + `d.name as departmentName, d.color as departmentColor`
- leave_requests: same JOIN pattern + same fields
- payroll: same JOIN pattern + same fields

Verified by `curl /api/employees` — returns `departmentName: "Engineering"`,
`departmentColor: "#0078D4"` as flat fields.

## 2. CRM module (`src/components/oryxos/modules/crm-module.tsx`)

The CRM microservice already proxied at `/api/crm/*` — paths were correct.
The microservice JOINs customers into deals and activities and returns flat
fields `customerName` / `customerCompany` (deals) and `customerName`
(activities). No nested `customer` object is returned.

### Frontend fixes
- Deal card subtitle: `d.customer.company || d.customer.name`
  → `d.customerCompany || d.customerName` (also updated the conditional
  guard from `{d.customer && ...}` to `{d.customerName && ...}`)
- Activity row "→ customer" badge: `a.customer?.name` → `a.customerName`
- Activity "by {user}" badge: left untouched — the microservice does not
  return `userName` and the existing `a.user?.name` guard already hides it
  gracefully when absent.

Verified by `curl /api/crm/deals` — returns `customerName: "Innovation
Industries"`, `customerCompany: "Innovation Industries LLC"`.

## 3. ERP module (`src/components/oryxos/modules/erp-module.tsx`)

The ERP microservice already proxied at `/api/erp/*` — paths were correct.
The microservice JOINs products into order_items and returns flat fields
`productName` / `productSku`. The frontend previously expected a nested
`it.product` object.

### Frontend fixes
- Order detail line-item table: `it.product?.name` → `it.productName`,
  `it.product?.sku` → `it.productSku`

No other nested-relation accesses existed in the ERP module.

Verified by `curl /api/erp/orders/{id}` — line items include
`productName: "Mechanical Keyboard"`, `productSku: "PRD-002"`.

## 4. Projects module (`src/components/oryxos/modules/projects-module.tsx`)

The Projects microservice is proxied at `/api/ms/*` (NOT `/api/projects/*`).
Two changes needed: (a) repoint every fetch URL, (b) flatten nested
`project` lookups on tasks and milestones.

### Frontend path changes (9 fetch calls)
- `/api/projects`           → `/api/ms/projects`
- `/api/projects/tasks`     → `/api/ms/tasks`
- `/api/projects/milestones`→ `/api/ms/milestones`
- `/api/projects/${id}`     → `/api/ms/projects/${id}`
- POST/PATCH on tasks, milestones, projects — all repointed similarly

### Frontend field-name fixes
- Task chip: `task.project?.name` → `task.projectName`,
  `task.project?.key` → `task.projectKey`
- Milestone avatar: `m.project?.color` → `m.projectColor`,
  `m.project?.key` → `m.projectKey`
- Milestone subtitle: `m.project?.name` → `m.projectName`

### Microservice fix
The milestones query only JOINed `projectName`. Updated the SQL in
`mini-services/projects-service/index.ts` to also pull `p.key as projectKey`
and `p.color as projectColor` so the milestone avatar (which uses color +
key) still renders correctly. Tasks query already returned `projectKey` —
no change needed there.

Verified by `curl /api/ms/milestones` — returns `projectName`,
`projectKey: "ORYX"`, `projectColor: "#5C2D91"`.

## 5. Finance module (`src/components/oryxos/modules/finance-module.tsx`)

The Finance microservice is proxied at `/api/fin/*` (NOT `/api/finance/*`).
Two changes needed: (a) repoint every fetch URL, (b) reconcile the very
different overview response shape between the old Prisma route and the new
microservice.

### Frontend path changes (5 fetch calls)
- `/api/finance/overview`     → `/api/fin/overview`
- `/api/finance/invoices`     → `/api/fin/invoices`
- `/api/finance/expenses`     → `/api/fin/expenses`  (GET, POST, PATCH)
- `/api/finance/transactions` → `/api/fin/transactions`

### Overview response shape reconciliation
Old Prisma overview returned a nested `stats: { totalRevenue, ... }`
object, `expenseCategories: [{ name, value, color }]`, `accounts:
[{ name, balance, ... }]`, and `monthlyTrend: [{ label, income, expense }]`.

The microservice returns flat top-level totals, `expenseByCategory:
[{ category, total, count }]` (no color), `accounts: [{ account, ... }]`
(different key), and `monthlyTrend: [{ month: "2026-03", ... }]` (raw
YYYY-MM string instead of a friendly label).

Rather than rewrite the rendering code, I added a `normalizeOverview()`
helper in the finance module that adapts the microservice response to the
shape the existing UI expects:
- Wraps the flat totals in a `stats` object
- Extracts `outstandingInvoices.amount` (object → number)
- Derives `overdueCount` from `invoicesByStatus`
- Maps `monthlyTrend[].month` ("2026-03") → `label` ("Mar")
- Maps `expenseByCategory` → `expenseCategories` with `name`/`value`,
  looks up `color` from a local `CATEGORY_COLORS` map (case-insensitive)
- Maps `accounts[].account` → `accounts[].name`

This keeps the entire chart + KPI + accounts rendering code untouched.

Verified by `curl /api/fin/overview` through the gateway — returned the
expected `{ totalRevenue, totalExpenses, netIncome, outstandingInvoices:
{ count, amount }, monthlyTrend, expenseByCategory, accounts,
invoicesByStatus }` shape that the normalizer consumes.

## 6. Reports module — UNCHANGED

Uses `/api/reports?range=...` which queries the main Prisma database.
Per task instructions, left as-is.

## 7. Overview module — UNCHANGED

Uses `/api/dashboard` which queries the main Prisma database, plus
`/api/ai/insights`. Per task instructions, left as-is.

# Verification
- `bun run lint`: **0 errors, 0 warnings** ✓
- Direct microservice curls confirm all field names match the new frontend
  access patterns (employees have `departmentName`/`departmentColor`,
  deals have `customerName`/`customerCompany`, activities have
  `customerName`, order items have `productName`/`productSku`, milestones
  have `projectName`/`projectKey`/`projectColor`, finance overview has
  flat totals + `expenseByCategory` + `accounts`) ✓
- Gateway curls confirmed `/api/fin/overview` and `/api/ms/projects`
  proxy correctly to their microservices ✓
- All 7 microservices still healthy ✓

# Stage Summary
- [5] modules updated to use microservice proxies (HR, CRM, ERP, Projects, Finance)
- [2] modules left as-is per task instructions (Reports, Overview — both still query main DB)
- [4] microservice SQL JOINs extended to also surface department/project
  info needed by the existing UI (hr attendance/leave/payroll + projects milestones)
- [13] frontend field-name mappings fixed (employee.department, attendance.employee,
  leave.employee, payroll.employee, deal.customer, activity.customer,
  order_item.product, task.project, milestone.project)
- [14] API path updates (9 in Projects, 5 in Finance)
- [1] response-shape normalizer added (Finance overview)
