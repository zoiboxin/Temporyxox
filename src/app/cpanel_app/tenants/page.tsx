"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Building2, Search, MoreVertical, Globe, Users, Calendar, TrendingUp, CheckCircle2, Clock, AlertCircle, Eye } from "lucide-react";
import Link from "next/link";

const STATUS_COLORS: Record<string, string> = {
  active: "#107C10", trial: "#0078D4", suspended: "#A4262C", pending: "#FFB900",
};
const PLAN_COLORS: Record<string, string> = {
  starter: "#605E5C", growth: "#0078D4", enterprise: "#5C2D91", trial: "#D83B01",
};

export default function TenantsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch("/api/cpanel/tenants").then(r => r.json()).then(d => setData(d)).finally(() => setLoading(false));
  }, []);

  const items = (data?.items || []).filter((t: any) => {
    const matchesSearch = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.slug.includes(search.toLowerCase());
    const matchesFilter = filter === "all" || t.status === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Tenants</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
            <Building2 size={14} className="text-[#0078D4]" />
            <span className="uppercase tracking-[0.1em] text-[11px] font-bold">Manage all platform tenants</span>
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Total Tenants", value: data?.stats?.total ?? "—", icon: Building2, color: "bg-blue-500/10 text-blue-500" },
            { label: "Active", value: data?.stats?.active ?? "—", icon: CheckCircle2, color: "bg-emerald-500/10 text-emerald-500" },
            { label: "Trial", value: data?.stats?.trial ?? "—", icon: Clock, color: "bg-amber-500/10 text-amber-500" },
            { label: "Suspended", value: data?.stats?.suspended ?? "—", icon: AlertCircle, color: "bg-red-500/10 text-red-500" },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm">
              <div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div>
              <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p>
              <p className="text-[24px] font-bold text-[#323130] dark:text-white">{loading ? "—" : s.value}</p>
            </motion.div>
          ))}
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tenants..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" />
          </div>
          <div className="flex gap-1.5">
            {["all", "active", "trial", "suspended"].map(f => (
              <button key={f} onClick={() => setFilter(f)} className={`px-3 py-2 rounded-[4px] text-xs font-medium capitalize transition-colors ${filter === f ? "bg-[#0078D4] text-white" : "bg-white dark:bg-[#252423] text-[#605E5C] dark:text-white/60 border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1]"}`}>{f}</button>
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
                  <th className="px-4 py-3 font-bold hidden md:table-cell">Users</th>
                  <th className="px-4 py-3 font-bold hidden lg:table-cell">Industry</th>
                  <th className="px-4 py-3 font-bold hidden lg:table-cell">Created</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1,2,3,4,5].map(i => <tr key={i} className="border-b border-[#EDEBE9]/50 dark:border-white/5"><td colSpan={7} className="px-4 py-4"><div className="h-5 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" /></td></tr>)
                ) : items.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-[#605E5C]">No tenants found</td></tr>
                ) : items.map((t: any) => (
                  <tr key={t.id} className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-[4px] bg-[#0078D4]/10 flex items-center justify-center shrink-0"><Building2 className="w-4 h-4 text-[#0078D4]" /></div>
                        <div><p className="font-semibold text-[#323130] dark:text-white">{t.name}</p><p className="text-[11px] text-[#605E5C]">{t.slug}</p></div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold capitalize" style={{ backgroundColor: `${PLAN_COLORS[t.plan] || "#605E5C"}15`, color: PLAN_COLORS[t.plan] || "#605E5C" }}>{t.plan}</span></td>
                    <td className="px-4 py-3"><span className="flex items-center gap-1.5 text-xs"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[t.status] || "#605E5C" }} /><span className="capitalize">{t.status}</span></span></td>
                    <td className="px-4 py-3 hidden md:table-cell"><span className="text-[#605E5C] dark:text-white/60 flex items-center gap-1"><Users className="w-3 h-3" />{t.userCount}</span></td>
                    <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60">{t.industry || "—"}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-xs">{new Date(t.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                    <td className="px-4 py-3 text-right"><button className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C] opacity-0 group-hover:opacity-100 transition-opacity"><MoreVertical className="w-4 h-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
