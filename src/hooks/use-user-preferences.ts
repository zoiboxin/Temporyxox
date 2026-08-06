"use client";

import { useEffect, useRef, useCallback } from "react";
import { useAppStore } from "@/stores/app-store";

/**
 * useUserPreferences — Syncs user UI/UX preferences across devices.
 *
 * HOW IT WORKS:
 * 1. On mount: fetches preferences from /api/user/preferences and
 *    applies them to the Zustand store (overwriting localStorage).
 * 2. On store change: debounces and saves preferences to the server
 *    via PATCH /api/user/preferences.
 * 3. The Zustand persist middleware ALSO saves to localStorage for
 *    instant load — the server sync ensures cross-device portability.
 *
 * WHAT GETS SYNCED:
 * - QuickDrop: position, docked state, collapsed state, settings
 * - Sticky Notes: docked note IDs, sticky notes data (via localStorage events)
 * - Sidebar: collapsed/hidden state, active module
 * - Sub-tabs: active sub-tab for each module (HR, CRM, Projects, etc.)
 * - Theme: light/dark, accent color (from appearance settings)
 *
 * USAGE:
 *   import { useUserPreferences } from "@/hooks/use-user-preferences";
 *   function DashboardShell() {
 *     useUserPreferences(); // call once at the shell level
 *     // ...
 *   }
 */

const SYNC_KEYS = [
  "quickDropDocked",
  "stickyNotesDocked",
  "dockedNoteIds",
  "sidebarCollapsed",
  "sidebarHidden",
  "module",
  "settingsSubTab",
  "hrmSubTab",
  "crmSubTab",
  "erpSubTab",
  "projectsSubTab",
  "financeSubTab",
  "assetsSubTab",
  "procurementSubTab",
  "inventorySubTab",
  "vendorManagementSubTab",
  "expensesSubTab",
  "pathologyLabSubTab",
  "workspaceSubTab",
] as const;

const QUICKDROP_POS_KEY = "oryxos_quickdrop_pos";
const STICKY_NOTES_KEY = "oryxos_sticky_notes";
const APPEARANCE_KEY = "oryxos_appearance"; // theme, accent, etc.
const QD_SETTINGS_KEY = "oryxos_quickdrop_settings";

export function useUserPreferences() {
  const loadedRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Get the state + setters we need
  const store = useAppStore();

  // ─── Load preferences from server on mount ───
  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function loadFromServer() {
      try {
        const res = await fetch("/api/user/preferences");
        if (!res.ok) return;
        const data = await res.json();
        const prefs = data.preferences || {};

        if (Object.keys(prefs).length === 0) return; // nothing saved yet

        // Apply QuickDrop position
        if (prefs.quickDropPos) {
          try {
            localStorage.setItem(QUICKDROP_POS_KEY, JSON.stringify(prefs.quickDropPos));
          } catch {}
        }

        // Apply QuickDrop settings
        if (prefs.quickDropSettings) {
          try {
            localStorage.setItem(QD_SETTINGS_KEY, JSON.stringify(prefs.quickDropSettings));
          } catch {}
        }

        // Apply sticky notes data
        if (prefs.stickyNotes) {
          try {
            localStorage.setItem(STICKY_NOTES_KEY, JSON.stringify(prefs.stickyNotes));
            window.dispatchEvent(new CustomEvent("oryxos:sticky-notes-changed"));
          } catch {}
        }

        // Apply appearance settings
        if (prefs.appearance) {
          try {
            localStorage.setItem(APPEARANCE_KEY, JSON.stringify(prefs.appearance));
          } catch {}
        }

        // Apply Zustand store preferences (dock states, sidebar, sub-tabs)
        const updates: Record<string, any> = {};
        for (const key of SYNC_KEYS) {
          if (prefs[key] !== undefined) {
            updates[key] = prefs[key];
          }
        }
        if (Object.keys(updates).length > 0) {
          useAppStore.setState(updates);
        }
      } catch {
        // Non-fatal — fall back to localStorage
      }
    }

    loadFromServer();
  }, []);

  // ─── Debounced save to server on state changes ───
  const saveToServer = useCallback(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        const state = useAppStore.getState();
        const preferences: Record<string, any> = {};

        // Collect store state
        for (const key of SYNC_KEYS) {
          preferences[key] = (state as any)[key];
        }

        // Collect localStorage-based preferences
        try {
          const qdPos = localStorage.getItem(QUICKDROP_POS_KEY);
          if (qdPos) preferences.quickDropPos = JSON.parse(qdPos);
        } catch {}

        try {
          const qdSettings = localStorage.getItem(QD_SETTINGS_KEY);
          if (qdSettings) preferences.quickDropSettings = JSON.parse(qdSettings);
        } catch {}

        try {
          const stickyNotes = localStorage.getItem(STICKY_NOTES_KEY);
          if (stickyNotes) preferences.stickyNotes = JSON.parse(stickyNotes);
        } catch {}

        try {
          const appearance = localStorage.getItem(APPEARANCE_KEY);
          if (appearance) preferences.appearance = JSON.parse(appearance);
        } catch {}

        // Save to server (fire-and-forget, non-blocking)
        fetch("/api/user/preferences", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferences }),
        }).catch(() => {});
      } catch {
        // Non-fatal
      }
    }, 2000); // 2-second debounce
  }, []);

  // Subscribe to store changes (only the synced keys)
  useEffect(() => {
    const unsub = useAppStore.subscribe(
      (state, prevState) => {
        // Check if any synced key changed
        for (const key of SYNC_KEYS) {
          if ((state as any)[key] !== (prevState as any)[key]) {
            saveToServer();
            return;
          }
        }
      },
    );
    return unsub;
  }, [saveToServer]);

  // Listen for localStorage changes (sticky notes, quickdrop pos, etc.)
  useEffect(() => {
    const handler = () => saveToServer();
    window.addEventListener("oryxos:sticky-notes-changed", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("oryxos:sticky-notes-changed", handler);
      window.removeEventListener("storage", handler);
    };
  }, [saveToServer]);

  // Save on unmount/page unload
  useEffect(() => {
    const handler = () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      // Synchronous save attempt via sendBeacon (works on page unload)
      try {
        const state = useAppStore.getState();
        const preferences: Record<string, any> = {};
        for (const key of SYNC_KEYS) {
          preferences[key] = (state as any)[key];
        }
        const qdPos = localStorage.getItem(QUICKDROP_POS_KEY);
        if (qdPos) preferences.quickDropPos = JSON.parse(qdPos);
        const stickyNotes = localStorage.getItem(STICKY_NOTES_KEY);
        if (stickyNotes) preferences.stickyNotes = JSON.parse(stickyNotes);

        navigator.sendBeacon(
          "/api/user/preferences",
          new Blob([JSON.stringify({ preferences })], { type: "application/json" }),
        );
      } catch {}
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);
}
