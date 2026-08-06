# OryxOS Multi-Tenant Database Architecture

## Overview

OryxOS uses a **two-database architecture** for multi-tenant SaaS:

```
┌─────────────────────────────────────────────────────────────┐
│                    OryxOS Platform                          │
│                                                             │
│  ┌──────────────────┐    ┌──────────────────────────────┐  │
│  │  Master DB       │    │  Tenant DB                   │  │
│  │  (oryxos_master) │    │  (oryxos_tenant)             │  │
│  │                  │    │                              │  │
│  │  • Admin users   │    │  • HR (Employees, Payroll)   │  │
│  │  • Tenants       │    │  • CRM (Customers, Deals)    │  │
│  │  • Tenant users  │    │  • Projects (Tasks, Boards)  │  │
│  │  • Plans         │    │  • Finance (Invoices)        │  │
│  │  • Module catalog│    │  • Inventory (Products)      │  │
│  │  • Subscriptions │    │  • Collaboration (Messages)  │  │
│  │  • Platform bills│    │  • Calendar, Knowledge       │  │
│  │  • Domain mgmt   │    │  • Notifications, Audit      │  │
│  │  • Audit logs    │    │  • Assets                    │  │
│  └──────────────────┘    └──────────────────────────────┘  │
│         PostgreSQL                  PostgreSQL + RLS        │
└─────────────────────────────────────────────────────────────┘
```

## Why Two Databases?

### Master Database
- **Purpose**: Platform administration — manages WHO has access and WHAT they can do
- **Access**: cpanel_app admins + API routes for auth/tenant provisioning
- **Isolation**: No tenant can access another tenant's user data
- **Models**: AdminUser, Tenant, TenantUser, Plan, ModuleCatalog, PlatformInvoice, etc.

### Tenant Database
- **Purpose**: Business data — stores all operational data across ALL tenants
- **Access**: Tenant users (filtered by their tenantId)
- **Isolation**: Row-Level Security (RLS) policies enforce tenant data isolation
- **Models**: Employee, Customer, Deal, Project, Task, Invoice, Product, etc.

## Multi-Tenant Isolation Strategy

### Approach: Shared Database + Shared Schema + RLS

This is the **AWS-recommended starting point** for SaaS platforms:
> "Start Simple: Begin with shared database, evolve as needed"

**How it works:**
1. Every table in the tenant DB has a `tenantId` column (NOT NULL)
2. PostgreSQL **Row-Level Security (RLS)** policies ensure queries only return rows matching the current tenant
3. The application sets `app.tenant_id` session variable per request
4. Even if a developer forgets `where: { tenantId }` in Prisma, RLS blocks cross-tenant access

### Setting Tenant Context

```typescript
import { withTenantContext } from "@/lib/tenant-context";
import { db } from "@/lib/db";

// API route example
export async function GET(req: Request) {
  const { user } = await getSessionFromCookie();

  // Wrap queries with tenant context — RLS auto-filters
  const employees = await withTenantContext(user.tenantId, async () => {
    return db.employee.findMany(); // RLS ensures only this tenant's employees
  });

  return Response.json({ employees });
}
```

### RLS Policy (per table)

```sql
CREATE POLICY tenant_isolation ON "Employee"
  FOR SELECT USING ("tenantId" = current_tenant_id());

CREATE POLICY tenant_insert ON "Employee"
  FOR INSERT WITH CHECK ("tenantId" = current_tenant_id());

CREATE POLICY tenant_update ON "Employee"
  FOR UPDATE USING ("tenantId" = current_tenant_id());

CREATE POLICY tenant_delete ON "Employee"
  FOR DELETE USING ("tenantId" = current_tenant_id());
```

## Database Connection Layer

| Import | Database | Purpose |
|--------|----------|---------|
| `import { db } from "@/lib/db"` | Tenant DB | Business data queries (default) |
| `import { dbMaster } from "@/lib/db-master"` | Master DB | Platform admin, tenant management |
| `import { dbTenant } from "@/lib/db-tenant"` | Tenant DB | Explicit tenant DB access |

## Environment Variables

```env
# Production (PostgreSQL)
MASTER_DATABASE_URL="postgresql://user:pass@host:5432/oryxos_master"
TENANT_DATABASE_URL="postgresql://user:pass@host:5432/oryxos_tenant"

# Development (SQLite fallback — all tables in one DB)
DATABASE_URL="file:./db/custom.db"
```

## Prisma Schemas

| File | Database | Models |
|------|----------|--------|
| `prisma/schema-master.prisma` | Master DB | 13 models (Admin, Tenant, Plan, Module, etc.) |
| `prisma/schema-tenant.prisma` | Tenant DB | 28 models (HR, CRM, Projects, Finance, etc.) |
| `prisma/schema.prisma` | SQLite (dev) | All 34 models in one DB (fallback) |

## Migration Guide (SQLite → PostgreSQL)

### 1. Create PostgreSQL databases

```bash
psql -U postgres -c "CREATE DATABASE oryxos_master;"
psql -U postgres -c "CREATE DATABASE oryxos_tenant;"
```

### 2. Set environment variables

```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials
```

### 3. Push schemas

```bash
# Master DB
npx prisma db push --schema=prisma/schema-master.prisma

# Tenant DB
npx prisma db push --schema=prisma/schema-tenant.prisma
```

### 4. Apply RLS policies

```bash
psql -d oryxos_tenant -f prisma/migrations/rls-policies.sql
```

### 5. Migrate existing data

```bash
# Export from SQLite
sqlite3 db/custom.db ".dump" > /tmp/data.sql

# Import to PostgreSQL (manual mapping required)
# Use prisma's data import or a custom script
```

## Evolution Path

```
Current (Shared DB + RLS)
    ↓
Schema-per-tenant (if isolation needs increase)
    ↓
Database-per-tenant (for enterprise/large tenants)
```

The two-database architecture makes this evolution straightforward:
- Master DB stays the same (manages tenant → database mapping)
- Tenant DB can be split per-tenant by updating the connection layer
