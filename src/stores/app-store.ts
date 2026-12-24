import { create } from "zustand";
import { persist } from "zustand/middleware";

// ============================================================
// App View Routing
// ============================================================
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

// ============================================================
// Dashboard Module Type — all modules that can appear in the sidebar
// ============================================================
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
  | "tasks"
  | "documents"
  | "assets"
  | "security-center"
  | "contacts"
  | "visitors"
  | "forms"
  | "sales"
  | "vendor-management"
  | "expenses"
  | "inventory"
  | "procurement"
  | "pathology-lab"
  | "profile"
  | "workspace"
  | "quickdrop"
  | "sticky-notes"
  | "settings";

// ============================================================
// Sub-tab types for modules with sidebar submenus
// ============================================================
export type SettingsSubTab =
  | "system" | "configuration" | "users" | "roles"
  | "appearance" | "backup" | "upgrade";

export type HRMSubTab =
  | "dashboard" | "employees" | "departments" | "attendance" | "leave" | "payroll"
  | "performance" | "loans" | "documents" | "reports" | "reminders" | "settings"
  | "recruitment-vacancies" | "recruitment-advertisements" | "recruitment-candidates"
  | "recruitment-interviews" | "recruitment-call-letters" | "recruitment-assessments"
  | "recruitment-offers"
  | "amenities-sim-cards" | "amenities-accommodation" | "amenities-vehicles"
  | "amenities-inventory" | "amenities-requests" | "amenities-approvals"
  | "amenities-returns" | "amenities-incidents" | "amenities-vendors"
  | "amenities-analytics";

export type CRMSubTab =
  | "dashboard" | "contacts" | "leads" | "deals"
  | "activities" | "quotations" | "reports" | "settings";

export type ERPSubTab =
  | "dashboard" | "products" | "inventory" | "orders" | "suppliers"
  | "warehouses" | "categories" | "movements" | "reports" | "settings";

export type ProjectsSubTab =
  | "dashboard" | "list" | "board" | "tasks" | "milestones"
  | "timeline" | "gantt" | "calendar"
  | "discussions" | "wiki" | "announcements"
  | "me" | "timesheets" | "reports" | "settings";

export type FinanceSubTab =
  | "dashboard" | "invoices" | "expenses" | "transactions"
  | "payments" | "recurring" | "reports" | "settings";

export type AssetsSubTab =
  | "dashboard" | "assets" | "categories" | "maintenance"
  | "locations" | "reports" | "reports-print" | "settings";

export type ProcurementSubTab =
  | "dashboard" | "requests" | "suppliers" | "purchase-orders"
  | "goods-receipts" | "reports" | "settings";

export type InventorySubTab =
  | "dashboard" | "products" | "movements" | "warehouses"
  | "categories" | "reports" | "settings";

export type VendorManagementSubTab =
  | "dashboard" | "directory" | "contacts" | "contracts" | "compliance"
  | "payments" | "performance" | "documents" | "reports-print" | "settings";

export type ExpensesSubTab =
  | "dashboard" | "expenses" | "approvals" | "recurring"
  | "budgets" | "reports" | "attachments" | "settings";

export type PathologyLabSubTab =
  | "dashboard" | "tests" | "samples" | "reports"
  | "patients" | "equipment" | "reagents" | "reports-print" | "settings";

export type WorkspaceSubTab =
  | "dashboard" | "conversations" | "documents" | "workflow" | "settings";

// ============================================================
// Auth User
// ============================================================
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

// ============================================================
// App State
// ============================================================
interface AppState {
  // view routing
  view: AppView;
  module: DashboardModule;
  setView: (v: AppView) => void;
  setModule: (m: DashboardModule) => void;
  navigate: (view: AppView, module?: DashboardModule) => void;

  // settings sub-tab
  settingsSubTab: SettingsSubTab;
  setSettingsSubTab: (tab: SettingsSubTab) => void;

  // HRM sub-tab
  hrmSubTab: HRMSubTab;
  setHRMSubTab: (tab: HRMSubTab) => void;

  // CRM sub-tab
  crmSubTab: CRMSubTab;
  setCRMSubTab: (tab: CRMSubTab) => void;

  // ERP sub-tab
  erpSubTab: ERPSubTab;
  setERPSubTab: (tab: ERPSubTab) => void;

  // Projects sub-tab
  projectsSubTab: ProjectsSubTab;
  setProjectsSubTab: (tab: ProjectsSubTab) => void;

  // Projects module — cross-section selections (Board ↔ Settings share)
  projectsBoardProject: string; // "all" | project id — survives section switches
  setProjectsBoardProject: (id: string) => void;
  projectsSettingsProject: string; // project id selected in Settings → Workflow
  setProjectsSettingsProject: (id: string) => void;

  // Finance sub-tab
  financeSubTab: FinanceSubTab;
  setFinanceSubTab: (tab: FinanceSubTab) => void;

  // Assets sub-tab
  assetsSubTab: AssetsSubTab;
  setAssetsSubTab: (tab: AssetsSubTab) => void;

  // Procurement sub-tab
  procurementSubTab: ProcurementSubTab;
  setProcurementSubTab: (tab: ProcurementSubTab) => void;

  // Inventory sub-tab
  inventorySubTab: InventorySubTab;
  setInventorySubTab: (tab: InventorySubTab) => void;

  // Vendor Management sub-tab
  vendorManagementSubTab: VendorManagementSubTab;
  setVendorManagementSubTab: (tab: VendorManagementSubTab) => void;

  // Expenses sub-tab
  expensesSubTab: ExpensesSubTab;
  setExpensesSubTab: (tab: ExpensesSubTab) => void;

