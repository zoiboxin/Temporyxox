"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useAppStore, type AssetsSubTab } from "@/stores/app-store";
import {
  Package,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  TrendingDown,
  TrendingUp,
  DollarSign,
  Wrench,
  MapPin,
  Tag,
  Layers,
  BarChart3,
  Settings as SettingsIcon,
  AlertTriangle,
  CheckCircle2,
  Printer,
  Filter,
  X,
  Download,
} from "lucide-react";
import { ModuleHeader, ModuleSubTabs, StatCard, OFFICE } from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";

type AssetStatus = "in-use" | "in-storage" | "under-repair" | "retired" | "lost";

interface Asset {
  id: string;
  tag: string;
  name: string;
  category: string;
  serial: string;
  assignedTo: string | null;
  status: AssetStatus;
  value: number; // purchase value
  currentValue: number;
  purchaseDate: string;
  location: string;
  vendor: string;
  warrantyEnd: string;
  notes: string;
}

const STATUS_META: Record<AssetStatus, { label: string; bg: string; text: string }> = {
  "in-use": { label: "In Use", bg: "#DEECF9", text: "#0078D4" },
  "in-storage": { label: "In Storage", bg: "#EDEBE9", text: "#605E5C" },
  "under-repair": { label: "Under Repair", bg: "#FFF4CE", text: "#806B00" },
  retired: { label: "Retired", bg: "#FDE7E9", text: "#A4262C" },
  lost: { label: "Lost", bg: "#FDE7E9", text: "#A4262C" },
};

const CATEGORIES = [
  "IT Equipment",
  "Furniture",
  "Vehicles",
  "Machinery",
  "Office Supplies",
  "Software Licenses",
  "Building",
];

const LOCATIONS = ["HQ - Floor 1", "HQ - Floor 2", "Warehouse A", "Warehouse B", "Remote"];

