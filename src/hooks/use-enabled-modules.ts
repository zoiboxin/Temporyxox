"use client";
import { useState, useEffect, useCallback } from "react";

/**
 * useEnabledModules — reads the tenant's selected modules from localStorage
 * (populated at sign-in/sign-up time from the API response) and provides
 * an isModuleEnabled() function that the dashboard sidebar uses to filter
 * which modules are visible.
 *
 * The localStorage key `oryxos_enabled_modules` is set by:
 * - Sign In: `/api/auth/signin` returns `enabledModules` → stored in LoginPage
 * - Sign Up: `/api/auth/signup` returns `enabledModules` → stored in RegisterPage
 *
 * The API reads from `tenant.settingsJson.enabledModules` (JSON in the Tenant model).
 * When a tenant is created via sign-up, the selected modules from the ModuleSelectionPage
 * are saved to `tenant.settingsJson`.
 *
 * If no modules are saved (backward compat for existing tenants), ALL modules are enabled.
 */

// Maps module catalog names (from MODULE_CATALOG) to dashboard module IDs
const CATALOG_TO_MODULE_ID: Record<string, string> = {
  "CRM": "crm",
  "HRM": "hr",
  "Inventory": "inventory",
  "Project Management": "projects",
  "Projects": "projects", // Module Market card name
  "Finance": "finance",
  "Expenses": "expenses",
  "Documents": "documents",
  "Forms": "forms",
  "Assets": "assets",
  "Tasks": "tasks",
  "Analytics": "reports",
  "Messaging": "collaboration",
  "Sticky Notes": "sticky-notes",
  "Security Center": "security-center",
  "Calendar": "calendar",
  "QuickDrop": "quickdrop",
  "Contacts": "contacts",
  "Sales": "sales",
  "Billing": "billing",
  "Procurement": "procurement",
  "Vendor Management": "vendor-management",
  "Pathology Lab": "pathology-lab",
};

// Modules that are always enabled (core platform modules + stack apps)
// Stack apps are free and always available to every tenant
const ALWAYS_ENABLED = new Set([
  // Core platform
  "overview", "settings", "workspace", "profile", "ai-assistant",
  "activity", "pulse", "automation", "directory", "goals", "knowledge",
  // Stack apps (free, always included)
  "calendar", "tasks", "documents", "quickdrop", "sticky-notes",
  "contacts", "forms", "collaboration", "visitors",
]);

/**
 * Re-read modules from localStorage. Dispatched by the Settings → Upgrade
 * (Module Market) page after add/remove so the sidebar updates live
 * without requiring a re-login.
 */
export const MODULES_UPDATED_EVENT = "oryxos:modules-updated";

export function useEnabledModules() {
  const [enabledModules, setEnabledModules] = useState<string[] | null>(null);

  const readModules = useCallback(() => {
    try {
      const saved = localStorage.getItem("oryxos_enabled_modules");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setEnabledModules(parsed);
          return;
        }
      }
    } catch { /* non-fatal */ }
    // If nothing saved, null means "all enabled" (backward compat)
    setEnabledModules(null);
  }, []);

  useEffect(() => {
    readModules();
    // Live-update when modules are added/removed from the Upgrade page
    window.addEventListener(MODULES_UPDATED_EVENT, readModules);
    return () => window.removeEventListener(MODULES_UPDATED_EVENT, readModules);
  }, [readModules]);

  const isModuleEnabled = useCallback(
    (moduleId: string): boolean => {
      // Always-enabled modules
      if (ALWAYS_ENABLED.has(moduleId)) return true;

      // If no modules saved (null), enable all (backward compat)
      if (!enabledModules) return true;

      // Check if any catalog name maps to this module ID
      for (const [catalogName, modId] of Object.entries(CATALOG_TO_MODULE_ID)) {
        if (modId === moduleId && enabledModules.includes(catalogName)) {
          return true;
        }
      }

      return false;
    },
    [enabledModules]
  );

  return { isModuleEnabled, enabledModules, canManage: true };
}
