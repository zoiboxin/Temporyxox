/**
 * OryxOS Master Database Client
 *
 * Connects to the MASTER PostgreSQL database which manages:
 *   - Admin users (cpanel operators)
 *   - Tenants (organization accounts)
 *   - Tenant users
 *   - Plans & module catalog
 *   - Platform settings, billing, audit logs
 *
 * In production: uses MASTER_DATABASE_URL (PostgreSQL)
 * In development (fallback): uses DATABASE_URL (SQLite) — the master
 *   tables coexist with tenant tables in a single SQLite DB
 */

import { PrismaClient } from "@prisma/client";

const globalForMaster = globalThis as unknown as {
  masterPrisma: PrismaClient | undefined;
};

export const dbMaster =
  globalForMaster.masterPrisma ??
  new PrismaClient({
    log: ["error", "warn"],
  });

if (process.env.NODE_ENV !== "production") globalForMaster.masterPrisma = dbMaster;
