import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AppView =
  | "landing"
  | "signin"
  | "signup"
  | "module-selection"
  | "forgot-password"
  | "dashboard"
  | "cpanel"
  | "products"
  | "pricing"
  | "solutions"
  | "company"
  | "contact"
  | "blog"
  | "careers"
  | "support"
  | "community"
  | "resources"
  | "terms"
  | "privacy";

export type DashboardModule =
  | "overview"
  | "hr"
  | "crm"
  | "erp"
  | "projects"
  | "collaboration"
  | "finance"
  | "calendar"
  | "reports"
  | "goals"
  | "knowledge"
  | "activity"
  | "pulse"
  | "automation"
  | "directory"
  | "ai-assistant"
  | "settings";

interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  avatarUrl?: string;
  jobTitle?: string;
}

interface AppState {
  // view routing
  view: AppView;
  module: DashboardModule;
  setView: (v: AppView) => void;
  setModule: (m: DashboardModule) => void;
  navigate: (view: AppView, module?: DashboardModule) => void;

  // auth
  user: AuthUser | null;
  setUser: (u: AuthUser | null) => void;
  logout: () => void;

  // ui
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      view: "landing",
      module: "overview",
      setView: (view) => set({ view }),
      setModule: (module) => set({ module }),
      navigate: (view, module) =>
        set({ view, module: module ?? "overview" }),

      user: null,
      setUser: (user) => set({ user }),
      logout: () => set({ user: null, view: "landing", module: "overview" }),

      sidebarCollapsed: false,
      toggleSidebar: () =>
        set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      commandOpen: false,
      setCommandOpen: (commandOpen) => set({ commandOpen }),
    }),
    {
      name: "oryxos-app",
      partialize: (s) => ({
        view: s.view,
        module: s.module,
        user: s.user,
        sidebarCollapsed: s.sidebarCollapsed,
      }),
    }
  )
);
