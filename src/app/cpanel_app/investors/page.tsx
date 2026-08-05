"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Plus, Search, Eye, Check, X, TrendingUp, Mail, Phone, Building2, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Investor { id: string; name: string; email: string; phone: string; company: string; type: string; investmentRange: string; status: "pending" | "approved" | "rejected"; date: string; }

const mockInvestors: Investor[] = [
  { id: "1", name: "Michael Chen", email: "mchen@vcfirm.com", phone: "+1-555-0100", company: "Sequoia Capital", type: "VC", investmentRange: "$5M - $10M", status: "approved", date: "2025-02-01" },
  { id: "2", name: "Sarah Williams", email: "sarah@angelventures.com", phone: "+1-555-0101", company: "Angel Ventures", type: "Angel", investmentRange: "$500K - $1M", status: "pending", date: "2025-01-28" },
  { id: "3", name: "Raj Patel", email: "raj@growthfund.io", phone: "+1-555-0102", company: "Growth Fund LP", type: "PE", investmentRange: "$10M - $25M", status: "pending", date: "2025-01-25" },
  { id: "4", name: "Emma Schmidt", email: "emma@eufund.de", phone: "+49-555-0103", company: "EU Tech Fund", type: "VC", investmentRange: "$2M - $5M", status: "approved", date: "2025-01-20" },
  { id: "5", name: "Khalid Al-Rashid", email: "khalid@ Gulf Capital", phone: "+974-555-0104", company: "Gulf Capital", type: "PE", investmentRange: "$25M+", status: "rejected", date: "2025-01-15" },
];

export default function InvestorsPage() {
  const [investors, setInvestors] = useState<Investor[]>(mockInvestors);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const filtered = investors.filter(i => {
    const ms = !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.company.toLowerCase().includes(search.toLowerCase());
    const mf = filter === "all" || i.status === filter;
    return ms && mf;
  });

  const handleAction = (id: string, action: "approved" | "rejected") => { setInvestors(prev => prev.map(i => i.id === id ? { ...i, status: action } : i)); toast.success(`Investor ${action}`); };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Investor Relations</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><TrendingUp size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{investors.filter(i => i.status === "pending").length} pending · {investors.length} total</span></p>
        </div>
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[{ label: "Total Investors", value: investors.length, color: "bg-[#0078D4]/10 text-[#0078D4]" }, { label: "Approved", value: investors.filter(i => i.status === "approved").length, color: "bg-[#107C10]/10 text-[#107C10]" }, { label: "Pending", value: investors.filter(i => i.status === "pending").length, color: "bg-[#FFB900]/10 text-[#926800]" }].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"><div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}><TrendingUp className="w-5 h-5" /></div><p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p><p className="text-[24px] font-bold text-[#323130] dark:text-white">{s.value}</p></motion.div>
          ))}
        </div>
        <div className="flex gap-3 mb-6"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search investors..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div><div className="flex gap-1.5">{["all", "pending", "approved", "rejected"].map(f => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-2 rounded-[4px] text-xs font-medium capitalize transition-colors ${filter === f ? "bg-[#0078D4] text-white" : "bg-white dark:bg-[#252423] text-[#605E5C] dark:text-white/60 border border-[#EDEBE9] dark:border-white/10"}`}>{f}</button>)}</div></div>
        <div className="space-y-3">
          {filtered.map((inv, i) => (
            <motion.div key={inv.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0078D4] to-[#6366f1] flex items-center justify-center text-white font-bold shrink-0">{inv.name.charAt(0)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1"><span className="font-bold text-[#323130] dark:text-white text-sm">{inv.name}</span><span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold bg-[#5C2D91]/10 text-[#5C2D91]">{inv.type}</span><span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold bg-[#107C10]/10 text-[#107C10]">{inv.investmentRange}</span></div>
                  <div className="flex items-center gap-3 text-[11px] text-[#605E5C] dark:text-white/60"><span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{inv.company}</span><span className="flex items-center gap-1"><Mail className="w-3 h-3" />{inv.email}</span><span className="flex items-center gap-1"><Phone className="w-3 h-3" />{inv.phone}</span></div>
                </div>
                <div className="shrink-0">{inv.status === "pending" ? <div className="flex gap-1.5"><button onClick={() => handleAction(inv.id, "approved")} className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#107C10]/10 text-[#107C10] hover:bg-[#107C10]/20 flex items-center gap-1"><Check className="w-3 h-3" /> Approve</button><button onClick={() => handleAction(inv.id, "rejected")} className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#A4262C]/10 text-[#A4262C] hover:bg-[#A4262C]/20 flex items-center gap-1"><X className="w-3 h-3" /> Reject</button></div> : <span className={`px-2 py-1 rounded-[4px] text-[10px] font-bold uppercase ${inv.status === "approved" ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#A4262C]/10 text-[#A4262C]"}`}>{inv.status}</span>}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
