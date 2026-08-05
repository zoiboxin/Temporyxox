"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Globe, Search, Check, Clock, X, ExternalLink, CheckCircle2,
  AlertCircle, Building2, DollarSign, Calendar, Hash,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: any; label: string }> = {
  approved: { color: "#107C10", bg: "#107C1015", icon: Check, label: "Approved" },
  pending: { color: "#FFB900", bg: "#FFB90015", icon: Clock, label: "Pending" },
  rejected: { color: "#A4262C", bg: "#A4262C15", icon: X, label: "Rejected" },
  none: { color: "#605E5C", bg: "#605E5C15", icon: AlertCircle, label: "None" },
};

interface DomainRow {
  tenantId: string;
  tenantName: string;
  slug: string;
  plan: string;
  tenantStatus: string;
  domain: string;
  status: string;
  requestedAt: string | null;
  approvedAt: string | null;
  fee: number | null;
}

interface Stats {
  totalReserved: number;
  totalBlocked: number;
  totalRegistered: number;
  approved: number;
  pending: number;
  rejected: number;
}

export default function DomainsPage() {
  const [domains, setDomains] = useState<DomainRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cpanel/domain-rules");
      const json = await res.json();
      if (json.success) {
        setDomains(json.data.registeredDomains);
        setStats(json.data.stats);
      } else {
        toast.error("Failed to load domains");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = domains.filter((d) => {
    const matchesSearch =
      !search ||
      d.domain.toLowerCase().includes(search.toLowerCase()) ||
      d.tenantName.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "all" || d.status === filter;
    return matchesSearch && matchesFilter;
  });

  const updateDomainStatus = async (row: DomainRow, newStatus: "approved" | "rejected") => {
    setActing(row.tenantId);
    try {
      const res = await fetch(`/api/cpanel/tenants?id=${row.tenantId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domainStatus: newStatus }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(`${row.domain} ${newStatus}`);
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

  const fmtDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
  const fmtMoney = (n: number | null) =>
    n === null || n === undefined
      ? "—"
      : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  const statsCards = [
    { label: "Total Domains", value: stats?.totalRegistered ?? "—", icon: Globe, color: "bg-[#0078D4]/10 text-[#0078D4]" },
    { label: "Approved", value: stats?.approved ?? "—", icon: CheckCircle2, color: "bg-[#107C10]/10 text-[#107C10]" },
    { label: "Pending", value: stats?.pending ?? "—", icon: Clock, color: "bg-[#FFB900]/10 text-[#926800]" },
    { label: "Rejected", value: stats?.rejected ?? "—", icon: AlertCircle, color: "bg-[#A4262C]/10 text-[#A4262C]" },
  ];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Domain Management</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
            <Globe size={14} className="text-[#0078D4]" />
            <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
              {stats ? `${stats.totalRegistered} domains · ${stats.approved} approved · ${stats.pending} pending` : "Loading..."}
            </span>
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {statsCards.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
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
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by domain or tenant..."
              className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {["all", "approved", "pending", "rejected"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-2 rounded-[4px] text-xs font-medium capitalize transition-colors ${
                  filter === f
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
                  <th className="px-4 py-3 font-bold">Domain</th>
                  <th className="px-4 py-3 font-bold">Tenant</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold hidden md:table-cell">Requested</th>
                  <th className="px-4 py-3 font-bold hidden lg:table-cell">Approved</th>
                  <th className="px-4 py-3 font-bold hidden md:table-cell">Fee</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1, 2, 3, 4, 5].map((i) => (
                    <tr key={i} className="border-b border-[#EDEBE9]/50 dark:border-white/5">
                      <td colSpan={7} className="px-4 py-4">
                        <div className="h-5 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-16 text-center">
                      <Globe className="w-10 h-10 text-[#EDEBE9] dark:text-white/10 mx-auto mb-3" />
                      <p className="text-[#605E5C] dark:text-white/60 text-sm font-medium">No domains found</p>
                      <p className="text-[#605E5C] dark:text-white/40 text-xs mt-1">
                        Domains appear here when tenants configure a custom domain
                      </p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((d) => {
                    const sc = STATUS_CONFIG[d.status] || STATUS_CONFIG.none;
                    return (
                      <tr
                        key={d.tenantId}
                        className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-[4px] bg-[#0078D4]/10 flex items-center justify-center shrink-0">
                              <Globe className="w-4 h-4 text-[#0078D4]" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#323130] dark:text-white font-mono text-[13px] truncate">{d.domain}</p>
                              <p className="text-[10px] text-[#605E5C] dark:text-white/40 uppercase tracking-wider">/{d.slug}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-3.5 h-3.5 text-[#605E5C] dark:text-white/40 shrink-0" />
                            <div>
                              <p className="text-[#323130] dark:text-white/80 text-xs font-medium">{d.tenantName}</p>
                              <p className="text-[10px] text-[#605E5C] dark:text-white/40 capitalize">{d.plan} plan</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[4px] text-[10px] font-bold"
                            style={{ backgroundColor: sc.bg, color: sc.color }}
                          >
                            <sc.icon className="w-3 h-3" />
                            {sc.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <span className="text-[#605E5C] dark:text-white/60 flex items-center gap-1 text-xs">
                            <Calendar className="w-3 h-3" />
                            {fmtDate(d.requestedAt)}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <span className="text-[#605E5C] dark:text-white/60 flex items-center gap-1 text-xs">
                            <Calendar className="w-3 h-3" />
                            {fmtDate(d.approvedAt)}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <span className="text-[#323130] dark:text-white/80 flex items-center gap-1 text-xs font-semibold">
                            <DollarSign className="w-3 h-3" />
                            {fmtMoney(d.fee)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                            {d.status !== "approved" && (
                              <button
                                onClick={() => updateDomainStatus(d, "approved")}
                                disabled={acting === d.tenantId}
                                className="p-1.5 rounded-[4px] hover:bg-[#107C10]/10 text-[#107C10] disabled:opacity-50"
                                title="Approve"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            )}
                            {d.status !== "rejected" && (
                              <button
                                onClick={() => updateDomainStatus(d, "rejected")}
                                disabled={acting === d.tenantId}
                                className="p-1.5 rounded-[4px] hover:bg-[#A4262C]/10 text-[#A4262C] disabled:opacity-50"
                                title="Reject"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                            <Link
                              href="/cpanel_app/tenants"
                              className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C] dark:text-white/60"
                              title="View tenant"
                            >
                              <Building2 className="w-4 h-4" />
                            </Link>
                            <button
                              onClick={() => window.open(`https://${d.domain}`, "_blank")}
                              className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#0078D4]"
                              title="Visit domain"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {!loading && filtered.length > 0 && (
            <div className="px-4 py-3 border-t border-[#EDEBE9] dark:border-white/10">
              <p className="text-xs text-[#605E5C] dark:text-white/60 flex items-center gap-2">
                <Hash className="w-3 h-3" />
                Showing {filtered.length} of {domains.length} domains
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
