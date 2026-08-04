"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Users, Search, Mail, Phone, Building2, DollarSign, Check, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const mockInvestors = [
  { id: "1", name: "Michael Chen", email: "mchen@vcfirm.com", phone: "+1-555-0100", company: "Sequoia Capital", type: "VC", range: "$5M - $10M", status: "approved" },
  { id: "2", name: "Emma Schmidt", email: "emma@eufund.de", phone: "+49-555-0103", company: "EU Tech Fund", type: "VC", range: "$2M - $5M", status: "approved" },
  { id: "3", name: "Sarah Williams", email: "sarah@angelventures.com", phone: "+1-555-0101", company: "Angel Ventures", type: "Angel", range: "$500K - $1M", status: "pending" },
  { id: "4", name: "Raj Patel", email: "raj@growthfund.io", phone: "+1-555-0102", company: "Growth Fund LP", type: "PE", range: "$10M - $25M", status: "pending" },
];

export default function InvestorListPage() {
  const [search, setSearch] = useState("");
  const filtered = mockInvestors.filter(i => !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.company.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Investor List</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Users size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{mockInvestors.length} investors</span></p></div>
        <div className="relative mb-6"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search investors..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider"><th className="px-4 py-3 font-bold">Investor</th><th className="px-4 py-3 font-bold hidden md:table-cell">Type</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Range</th><th className="px-4 py-3 font-bold">Status</th></tr></thead>
            <tbody>{filtered.map(inv => (
              <tr key={inv.id} className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors">
                <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#0078D4] to-[#6366f1] flex items-center justify-center text-white font-bold text-xs shrink-0">{inv.name.charAt(0)}</div><div><p className="font-semibold text-[#323130] dark:text-white">{inv.name}</p><div className="flex items-center gap-2 text-[10px] text-[#605E5C]"><Mail className="w-2.5 h-2.5" />{inv.email}</div></div></div></td>
                <td className="px-4 py-3 hidden md:table-cell"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#5C2D91]/10 text-[#5C2D91]">{inv.type}</span></td>
                <td className="px-4 py-3 hidden lg:table-cell"><span className="flex items-center gap-1 text-[#323130] dark:text-white font-bold"><DollarSign className="w-3 h-3" />{inv.range}</span></td>
                <td className="px-4 py-3"><span className={`px-2 py-1 rounded-[4px] text-[10px] font-bold uppercase ${inv.status === "approved" ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#FFB900]/10 text-[#926800]"}`}>{inv.status}</span></td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
