"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Globe, Search, Plus, Check, Clock, X, ExternalLink, Mail } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Domain {
  id: string;
  domain: string;
  tenantName: string;
  status: "verified" | "pending" | "failed";
  ssl: "active" | "pending" | "none";
  createdAt: string;
}

const mockDomains: Domain[] = [
  { id: "1", domain: "app.oryxos.com", tenantName: "Oryx Demo Corp", status: "verified", ssl: "active", createdAt: "2025-01-15" },
  { id: "2", domain: "portal.horizon-ent.com", tenantName: "Horizon Enterprises", status: "verified", ssl: "active", createdAt: "2025-01-20" },
  { id: "3", domain: "crm.apex-industries.com", tenantName: "Apex Industries", status: "pending", ssl: "pending", createdAt: "2025-02-01" },
  { id: "4", domain: "erp.vertex-partners.com", tenantName: "Vertex Partners", status: "failed", ssl: "none", createdAt: "2025-02-05" },
  { id: "5", domain: "workspace.brightwave.io", tenantName: "BrightWave Inc", status: "verified", ssl: "active", createdAt: "2025-02-10" },
];

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: any; label: string }> = {
  verified: { color: "#107C10", bg: "#107C1015", icon: Check, label: "Verified" },
  pending: { color: "#FFB900", bg: "#FFB90015", icon: Clock, label: "Pending" },
  failed: { color: "#A4262C", bg: "#A4262C15", icon: X, label: "Failed" },
};

const SSL_CONFIG: Record<string, { color: string; label: string }> = {
  active: { color: "#107C10", label: "SSL Active" },
  pending: { color: "#FFB900", label: "SSL Pending" },
  none: { color: "#A4262C", label: "No SSL" },
};

export default function DomainsPage() {
  const [domains] = useState<Domain[]>(mockDomains);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const filtered = domains.filter(d => {
    const matchesSearch = !search || d.domain.toLowerCase().includes(search.toLowerCase()) || d.tenantName.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "all" || d.status === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Domain Management</h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Globe size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{domains.length} domains · {domains.filter(d => d.status === "verified").length} verified</span></p>
          </div>
          <button onClick={() => toast.info("Add domain dialog coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2"><Plus className="w-4 h-4" /> Add Domain</button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[{ label: "Verified", value: domains.filter(d => d.status === "verified").length, color: "bg-[#107C10]/10 text-[#107C10]" }, { label: "Pending", value: domains.filter(d => d.status === "pending").length, color: "bg-[#FFB900]/10 text-[#926800]" }, { label: "Failed", value: domains.filter(d => d.status === "failed").length, color: "bg-[#A4262C]/10 text-[#A4262C]" }].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm">
              <div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}><Globe className="w-5 h-5" /></div>
              <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p>
              <p className="text-[24px] font-bold text-[#323130] dark:text-white">{s.value}</p>
            </motion.div>
          ))}
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search domains..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
          <div className="flex gap-1.5">{["all", "verified", "pending", "failed"].map(f => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-2 rounded-[4px] text-xs font-medium capitalize transition-colors ${filter === f ? "bg-[#0078D4] text-white" : "bg-white dark:bg-[#252423] text-[#605E5C] dark:text-white/60 border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1]"}`}>{f}</button>)}</div>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                <th className="px-4 py-3 font-bold">Domain</th><th className="px-4 py-3 font-bold">Tenant</th><th className="px-4 py-3 font-bold">Status</th><th className="px-4 py-3 font-bold hidden md:table-cell">SSL</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Created</th><th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr></thead>
              <tbody>
                {filtered.map(d => {
                  const sc = STATUS_CONFIG[d.status];
                  const ssl = SSL_CONFIG[d.ssl];
                  return (
                    <tr key={d.id} className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group">
                      <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-[4px] bg-[#0078D4]/10 flex items-center justify-center shrink-0"><Globe className="w-4 h-4 text-[#0078D4]" /></div><div><p className="font-semibold text-[#323130] dark:text-white font-mono text-[13px]">{d.domain}</p></div></div></td>
                      <td className="px-4 py-3 text-[#605E5C] dark:text-white/60">{d.tenantName}</td>
                      <td className="px-4 py-3"><span className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] text-[10px] font-bold" style={{ backgroundColor: sc.bg, color: sc.color }}><sc.icon className="w-3 h-3" />{sc.label}</span></td>
                      <td className="px-4 py-3 hidden md:table-cell"><span className="text-[11px] font-bold" style={{ color: ssl.color }}>{ssl.label}</span></td>
                      <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-xs">{new Date(d.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                      <td className="px-4 py-3 text-right"><div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => toast.info(`Verifying ${d.domain}...`)} className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#0078D4]" title="Verify"><Check className="w-4 h-4" /></button><button onClick={() => window.open(`https://${d.domain}`, "_blank")} className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C]" title="Visit"><ExternalLink className="w-4 h-4" /></button></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
