"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Cpu, Search, Check, X, Eye, Settings } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { MODULES } from "@/lib/modules";

export default function AdoptModulePage() {
  const [search, setSearch] = useState("");
  const [adopted, setAdopted] = useState<Set<string>>(new Set(["hr", "crm", "projects", "collaboration"]));

  const filtered = MODULES.filter(m => !search || m.label.toLowerCase().includes(search.toLowerCase()));
  const toggleAdopt = (id: string) => { setAdopted(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; }); toast.success(adopted.has(id) ? "Module unadopted" : "Module adopted"); };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Adopt Module</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Cpu size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{adopted.size} adopted · {MODULES.length} available</span></p></div>
        <div className="relative mb-6"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search modules..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((mod, i) => {
            const isAdopted = adopted.has(mod.id);
            return (
              <motion.div key={mod.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className={`bg-white dark:bg-[#252423] border rounded-[4px] p-5 shadow-sm hover:shadow-md transition-all ${isAdopted ? "border-[#107C10]/30" : "border-[#EDEBE9] dark:border-white/10"}`}>
                <div className="flex items-start justify-between mb-3"><div className="w-10 h-10 rounded-[4px] flex items-center justify-center" style={{ backgroundColor: `${mod.color}15` }}><Cpu className="w-5 h-5" style={{ color: mod.color }} /></div>{isAdopted ? <span className="px-2 py-1 rounded-[4px] text-[9px] font-bold bg-[#107C10]/10 text-[#107C10] uppercase flex items-center gap-1"><Check className="w-2.5 h-2.5" />Adopted</span> : <span className="px-2 py-1 rounded-[4px] text-[9px] font-bold bg-[#FFB900]/10 text-[#926800] uppercase">Available</span>}</div>
                <h3 className="text-[14px] font-bold text-[#323130] dark:text-white mb-1">{mod.label}</h3>
                <p className="text-[11px] text-[#605E5C] dark:text-white/60 mb-4 line-clamp-2">{mod.description}</p>
                <button onClick={() => toggleAdopt(mod.id)} className={`w-full py-2 rounded-[4px] text-[11px] font-semibold transition-colors ${isAdopted ? "bg-[#A4262C]/10 text-[#A4262C] hover:bg-[#A4262C]/20" : "bg-[#0078D4] text-white hover:bg-[#005A9E]"}`}>{isAdopted ? "Unadopt" : "Adopt Module"}</button>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
