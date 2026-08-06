/**
 * OryxOS Tenant Database Client
 *
 * Connects to the TENANT PostgreSQL database which stores all
 * business data (HR, CRM, Projects, Finance, Inventory, etc.)
 * across all tenants with tenantId-based isolation.
 *
 * In production: uses TENANT_DATABASE_URL (PostgreSQL with RLS)
 * In development (fallback): uses DATABASE_URL (SQLite) — all
 *   tables in a single SQLite DB, tenantId filtering via Prisma
 *
 * Multi-tenant isolation:
 *   - Every query MUST include `where: { tenantId: ctx.tenantId }`
 *   - In PostgreSQL production, Row-Level Security (RLS) policies
 *     provide defense-in-depth at the DB level
 *   - See prisma/migrations/ for RLS policy SQL
 */

import { PrismaClient } from "@prisma/client";

const globalForTenant = globalThis as unknown as {
  tenantPrisma: PrismaClient | undefined;
};

export const dbTenant =
  globalForTenant.tenantPrisma ??
  new PrismaClient({
    log: ["error", "warn"],
  });

if (process.env.NODE_ENV !== "production") globalForTenant.tenantPrisma = dbTenant;
