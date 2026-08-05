"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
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
import { useAppStore, type InventorySubTab } from "@/stores/app-store";
import {
  ModuleHeader,
  ModuleSubTabs,
  StatCard,
  EmptyState,
  OFFICE,
} from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";
import {
  Boxes,
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  Warehouse as WarehouseIcon,
  Tags,
  FileText,
  Settings as SettingsIcon,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  Download,
  Filter,
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingDown,
  TrendingUp,
  DollarSign,
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Save,
  Eye,
  MapPin,
  PackageOpen,
  PackageCheck,
  PackageX,
  RefreshCw,
  Layers,
  BarChart3,
  Truck,
  Calendar,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────
type MovementType = "in" | "out" | "transfer" | "adjustment" | "return";

interface InventoryProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  warehouse: string;
  stock: number;
  reorderLevel: number;
  unitCost: number;
  unitPrice: number;
  supplier: string;
  location: string;
  lastCount: string;
}

interface StockMovement {
  id: string;
  ref: string;
  product: string;
  sku: string;
  type: MovementType;
  quantity: number;
  from: string;
  to: string;
  by: string;
  at: string;
  reason: string;
}

interface Warehouse {
  id: string;
  name: string;
  code: string;
  location: string;
  capacity: number;
  utilized: number;
  products: number;
  manager: string;
  active: boolean;
}

interface Category {
  id: string;
  name: string;
  products: number;
  stockValue: number;
  color: string;
  parent?: string;
}

interface ReportCard {
  id: string;
  title: string;
  description: string;
  period: string;
  format: "pdf" | "xlsx" | "csv";
  generatedAt: string;
  size: string;
}

