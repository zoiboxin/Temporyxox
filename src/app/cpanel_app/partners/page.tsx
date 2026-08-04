"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Handshake, Plus, Search, Mail, Phone, Globe, Star, TrendingUp, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Partner { id: string; name: string; company: string; email: string; phone: string; website: string; type: string; status: "active" | "pending" | "suspended"; commission: number; deals: number; joinedAt: string; }

const mockPartners: Partner[] = [
  { id: "1", name: "TechFlow Solutions", company: "TechFlow Inc.", email: "partners@techflow.com", phone: "+1-555-0200", website: "techflow.com", type: "Reseller", status: "active", commission: 30, deals: 12, joinedAt: "2024-06-15" },
  { id: "2", name: "CloudPeak Consulting", company: "CloudPeak", email: "hello@cloudpeak.com", phone: "+1-555-0201", website: "cloudpeak.io", type: "Implementation", status: "active", commission: 25, deals: 8, joinedAt: "2024-08-01" },
  { id: "3", name: "NexaCore Partners", company: "NexaCore", email: "partners@nexacore.com", phone: "+1-555-0202", website: "nexacore.com", type: "Technology", status: "pending", commission: 20, deals: 0, joinedAt: "2025-01-20" },
  { id: "4", name: "Apex Integration", company: "Apex Int.", email: "contact@apexint.com", phone: "+1-555-0203", website: "apexint.com", type: "Reseller", status: "active", commission: 28, deals: 15, joinedAt: "2024-03-10" },
  { id: "5", name: "Horizon Tech", company: "Horizon", email: "partners@horizon.com", phone: "+1-555-0204", website: "horizon.com", type: "Implementation", status: "suspended", commission: 22, deals: 5, joinedAt: "2024-09-05" },
];

const STATUS_CONFIG: Record<string, { color: string; bg: string }> = { active: { color: "#107C10", bg: "#107C1015" }, pending: { color: "#FFB900", bg: "#FFB90015" }, suspended: { color: "#A4262C", bg: "#A4262C15" } };

export default function PartnersPage() {
  const [partners] = useState<Partner[]>(mockPartners);
  const [search, setSearch] = useState("");

  const filtered = partners.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.company.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Partners</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Handshake size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{partners.filter(p => p.status === "active").length} active · {partners.length} total</span></p></div>
          <button onClick={() => toast.info("Partner application form coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold flex items-center gap-2"><Plus className="w-4 h-4" /> Add Partner</button>
        </div>
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[{ label: "Total Partners", value: partners.length, icon: Handshake, color: "bg-[#0078D4]/10 text-[#0078D4]" }, { label: "Active", value: partners.filter(p => p.status === "active").length, icon: Users, color: "bg-[#107C10]/10 text-[#107C10]" }, { label: "Total Deals", value: partners.reduce((s, p) => s + p.deals, 0), icon: TrendingUp, color: "bg-[#5C2D91]/10 text-[#5C2D91]" }, { label: "Avg Commission", value: `${(partners.reduce((s, p) => s + p.commission, 0) / partners.length).toFixed(0)}%`, icon: Star, color: "bg-[#FFB900]/10 text-[#926800]" }].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"><div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div><p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p><p className="text-[24px] font-bold text-[#323130] dark:text-white">{s.value}</p></motion.div>
          ))}
        </div>
        <div className="relative mb-6"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search partners..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider"><th className="px-4 py-3 font-bold">Partner</th><th className="px-4 py-3 font-bold hidden md:table-cell">Type</th><th className="px-4 py-3 font-bold">Status</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Commission</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Deals</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Joined</th></tr></thead>
            <tbody>{filtered.map(p => { const sc = STATUS_CONFIG[p.status]; return (
              <tr key={p.id} className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors">
                <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-[4px] bg-[#0078D4]/10 flex items-center justify-center shrink-0"><Handshake className="w-4 h-4 text-[#0078D4]" /></div><div><p className="font-semibold text-[#323130] dark:text-white">{p.name}</p><div className="flex items-center gap-2 text-[10px] text-[#605E5C]"><Mail className="w-2.5 h-2.5" />{p.email}</div></div></div></td>
                <td className="px-4 py-3 hidden md:table-cell"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#F3F2F1] dark:bg-white/5 text-[#605E5C] dark:text-white/60">{p.type}</span></td>
                <td className="px-4 py-3"><span className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] text-[10px] font-bold" style={{ backgroundColor: sc.bg, color: sc.color }}><span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: sc.color }} />{p.status}</span></td>
                <td className="px-4 py-3 hidden lg:table-cell font-bold text-[#323130] dark:text-white">{p.commission}%</td>
                <td className="px-4 py-3 hidden lg:table-cell text-[#323130] dark:text-white font-bold">{p.deals}</td>
                <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-xs">{new Date(p.joinedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
              </tr>); })}</tbody>
          </table></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