  // Pathology Lab sub-tab
  pathologyLabSubTab: PathologyLabSubTab;
  setPathologyLabSubTab: (tab: PathologyLabSubTab) => void;

  // Workspace sub-tab
  workspaceSubTab: WorkspaceSubTab;
  setWorkspaceSubTab: (tab: WorkspaceSubTab) => void;

  // auth
  user: AuthUser | null;
  setUser: (u: AuthUser | null) => void;
  logout: () => void;

  // ui
  sidebarCollapsed: boolean;
  sidebarHidden: boolean;
  toggleSidebar: () => void;
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;

  // right-side dock state
  quickDropDocked: boolean;
  setQuickDropDocked: (docked: boolean) => void;
  stickyNotesDocked: boolean;
  setStickyNotesDocked: (docked: boolean) => void;
  dockedNoteIds: string[];
  setDockedNoteIds: (ids: string[]) => void;

  // upgrade marketplace — tenant's activated modules
  selectedModules: string[];
  setSelectedModules: (modules: string[]) => void;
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

      settingsSubTab: "configuration",
      setSettingsSubTab: (settingsSubTab) => set({ settingsSubTab }),

      hrmSubTab: "dashboard",
      setHRMSubTab: (hrmSubTab) => set({ hrmSubTab }),

      crmSubTab: "dashboard",
      setCRMSubTab: (crmSubTab) => set({ crmSubTab }),

      erpSubTab: "dashboard",
      setERPSubTab: (erpSubTab) => set({ erpSubTab }),

      projectsSubTab: "dashboard",
      setProjectsSubTab: (projectsSubTab) => set({ projectsSubTab }),
      projectsBoardProject: "all",
      setProjectsBoardProject: (projectsBoardProject) => set({ projectsBoardProject }),
      projectsSettingsProject: "",
      setProjectsSettingsProject: (projectsSettingsProject) => set({ projectsSettingsProject }),

      financeSubTab: "dashboard",
      setFinanceSubTab: (financeSubTab) => set({ financeSubTab }),

      assetsSubTab: "dashboard",
      setAssetsSubTab: (assetsSubTab) => set({ assetsSubTab }),

      procurementSubTab: "dashboard",
      setProcurementSubTab: (procurementSubTab) => set({ procurementSubTab }),

      inventorySubTab: "dashboard",
      setInventorySubTab: (inventorySubTab) => set({ inventorySubTab }),

      vendorManagementSubTab: "dashboard",
      setVendorManagementSubTab: (vendorManagementSubTab) => set({ vendorManagementSubTab }),

      expensesSubTab: "dashboard",
      setExpensesSubTab: (expensesSubTab) => set({ expensesSubTab }),

      pathologyLabSubTab: "dashboard",
      setPathologyLabSubTab: (pathologyLabSubTab) => set({ pathologyLabSubTab }),

      workspaceSubTab: "dashboard",
      setWorkspaceSubTab: (workspaceSubTab) => set({ workspaceSubTab }),

      user: null,
      setUser: (user) => set({ user }),
      logout: () => set({ user: null, view: "landing", module: "overview" }),

      sidebarCollapsed: false,
      sidebarHidden: false,
      toggleSidebar: () =>
        set((s) => {
          if (!s.sidebarCollapsed && !s.sidebarHidden) {
            return { sidebarCollapsed: true, sidebarHidden: false };
          }
          if (s.sidebarCollapsed && !s.sidebarHidden) {
            return { sidebarCollapsed: false, sidebarHidden: true };
          }
          return { sidebarCollapsed: false, sidebarHidden: false };
        }),
      commandOpen: false,
      setCommandOpen: (commandOpen) => set({ commandOpen }),

      quickDropDocked: false,
      setQuickDropDocked: (quickDropDocked) => set({ quickDropDocked }),
      stickyNotesDocked: false,
      setStickyNotesDocked: (stickyNotesDocked) => set({ stickyNotesDocked }),
      dockedNoteIds: [],
      setDockedNoteIds: (dockedNoteIds) => set({ dockedNoteIds }),

      selectedModules: ["CRM", "HRM", "Inventory", "Projects", "Finance", "Expenses", "Documents", "Messaging"],
      setSelectedModules: (selectedModules) => set({ selectedModules }),
    }),
    {
      name: "oryxos-app",
      partialize: (s) => ({
        view: s.view,
        module: s.module,
        user: s.user,
        sidebarCollapsed: s.sidebarCollapsed,
        sidebarHidden: s.sidebarHidden,
        // Docked floating-icon states — persisted so icons stay
        // in the right sidebar dock after page refresh
        quickDropDocked: s.quickDropDocked,
        stickyNotesDocked: s.stickyNotesDocked,
        dockedNoteIds: s.dockedNoteIds,
        // Sub-tab states — persisted so the active sub-tab is
        // remembered after refresh
        settingsSubTab: s.settingsSubTab,
        hrmSubTab: s.hrmSubTab,
        crmSubTab: s.crmSubTab,
        erpSubTab: s.erpSubTab,
        projectsSubTab: s.projectsSubTab,
        projectsBoardProject: s.projectsBoardProject,
        projectsSettingsProject: s.projectsSettingsProject,
        financeSubTab: s.financeSubTab,
        assetsSubTab: s.assetsSubTab,
        procurementSubTab: s.procurementSubTab,
        inventorySubTab: s.inventorySubTab,
        vendorManagementSubTab: s.vendorManagementSubTab,
        expensesSubTab: s.expensesSubTab,
        pathologyLabSubTab: s.pathologyLabSubTab,
        workspaceSubTab: s.workspaceSubTab,
      }),
    }
  )
);
