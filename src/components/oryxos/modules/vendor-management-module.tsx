"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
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
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Truck,
  Plus,
  Search,
  MoreHorizontal,
  Trash2,
  Pencil,
  LayoutDashboard,
  BookUser,
  FileText,
  TrendingUp,
  ShieldCheck,
  BarChart3,
  Building2,
  Phone,
  Mail,
  Globe,
  Star,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  Eye,
  FileCheck,
  Calendar,
  DollarSign,
} from "lucide-react";
import { ModuleHeader, ModuleSubTabs, StatCard, OFFICE } from "@/components/oryxos/shared/module-primitives";
import { useAppStore, type VendorManagementSubTab } from "@/stores/app-store";
import { cn } from "@/lib/utils";

interface Vendor {
  id: string;
  name: string;
  category: string;
  contactName: string;
  email: string;
  phone: string;
  website?: string;
  rating: number; // 0-5
  status: "active" | "inactive" | "blacklisted";
  totalSpend: number;
  openPOs: number;
  onTimeRate: number; // %
  qualityScore: number; // 0-100
  complianceScore: number; // 0-100
  notes: string;
  logoColor: string;
}

interface Contract {
  id: string;
  vendorId: string;
  title: string;
  startDate: string;
  endDate: string;
  value: number;
  status: "active" | "expiring" | "expired" | "terminated";
  terms: string;
}

const VENDOR_CATEGORIES = ["IT Services", "Logistics", "Office Supplies", "Manufacturing", "Consulting", "Facilities", "Marketing"];

const VENDOR_COLORS = ["#0078D4", "#5C2D91", "#107C10", "#D83B01", "#008575", "#A4262C", "#FFB900", "#6264A7"];

const STATUS_META: Record<string, { bg: string; text: string; label: string }> = {
  active: { bg: "#DFF6DD", text: "#107C10", label: "Active" },
  inactive: { bg: "#EDEBE9", text: "#605E5C", label: "Inactive" },
  blacklisted: { bg: "#FDE7E9", text: "#A4262C", label: "Blacklisted" },
};

const CONTRACT_STATUS_META: Record<string, { bg: string; text: string; label: string }> = {
  active: { bg: "#DFF6DD", text: "#107C10", label: "Active" },
  expiring: { bg: "#FFF4CE", text: "#806B00", label: "Expiring" },
  expired: { bg: "#FDE7E9", text: "#A4262C", label: "Expired" },
  terminated: { bg: "#EDEBE9", text: "#605E5C", label: "Terminated" },
};

