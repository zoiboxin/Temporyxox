/**
 * OryxOS Tenant Context Middleware
 *
 * Sets the PostgreSQL session variable `app.tenant_id` for RLS
 * (Row-Level Security) so that all queries in the current
 * database connection are automatically filtered to the current
 * tenant — defense-in-depth on top of Prisma's where clauses.
 *
 * Usage in API routes:
 *   import { setTenantContext, clearTenantContext } from "@/lib/tenant-context";
 *
 *   export async function GET(req: Request) {
 *     const { user } = await getSessionFromCookie();
 *     await setTenantContext(user.tenantId);
 *     // ... all queries now auto-filtered by RLS
 *     const employees = await db.employee.findMany(); // no where needed!
 *     await clearTenantContext();
 *     return Response.json({ employees });
 *   }
 *
 * In SQLite (dev fallback): this is a no-op (RLS not supported),
 * so always include `where: { tenantId }` in Prisma queries.
 */

import { db } from "@/lib/db";

/**
 * Set the current tenant context for RLS.
 * Must be called before any tenant-scoped database queries.
 */
export async function setTenantContext(tenantId: string): Promise<void> {
  try {
    // PostgreSQL: SET app.tenant_id = 'xxx'
    // SQLite: no-op (RLS not supported, rely on Prisma where clauses)
    await db.$executeRawUnsafe(`SET app.tenant_id = '${tenantId.replace(/'/g, "''")}'`);
  } catch {
    // Silently fail on SQLite — RLS is PostgreSQL-only
  }
}

/**
 * Clear the tenant context after the request is done.
 * Prevents tenant data leakage between requests.
 */
export async function clearTenantContext(): Promise<void> {
  try {
    await db.$executeRawUnsafe(`RESET app.tenant_id`);
  } catch {
    // Silently fail on SQLite
  }
}

/**
 * Wrap an async function with tenant context automatically.
 * Usage:
 *   const result = await withTenantContext(user.tenantId, async () => {
 *     return await db.employee.findMany();
 *   });
 */
export async function withTenantContext<T>(
  tenantId: string,
  fn: () => Promise<T>,
): Promise<T> {
  await setTenantContext(tenantId);
  try {
    return await fn();
  } finally {
    await clearTenantContext();
  }
}