// ─── Sub-tab definitions ─────────────────────────────────────
const SUB_TABS = [
  { id: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
  { id: "products" as const, label: "Products", icon: Package },
  { id: "movements" as const, label: "Movements", icon: ArrowLeftRight },
  { id: "warehouses" as const, label: "Warehouses", icon: WarehouseIcon },
  { id: "categories" as const, label: "Categories", icon: Tags },
  { id: "reports" as const, label: "Reports", icon: FileText },
  { id: "settings" as const, label: "Settings", icon: SettingsIcon },
];

// ─── Metadata maps ───────────────────────────────────────────
const MOVEMENT_META: Record<MovementType, { label: string; bg: string; text: string; icon: any }> = {
  in: { label: "Stock In", bg: "#DFF6DD", text: "#107C10", icon: ArrowDown },
  out: { label: "Stock Out", bg: "#FDE7E9", text: "#A4262C", icon: ArrowUp },
  transfer: { label: "Transfer", bg: "#DEECF9", text: "#0078D4", icon: ArrowRight },
  adjustment: { label: "Adjustment", bg: "#FFF4CE", text: "#806B00", icon: RefreshCw },
  return: { label: "Return", bg: "#EAE3F2", text: "#5C2D91", icon: ArrowDown },
};

// ─── Mock data ────────────────────────────────────────────────
const CATEGORIES_LIST = [
  "Electronics", "Apparel", "Office Supplies", "Food & Beverage", "Raw Materials", "Packaging", "Tools",
];

const MOCK_PRODUCTS: InventoryProduct[] = [
  { id: "p1", sku: "SKU-001", name: "MacBook Pro 16\" M3", category: "Electronics", warehouse: "WH-DXB-01", stock: 24, reorderLevel: 10, unitCost: 2400, unitPrice: 2799, supplier: "Apple Distributor ME", location: "A1-03", lastCount: "2025-08-12" },
  { id: "p2", sku: "SKU-002", name: "Dell UltraSharp 34\" Monitor", category: "Electronics", warehouse: "WH-DXB-01", stock: 8, reorderLevel: 12, unitCost: 720, unitPrice: 850, supplier: "Dell Middle East", location: "A2-01", lastCount: "2025-08-12" },
  { id: "p3", sku: "SKU-003", name: "Herman Miller Aeron Chair", category: "Office Supplies", warehouse: "WH-AUH-02", stock: 14, reorderLevel: 5, unitCost: 1200, unitPrice: 1450, supplier: "Herman Miller", location: "B1-04", lastCount: "2025-08-10" },
  { id: "p4", sku: "SKU-004", name: "Standing Desk Electric", category: "Office Supplies", warehouse: "WH-AUH-02", stock: 3, reorderLevel: 8, unitCost: 480, unitPrice: 650, supplier: "IKEA Business", location: "B2-02", lastCount: "2025-08-09" },
  { id: "p5", sku: "SKU-005", name: "iPhone 15 Pro 256GB", category: "Electronics", warehouse: "WH-DXB-01", stock: 42, reorderLevel: 15, unitCost: 920, unitPrice: 1099, supplier: "Apple Distributor ME", location: "A1-05", lastCount: "2025-08-12" },
  { id: "p6", sku: "SKU-006", name: "OryxOS Branded T-Shirt (M)", category: "Apparel", warehouse: "WH-SHJ-03", stock: 156, reorderLevel: 50, unitCost: 8, unitPrice: 22, supplier: "Custom Prints Co.", location: "C1-01", lastCount: "2025-08-08" },
  { id: "p7", sku: "SKU-007", name: "OryxOS Branded T-Shirt (L)", category: "Apparel", warehouse: "WH-SHJ-03", stock: 24, reorderLevel: 50, unitCost: 8, unitPrice: 22, supplier: "Custom Prints Co.", location: "C1-02", lastCount: "2025-08-08" },
  { id: "p8", sku: "SKU-008", name: "Adobe Creative Cloud (Annual)", category: "Electronics", warehouse: "WH-DXB-01", stock: 5, reorderLevel: 3, unitCost: 480, unitPrice: 600, supplier: "Adobe", location: "Digital", lastCount: "2025-08-12" },
  { id: "p9", sku: "SKU-009", name: "Conference Table 12-seat", category: "Office Supplies", warehouse: "WH-AUH-02", stock: 2, reorderLevel: 2, unitCost: 2400, unitPrice: 3200, supplier: "Steelcase", location: "B3-01", lastCount: "2025-08-05" },
  { id: "p10", sku: "SKU-010", name: "Server Rack 42U", category: "Electronics", warehouse: "WH-DXB-01", stock: 1, reorderLevel: 2, unitCost: 3800, unitPrice: 4500, supplier: "APC by Schneider", location: "D1-01", lastCount: "2025-08-01" },
  { id: "p11", sku: "SKU-011", name: "A4 Paper Ream (500)", category: "Office Supplies", warehouse: "WH-SHJ-03", stock: 820, reorderLevel: 200, unitCost: 3, unitPrice: 6, supplier: "Moulin Office", location: "C2-01", lastCount: "2025-08-11" },
  { id: "p12", sku: "SKU-012", name: "Cardboard Box (Medium)", category: "Packaging", warehouse: "WH-SHJ-03", stock: 1240, reorderLevel: 500, unitCost: 0.8, unitPrice: 2.2, supplier: "BoxFactory ME", location: "C3-01", lastCount: "2025-08-11" },
  { id: "p13", sku: "SKU-013", name: "Hand Sanitizer 500ml", category: "Food & Beverage", warehouse: "WH-AUH-02", stock: 0, reorderLevel: 30, unitCost: 3.5, unitPrice: 7, supplier: "CleanCo", location: "B2-04", lastCount: "2025-08-04" },
  { id: "p14", sku: "SKU-014", name: "Cordless Drill 18V", category: "Tools", warehouse: "WH-SHJ-03", stock: 18, reorderLevel: 6, unitCost: 75, unitPrice: 145, supplier: "DeWalt ME", location: "C4-01", lastCount: "2025-08-10" },
  { id: "p15", sku: "SKU-015", name: "Aluminium Sheet 2mm", category: "Raw Materials", warehouse: "WH-AUH-02", stock: 320, reorderLevel: 100, unitCost: 22, unitPrice: 38, supplier: "MetalWorks", location: "B4-01", lastCount: "2025-08-09" },
];

const MOCK_MOVEMENTS: StockMovement[] = [
  { id: "mv1", ref: "MV-2025-001", product: "MacBook Pro 16\" M3", sku: "SKU-001", type: "in", quantity: 12, from: "Apple Distributor", to: "WH-DXB-01", by: "Elena Petrova", at: "2025-08-12 09:14", reason: "PO-2025-0089 receipt" },
  { id: "mv2", ref: "MV-2025-002", product: "Standing Desk Electric", sku: "SKU-004", type: "out", quantity: 2, from: "WH-AUH-02", to: "HQ Floor 2", by: "Kavya Nair", at: "2025-08-12 11:32", reason: "Office expansion" },
  { id: "mv3", ref: "MV-2025-003", product: "iPhone 15 Pro 256GB", sku: "SKU-005", type: "out", quantity: 4, from: "WH-DXB-01", to: "Sales Team", by: "Jamal Edwards", at: "2025-08-12 14:08", reason: "Sales demo units" },
  { id: "mv4", ref: "MV-2025-004", product: "A4 Paper Ream (500)", sku: "SKU-011", type: "transfer", quantity: 100, from: "WH-SHJ-03", to: "WH-AUH-02", by: "Bilal Rahman", at: "2025-08-11 16:20", reason: "Rebalance stock" },
  { id: "mv5", ref: "MV-2025-005", product: "Hand Sanitizer 500ml", sku: "SKU-013", type: "adjustment", quantity: -8, from: "WH-AUH-02", to: "—", by: "Kavya Nair", at: "2025-08-11 10:00", reason: "Damaged in transit — write-off" },
  { id: "mv6", ref: "MV-2025-006", product: "Herman Miller Aeron Chair", sku: "SKU-003", type: "in", quantity: 6, from: "Herman Miller", to: "WH-AUH-02", by: "Elena Petrova", at: "2025-08-10 13:45", reason: "PO-2025-0084 receipt" },
  { id: "mv7", ref: "MV-2025-007", product: "Branded T-Shirt (M)", sku: "SKU-006", type: "out", quantity: 24, from: "WH-SHJ-03", to: "Marketing", by: "Chen Wei", at: "2025-08-09 15:30", reason: "Conference giveaway" },
  { id: "mv8", ref: "MV-2025-008", product: "Cordless Drill 18V", sku: "SKU-014", type: "return", quantity: 2, from: "Field Team", to: "WH-SHJ-03", by: "Diego Santos", at: "2025-08-08 11:00", reason: "Unused from project" },
  { id: "mv9", ref: "MV-2025-009", product: "Server Rack 42U", sku: "SKU-010", type: "out", quantity: 1, from: "WH-DXB-01", to: "Server Room", by: "Elena Petrova", at: "2025-08-07 09:00", reason: "Datacenter install" },
  { id: "mv10", ref: "MV-2025-010", product: "Cardboard Box (Medium)", sku: "SKU-012", type: "in", quantity: 500, from: "BoxFactory ME", to: "WH-SHJ-03", by: "Bilal Rahman", at: "2025-08-06 14:25", reason: "PO-2025-0078 receipt" },
];

const MOCK_WAREHOUSES: Warehouse[] = [
  { id: "wh1", name: "Dubai Main", code: "WH-DXB-01", location: "Dubai, UAE", capacity: 5000, utilized: 3820, products: 142, manager: "Elena Petrova", active: true },
  { id: "wh2", name: "Abu Dhabi Annex", code: "WH-AUH-02", location: "Abu Dhabi, UAE", capacity: 3000, utilized: 1640, products: 86, manager: "Kavya Nair", active: true },
  { id: "wh3", name: "Sharjah Logistics", code: "WH-SHJ-03", location: "Sharjah, UAE", capacity: 8000, utilized: 5210, products: 218, manager: "Bilal Rahman", active: true },
  { id: "wh4", name: "Riyadh Cold Chain", code: "WH-RUH-04", location: "Riyadh, KSA", capacity: 2500, utilized: 0, products: 0, manager: "TBD", active: false },
];

const MOCK_CATEGORIES: Category[] = [
  { id: "cat1", name: "Electronics", products: 38, stockValue: 184200, color: "#0078D4" },
  { id: "cat2", name: "Apparel", products: 24, stockValue: 8400, color: "#5C2D91" },
  { id: "cat3", name: "Office Supplies", products: 56, stockValue: 42100, color: "#107C10" },
  { id: "cat4", name: "Food & Beverage", products: 18, stockValue: 6200, color: "#D83B01" },
  { id: "cat5", name: "Raw Materials", products: 32, stockValue: 28800, color: "#008575" },
  { id: "cat6", name: "Packaging", products: 12, stockValue: 3120, color: "#FFB900" },
  { id: "cat7", name: "Tools", products: 28, stockValue: 18200, color: "#6264A7" },
];

const MOCK_REPORTS: ReportCard[] = [
  { id: "rep1", title: "Stock Valuation Report", description: "Current stock value across all warehouses.", period: "As of Aug 2025", format: "xlsx", generatedAt: "2025-08-14 09:42", size: "412 KB" },
  { id: "rep2", title: "Low Stock Alerts", description: "Products below reorder level.", period: "Live snapshot", format: "pdf", generatedAt: "2025-08-14 08:00", size: "180 KB" },
  { id: "rep3", title: "Movement History", description: "All stock movements for the period.", period: "Last 30 days", format: "csv", generatedAt: "2025-08-13 16:30", size: "1.2 MB" },
  { id: "rep4", title: "Warehouse Utilization", description: "Capacity utilization per warehouse.", period: "As of Aug 2025", format: "pdf", generatedAt: "2025-08-12 11:24", size: "320 KB" },
  { id: "rep5", title: "Category Performance", description: "Stock turn and margin by category.", period: "YTD 2025", format: "xlsx", generatedAt: "2025-08-10 14:55", size: "680 KB" },
  { id: "rep6", title: "Supplier Performance", description: "Lead times and fill rate by supplier.", period: "Last 90 days", format: "xlsx", generatedAt: "2025-08-08 10:12", size: "540 KB" },
];

const TREND_DATA = [
  { month: "Mar", in: 4200, out: 3800 },
  { month: "Apr", in: 5100, out: 4600 },
  { month: "May", in: 3900, out: 4200 },
  { month: "Jun", in: 6200, out: 5800 },
  { month: "Jul", in: 5400, out: 6100 },
  { month: "Aug", in: 4800, out: 4400 },
];

// ─── Main component ──────────────────────────────────────────
export function InventoryModule() {
  const { inventorySubTab, setInventorySubTab } = useAppStore();
  const [products, setProducts] = useState<InventoryProduct[]>(MOCK_PRODUCTS);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [warehouseFilter, setWarehouseFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryProduct | null>(null);
  const [settingsForm, setSettingsForm] = useState({
    defaultWarehouse: "WH-DXB-01",
    stockValuationMethod: "FIFO",
    reorderAlertLeadDays: 7,
    autoCreateMovements: true,
    barcodePrefix: "ORYX",
    trackBatchNumbers: true,
    allowNegativeStock: false,
    cycleCountFrequency: "monthly",
  });

  // Listen for toolbar primary action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "inventory") {
        setEditing(null);
        setDialogOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.sku.toLowerCase().includes(q) &&
          !p.supplier.toLowerCase().includes(q)
        ) return false;
      }
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (warehouseFilter !== "all" && p.warehouse !== warehouseFilter) return false;
      return true;
    });
  }, [products, search, categoryFilter, warehouseFilter]);

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalStock = products.reduce((s, p) => s + p.stock, 0);
    const stockValue = products.reduce((s, p) => s + p.stock * p.unitCost, 0);
    const retailValue = products.reduce((s, p) => s + p.stock * p.unitPrice, 0);
    const lowStock = products.filter((p) => p.stock <= p.reorderLevel && p.stock > 0);
    const outOfStock = products.filter((p) => p.stock === 0);
    const warehouses = MOCK_WAREHOUSES.filter((w) => w.active).length;
    return {
      totalProducts, totalStock, stockValue, retailValue,
      lowStockCount: lowStock.length,
      outOfStockCount: outOfStock.length,
      lowStockItems: [...lowStock, ...outOfStock],
      warehouses,
      potentialMargin: retailValue - stockValue,
    };
  }, [products]);

  const handleSave = (data: Partial<InventoryProduct>) => {
    if (editing) {
      setProducts((prev) => prev.map((p) => (p.id === editing.id ? ({ ...p, ...data } as InventoryProduct) : p)));
      toast.success("Product updated");
    } else {
      const newProduct: InventoryProduct = {
        id: `p${Date.now()}`,
        sku: data.sku || `SKU-${String(products.length + 1).padStart(3, "0")}`,
        name: data.name || "Untitled product",
        category: data.category || "Electronics",
        warehouse: data.warehouse || "WH-DXB-01",
        stock: data.stock || 0,
        reorderLevel: data.reorderLevel || 5,
        unitCost: data.unitCost || 0,
        unitPrice: data.unitPrice || 0,
        supplier: data.supplier || "",
        location: data.location || "—",
        lastCount: new Date().toISOString().slice(0, 10),
      };
      setProducts((prev) => [newProduct, ...prev]);
      toast.success("Product created");
    }
    setDialogOpen(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    toast.success("Product deleted");
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={Boxes}
        accent={OFFICE.orange}
        title="Inventory"
        description="Track stock levels, movements, warehouses and categories."
        actions={
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="rounded-[4px] bg-[#D83B01] hover:bg-[#A83200]">
            <Plus className="h-4 w-4" /> New Product
          </Button>
        }
      />

      <ModuleSubTabs
        tabs={SUB_TABS}
        value={inventorySubTab}
        onChange={(t: InventorySubTab) => setInventorySubTab(t)}
        layoutId="inventory-tab-active"
      />

      <motion.div
        key={inventorySubTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {inventorySubTab === "dashboard" && <InventoryDashboard stats={stats} products={products} />}
        {inventorySubTab === "products" && (
          <ProductsTable
            products={filtered}
            search={search} setSearch={setSearch}
            categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter}
            warehouseFilter={warehouseFilter} setWarehouseFilter={setWarehouseFilter}
            onEdit={(p) => { setEditing(p); setDialogOpen(true); }}
            onDelete={handleDelete}
          />
        )}
        {inventorySubTab === "movements" && <MovementsView movements={MOCK_MOVEMENTS} />}
        {inventorySubTab === "warehouses" && <WarehousesView warehouses={MOCK_WAREHOUSES} />}
        {inventorySubTab === "categories" && <CategoriesView categories={MOCK_CATEGORIES} />}
        {inventorySubTab === "reports" && <ReportsView reports={MOCK_REPORTS} />}
        {inventorySubTab === "settings" && (
          <SettingsView form={settingsForm} setForm={setSettingsForm} onSave={() => toast.success("Settings saved")} />
        )}
      </motion.div>

      <ProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSave={handleSave}
      />
    </div>
  );
}