const mockVendors: Vendor[] = [
  { id: "v1", name: "TechSolutions LLC", category: "IT Services", contactName: "John Carter", email: "john@techsol.com", phone: "+971 4 555 0100", website: "https://techsol.com", rating: 4.5, status: "active", totalSpend: 240000, openPOs: 3, onTimeRate: 92, qualityScore: 88, complianceScore: 95, notes: "Strategic IT partner.", logoColor: VENDOR_COLORS[0] },
  { id: "v2", name: "FastCargo Logistics", category: "Logistics", contactName: "Maria Lopez", email: "maria@fastcargo.com", phone: "+971 4 555 0200", website: "https://fastcargo.com", rating: 4.0, status: "active", totalSpend: 165000, openPOs: 2, onTimeRate: 85, qualityScore: 82, complianceScore: 88, notes: "", logoColor: VENDOR_COLORS[1] },
  { id: "v3", name: "OfficeDepot ME", category: "Office Supplies", contactName: "Ahmed Hassan", email: "ahmed@officedepot.me", phone: "+971 4 555 0300", rating: 3.5, status: "active", totalSpend: 42000, openPOs: 1, onTimeRate: 95, qualityScore: 78, complianceScore: 92, notes: "Reliable for office supplies.", logoColor: VENDOR_COLORS[2] },
  { id: "v4", name: "Quality Manufacturing Co", category: "Manufacturing", contactName: "Chen Lee", email: "chen@qualitymfg.cn", phone: "+86 21 8888 1000", rating: 4.8, status: "active", totalSpend: 580000, openPOs: 5, onTimeRate: 88, qualityScore: 95, complianceScore: 90, notes: "Top-tier supplier.", logoColor: VENDOR_COLORS[3] },
  { id: "v5", name: "Strategic Consulting Group", category: "Consulting", contactName: "Sarah Johnson", email: "sarah@scg.com", phone: "+1 212 555 0400", rating: 4.2, status: "active", totalSpend: 320000, openPOs: 2, onTimeRate: 98, qualityScore: 90, complianceScore: 96, notes: "", logoColor: VENDOR_COLORS[4] },
  { id: "v6", name: "CleanPro Facilities", category: "Facilities", contactName: "Robert Brown", email: "rob@cleanpro.com", phone: "+971 4 555 0500", rating: 3.0, status: "inactive", totalSpend: 28000, openPOs: 0, onTimeRate: 75, qualityScore: 70, complianceScore: 80, notes: "Service quality dropped.", logoColor: VENDOR_COLORS[5] },
  { id: "v7", name: "AdWave Marketing", category: "Marketing", contactName: "Eva Müller", email: "eva@adwave.de", phone: "+49 30 1234 5600", rating: 4.6, status: "active", totalSpend: 95000, openPOs: 1, onTimeRate: 94, qualityScore: 92, complianceScore: 89, notes: "", logoColor: VENDOR_COLORS[6] },
  { id: "v8", name: "Shady Suppliers Inc", category: "Manufacturing", contactName: "Unknown", email: "info@shady.com", phone: "—", rating: 1.5, status: "blacklisted", totalSpend: 5000, openPOs: 0, onTimeRate: 40, qualityScore: 35, complianceScore: 20, notes: "Multiple compliance violations.", logoColor: VENDOR_COLORS[7] },
];

const mockContracts: Contract[] = [
  { id: "ct1", vendorId: "v1", title: "Annual IT Support Contract", startDate: "2025-01-01", endDate: "2025-12-31", value: 120000, status: "active", terms: "24/7 support, 4-hour response SLA." },
  { id: "ct2", vendorId: "v2", title: "Logistics Service Agreement", startDate: "2025-03-01", endDate: "2026-02-28", value: 85000, status: "active", terms: "Domestic and international shipping." },
  { id: "ct3", vendorId: "v4", title: "Manufacturing Supply Contract", startDate: "2024-09-01", endDate: "2025-12-15", value: 580000, status: "expiring", terms: "Quarterly delivery of components." },
  { id: "ct4", vendorId: "v5", title: "Strategic Advisory Retainer", startDate: "2025-06-01", endDate: "2026-05-31", value: 320000, status: "active", terms: "Monthly retainer + ad-hoc projects." },
  { id: "ct5", vendorId: "v6", title: "Cleaning Services", startDate: "2024-01-01", endDate: "2024-12-31", value: 28000, status: "expired", terms: "Daily office cleaning." },
  { id: "ct6", vendorId: "v7", title: "Marketing Campaign", startDate: "2025-10-01", endDate: "2026-03-31", value: 95000, status: "active", terms: "Brand awareness + lead gen." },
];

const TABS: { id: VendorManagementSubTab; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "directory", label: "Directory", icon: Truck },
  { id: "contracts", label: "Contracts", icon: FileText },
  { id: "performance", label: "Performance", icon: TrendingUp },
  { id: "compliance", label: "Compliance", icon: ShieldCheck },
  { id: "reports-print", label: "Reports", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Building2 },
];

