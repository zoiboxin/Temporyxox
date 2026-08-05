"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { useState, useEffect, useCallback, Fragment } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2, Search, Plus, Users, CheckCircle2,
  Clock, AlertCircle, Eye, Trash2, Pencil, Ban,
  Check, X, ChevronLeft, ChevronRight, MapPin, Calendar,
  DollarSign, Hash, Crown,
} from "lucide-react";
import { toast } from "sonner";

const STATUS_COLORS: Record<string, string> = {
  active: "#107C10",
  trial: "#0078D4",
  suspended: "#A4262C",
  pending: "#FFB900",
};
const PLAN_COLORS: Record<string, string> = {
  starter: "#605E5C",
  growth: "#0078D4",
  enterprise: "#5C2D91",
  trial: "#D83B01",
};

interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  industry: string | null;
  country: string | null;
  seats: number;
  timezone: string;
  userCount: number;
  employeeCount: number;
  customerCount: number;
  customDomain: string | null;
  domainStatus: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Stats {
  total: number;
  active: number;
  trial: number;
  suspended: number;
  revenue: number;
}
interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const limit = 10;

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editTenant, setEditTenant] = useState<Tenant | null>(null);
  const [deleteTenant, setDeleteTenant] = useState<Tenant | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search) params.set("search", search);
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await fetch(`/api/cpanel/tenants?${params}`);
      const json = await res.json();
      if (json.success) {
        setTenants(json.data.tenants);
        setStats(json.data.stats);
        setPagination(json.data.pagination);
      } else {
        toast.error("Failed to load tenants");
      }
    } catch {
      toast.error("Network error loading tenants");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(fetchData, 250);
    return () => clearTimeout(t);
  }, [fetchData]);

  const handleStatusToggle = async (t: Tenant) => {
    setActing(t.id);
    const next = t.status === "active" ? "suspended" : "active";
    try {
      const res = await fetch(`/api/cpanel/tenants?id=${t.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(`${t.name} ${next === "active" ? "activated" : "suspended"}`);
        fetchData();
      } else {
        toast.error(json.error || "Update failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setActing(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTenant) return;
    setActing(deleteTenant.id);
    try {
      const res = await fetch(`/api/cpanel/tenants?id=${deleteTenant.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        toast.success(`${deleteTenant.name} deleted`);
        setDeleteTenant(null);
        fetchData();
      } else {
        toast.error(json.error || "Delete failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setActing(null);
    }
  };

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", {
      month: "short", day: "numeric", year: "numeric",
    });
  const fmtMoney = (n: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency", currency: "USD", maximumFractionDigits: 0,
    }).format(n);

  const statsCards = [
    { label: "Total Tenants", value: stats?.total ?? "—", icon: Building2, color: "bg-[#0078D4]/10 text-[#0078D4]" },
    { label: "Active", value: stats?.active ?? "—", icon: CheckCircle2, color: "bg-[#107C10]/10 text-[#107C10]" },
    { label: "Trial / Pending", value: stats?.trial ?? "—", icon: Clock, color: "bg-[#FFB900]/10 text-[#926800]" },
    { label: "Suspended", value: stats?.suspended ?? "—", icon: AlertCircle, color: "bg-[#A4262C]/10 text-[#A4262C]" },
    { label: "Monthly Revenue", value: stats ? fmtMoney(stats.revenue) : "—", icon: DollarSign, color: "bg-[#5C2D91]/10 text-[#5C2D91]" },
  ];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        {/* Header */}
        <div className="mb-8 flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Tenants</h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
              <Building2 size={14} className="text-[#0078D4]" />
              <span className="uppercase tracking-[0.1em] text-[11px] font-bold">Manage all platform tenants</span>
            </p>
          </div>
          <button
            onClick={() => setShowAddDialog(true)}
            className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Tenant
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          {statsCards.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"
            >
              <div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}>
                <s.icon className="w-5 h-5" />
              </div>
              <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p>
              <p className="text-[24px] font-bold text-[#323130] dark:text-white">{loading ? "—" : s.value}</p>
            </motion.div>
          ))}
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name, slug, industry, country..."
              className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {["all", "active", "trial", "suspended"].map((f) => (
              <button
                key={f}
                onClick={() => { setStatusFilter(f); setPage(1); }}
                className={`px-3 py-2 rounded-[4px] text-xs font-medium capitalize transition-colors ${
                  statusFilter === f
                    ? "bg-[#0078D4] text-white"
                    : "bg-white dark:bg-[#252423] text-[#605E5C] dark:text-white/60 border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1] dark:hover:bg-white/5"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                  <th className="px-4 py-3 font-bold">Tenant</th>
                  <th className="px-4 py-3 font-bold">Plan</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold hidden md:table-cell">Seats</th>
                  <th className="px-4 py-3 font-bold hidden md:table-cell">Users</th>
                  <th className="px-4 py-3 font-bold hidden lg:table-cell">Industry</th>
                  <th className="px-4 py-3 font-bold hidden lg:table-cell">Created</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1, 2, 3, 4, 5].map((i) => (
                    <tr key={i} className="border-b border-[#EDEBE9]/50 dark:border-white/5">
                      <td colSpan={8} className="px-4 py-4">
                        <div className="h-5 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : tenants.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-16 text-center">
                      <Building2 className="w-10 h-10 text-[#EDEBE9] dark:text-white/10 mx-auto mb-3" />
                      <p className="text-[#605E5C] dark:text-white/60 text-sm font-medium">No tenants found</p>
                      <p className="text-[#605E5C] dark:text-white/40 text-xs mt-1">Try adjusting your search or filters</p>
                    </td>
                  </tr>
                ) : (
                  tenants.map((t) => (
                    <Fragment key={t.id}>
                      <tr
                        className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => setExpandedId(expandedId === t.id ? null : t.id)}
                              className="w-9 h-9 rounded-[4px] bg-[#0078D4]/10 flex items-center justify-center shrink-0 hover:bg-[#0078D4]/20 transition-colors"
                            >
                              <Building2 className="w-4 h-4 text-[#0078D4]" />
                            </button>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#323130] dark:text-white truncate">{t.name}</p>
                              <p className="text-[11px] text-[#605E5C] dark:text-white/60 font-mono">/{t.slug}</p>
                              {t.customDomain && (
                                <p className="text-[10px] text-[#0078D4] mt-0.5 font-mono truncate">{t.customDomain}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="px-2 py-1 rounded-[4px] text-[10px] font-bold capitalize inline-flex items-center gap-1"
                            style={{
                              backgroundColor: `${PLAN_COLORS[t.plan] || "#605E5C"}15`,
                              color: PLAN_COLORS[t.plan] || "#605E5C",
                            }}
                          >
                            {t.plan === "enterprise" && <Crown className="w-3 h-3" />}
                            {t.plan}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-1.5 text-xs">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: STATUS_COLORS[t.status] || "#605E5C" }}
                            />
                            <span className="capitalize text-[#323130] dark:text-white/80">{t.status}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <span className="text-[#605E5C] dark:text-white/60 flex items-center gap-1 text-xs">
                            <Hash className="w-3 h-3" />{t.seats}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <span className="text-[#605E5C] dark:text-white/60 flex items-center gap-1 text-xs">
                            <Users className="w-3 h-3" />{t.userCount}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-xs">{t.industry || "—"}</td>
                        <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-xs">{fmtDate(t.createdAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => setExpandedId(expandedId === t.id ? null : t.id)}
                              className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#0078D4]"
                              title="View details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setEditTenant(t)}
                              className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C] dark:text-white/60"
                              title="Edit"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleStatusToggle(t)}
                              disabled={acting === t.id}
                              className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 disabled:opacity-50"
                              title={t.status === "active" ? "Suspend" : "Activate"}
                              style={{ color: t.status === "active" ? "#A4262C" : "#107C10" }}
                            >
                              {t.status === "active" ? <Ban className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={() => setDeleteTenant(t)}
                              className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#A4262C]"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      <AnimatePresence>
                        {expandedId === t.id && (
                          <tr>
                            <td colSpan={8} className="px-4 py-0">
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 border-t border-[#EDEBE9]/50 dark:border-white/5">
                                  <DetailItem icon={MapPin} label="Country" value={t.country || "—"} />
                                  <DetailItem icon={Hash} label="Employees" value={String(t.employeeCount)} />
                                  <DetailItem icon={Users} label="Customers" value={String(t.customerCount)} />
                                  <DetailItem icon={Calendar} label="Timezone" value={t.timezone} />
                                  <DetailItem icon={Calendar} label="Created" value={fmtDate(t.createdAt)} />
                                  <DetailItem icon={Calendar} label="Updated" value={fmtDate(t.updatedAt)} />
                                  <DetailItem icon={Building2} label="Custom Domain" value={t.customDomain || "None"} />
                                  <DetailItem
                                    icon={Hash}
                                    label="Domain Status"
                                    value={t.domainStatus ? t.domainStatus : "—"}
                                  />
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-[#EDEBE9] dark:border-white/10 flex items-center justify-between flex-wrap gap-2">
              <p className="text-xs text-[#605E5C] dark:text-white/60">
                Showing {(pagination.page - 1) * pagination.limit + 1}–
                {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage(Math.max(1, pagination.page - 1))}
                  disabled={!pagination.hasPrev}
                  className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C] dark:text-white/60 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                  .filter((p) => Math.abs(p - pagination.page) <= 2 || p === 1 || p === pagination.totalPages)
                  .map((p, idx, arr) => (
                    <span key={p} className="flex items-center">
                      {idx > 0 && arr[idx - 1] !== p - 1 && (
                        <span className="px-1 text-[#605E5C] dark:text-white/40 text-xs">…</span>
                      )}
                      <button
                        onClick={() => setPage(p)}
                        className={`min-w-[32px] h-8 px-2 rounded-[4px] text-xs font-semibold transition-colors ${
                          pagination.page === p
                            ? "bg-[#0078D4] text-white"
                            : "text-[#605E5C] dark:text-white/60 hover:bg-[#F3F2F1] dark:hover:bg-white/10"
                        }`}
                      >
                        {p}
                      </button>
                    </span>
                  ))}
                <button
                  onClick={() => setPage(Math.min(pagination.totalPages, pagination.page + 1))}
                  disabled={!pagination.hasNext}
                  className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C] dark:text-white/60 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Add Tenant Dialog */}
      <AnimatePresence>
        {showAddDialog && (
          <AddTenantDialog
            onClose={() => setShowAddDialog(false)}
            onCreated={() => {
              setShowAddDialog(false);
              fetchData();
            }}
          />
        )}
      </AnimatePresence>

      {/* Edit Tenant Dialog */}
      <AnimatePresence>
        {editTenant && (
          <EditTenantDialog
            tenant={editTenant}
            onClose={() => setEditTenant(null)}
            onSaved={() => {
              setEditTenant(null);
              fetchData();
            }}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {deleteTenant && (
          <ConfirmDialog
            title="Delete Tenant"
            message={`Are you sure you want to delete "${deleteTenant.name}"? This action permanently removes the tenant and all related data.`
              .split("\n")[0]}
            confirmLabel="Delete"
            danger
            loading={acting === deleteTenant.id}
            onConfirm={handleDelete}
            onCancel={() => setDeleteTenant(null)}
          />
        )}
      </AnimatePresence>
    </AdminLayout>
  );
}

/* ── Sub-components ──────────────────────────────────────── */
function DetailItem({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="w-3.5 h-3.5 text-[#605E5C] dark:text-white/40 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider font-bold text-[#605E5C] dark:text-white/40 mb-0.5">{label}</p>
        <p className="text-xs text-[#323130] dark:text-white/80 truncate">{value}</p>
      </div>
    </div>
  );
}

function ModalShell({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white dark:bg-[#252423] rounded-[4px] shadow-xl border border-[#EDEBE9] dark:border-white/10 w-full max-w-md max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#EDEBE9] dark:border-white/10 flex items-center justify-between">
          <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C] dark:text-white/60">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </motion.div>
    </motion.div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5">{children}</label>;
}

const inputCls =
  "w-full h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]";

function AddTenantDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    name: "", slug: "", plan: "starter", seats: "10", industry: "", country: "",
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/cpanel/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          slug: form.slug || undefined,
          plan: form.plan,
          seats: parseInt(form.seats, 10) || 10,
          industry: form.industry || undefined,
          country: form.country || undefined,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("Tenant created");
        onCreated();
      } else {
        toast.error(json.error || "Create failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="Add New Tenant" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <FieldLabel>Name *</FieldLabel>
          <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Acme Corp" />
        </div>
        <div>
          <FieldLabel>Slug (optional)</FieldLabel>
          <input className={inputCls} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="acme-corp" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Plan</FieldLabel>
            <select className={inputCls} value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })}>
              <option value="starter">Starter</option>
              <option value="growth">Growth</option>
              <option value="enterprise">Enterprise</option>
              <option value="trial">Trial</option>
            </select>
          </div>
          <div>
            <FieldLabel>Seats</FieldLabel>
            <input type="number" min="1" className={inputCls} value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Industry</FieldLabel>
            <input className={inputCls} value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="Technology" />
          </div>
          <div>
            <FieldLabel>Country</FieldLabel>
            <input className={inputCls} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="United States" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-[4px] text-sm font-semibold text-[#605E5C] dark:text-white/60 hover:bg-[#F3F2F1] dark:hover:bg-white/10">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={saving}
            className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2 rounded-[4px] text-sm font-semibold disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create Tenant"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function EditTenantDialog({ tenant, onClose, onSaved }: { tenant: Tenant; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    plan: tenant.plan,
    seats: String(tenant.seats),
    industry: tenant.industry || "",
    country: tenant.country || "",
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/cpanel/tenants?id=${tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: form.plan,
          seats: parseInt(form.seats, 10),
          industry: form.industry,
          country: form.country,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("Tenant updated");
        onSaved();
      } else {
        toast.error(json.error || "Update failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title={`Edit ${tenant.name}`} onClose={onClose}>
      <div className="space-y-4">
        <div>
          <FieldLabel>Plan</FieldLabel>
          <select className={inputCls} value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })}>
            <option value="starter">Starter</option>
            <option value="growth">Growth</option>
            <option value="enterprise">Enterprise</option>
            <option value="trial">Trial</option>
          </select>
        </div>
        <div>
          <FieldLabel>Seats</FieldLabel>
          <input type="number" min="1" className={inputCls} value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} />
        </div>
        <div>
          <FieldLabel>Industry</FieldLabel>
          <input className={inputCls} value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
        </div>
        <div>
          <FieldLabel>Country</FieldLabel>
          <input className={inputCls} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-[4px] text-sm font-semibold text-[#605E5C] dark:text-white/60 hover:bg-[#F3F2F1] dark:hover:bg-white/10">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={saving}
            className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2 rounded-[4px] text-sm font-semibold disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function ConfirmDialog({
  title, message, confirmLabel, danger, loading, onConfirm, onCancel,
}: {
  title: string; message: string; confirmLabel: string; danger?: boolean;
  loading?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <ModalShell title={title} onClose={onCancel}>
      <div className="space-y-4">
        <p className="text-sm text-[#323130] dark:text-white/80">{message}</p>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 rounded-[4px] text-sm font-semibold text-[#605E5C] dark:text-white/60 hover:bg-[#F3F2F1] dark:hover:bg-white/10">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 rounded-[4px] text-sm font-semibold text-white disabled:opacity-50 ${
              danger ? "bg-[#A4262C] hover:bg-[#8E2025]" : "bg-[#0078D4] hover:bg-[#005A9E]"
            }`}
          >
            {loading ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
