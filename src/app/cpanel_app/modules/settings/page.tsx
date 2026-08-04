"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Save, Box, ToggleLeft, ToggleRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { MODULES } from "@/lib/modules";

export default function ModuleSettingsPage() {
  const [moduleStates, setModuleStates] = useState<Record<string, boolean>>(Object.fromEntries(MODULES.map(m => [m.id, true])));

  const toggle = (id: string) => setModuleStates(prev => ({ ...prev, [id]: !prev[id] }));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Module Settings</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><SettingsIcon size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Enable/disable modules and configure defaults</span></p></div>
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="divide-y divide-[#EDEBE9]/50 dark:divide-white/5">
            {MODULES.map((mod, i) => (
              <motion.div key={mod.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }} className="flex items-center gap-4 px-6 py-4 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors">
                <div className="w-10 h-10 rounded-[4px] flex items-center justify-center shrink-0" style={{ backgroundColor: `${mod.color}15` }}><Box className="w-5 h-5" style={{ color: mod.color }} /></div>
                <div className="flex-1 min-w-0"><div className="flex items-center gap-2"><h3 className="text-[14px] font-semibold text-[#323130] dark:text-white">{mod.label}</h3><span className="text-[10px] font-mono text-[#605E5C]">/{mod.id}</span></div><p className="text-[12px] text-[#605E5C] dark:text-white/60">{mod.description}</p></div>
                <button onClick={() => toggle(mod.id)} className="flex items-center gap-2 px-3 py-1.5 rounded-[4px] transition-colors">{moduleStates[mod.id] ? <><ToggleRight className="w-8 h-8 text-[#107C10]" /><span className="text-[11px] font-bold text-[#107C10] uppercase">Enabled</span></> : <><ToggleLeft className="w-8 h-8 text-[#A4262C]" /><span className="text-[11px] font-bold text-[#A4262C] uppercase">Disabled</span></>}</button>
              </motion.div>
            ))}
          </div>
        </div>
        <div className="flex justify-end mt-6"><button onClick={() => toast.success("Module settings saved!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold flex items-center gap-2 shadow-md"><Save className="w-4 h-4" /> Save Settings</button></div>
      </motion.div>
    </AdminLayout>
  );
}