export function VendorManagementModule() {
  const { vendorManagementSubTab, setVendorManagementSubTab } = useAppStore();
  const [vendors, setVendors] = useState<Vendor[]>(mockVendors);
  const [contracts, setContracts] = useState<Contract[]>(mockContracts);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [detail, setDetail] = useState<Vendor | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "vendor-management") {
        setEditing(null);
        setDialogOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const filtered = useMemo(() => {
    return vendors.filter((v) => {
      if (search) {
        const q = search.toLowerCase();
        if (!v.name.toLowerCase().includes(q) && !v.contactName.toLowerCase().includes(q) && !v.email.toLowerCase().includes(q))
          return false;
      }
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      if (categoryFilter !== "all" && v.category !== categoryFilter) return false;
      return true;
    });
  }, [vendors, search, statusFilter, categoryFilter]);

  const stats = useMemo(() => ({
    total: vendors.length,
    active: vendors.filter((v) => v.status === "active").length,
    totalSpend: vendors.reduce((s, v) => s + v.totalSpend, 0),
    avgRating: vendors.length > 0 ? (vendors.reduce((s, v) => s + v.rating, 0) / vendors.length).toFixed(1) : "0",
    openPOs: vendors.reduce((s, v) => s + v.openPOs, 0),
    blacklisted: vendors.filter((v) => v.status === "blacklisted").length,
  }), [vendors]);

  const handleSave = (data: Vendor) => {
    if (editing) {
      setVendors((prev) => prev.map((v) => (v.id === editing.id ? data : v)));
      toast.success("Vendor updated");
    } else {
      setVendors((prev) => [{ ...data, id: `v${Date.now()}` }, ...prev]);
      toast.success("Vendor created");
    }
    setDialogOpen(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    setVendors((prev) => prev.filter((v) => v.id !== id));
    if (detail?.id === id) setDetail(null);
    toast.success("Vendor deleted");
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={Truck}
        accent={OFFICE.orange}
        title="Vendor Management"
        description="Manage vendors, contracts, performance scorecards and compliance."
        actions={
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="rounded-[4px] bg-[#D83B01] hover:bg-[#A83200]">
            <Plus className="h-4 w-4" /> Add Vendor
          </Button>
        }
      />

      <ModuleSubTabs tabs={TABS} value={vendorManagementSubTab} onChange={(t: VendorManagementSubTab) => setVendorManagementSubTab(t)} layoutId="vendor-mgmt-tab-active" />

      <motion.div key={vendorManagementSubTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {vendorManagementSubTab === "dashboard" && <VendorDashboard vendors={vendors} contracts={contracts} stats={stats} onOpenVendor={setDetail} />}
        {(vendorManagementSubTab === "directory" || vendorManagementSubTab === "contacts") && (
          <VendorDirectory
            vendors={filtered}
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            onEdit={(v) => { setEditing(v); setDialogOpen(true); }}
            onDelete={handleDelete}
            onOpen={setDetail}
          />
        )}
        {vendorManagementSubTab === "contracts" && (
          <ContractsTab contracts={contracts} vendors={vendors} onAdd={() => toast.success("Contract form (mock)")} />
        )}
        {vendorManagementSubTab === "performance" && <PerformanceTab vendors={vendors} onOpen={setDetail} />}
        {vendorManagementSubTab === "compliance" && <ComplianceTab vendors={vendors} onOpen={setDetail} />}
        {vendorManagementSubTab === "reports-print" && <VendorReports vendors={vendors} contracts={contracts} stats={stats} />}
        {vendorManagementSubTab === "settings" && (
          <Card className="rounded-[4px] border-[#EDEBE9]">
            <CardContent className="p-6">
              <h3 className="text-base font-semibold" style={{ color: OFFICE.text }}>Vendor Settings</h3>
              <p className="mt-1 text-sm text-muted-foreground">Configure approval workflow, default payment terms and risk thresholds.</p>
              <Button className="mt-4 rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]">Save Settings</Button>
            </CardContent>
          </Card>
        )}
        {vendorManagementSubTab === "payments" && (
          <Card className="rounded-[4px] border-[#EDEBE9]">
            <CardContent className="p-6 text-center text-sm text-muted-foreground">Payments view — coming soon.</CardContent>
          </Card>
        )}
        {vendorManagementSubTab === "documents" && (
          <Card className="rounded-[4px] border-[#EDEBE9]">
            <CardContent className="p-6 text-center text-sm text-muted-foreground">Vendor documents — coming soon.</CardContent>
          </Card>
        )}
      </motion.div>

      <VendorDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} onSave={handleSave} />

      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[480px]">
          {detail ? <VendorDetail vendor={detail} contracts={contracts.filter((c) => c.vendorId === detail.id)} onClose={() => setDetail(null)} /> : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Dashboard
// ────────────────────────────────────────────────────────────────────────────
function VendorDashboard({ vendors, contracts, stats, onOpenVendor }: any) {
  const byCategory = VENDOR_CATEGORIES.map((c) => ({
    name: c,
    value: vendors.filter((v: Vendor) => v.category === c).length,
  })).filter((c: any) => c.value > 0);
  const PIE_COLORS = ["#0078D4", "#107C10", "#A4262C", "#FFB900", "#5C2D91", "#008575", "#D83B01"];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Truck} label="Total Vendors" value={stats.total} accent={OFFICE.orange} />
        <StatCard icon={DollarSign} label="Total Spend" value={`$${(stats.totalSpend / 1000).toFixed(0)}k`} accent={OFFICE.success} />
        <StatCard icon={Star} label="Avg Rating" value={stats.avgRating} accent={OFFICE.warning} />
        <StatCard icon={FileText} label="Open POs" value={stats.openPOs} accent={OFFICE.primary} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Vendors by Category</CardTitle></CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={byCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {byCategory.map((_: any, i: number) => (<Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Top Vendors by Spend</CardTitle></CardHeader>
          <CardContent className="space-y-2 p-3">
            {[...vendors].sort((a, b) => b.totalSpend - a.totalSpend).slice(0, 5).map((v: Vendor) => (
              <button key={v.id} onClick={() => onOpenVendor(v)} className="flex w-full items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2 text-left hover:bg-[#FAF9F8]">
                <span className="flex h-8 w-8 items-center justify-center rounded-[4px]" style={{ backgroundColor: v.logoColor }}>
                  <Truck className="h-4 w-4 text-white" />
                </span>
                <div className="flex-1">
                  <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{v.name}</div>
                  <div className="text-xs text-muted-foreground">{v.category}</div>
                </div>
                <div className="text-sm font-bold" style={{ color: OFFICE.success }}>${(v.totalSpend / 1000).toFixed(0)}k</div>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Directory
// ────────────────────────────────────────────────────────────────────────────
function VendorDirectory({ vendors, search, setSearch, statusFilter, setStatusFilter, categoryFilter, setCategoryFilter, onEdit, onDelete, onOpen }: any) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardContent className="p-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search vendors..." value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-[4px] border-[#EDEBE9] pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(STATUS_META).map(([k, v]) => (<SelectItem key={k} value={k}>{v.label}</SelectItem>))}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[160px] rounded-[4px] border-[#EDEBE9]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {VENDOR_CATEGORIES.map((c) => (<SelectItem key={c} value={c}>{c}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Vendor</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Contact</th>
                <th className="px-3 py-2 font-medium">Rating</th>
                <th className="px-3 py-2 font-medium">Spend</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {vendors.map((v: Vendor) => (
                <tr key={v.id} className="cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]" onClick={() => onOpen(v)}>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-[4px]" style={{ backgroundColor: v.logoColor }}>
                        <Truck className="h-4 w-4 text-white" />
                      </span>
                      <div>
                        <div className="font-medium" style={{ color: OFFICE.text }}>{v.name}</div>
                        <div className="text-xs text-muted-foreground">{v.website || "No website"}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{v.category}</td>
                  <td className="px-3 py-2.5">
                    <div className="text-xs">{v.contactName}</div>
                    <div className="text-xs text-muted-foreground">{v.email}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <Star className="h-3 w-3 fill-[#FFB900] text-[#FFB900]" />
                      <span className="text-xs font-semibold">{v.rating}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-semibold" style={{ color: OFFICE.success }}>${(v.totalSpend / 1000).toFixed(0)}k</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: STATUS_META[v.status].bg, color: STATUS_META[v.status].text }}>
                      {STATUS_META[v.status].label}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="text-[#605E5C] hover:text-[#323130]"><MoreHorizontal className="h-4 w-4" /></button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-[4px]">
                        <DropdownMenuItem onClick={() => onOpen(v)}><Eye className="mr-2 h-3.5 w-3.5" /> View</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEdit(v)}><Pencil className="mr-2 h-3.5 w-3.5" /> Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onDelete(v.id)} className="text-[#A4262C]"><Trash2 className="mr-2 h-3.5 w-3.5" /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Contracts
// ────────────────────────────────────────────────────────────────────────────
function ContractsTab({ contracts, vendors, onAdd }: any) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardHeader className="flex flex-row items-center justify-between p-3">
        <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Contracts ({contracts.length})</CardTitle>
        <Button size="sm" className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]" onClick={onAdd}><Plus className="h-3.5 w-3.5" /> Add Contract</Button>
      </CardHeader>
      <CardContent className="space-y-2 p-3">
        {contracts.map((c: Contract) => {
          const vendor = vendors.find((v: Vendor) => v.id === c.vendorId);
          return (
            <div key={c.id} className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${CONTRACT_STATUS_META[c.status].text}15` }}>
                <FileText className="h-4 w-4" style={{ color: CONTRACT_STATUS_META[c.status].text }} />
              </span>
              <div className="flex-1">
                <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{c.title}</div>
                <div className="text-xs text-muted-foreground">
                  {vendor?.name} • {new Date(c.startDate).toLocaleDateString()} → {new Date(c.endDate).toLocaleDateString()}
                </div>
              </div>
              <div className="text-sm font-bold" style={{ color: OFFICE.success }}>${c.value.toLocaleString()}</div>
              <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: CONTRACT_STATUS_META[c.status].bg, color: CONTRACT_STATUS_META[c.status].text }}>
                {CONTRACT_STATUS_META[c.status].label}
              </Badge>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Performance scorecards
// ────────────────────────────────────────────────────────────────────────────
function PerformanceTab({ vendors, onOpen }: any) {
  const active = vendors.filter((v: Vendor) => v.status !== "blacklisted");
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {active.map((v: Vendor) => {
        const overall = Math.round((v.onTimeRate + v.qualityScore + v.complianceScore) / 3);
        return (
          <Card key={v.id} className="cursor-pointer rounded-[4px] border-[#EDEBE9] hover:border-[#D83B01]" onClick={() => onOpen(v)}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-[4px]" style={{ backgroundColor: v.logoColor }}>
                  <Truck className="h-4 w-4 text-white" />
                </span>
                <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: overall >= 85 ? "#DFF6DD" : overall >= 70 ? "#FFF4CE" : "#FDE7E9", color: overall >= 85 ? "#107C10" : overall >= 70 ? "#806B00" : "#A4262C" }}>
                  {overall}/100
                </Badge>
              </div>
              <div className="mt-2 text-base font-semibold" style={{ color: OFFICE.text }}>{v.name}</div>
              <div className="text-xs text-muted-foreground">{v.category}</div>
              <div className="mt-3 space-y-2">
                <PerfBar label="On-Time Delivery" value={v.onTimeRate} />
                <PerfBar label="Quality" value={v.qualityScore} />
                <PerfBar label="Compliance" value={v.complianceScore} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function PerfBar({ label, value }: { label: string; value: number }) {
  const color = value >= 85 ? OFFICE.success : value >= 70 ? OFFICE.warning : OFFICE.danger;
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold" style={{ color }}>{value}%</span>
      </div>
      <Progress value={value} className="mt-0.5 h-1.5" />
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Compliance
// ────────────────────────────────────────────────────────────────────────────
function ComplianceTab({ vendors, onOpen }: any) {
  return (
    <Card className="rounded-[4px] border-[#EDEBE9]">
      <CardHeader className="p-3"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Compliance Overview</CardTitle></CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Vendor</th>
                <th className="px-3 py-2 font-medium">On-Time</th>
                <th className="px-3 py-2 font-medium">Quality</th>
                <th className="px-3 py-2 font-medium">Compliance</th>
                <th className="px-3 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {vendors.map((v: Vendor) => {
                const overall = Math.round((v.onTimeRate + v.qualityScore + v.complianceScore) / 3);
                return (
                  <tr key={v.id} className="cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]" onClick={() => onOpen(v)}>
                    <td className="px-3 py-2.5"><div className="font-medium" style={{ color: OFFICE.text }}>{v.name}</div></td>
                    <td className="px-3 py-2.5 text-xs">{v.onTimeRate}%</td>
                    <td className="px-3 py-2.5 text-xs">{v.qualityScore}%</td>
                    <td className="px-3 py-2.5 text-xs">{v.complianceScore}%</td>
                    <td className="px-3 py-2.5">
                      {overall >= 85 ? <CheckCircle2 className="h-4 w-4 text-[#107C10]" /> : overall >= 70 ? <AlertTriangle className="h-4 w-4 text-[#FFB900]" /> : <XCircle className="h-4 w-4 text-[#A4262C]" />}
                    </td>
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

// ────────────────────────────────────────────────────────────────────────────
// Reports
// ────────────────────────────────────────────────────────────────────────────
function VendorReports({ vendors, contracts, stats }: any) {
  const radarData = [
    { metric: "On-Time", value: Math.round(vendors.reduce((s: number, v: Vendor) => s + v.onTimeRate, 0) / vendors.length) },
    { metric: "Quality", value: Math.round(vendors.reduce((s: number, v: Vendor) => s + v.qualityScore, 0) / vendors.length) },
    { metric: "Compliance", value: Math.round(vendors.reduce((s: number, v: Vendor) => s + v.complianceScore, 0) / vendors.length) },
    { metric: "Rating", value: Math.round((vendors.reduce((s: number, v: Vendor) => s + v.rating, 0) / vendors.length) * 20) },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Truck} label="Total Vendors" value={stats.total} accent={OFFICE.orange} />
        <StatCard icon={CheckCircle2} label="Active" value={stats.active} accent={OFFICE.success} />
        <StatCard icon={XCircle} label="Blacklisted" value={stats.blacklisted} accent={OFFICE.danger} />
        <StatCard icon={DollarSign} label="Total Spend" value={`$${(stats.totalSpend / 1000).toFixed(0)}k`} accent={OFFICE.primary} />
      </div>
      <Card className="rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="flex flex-row items-center justify-between p-3">
          <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Average Performance</CardTitle>
          <Button size="sm" variant="outline" className="rounded-[4px]" onClick={() => toast.success("Report exported")}><Download className="h-3.5 w-3.5" /> Export</Button>
        </CardHeader>
        <CardContent className="p-3">
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#EDEBE9" />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: "#605E5C" }} />
              <Radar dataKey="value" stroke="#D83B01" fill="#D83B01" fillOpacity={0.3} strokeWidth={2} />
              <Tooltip contentStyle={{ borderRadius: 4, border: "1px solid #EDEBE9", fontSize: 12 }} />
            </RadarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Vendor detail
// ────────────────────────────────────────────────────────────────────────────
function VendorDetail({ vendor, contracts, onClose }: { vendor: Vendor; contracts: Contract[]; onClose: () => void; }) {
  const overall = Math.round((vendor.onTimeRate + vendor.qualityScore + vendor.complianceScore) / 3);
  return (
    <div className="space-y-4 p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-[4px]" style={{ backgroundColor: vendor.logoColor }}>
            <Truck className="h-6 w-6 text-white" />
          </span>
          <div>
            <h2 className="text-lg font-bold" style={{ color: OFFICE.text }}>{vendor.name}</h2>
            <p className="text-sm text-muted-foreground">{vendor.category}</p>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={onClose}><MoreHorizontal className="h-4 w-4" /></Button>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="rounded-[3px]" style={{ backgroundColor: STATUS_META[vendor.status].bg, color: STATUS_META[vendor.status].text }}>
          {STATUS_META[vendor.status].label}
        </Badge>
        <div className="flex items-center gap-1">
          <Star className="h-3.5 w-3.5 fill-[#FFB900] text-[#FFB900]" />
          <span className="text-sm font-semibold">{vendor.rating}</span>
        </div>
      </div>
      <div className="rounded-[4px] border border-[#EDEBE9] p-3">
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Overall Score</div>
        <div className="mt-1 flex items-end gap-2">
          <span className="text-3xl font-bold" style={{ color: overall >= 85 ? OFFICE.success : overall >= 70 ? OFFICE.warning : OFFICE.danger }}>{overall}</span>
          <span className="text-xs text-muted-foreground">/ 100</span>
        </div>
      </div>
      <div className="space-y-2">
        <PerfBar label="On-Time Delivery" value={vendor.onTimeRate} />
        <PerfBar label="Quality Score" value={vendor.qualityScore} />
        <PerfBar label="Compliance Score" value={vendor.complianceScore} />
      </div>
      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contact</div>
        <div className="rounded-[4px] border border-[#EDEBE9] p-3 space-y-1.5 text-sm">
          <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-[#0078D4]" /><a href={`mailto:${vendor.email}`} className="text-[#0078D4] hover:underline">{vendor.email}</a></div>
          <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-[#107C10]" />{vendor.phone}</div>
          {vendor.website ? <div className="flex items-center gap-2"><Globe className="h-3.5 w-3.5 text-[#5C2D91]" /><a href={vendor.website} target="_blank" rel="noopener noreferrer" className="text-[#0078D4] hover:underline">{vendor.website}</a></div> : null}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs text-muted-foreground">Total Spend</div>
          <div className="text-lg font-bold" style={{ color: OFFICE.success }}>${vendor.totalSpend.toLocaleString()}</div>
        </div>
        <div className="rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs text-muted-foreground">Open POs</div>
          <div className="text-lg font-bold" style={{ color: OFFICE.primary }}>{vendor.openPOs}</div>
        </div>
      </div>
      {contracts.length > 0 ? (
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contracts ({contracts.length})</div>
          <div className="space-y-1.5">
            {contracts.map((c) => (
              <div key={c.id} className="rounded-[4px] border border-[#EDEBE9] p-2">
                <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{c.title}</div>
                <div className="text-xs text-muted-foreground">${c.value.toLocaleString()} • ends {new Date(c.endDate).toLocaleDateString()}</div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {vendor.notes ? (
        <div className="rounded-[4px] border border-[#EDEBE9] p-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notes</div>
          <p className="mt-1 text-sm" style={{ color: OFFICE.text }}>{vendor.notes}</p>
        </div>
      ) : null}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Vendor dialog
// ────────────────────────────────────────────────────────────────────────────
function VendorDialog({ open, onOpenChange, editing, onSave }: any) {
  const [form, setForm] = useState<Partial<Vendor>>({});
  useEffect(() => {
    if (open) {
      setForm(
        editing || {
          name: "",
          category: VENDOR_CATEGORIES[0],
          contactName: "",
          email: "",
          phone: "",
          rating: 3,
          status: "active",
          totalSpend: 0,
          openPOs: 0,
          onTimeRate: 90,
          qualityScore: 85,
          complianceScore: 90,
          notes: "",
          logoColor: VENDOR_COLORS[Math.floor(Math.random() * VENDOR_COLORS.length)],
        }
      );
    }
  }, [open, editing]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[4px] sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Vendor" : "Add Vendor"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label className="text-xs">Vendor Name *</Label>
            <Input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Category</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {VENDOR_CATEGORIES.map((c) => (<SelectItem key={c} value={c}>{c}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v: any) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_META).map(([k, v]) => (<SelectItem key={k} value={k}>{v.label}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Contact Name</Label>
            <Input value={form.contactName || ""} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Phone</Label>
            <Input value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-[4px]" />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Email</Label>
            <Input type="email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-[4px]" />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Website</Label>
            <Input value={form.website || ""} onChange={(e) => setForm({ ...form, website: e.target.value })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Rating (0-5)</Label>
            <Input type="number" step="0.1" min="0" max="5" value={form.rating || 0} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Total Spend ($)</Label>
            <Input type="number" value={form.totalSpend || 0} onChange={(e) => setForm({ ...form, totalSpend: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">On-Time Rate (%)</Label>
            <Input type="number" min="0" max="100" value={form.onTimeRate || 0} onChange={(e) => setForm({ ...form, onTimeRate: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Quality Score (%)</Label>
            <Input type="number" min="0" max="100" value={form.qualityScore || 0} onChange={(e) => setForm({ ...form, qualityScore: Number(e.target.value) })} className="rounded-[4px]" />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="rounded-[4px]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-[4px]">Cancel</Button>
          <Button
            onClick={() => {
              if (!form.name?.trim()) { toast.error("Vendor name is required"); return; }
              onSave({ ...form, id: editing?.id || "" });
            }}
            className="rounded-[4px] bg-[#D83B01] hover:bg-[#A83200]"
          >
            {editing ? "Save Changes" : "Add Vendor"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
