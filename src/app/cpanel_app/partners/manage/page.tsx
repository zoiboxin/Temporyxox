"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Handshake, Search, Eye, Edit, Mail, Phone, Globe, Star, Settings as SettingsIcon, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const mockPartners = [
  { id: "1", name: "TechFlow Solutions", company: "TechFlow Inc.", email: "partners@techflow.com", phone: "+1-555-0200", website: "techflow.com", type: "Reseller", commission: 30, deals: 12, status: "active" },
  { id: "2", name: "CloudPeak Consulting", company: "CloudPeak", email: "hello@cloudpeak.com", phone: "+1-555-0201", website: "cloudpeak.io", type: "Implementation", commission: 25, deals: 8, status: "active" },
  { id: "3", name: "Apex Integration", company: "Apex Int.", email: "contact@apexint.com", phone: "+1-555-0203", website: "apexint.com", type: "Reseller", commission: 28, deals: 15, status: "active" },
];

export default function ManagePartnersPage() {
  const [search, setSearch] = useState("");
  const filtered = mockPartners.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Manage Partners</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Handshake size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{mockPartners.length} active partners</span></p></div>
        <div className="relative mb-6"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search partners..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-5 shadow-sm hover:shadow-md transition-all group">
              <div className="flex items-start gap-3 mb-4"><div className="w-11 h-11 rounded-[4px] bg-[#0078D4]/10 flex items-center justify-center shrink-0"><Handshake className="w-5 h-5 text-[#0078D4]" /></div><div className="flex-1 min-w-0"><h3 className="text-[14px] font-bold text-[#323130] dark:text-white truncate">{p.name}</h3><p className="text-[11px] text-[#605E5C] dark:text-white/60">{p.company}</p></div><span className="px-2 py-1 rounded-[4px] text-[9px] font-bold bg-[#107C10]/10 text-[#107C10] uppercase">{p.status}</span></div>
              <div className="space-y-1.5 text-[11px] text-[#605E5C] dark:text-white/60"><p className="flex items-center gap-1.5"><Mail className="w-3 h-3" />{p.email}</p><p className="flex items-center gap-1.5"><Phone className="w-3 h-3" />{p.phone}</p><p className="flex items-center gap-1.5"><Globe className="w-3 h-3" />{p.website}</p></div>
              <div className="mt-3 pt-3 border-t border-[#EDEBE9]/50 dark:border-white/5 flex items-center justify-between"><div className="flex gap-3 text-[11px]"><span className="flex items-center gap-1"><Star className="w-3 h-3 text-[#FFB900]" />{p.commission}%</span><span>{p.deals} deals</span></div><div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => toast.info(`Viewing ${p.name}`)} className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#0078D4]"><Eye className="w-3.5 h-3.5" /></button><button onClick={() => toast.info(`Editing ${p.name}`)} className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C]"><Edit className="w-3.5 h-3.5" /></button></div></div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
