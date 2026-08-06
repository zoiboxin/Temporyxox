-- ═══════════════════════════════════════════════════════════════
-- OryxOS Multi-Tenant PostgreSQL Setup
-- ═══════════════════════════════════════════════════════════════
-- This script sets up Row-Level Security (RLS) on the tenant
-- database to enforce multi-tenant isolation at the DB level.
--
-- Run this AFTER prisma db push/migrate on the tenant database.
--
-- Usage:
--   psql -d oryxos_tenant -f prisma/migrations/rls-policies.sql
-- ═══════════════════════════════════════════════════════════════

-- ─── Enable RLS on all tenant-scoped tables ─────────────────
-- Every table that has a `tenantId` column gets RLS enabled.
-- This means queries WITHOUT the correct tenant context return
-- zero rows — defense-in-depth on top of Prisma's where clauses.

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT table_name
    FROM information_schema.columns
    WHERE column_name = 'tenantId'
      AND table_schema = 'public'
      AND table_name NOT LIKE 'prisma_%'
      AND table_name NOT LIKE '_prisma_%'
  LOOP
    EXECUTE format('ALTER TABLE "%s" ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE "%s" FORCE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;

-- ─── Create tenant context function ────────────────────────
-- This function reads the current tenant ID from a session
-- variable set by the application: SET app.tenant_id = 'xxx';
-- Returns empty string if not set (blocks all tenant data).

CREATE OR REPLACE FUNCTION current_tenant_id()
RETURNS TEXT AS $$
BEGIN
  RETURN COALESCE(current_setting('app.tenant_id', true), '');
END;
$$ LANGUAGE plpgsql;

-- ─── Apply RLS policies to all tenant-scoped tables ────────
-- Policy: users can only see/modify rows where tenantId matches
-- the current tenant context (set via SET app.tenant_id).

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT table_name
    FROM information_schema.columns
    WHERE column_name = 'tenantId'
      AND table_schema = 'public'
      AND table_name NOT LIKE 'prisma_%'
      AND table_name NOT LIKE '_prisma_%'
  LOOP
    -- Drop existing policy if any
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON "%s";', tbl);

    -- SELECT: only rows matching current tenant
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON "%s" FOR SELECT USING ("tenantId" = current_tenant_id());',
      tbl
    );

    -- INSERT: only insert with current tenant
    EXECUTE format(
      'CREATE POLICY tenant_insert ON "%s" FOR INSERT WITH CHECK ("tenantId" = current_tenant_id());',
      tbl
    );

    -- UPDATE: only update rows matching current tenant
    EXECUTE format(
      'CREATE POLICY tenant_update ON "%s" FOR UPDATE USING ("tenantId" = current_tenant_id());',
      tbl
    );

    -- DELETE: only delete rows matching current tenant
    EXECUTE format(
      'CREATE POLICY tenant_delete ON "%s" FOR DELETE USING ("tenantId" = current_tenant_id());',
      tbl
    );
  END LOOP;
END $$;

-- ─── Create indexes for tenantId on all tables ─────────────
-- Ensures fast filtering by tenantId (most queries include this).

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT table_name
    FROM information_schema.columns
    WHERE column_name = 'tenantId'
      AND table_schema = 'public'
      AND table_name NOT LIKE 'prisma_%'
      AND table_name NOT LIKE '_prisma_%'
  LOOP
    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS idx_%s_tenantId ON "%s" ("tenantId");',
      tbl, tbl
    );
  END LOOP;
END $$;

-- ─── Verification ───────────────────────────────────────────
-- List all tables with RLS enabled:
--   SELECT relname, relrowsecurity, relforcerowsecurity
--   FROM pg_class
--   WHERE relrowsecurity = true
--   ORDER BY relname;

-- ═══════════════════════════════════════════════════════════════
-- Application Integration
-- ═══════════════════════════════════════════════════════════════
-- In the application, before executing any tenant-scoped query,
-- set the tenant context:
--
--   await db.$executeRaw`SET app.tenant_id = ${tenantId}`;
--
-- Then all subsequent queries in that session are automatically
-- filtered to only the current tenant's data — even if a
-- developer forgets to add `where: { tenantId }` in Prisma.
--
-- Clear after the request:
--   await db.$executeRaw`RESET app.tenant_id`;
-- ═══════════════════════════════════════════════════════════════