// ─── Dashboard ───────────────────────────────────────────────
function InventoryDashboard({ stats, products }: { stats: any; products: InventoryProduct[] }) {
  const fmtMoney = (v: number) => v >= 1000 ? `$${(v / 1000).toFixed(1)}K` : `$${v.toFixed(0)}`;
  const kpis = [
    { label: "Total Products", value: stats.totalProducts, hint: `${stats.warehouses} warehouses`, icon: Package, accent: OFFICE.orange },
    { label: "Total Stock Units", value: stats.totalStock.toLocaleString(), hint: "across all SKUs", icon: Layers, accent: OFFICE.primary },
    { label: "Stock Value", value: fmtMoney(stats.stockValue), hint: `Retail: ${fmtMoney(stats.retailValue)}`, icon: DollarSign, accent: OFFICE.success },
    { label: "Low Stock", value: stats.lowStockCount, hint: "needs reorder", icon: AlertTriangle, accent: OFFICE.warning },
    { label: "Out of Stock", value: stats.outOfStockCount, hint: "blocked sales", icon: PackageX, accent: OFFICE.danger },
    { label: "Potential Margin", value: fmtMoney(stats.potentialMargin), hint: "if all sold at retail", icon: TrendingUp, accent: OFFICE.teal },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => <StatCard key={k.label} icon={k.icon} label={k.label} value={k.value} hint={k.hint} accent={k.accent} />)}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* In/Out trend */}
        <Card className="rounded-[4px] border-[#EDEBE9] lg:col-span-2">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <ArrowLeftRight className="h-4 w-4" style={{ color: OFFICE.primary }} />
              Stock In vs Out (6 months)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={TREND_DATA} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="inG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#107C10" stopOpacity={0.3} /><stop offset="95%" stopColor="#107C10" stopOpacity={0} /></linearGradient>
                  <linearGradient id="outG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#D83B01" stopOpacity={0.3} /><stop offset="95%" stopColor="#D83B01" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#605E5C" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}K`} />
                <RTooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="in" name="Stock In" stroke="#107C10" fill="url(#inG)" strokeWidth={2} />
                <Area type="monotone" dataKey="out" name="Stock Out" stroke="#D83B01" fill="url(#outG)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Low stock alerts */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <AlertTriangle className="h-4 w-4" style={{ color: OFFICE.warning }} />
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-3 pt-0">
            {stats.lowStockItems.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-[#EDEBE9] p-6 text-center text-xs text-muted-foreground">
                <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-[#107C10]" />
                All stock levels healthy.
              </div>
            ) : (
              stats.lowStockItems.slice(0, 6).map((p: InventoryProduct) => (
                <div key={p.id} className="flex items-center gap-2 rounded-[4px] border border-[#EDEBE9] p-2 hover:bg-[#FAF9F8]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[4px]" style={{ backgroundColor: p.stock === 0 ? "#FDE7E9" : "#FFF4CE" }}>
                    {p.stock === 0 ? <PackageX className="h-4 w-4 text-[#A4262C]" /> : <AlertTriangle className="h-4 w-4 text-[#806B00]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium" style={{ color: OFFICE.text }}>{p.name}</div>
                    <div className="text-[10px] text-muted-foreground">{p.sku} · {p.warehouse}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold" style={{ color: p.stock === 0 ? "#A4262C" : "#806B00" }}>{p.stock}</div>
                    <div className="text-[9px] text-muted-foreground">/ {p.reorderLevel}</div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top stock value */}
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="flex flex-row items-center justify-between p-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <BarChart3 className="h-4 w-4" style={{ color: OFFICE.primary }} />
            Top Products by Stock Value
          </CardTitle>
          <Button variant="ghost" size="sm" className="h-7 rounded-[4px] text-[11px] text-muted-foreground">View all</Button>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={topStockValue(products)} layout="vertical" margin={{ top: 0, right: 20, left: 80, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EDEBE9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} tickFormatter={(v) => fmtMoney(v)} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#605E5C" }} axisLine={false} tickLine={false} width={80} />
              <RTooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} formatter={(v: any) => fmtMoney(v)} />
              <Bar dataKey="value" name="Stock Value" fill="#D83B01" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

function topStockValue(products: InventoryProduct[]) {
  return products
    .map((p) => ({ name: p.name.length > 22 ? p.name.slice(0, 22) + "…" : p.name, value: p.stock * p.unitCost }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
}

// ─── Products table ──────────────────────────────────────────
function ProductsTable({
  products, search, setSearch,
  categoryFilter, setCategoryFilter,
  warehouseFilter, setWarehouseFilter,
  onEdit, onDelete,
}: {
  products: InventoryProduct[];
  search: string; setSearch: (s: string) => void;
  categoryFilter: string; setCategoryFilter: (s: string) => void;
  warehouseFilter: string; setWarehouseFilter: (s: string) => void;
  onEdit: (p: InventoryProduct) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search by name, SKU or supplier…" value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-[4px] border-[#EDEBE9] pl-8" />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[150px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES_LIST.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={warehouseFilter} onValueChange={setWarehouseFilter}>
            <SelectTrigger className="w-[160px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-[4px]">
              <SelectItem value="all">All warehouses</SelectItem>
              {MOCK_WAREHOUSES.map((w) => <SelectItem key={w.code} value={w.code}>{w.code}</SelectItem>)}
            </SelectContent>
          </Select>
          {(search || categoryFilter !== "all" || warehouseFilter !== "all") && (
            <Button variant="ghost" size="sm" className="rounded-[4px]" onClick={() => { setSearch(""); setCategoryFilter("all"); setWarehouseFilter("all"); }}>
              <X className="h-3.5 w-3.5" /> Clear
            </Button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">SKU</th>
                <th className="px-3 py-2 font-medium">Product</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Warehouse</th>
                <th className="px-3 py-2 font-medium text-right">Stock</th>
                <th className="px-3 py-2 font-medium text-right">Unit Cost</th>
                <th className="px-3 py-2 font-medium text-right">Stock Value</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const low = p.stock <= p.reorderLevel;
                const out = p.stock === 0;
                return (
                  <tr key={p.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                    <td className="px-3 py-2.5"><Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] font-mono text-[#605E5C]">{p.sku}</Badge></td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium" style={{ color: OFFICE.text }}>{p.name}</div>
                      <div className="text-[10px] text-muted-foreground">Loc: {p.location} · Last count {p.lastCount}</div>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{p.category}</td>
                    <td className="px-3 py-2.5 text-xs">{p.warehouse}</td>
                    <td className="px-3 py-2.5 text-right">
                      <span className={cn("font-semibold", out ? "text-[#A4262C]" : low ? "text-[#806B00]" : "")} style={{ color: out ? "#A4262C" : low ? "#806B00" : OFFICE.text }}>{p.stock}</span>
                      <div className="text-[10px] text-muted-foreground">reorder @ {p.reorderLevel}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs">${p.unitCost.toLocaleString()}</td>
                    <td className="px-3 py-2.5 text-right font-semibold" style={{ color: OFFICE.text }}>${(p.stock * p.unitCost).toLocaleString()}</td>
                    <td className="px-3 py-2.5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="text-[#605E5C] hover:text-[#323130]"><MoreHorizontal className="h-4 w-4" /></button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-[4px]">
                          <DropdownMenuItem><Eye className="mr-2 h-3.5 w-3.5" /> View details</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onEdit(p)}><Pencil className="mr-2 h-3.5 w-3.5" /> Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onDelete(p.id)} className="text-[#A4262C]"><Trash2 className="mr-2 h-3.5 w-3.5" /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
              {products.length === 0 ? (
                <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground"><Filter className="mx-auto mb-2 h-6 w-6" /> No products match your filters.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Movements ───────────────────────────────────────────────
function MovementsView({ movements }: { movements: StockMovement[] }) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardHeader className="flex flex-row items-center justify-between p-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
          <ArrowLeftRight className="h-4 w-4" style={{ color: OFFICE.primary }} />
          Stock Movement Log
        </CardTitle>
        <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] text-[#605E5C]">{movements.length} entries</Badge>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Ref</th>
                <th className="px-3 py-2 font-medium">Product</th>
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium text-right">Qty</th>
                <th className="px-3 py-2 font-medium">From → To</th>
                <th className="px-3 py-2 font-medium">By</th>
                <th className="px-3 py-2 font-medium">At</th>
                <th className="px-3 py-2 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => {
                const meta = MOVEMENT_META[m.type];
                const Icon = meta.icon;
                return (
                  <tr key={m.id} className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]">
                    <td className="px-3 py-2.5"><Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] font-mono text-[#605E5C]">{m.ref}</Badge></td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium" style={{ color: OFFICE.text }}>{m.product}</div>
                      <div className="text-[10px] text-muted-foreground">{m.sku}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: meta.bg, color: meta.text }}>
                        <Icon className="mr-1 h-3 w-3" /> {meta.label}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="font-semibold" style={{ color: m.quantity < 0 ? "#A4262C" : "#107C10" }}>
                        {m.quantity > 0 ? "+" : ""}{m.quantity}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      <span className="text-muted-foreground">{m.from}</span>
                      <ArrowRight className="mx-1 inline h-3 w-3 text-muted-foreground" />
                      <span style={{ color: OFFICE.text }}>{m.to}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <Avatar className="h-5 w-5">
                          <AvatarFallback className="rounded-full bg-[#0078D4] text-[8px] font-bold text-white">
                            {m.by.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs">{m.by}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{m.at}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">{m.reason}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Warehouses ──────────────────────────────────────────────
function WarehousesView({ warehouses }: { warehouses: Warehouse[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {warehouses.map((w) => {
        const pct = w.capacity > 0 ? Math.round((w.utilized / w.capacity) * 100) : 0;
        const over = pct > 90;
        return (
          <Card key={w.id} className={cn("rounded-[4px] border-[#EDEBE9]", !w.active && "opacity-60")}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#D83B01]">
                    <WarehouseIcon className="h-5 w-5 text-white" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold" style={{ color: OFFICE.text }}>{w.name}</h3>
                    <div className="text-[11px] text-muted-foreground">{w.code}</div>
                  </div>
                </div>
                <Badge variant="secondary" className="rounded-[3px] text-[10px]" style={{ backgroundColor: w.active ? "#DFF6DD" : "#EDEBE9", color: w.active ? "#107C10" : "#605E5C" }}>
                  {w.active ? "Active" : "Inactive"}
                </Badge>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" /> {w.location}
              </div>

              <div className="mt-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-muted-foreground">Utilization</span>
                  <span className={cn("text-sm font-bold", over && "text-[#A4262C]")} style={{ color: over ? "#A4262C" : OFFICE.text }}>{pct}%</span>
                </div>
                <Progress value={pct} className="mt-1.5 h-2 rounded-[2px]" style={{ background: "#EDEBE9" } as any} />
                <div className="mt-1 text-[10px] text-muted-foreground">
                  {w.utilized.toLocaleString()} / {w.capacity.toLocaleString()} units
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#EDEBE9] pt-2 text-xs">
                <div>
                  <div className="text-[10px] text-muted-foreground">Products</div>
                  <div className="font-semibold" style={{ color: OFFICE.text }}>{w.products}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground">Manager</div>
                  <div className="font-semibold" style={{ color: OFFICE.text }}>{w.manager}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// ─── Categories ──────────────────────────────────────────────
function CategoriesView({ categories }: { categories: Category[] }) {
  const totalValue = categories.reduce((s, c) => s + c.stockValue, 0);
  const totalProducts = categories.reduce((s, c) => s + c.products, 0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#5C2D91]">
              <Tags className="h-5 w-5 text-white" />
            </span>
            <div>
              <div className="text-sm font-semibold" style={{ color: OFFICE.text }}>{categories.length} categories</div>
              <div className="text-xs text-muted-foreground">{totalProducts} products · ${totalValue.toLocaleString()} stock value</div>
            </div>
          </div>
          <Button className="rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90" onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="h-4 w-4" /> New Category
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => {
          const pct = totalValue > 0 ? Math.round((c.stockValue / totalValue) * 100) : 0;
          return (
            <Card key={c.id} className="group rounded-[4px] border-[#EDEBE9] transition-shadow hover:shadow-md">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${c.color}15` }}>
                    <Tags className="h-4 w-4" style={{ color: c.color }} />
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="rounded-[4px] p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-accent group-hover:opacity-100">
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-[4px]">
                      <DropdownMenuItem onClick={() => { setEditing(c); setDialogOpen(true); }}><Pencil className="mr-2 h-3.5 w-3.5" /> Rename</DropdownMenuItem>
                      <DropdownMenuItem className="text-[#A4262C]"><Trash2 className="mr-2 h-3.5 w-3.5" /> Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <h3 className="mt-3 text-sm font-semibold" style={{ color: OFFICE.text }}>{c.name}</h3>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{c.products} products</span>
                  <span>·</span>
                  <span>{pct}% of value</span>
                </div>
                <div className="mt-2 text-xl font-bold" style={{ color: OFFICE.success }}>${c.stockValue.toLocaleString()}</div>
                <div className="mt-0.5 text-[10px] text-muted-foreground">stock value</div>
                <Progress value={pct} className="mt-2 h-1.5 rounded-[2px]" style={{ background: "#EDEBE9" } as any} />
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="rounded-[4px] sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{editing ? "Rename category" : "New category"}</DialogTitle>
            <DialogDescription>{editing ? "Update category name and color." : "Create a new product category."}</DialogDescription>
          </DialogHeader>
          <CategoryForm editing={editing} onSave={() => { toast.success(editing ? "Category updated" : "Category created"); setDialogOpen(false); }} onCancel={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoryForm({ editing, onSave, onCancel }: { editing: Category | null; onSave: () => void; onCancel: () => void }) {
  const [name, setName] = useState(editing?.name || "");
  const [color, setColor] = useState(editing?.color || "#0078D4");
  const COLORS = ["#0078D4", "#107C10", "#5C2D91", "#D83B01", "#008575", "#FFB900", "#A4262C", "#605E5C"];
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs">Category name</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Furniture" className="rounded-[4px]" autoFocus />
      </div>
      <div>
        <Label className="text-xs">Color</Label>
        <div className="flex flex-wrap gap-1.5">
          {COLORS.map((c) => (
            <button key={c} type="button" onClick={() => setColor(c)} className={cn("h-7 w-7 rounded-[4px]", color === c && "ring-2 ring-offset-2 ring-offset-card")} style={{ backgroundColor: c, boxShadow: color === c ? `0 0 0 2px ${c}` : undefined }} />
          ))}
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" className="rounded-[4px]" onClick={onCancel}>Cancel</Button>
        <Button className="rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90" onClick={onSave} disabled={!name.trim()}>{editing ? "Save" : "Create"}</Button>
      </DialogFooter>
    </div>
  );
}

// ─── Reports ─────────────────────────────────────────────────
function ReportsView({ reports }: { reports: ReportCard[] }) {
  const FORMAT_ICON: Record<ReportCard["format"], any> = { pdf: FileText, xlsx: BarChart3, csv: BarChart3 };
  const FORMAT_COLOR: Record<ReportCard["format"], string> = { pdf: "#A4262C", xlsx: "#107C10", csv: "#107C10" };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {reports.map((r) => {
        const Icon = FORMAT_ICON[r.format];
        return (
          <Card key={r.id} className="group rounded-[4px] border-[#EDEBE9] transition-shadow hover:shadow-md">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${FORMAT_COLOR[r.format]}15` }}>
                  <Icon className="h-5 w-5" style={{ color: FORMAT_COLOR[r.format] }} />
                </span>
                <Badge variant="secondary" className="rounded-[3px] bg-[#EDEBE9] text-[10px] uppercase text-[#605E5C]">{r.format}</Badge>
              </div>
              <h3 className="mt-3 text-sm font-semibold leading-snug" style={{ color: OFFICE.text }}>{r.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{r.description}</p>
              <div className="mt-3 space-y-1 border-t border-[#EDEBE9] pt-2 text-[11px] text-muted-foreground">
                <div className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {r.period}</div>
                <div className="flex items-center gap-1"><Clock className="h-3 w-3" /> Generated {r.generatedAt}</div>
              </div>
              <div className="mt-3 flex items-center gap-1.5">
                <Button variant="outline" size="sm" className="flex-1 rounded-[4px]"><Eye className="mr-1 h-3.5 w-3.5" /> Preview</Button>
                <Button size="sm" className="flex-1 rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90"><Download className="mr-1 h-3.5 w-3.5" /> Download</Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// ─── Settings ────────────────────────────────────────────────
function SettingsView({ form, setForm, onSave }: { form: any; setForm: (f: any) => void; onSave: () => void }) {
  const [local, setLocal] = useState(form);
  useEffect(() => setLocal(form), [form]);
  const update = (k: string, v: any) => setLocal((p: any) => ({ ...p, [k]: v }));

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4"><CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}><WarehouseIcon className="h-4 w-4" style={{ color: OFFICE.primary }} />Warehouse & Stock Policies</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 p-4 pt-0 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Default warehouse</Label>
            <Select value={local.defaultWarehouse} onValueChange={(v) => update("defaultWarehouse", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {MOCK_WAREHOUSES.filter((w) => w.active).map((w) => <SelectItem key={w.code} value={w.code}>{w.code} — {w.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Stock valuation method</Label>
            <Select value={local.stockValuationMethod} onValueChange={(v) => update("stockValuationMethod", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="FIFO">FIFO — First In, First Out</SelectItem>
                <SelectItem value="LIFO">LIFO — Last In, First Out</SelectItem>
                <SelectItem value="WAC">WAC — Weighted Average Cost</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Reorder alert lead time (days)</Label>
            <Input type="number" value={local.reorderAlertLeadDays} onChange={(e) => update("reorderAlertLeadDays", Number(e.target.value))} className="rounded-[4px]" />
            <p className="mt-1 text-[10px] text-muted-foreground">Show low-stock alerts N days before projected stockout.</p>
          </div>
          <div>
            <Label className="text-xs">Barcode prefix</Label>
            <Input value={local.barcodePrefix} onChange={(e) => update("barcodePrefix", e.target.value)} className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Cycle count frequency</Label>
            <Select value={local.cycleCountFrequency} onValueChange={(v) => update("cycleCountFrequency", v)}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="p-4"><CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}><RefreshCw className="h-4 w-4" style={{ color: OFFICE.primary }} />Automation</CardTitle></CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <ToggleRow label="Auto-create stock movements" description="Generate movement records when receiving POs." checked={local.autoCreateMovements} onChange={(v) => update("autoCreateMovements", v)} />
          <ToggleRow label="Track batch & serial numbers" description="Require batch/serial tracking on supported products." checked={local.trackBatchNumbers} onChange={(v) => update("trackBatchNumbers", v)} />
          <ToggleRow label="Allow negative stock" description="Permit sales/issuances even when stock is zero (not recommended)." checked={local.allowNegativeStock} onChange={(v) => update("allowNegativeStock", v)} />
        </CardContent>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-[#EDEBE9] bg-card/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Button variant="outline" className="rounded-[4px]" onClick={() => setLocal(form)}>Reset</Button>
        <Button className="rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90" onClick={() => { setForm(local); onSave(); }}>
          <Save className="mr-1.5 h-4 w-4" /> Save changes
        </Button>
      </div>
    </div>
  );
}

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-[4px] border border-[#EDEBE9] p-3">
      <div>
        <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{label}</div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("relative h-5 w-9 rounded-full transition-colors", checked ? "bg-[#107C10]" : "bg-[#EDEBE9]")}>
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform", checked ? "left-[18px]" : "left-0.5")} />
      </button>
    </div>
  );
}

// ─── Product dialog ──────────────────────────────────────────
function ProductDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: InventoryProduct | null;
  onSave: (data: Partial<InventoryProduct>) => void;
}) {
  const [form, setForm] = useState<Partial<InventoryProduct>>({});

  useEffect(() => {
    if (open) {
      setForm(editing || {
        sku: "", name: "", category: "Electronics", warehouse: "WH-DXB-01",
        stock: 0, reorderLevel: 5, unitCost: 0, unitPrice: 0, supplier: "", location: "",
      });
    }
  }, [open, editing]);

  const handleSubmit = () => {
    if (!form.name?.trim()) { toast.error("Product name is required"); return; }
    onSave(form);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Product" : "New Product"}</DialogTitle>
          <DialogDescription>{editing ? "Update product details." : "Add a new product to your inventory."}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">SKU</Label>
            <Input value={form.sku || ""} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="SKU-001" className="rounded-[4px] font-mono" />
          </div>
          <div>
            <Label className="text-xs">Product Name *</Label>
            <Input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. MacBook Pro 16" className="rounded-[4px]" autoFocus />
          </div>
          <div>
            <Label className="text-xs">Category</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">{CATEGORIES_LIST.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Warehouse</Label>
            <Select value={form.warehouse} onValueChange={(v) => setForm({ ...form, warehouse: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">{MOCK_WAREHOUSES.map((w) => <SelectItem key={w.code} value={w.code}>{w.code}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Stock</Label>
            <Input type="number" value={form.stock || 0} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Reorder Level</Label>
            <Input type="number" value={form.reorderLevel || 0} onChange={(e) => setForm({ ...form, reorderLevel: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Unit Cost ($)</Label>
            <Input type="number" value={form.unitCost || 0} onChange={(e) => setForm({ ...form, unitCost: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Unit Price ($)</Label>
            <Input type="number" value={form.unitPrice || 0} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Supplier</Label>
            <Input value={form.supplier || ""} onChange={(e) => setForm({ ...form, supplier: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Bin Location</Label>
            <Input value={form.location || ""} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="A1-03" className="rounded-[4px]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="rounded-[4px] bg-[#0078D4] hover:bg-[#0078D4]/90" onClick={handleSubmit}>{editing ? "Save changes" : "Create product"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