const mockAssets: Asset[] = [
  { id: "a1", tag: "AST-001", name: 'MacBook Pro 16" M3', category: "IT Equipment", serial: "C02XK1HZMD6T", assignedTo: "Aisha Khan", status: "in-use", value: 2799, currentValue: 2150, purchaseDate: "2024-03-15", location: "HQ - Floor 1", vendor: "Apple Inc.", warrantyEnd: "2027-03-15", notes: "Primary dev machine" },
  { id: "a2", tag: "AST-002", name: "Dell UltraSharp 34\" Monitor", category: "IT Equipment", serial: "DSN3402X1", assignedTo: "Aisha Khan", status: "in-use", value: 850, currentValue: 620, purchaseDate: "2024-03-15", location: "HQ - Floor 1", vendor: "Dell", warrantyEnd: "2027-03-15", notes: "" },
  { id: "a3", tag: "AST-003", name: "Herman Miller Aeron Chair", category: "Furniture", serial: "HM-AER-2024", assignedTo: "Bilal Rahman", status: "in-use", value: 1450, currentValue: 1200, purchaseDate: "2023-09-01", location: "HQ - Floor 2", vendor: "Herman Miller", warrantyEnd: "2033-09-01", notes: "Ergonomic" },
  { id: "a4", tag: "AST-004", name: "Toyota Hilux 2023", category: "Vehicles", serial: "JTMBFREV30D012345", assignedTo: "Logistics Team", status: "in-use", value: 38000, currentValue: 32000, purchaseDate: "2023-06-20", location: "Warehouse A", vendor: "Al Futtaim Toyota", warrantyEnd: "2028-06-20", notes: "Service due 5000km" },
  { id: "a5", tag: "AST-005", name: "CNC Milling Machine", category: "Machinery", serial: "CNC-X4-2022", assignedTo: null, status: "in-storage", value: 125000, currentValue: 98000, purchaseDate: "2022-01-10", location: "Warehouse B", vendor: "Haas Automation", warrantyEnd: "2027-01-10", notes: "Awaiting relocation" },
  { id: "a6", tag: "AST-006", name: "Adobe Creative Cloud (5 seats)", category: "Software Licenses", serial: "ADBE-CC-5X", assignedTo: "Design Team", status: "in-use", value: 2999, currentValue: 1800, purchaseDate: "2024-01-01", location: "Remote", vendor: "Adobe", warrantyEnd: "2025-12-31", notes: "Annual renewal" },
  { id: "a7", tag: "AST-007", name: 'iPhone 15 Pro', category: "IT Equipment", serial: "F2LXK0Z0MH9", assignedTo: "Chen Wei", status: "in-use", value: 1099, currentValue: 850, purchaseDate: "2024-09-22", location: "HQ - Floor 1", vendor: "Apple Inc.", warrantyEnd: "2025-09-22", notes: "" },
  { id: "a8", tag: "AST-008", name: "Standing Desk Electric", category: "Furniture", serial: "SD-EL-2023", assignedTo: "Diego Santos", status: "in-use", value: 650, currentValue: 500, purchaseDate: "2023-04-12", location: "HQ - Floor 2", vendor: "IKEA", warrantyEnd: "2028-04-12", notes: "" },
  { id: "a9", tag: "AST-009", name: "Server Rack 42U", category: "IT Equipment", serial: "SR-42U-01", assignedTo: null, status: "in-use", value: 4500, currentValue: 3800, purchaseDate: "2022-11-01", location: "HQ - Floor 1", vendor: "APC", warrantyEnd: "2027-11-01", notes: "Server room" },
  { id: "a10", tag: "AST-010", name: "Forklift Toyota 8FGU25", category: "Machinery", serial: "FL-8FGU-25", assignedTo: "Warehouse Team", status: "under-repair", value: 28000, currentValue: 18000, purchaseDate: "2021-08-15", location: "Warehouse A", vendor: "Toyota Material Handling", warrantyEnd: "2024-08-15", notes: "Hydraulic leak repair" },
  { id: "a11", tag: "AST-011", name: "Conference Table 12-seat", category: "Furniture", serial: "CT-12-001", assignedTo: null, status: "in-use", value: 3200, currentValue: 2400, purchaseDate: "2023-02-20", location: "HQ - Floor 1", vendor: "Steelcase", warrantyEnd: "2033-02-20", notes: "Boardroom" },
  { id: "a12", tag: "AST-012", name: "Microsoft Surface Hub 2S", category: "IT Equipment", serial: "SH2S-88-001", assignedTo: null, status: "in-storage", value: 8999, currentValue: 6500, purchaseDate: "2022-12-01", location: "Warehouse B", vendor: "Microsoft", warrantyEnd: "2025-12-01", notes: "Spare unit" },
];

const SUB_TABS = [
  { id: "dashboard" as const, label: "Dashboard", icon: BarChart3 },
  { id: "assets" as const, label: "Assets", icon: Package },
  { id: "categories" as const, label: "Categories", icon: Tag },
  { id: "maintenance" as const, label: "Maintenance", icon: Wrench },
  { id: "locations" as const, label: "Locations", icon: MapPin },
  { id: "reports" as const, label: "Reports", icon: Layers },
  { id: "reports-print" as const, label: "Print Labels", icon: Printer },
  { id: "settings" as const, label: "Settings", icon: SettingsIcon },
];

