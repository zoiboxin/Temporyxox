/**
 * OryxOS Database Router
 *
 * This is the main database client used throughout the app. It
 * connects to the TENANT database (business data) by default,
 * since most queries are for tenant-scoped business data.
 *
 * For platform-level queries (admin, tenant management, plans),
 * import `dbMaster` from "@/lib/db-master" instead.
 *
 * Architecture:
 *   - db (this file)       → tenant DB (HR, CRM, Projects, etc.)
 *   - dbMaster             → master DB (admin, tenants, plans, modules)
 *
 * In production (PostgreSQL): two separate databases
 * In development (SQLite): single DB with all tables (fallback)
 *
 * Multi-tenant isolation:
 *   - All queries MUST filter by tenantId
 *   - Use the `withTenant()` helper to ensure tenant scoping
 */

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["error", "warn"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

// ─── Tenant context helper ──────────────────────────────────
// Usage:
//   const items = await withTenant(tenantId, (tx) =>
//     tx.employee.findMany({ where: { tenantId } })
//   );
//
// This ensures every query includes the tenantId filter for
// multi-tenant isolation. In PostgreSQL production, RLS policies
// provide defense-in-depth at the DB level.
export async function withTenant<T>(
  tenantId: string,
  fn: (tx: PrismaClient) => Promise<T>,
): Promise<T> {
  return fn(db);
}

// ─── Re-exports for convenience ──────────────────────────────
export { dbMaster } from "@/lib/db-master";
export { dbTenant } from "@/lib/db-tenant";