export function AssetsModule() {
  const { assetsSubTab, setAssetsSubTab } = useAppStore();
  const [assets, setAssets] = useState<Asset[]>(mockAssets);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AssetStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Asset | null>(null);
  const [detailAsset, setDetailAsset] = useState<Asset | null>(null);

  // Listen for toolbar primary action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "assets") {
        setEditing(null);
        setDialogOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const filtered = useMemo(() => {
    return assets.filter((a) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !a.name.toLowerCase().includes(q) &&
          !a.tag.toLowerCase().includes(q) &&
          !a.serial.toLowerCase().includes(q) &&
          !(a.assignedTo || "").toLowerCase().includes(q)
        )
          return false;
      }
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (categoryFilter !== "all" && a.category !== categoryFilter) return false;
      return true;
    });
  }, [assets, search, statusFilter, categoryFilter]);

  const stats = useMemo(() => {
    const total = assets.length;
    const totalValue = assets.reduce((s, a) => s + a.value, 0);
    const currentValue = assets.reduce((s, a) => s + a.currentValue, 0);
    const depreciation = totalValue - currentValue;
    const inUse = assets.filter((a) => a.status === "in-use").length;
    const underRepair = assets.filter((a) => a.status === "under-repair").length;
    return {
      total,
      totalValue,
      currentValue,
      depreciation,
      inUse,
      underRepair,
      depPercent: totalValue > 0 ? Math.round((depreciation / totalValue) * 100) : 0,
    };
  }, [assets]);

  const handleSave = (data: Partial<Asset>) => {
    if (editing) {
      setAssets((prev) =>
        prev.map((a) => (a.id === editing.id ? ({ ...a, ...data } as Asset) : a))
      );
      toast.success("Asset updated");
    } else {
      const newAsset: Asset = {
        id: `a${Date.now()}`,
        tag: data.tag || `AST-${String(assets.length + 1).padStart(3, "0")}`,
        name: data.name || "Untitled asset",
        category: data.category || "IT Equipment",
        serial: data.serial || "",
        assignedTo: data.assignedTo || null,
        status: (data.status as AssetStatus) || "in-storage",
        value: data.value || 0,
        currentValue: data.currentValue || data.value || 0,
        purchaseDate: data.purchaseDate || new Date().toISOString().slice(0, 10),
        location: data.location || "HQ - Floor 1",
        vendor: data.vendor || "",
        warrantyEnd: data.warrantyEnd || "",
        notes: data.notes || "",
      };
      setAssets((prev) => [newAsset, ...prev]);
      toast.success("Asset created");
    }
    setDialogOpen(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    setAssets((prev) => prev.filter((a) => a.id !== id));
    if (detailAsset?.id === id) setDetailAsset(null);
    toast.success("Asset deleted");
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={Package}
        accent={OFFICE.orange}
        title="Assets"
        description="Track physical assets, depreciation, maintenance and assignments."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            className="rounded-[4px] bg-[#D83B01] hover:bg-[#A83200]"
          >
            <Plus className="h-4 w-4" /> Add Asset
          </Button>
        }
      />

      <ModuleSubTabs
        tabs={SUB_TABS}
        value={assetsSubTab}
        onChange={(t: AssetsSubTab) => setAssetsSubTab(t)}
        layoutId="assets-tab-active"
      />

      <motion.div
        key={assetsSubTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {assetsSubTab === "dashboard" && (
          <AssetsDashboard assets={assets} stats={stats} onOpenAsset={setDetailAsset} />
        )}
        {assetsSubTab === "assets" && (
          <AssetsTable
            assets={filtered}
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            onEdit={(a) => {
              setEditing(a);
              setDialogOpen(true);
            }}
            onDelete={handleDelete}
            onOpen={setDetailAsset}
          />
        )}
        {assetsSubTab === "categories" && <CategoriesView assets={assets} />}
        {assetsSubTab === "maintenance" && <MaintenanceView assets={assets} />}
        {assetsSubTab === "locations" && <LocationsView assets={assets} />}
        {assetsSubTab === "reports" && <ReportsView assets={assets} stats={stats} />}
        {assetsSubTab === "reports-print" && <PrintLabelsView assets={assets} />}
        {assetsSubTab === "settings" && <SettingsView />}
      </motion.div>

      <AssetDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSave={handleSave}
      />

      <Sheet open={!!detailAsset} onOpenChange={(o) => !o && setDetailAsset(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[480px]">
          {detailAsset ? (
            <AssetDetailPanel asset={detailAsset} onClose={() => setDetailAsset(null)} />
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Dashboard
// ────────────────────────────────────────────────────────────────────────────
function AssetsDashboard({
  assets,
  stats,
  onOpenAsset,
}: {
  assets: Asset[];
  stats: any;
  onOpenAsset: (a: Asset) => void;
}) {
  const byCategory = CATEGORIES.map((cat) => {
    const items = assets.filter((a) => a.category === cat);
    return {
      category: cat,
      count: items.length,
      value: items.reduce((s, a) => s + a.currentValue, 0),
    };
  }).filter((c) => c.count > 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Package} label="Total Assets" value={stats.total} accent={OFFICE.orange} />
        <StatCard
          icon={DollarSign}
          label="Total Value"
          value={`$${(stats.totalValue / 1000).toFixed(1)}k`}
          accent={OFFICE.success}
        />
        <StatCard
          icon={TrendingDown}
          label="Current Value"
          value={`$${(stats.currentValue / 1000).toFixed(1)}k`}
          hint={`${stats.depPercent}% depreciated`}
          accent={OFFICE.primary}
        />
        <StatCard
          icon={Wrench}
          label="Under Repair"
          value={stats.underRepair}
          accent={OFFICE.warning}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
              Value by Category
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={byCategory}>
                <defs>
                  <linearGradient id="catVal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D83B01" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#D83B01" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 10, fill: "#605E5C" }}
                  angle={-20}
                  textAnchor="end"
                  height={60}
                  interval={0}
                />
                <YAxis tick={{ fontSize: 10, fill: "#605E5C" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 4,
                    border: "1px solid #EDEBE9",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#D83B01"
                  fill="url(#catVal)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
              Recently Added
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-3">
            {assets.slice(0, 5).map((a) => (
              <button
                key={a.id}
                onClick={() => onOpenAsset(a)}
                className="flex w-full items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2 text-left hover:bg-[#FAF9F8]"
              >
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${OFFICE.orange}15` }}
                >
                  <Package className="h-4 w-4" style={{ color: OFFICE.orange }} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="truncate text-sm font-medium" style={{ color: OFFICE.text }}>
                    {a.name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {a.tag} • {a.category}
                  </div>
                </div>
                <Badge
                  variant="secondary"
                  className="rounded-[3px]"
                  style={{
                    backgroundColor: STATUS_META[a.status].bg,
                    color: STATUS_META[a.status].text,
                  }}
                >
                  {STATUS_META[a.status].label}
                </Badge>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Assets Table
// ────────────────────────────────────────────────────────────────────────────
function AssetsTable({
  assets,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  categoryFilter,
  setCategoryFilter,
  onEdit,
  onDelete,
  onOpen,
}: {
  assets: Asset[];
  search: string;
  setSearch: (s: string) => void;
  statusFilter: AssetStatus | "all";
  setStatusFilter: (s: AssetStatus | "all") => void;
  categoryFilter: string;
  setCategoryFilter: (s: string) => void;
  onEdit: (a: Asset) => void;
  onDelete: (id: string) => void;
  onOpen: (a: Asset) => void;
}) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by tag, name, serial or assignee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-[4px] border-[#EDEBE9] pl-8"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
            <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(STATUS_META).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[160px] rounded-[4px] border-[#EDEBE9]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(search || statusFilter !== "all" || categoryFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setCategoryFilter("all");
              }}
              className="rounded-[4px]"
            >
              <X className="h-3.5 w-3.5" /> Clear
            </Button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Tag</th>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Serial</th>
                <th className="px-3 py-2 font-medium">Assigned To</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Value</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a) => (
                <tr
                  key={a.id}
                  className="cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]"
                  onClick={() => onOpen(a)}
                >
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">
                      {a.tag}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium" style={{ color: OFFICE.text }}>
                      {a.name}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{a.category}</td>
                  <td className="px-3 py-2.5 text-xs font-mono text-muted-foreground">{a.serial}</td>
                  <td className="px-3 py-2.5">
                    {a.assignedTo ? (
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarFallback className="rounded-full bg-[#0078D4] text-[10px] font-bold text-white">
                            {a.assignedTo
                              .split(" ")
                              .map((p) => p[0])
                              .slice(0, 2)
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs">{a.assignedTo}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">— Unassigned —</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge
                      variant="secondary"
                      className="rounded-[3px]"
                      style={{
                        backgroundColor: STATUS_META[a.status].bg,
                        color: STATUS_META[a.status].text,
                      }}
                    >
                      {STATUS_META[a.status].label}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-xs font-semibold">${a.currentValue.toLocaleString()}</div>
                    <div className="text-[10px] text-muted-foreground line-through">
                      ${a.value.toLocaleString()}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          onClick={(e) => e.stopPropagation()}
                          className="text-[#605E5C] hover:text-[#323130]"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-[4px]">
                        <DropdownMenuItem onClick={() => onOpen(a)}>
                          <Layers className="mr-2 h-3.5 w-3.5" /> View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEdit(a)}>
                          <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDelete(a.id)}
                          className="text-[#A4262C]"
                        >
                          <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
              {assets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
                    <Filter className="mx-auto mb-2 h-6 w-6" />
                    No assets match your filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Categories view
// ────────────────────────────────────────────────────────────────────────────
function CategoriesView({ assets }: { assets: Asset[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {CATEGORIES.map((cat) => {
        const items = assets.filter((a) => a.category === cat);
        const value = items.reduce((s, a) => s + a.currentValue, 0);
        return (
          <Card key={cat} className="rounded-[4px] border-[#EDEBE9]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${OFFICE.orange}15` }}
                >
                  <Tag className="h-4 w-4" style={{ color: OFFICE.orange }} />
                </span>
                <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">
                  {items.length} items
                </Badge>
              </div>
              <div className="mt-2 text-base font-semibold" style={{ color: OFFICE.text }}>
                {cat}
              </div>
              <div className="text-2xl font-bold" style={{ color: OFFICE.success }}>
                ${value.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">Current value</div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Maintenance view
// ────────────────────────────────────────────────────────────────────────────
function MaintenanceView({ assets }: { assets: Asset[] }) {
  const repairs = assets.filter((a) => a.status === "under-repair");
  const upcoming = assets.filter((a) => {
    const w = new Date(a.warrantyEnd);
    const days = Math.floor((w.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days > 0 && days < 90;
  });
  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <Wrench className="h-4 w-4 text-[#FFB900]" /> Under Repair
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3">
          {repairs.length === 0 ? (
            <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-6 text-center text-sm text-muted-foreground">
              <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-[#107C10]" />
              No assets under repair.
            </div>
          ) : (
            <div className="space-y-2">
              {repairs.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2"
                >
                  <Package className="h-4 w-4 text-[#FFB900]" />
                  <div className="flex-1">
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>
                      {a.name}
                    </div>
                    <div className="text-xs text-muted-foreground">{a.notes || "No notes"}</div>
                  </div>
                  <Badge
                    variant="secondary"
                    className="rounded-[3px]"
                    style={{ backgroundColor: STATUS_META["under-repair"].bg, color: STATUS_META["under-repair"].text }}
                  >
                    Under Repair
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <AlertTriangle className="h-4 w-4 text-[#FFB900]" /> Warranty Expiring (90 days)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3">
          {upcoming.length === 0 ? (
            <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-6 text-center text-sm text-muted-foreground">
              All warranties are valid.
            </div>
          ) : (
            <div className="space-y-2">
              {upcoming.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2"
                >
                  <Package className="h-4 w-4 text-[#605E5C]" />
                  <div className="flex-1">
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>
                      {a.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Warranty ends {new Date(a.warrantyEnd).toLocaleDateString()}
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="rounded-[4px]">
                    Renew
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Locations view
// ────────────────────────────────────────────────────────────────────────────
function LocationsView({ assets }: { assets: Asset[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {LOCATIONS.map((loc) => {
        const items = assets.filter((a) => a.location === loc);
        const value = items.reduce((s, a) => s + a.currentValue, 0);
        return (
          <Card key={loc} className="rounded-[4px] border-[#EDEBE9]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${OFFICE.primary}15` }}
                >
                  <MapPin className="h-4 w-4" style={{ color: OFFICE.primary }} />
                </span>
                <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">
                  {items.length} items
                </Badge>
              </div>
              <div className="mt-2 text-base font-semibold" style={{ color: OFFICE.text }}>
                {loc}
              </div>
              <div className="text-xl font-bold" style={{ color: OFFICE.success }}>
                ${value.toLocaleString()}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Reports view
// ────────────────────────────────────────────────────────────────────────────
function ReportsView({ assets, stats }: { assets: Asset[]; stats: any }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Package} label="Total Assets" value={stats.total} accent={OFFICE.orange} />
        <StatCard icon={DollarSign} label="Purchase Value" value={`$${stats.totalValue.toLocaleString()}`} accent={OFFICE.primary} />
        <StatCard icon={TrendingDown} label="Current Value" value={`$${stats.currentValue.toLocaleString()}`} accent={OFFICE.success} />
        <StatCard icon={TrendingUp} label="Depreciation" value={`$${stats.depreciation.toLocaleString()}`} hint={`${stats.depPercent}% of total`} accent={OFFICE.danger} />
      </div>
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="flex flex-row items-center justify-between p-3">
          <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
            Asset Register
          </CardTitle>
          <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => toast.success("Export started")}>
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
        </CardHeader>
        <CardContent className="p-3">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Tag</th>
                  <th className="px-3 py-2 font-medium">Asset</th>
                  <th className="px-3 py-2 font-medium">Purchased</th>
                  <th className="px-3 py-2 font-medium">Purchase</th>
                  <th className="px-3 py-2 font-medium">Current</th>
                  <th className="px-3 py-2 font-medium">Depreciation</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((a) => {
                  const dep = a.value - a.currentValue;
                  const depPct = a.value > 0 ? Math.round((dep / a.value) * 100) : 0;
                  return (
                    <tr key={a.id} className="border-b border-[#EDEBE9] last:border-0">
                      <td className="px-3 py-2 text-xs font-mono">{a.tag}</td>
                      <td className="px-3 py-2">
                        <div className="font-medium" style={{ color: OFFICE.text }}>{a.name}</div>
                        <div className="text-xs text-muted-foreground">{a.category}</div>
                      </td>
                      <td className="px-3 py-2 text-xs">{new Date(a.purchaseDate).toLocaleDateString()}</td>
                      <td className="px-3 py-2 text-xs">${a.value.toLocaleString()}</td>
                      <td className="px-3 py-2 text-xs font-semibold">${a.currentValue.toLocaleString()}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Progress value={depPct} className="h-1.5 w-16" />
                          <span className="text-xs text-muted-foreground">{depPct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Print labels
// ────────────────────────────────────────────────────────────────────────────
function PrintLabelsView({ assets }: { assets: Asset[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardHeader className="flex flex-row items-center justify-between p-3">
        <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
          Print Asset Tags
        </CardTitle>
        <Button
          size="sm"
          className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]"
          onClick={() => {
            if (selected.size === 0) {
              toast.error("Select at least one asset");
              return;
            }
            toast.success(`Printing ${selected.size} label(s)...`);
            setTimeout(() => window.print(), 500);
          }}
        >
          <Printer className="h-3.5 w-3.5" /> Print {selected.size > 0 ? `(${selected.size})` : ""}
        </Button>
      </CardHeader>
      <CardContent className="p-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {assets.map((a) => {
            const sel = selected.has(a.id);
            return (
              <button
                key={a.id}
                onClick={() => toggle(a.id)}
                className={cn(
                  "rounded-[4px] border-2 p-3 text-left transition-colors",
                  sel ? "border-[#0078D4] bg-[#DEECF9]" : "border-[#EDEBE9] hover:border-[#605E5C]"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#605E5C]">
                    OryxOS
                  </span>
                  {sel ? (
                    <CheckCircle2 className="h-4 w-4 text-[#0078D4]" />
                  ) : null}
                </div>
                <div className="mt-2 text-lg font-bold" style={{ color: OFFICE.text }}>
                  {a.tag}
                </div>
                <div className="text-xs text-muted-foreground">{a.name}</div>
                <div className="mt-2 font-mono text-[10px] text-muted-foreground">
                  ||||||||||||||||||||
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Settings (placeholder)
// ────────────────────────────────────────────────────────────────────────────
function SettingsView() {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-6">
        <h3 className="text-base font-semibold" style={{ color: OFFICE.text }}>
          Asset Settings
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure default depreciation method, tag prefix and approval workflow.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Default Tag Prefix</Label>
            <Input defaultValue="AST-" className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Depreciation Method</Label>
            <Select defaultValue="straight-line">
              <SelectTrigger className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="straight-line">Straight Line</SelectItem>
                <SelectItem value="declining">Declining Balance</SelectItem>
                <SelectItem value="units">Units of Production</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button className="mt-4 rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]">
          Save Settings
        </Button>
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Detail panel
// ────────────────────────────────────────────────────────────────────────────
function AssetDetailPanel({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const yearsOwned = Math.max(
    1,
    new Date().getFullYear() - new Date(asset.purchaseDate).getFullYear()
  );
  const dep = asset.value - asset.currentValue;
  const depPct = asset.value > 0 ? Math.round((dep / asset.value) * 100) : 0;

  // Build a depreciation chart over the years owned
  const data = Array.from({ length: yearsOwned + 1 }, (_, i) => {
    const year = new Date(asset.purchaseDate).getFullYear() + i;
    const pct = Math.min(100, (depPct / yearsOwned) * i);
    const val = Math.round(asset.value * (1 - pct / 100));
    return { year: String(year), value: val };
  });

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-[4px]"
            style={{ backgroundColor: `${OFFICE.orange}15` }}
          >
            <Package className="h-5 w-5" style={{ color: OFFICE.orange }} />
          </span>
          <div>
            <h2 className="text-lg font-bold" style={{ color: OFFICE.text }}>
              {asset.name}
            </h2>
            <p className="text-sm text-muted-foreground">
              {asset.tag} • {asset.serial}
            </p>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={onClose} className="rounded-[4px]">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Status</div>
          <Badge
            variant="secondary"
            className="mt-1 rounded-[3px]"
            style={{ backgroundColor: STATUS_META[asset.status].bg, color: STATUS_META[asset.status].text }}
          >
            {STATUS_META[asset.status].label}
          </Badge>
        </div>
        <div className="rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Category</div>
          <div className="mt-1 text-sm font-medium" style={{ color: OFFICE.text }}>
            {asset.category}
          </div>
        </div>
        <div className="rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Assigned To</div>
          <div className="mt-1 text-sm" style={{ color: OFFICE.text }}>
            {asset.assignedTo || "— Unassigned —"}
          </div>
        </div>
        <div className="rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Location</div>
          <div className="mt-1 text-sm" style={{ color: OFFICE.text }}>{asset.location}</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
          <div className="text-xs text-muted-foreground">Purchase</div>
          <div className="text-lg font-bold" style={{ color: OFFICE.text }}>
            ${asset.value.toLocaleString()}
          </div>
        </div>
        <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
          <div className="text-xs text-muted-foreground">Current</div>
          <div className="text-lg font-bold" style={{ color: OFFICE.success }}>
            ${asset.currentValue.toLocaleString()}
          </div>
        </div>
        <div className="rounded-[4px] border border-[#EDEBE9] p-3 text-center">
          <div className="text-xs text-muted-foreground">Depreciation</div>
          <div className="text-lg font-bold" style={{ color: OFFICE.danger }}>
            {depPct}%
          </div>
        </div>
      </div>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-3">
          <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>
            Depreciation Chart
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3">
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={data}>
              <defs>
                <linearGradient id="depArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D83B01" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#D83B01" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" />
              <XAxis dataKey="year" tick={{ fontSize: 10, fill: "#605E5C" }} />
              <YAxis tick={{ fontSize: 10, fill: "#605E5C" }} />
              <Tooltip
                contentStyle={{
                  borderRadius: 4,
                  border: "1px solid #EDEBE9",
                  fontSize: 12,
                }}
              />
              <Area type="monotone" dataKey="value" stroke="#D83B01" fill="url(#depArea)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Purchase Date</span>
          <span style={{ color: OFFICE.text }}>
            {new Date(asset.purchaseDate).toLocaleDateString()}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Vendor</span>
          <span style={{ color: OFFICE.text }}>{asset.vendor}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Warranty Ends</span>
          <span style={{ color: OFFICE.text }}>
            {new Date(asset.warrantyEnd).toLocaleDateString()}
          </span>
        </div>
      </div>

      {asset.notes ? (
        <div className="rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Notes</div>
          <p className="mt-1 text-sm" style={{ color: OFFICE.text }}>
            {asset.notes}
          </p>
        </div>
      ) : null}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Add/Edit Dialog
// ────────────────────────────────────────────────────────────────────────────
function AssetDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Asset | null;
  onSave: (data: Partial<Asset>) => void;
}) {
  const [form, setForm] = useState<Partial<Asset>>({});

  useEffect(() => {
    if (open) {
      setForm(
        editing || {
          tag: "",
          name: "",
          category: "IT Equipment",
          serial: "",
          assignedTo: "",
          status: "in-storage",
          value: 0,
          currentValue: 0,
          purchaseDate: new Date().toISOString().slice(0, 10),
          location: "HQ - Floor 1",
          vendor: "",
          warrantyEnd: "",
          notes: "",
        }
      );
    }
  }, [open, editing]);

  const handleSubmit = () => {
    if (!form.name?.trim()) {
      toast.error("Asset name is required");
      return;
    }
    onSave(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Asset" : "Add Asset"}</DialogTitle>
          <DialogDescription>
            {editing ? "Update asset details." : "Register a new asset."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Asset Tag</Label>
            <Input
              value={form.tag || ""}
              onChange={(e) => setForm({ ...form, tag: e.target.value })}
              placeholder="AST-001"
              className="rounded-[4px]"
            />
          </div>
          <div>
            <Label className="text-xs">Asset Name *</Label>
            <Input
              value={form.name || ""}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. MacBook Pro 16"
              className="rounded-[4px]"
            />
          </div>
          <div>
            <Label className="text-xs">Category</Label>
            <Select
              value={form.category}
              onValueChange={(v) => setForm({ ...form, category: v })}
            >
              <SelectTrigger className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Serial Number</Label>
            <Input
              value={form.serial || ""}
              onChange={(e) => setForm({ ...form, serial: e.target.value })}
              className="rounded-[4px] font-mono"
            />
          </div>
          <div>
            <Label className="text-xs">Assigned To</Label>
            <Input
              value={form.assignedTo || ""}
              onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
              placeholder="Person or team"
              className="rounded-[4px]"
            />
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select
              value={form.status}
              onValueChange={(v: any) => setForm({ ...form, status: v })}
            >
              <SelectTrigger className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_META).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Purchase Value ($)</Label>
            <Input
              type="number"
              value={form.value || 0}
              onChange={(e) =>
                setForm({ ...form, value: Number(e.target.value) })
              }
              className="rounded-[4px]"
            />
          </div>
          <div>
            <Label className="text-xs">Current Value ($)</Label>
            <Input
              type="number"
              value={form.currentValue || 0}
              onChange={(e) =>
                setForm({ ...form, currentValue: Number(e.target.value) })
              }
              className="rounded-[4px]"
            />
          </div>
          <div>
            <Label className="text-xs">Purchase Date</Label>
            <Input
              type="date"
              value={form.purchaseDate || ""}
              onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
              className="rounded-[4px]"
            />
          </div>
          <div>
            <Label className="text-xs">Warranty End</Label>
            <Input
              type="date"
              value={form.warrantyEnd || ""}
              onChange={(e) => setForm({ ...form, warrantyEnd: e.target.value })}
              className="rounded-[4px]"
            />
          </div>
          <div>
            <Label className="text-xs">Location</Label>
            <Select
              value={form.location}
              onValueChange={(v) => setForm({ ...form, location: v })}
            >
              <SelectTrigger className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LOCATIONS.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Vendor</Label>
            <Input
              value={form.vendor || ""}
              onChange={(e) => setForm({ ...form, vendor: e.target.value })}
              className="rounded-[4px]"
            />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Notes</Label>
            <Textarea
              value={form.notes || ""}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              className="rounded-[4px]"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">
            Cancel
          </Button>
          <Button onClick={handleSubmit} className="rounded-[4px] bg-[#D83B01] hover:bg-[#A83200]">
            {editing ? "Save Changes" : "Add Asset"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
