"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Users, Plus, Search, Edit, Trash2, Star, Mail, Briefcase } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const mockLeaders = [
  { id: "1", name: "Sarah Al-Mansoori", position: "CEO & Founder", bio: "20+ years in enterprise software. Previously VP at Oracle.", tags: ["Strategy", "Leadership", "SaaS"], image: "", order: 1 },
  { id: "2", name: "Ahmed Hassan", position: "CTO", bio: "Ex-Google engineer. Expert in distributed systems and AI.", tags: ["Engineering", "AI", "Cloud"], image: "", order: 2 },
  { id: "3", name: "Layla Noor", position: "VP of Design", bio: "Award-winning designer from Figma and Stripe.", tags: ["Design", "UX", "Brand"], image: "", order: 3 },
  { id: "4", name: "Omar Khalid", position: "VP of Sales", bio: "Built sales teams at 3 unicorns. $500M+ in career revenue.", tags: ["Sales", "Growth", "Enterprise"], image: "", order: 4 },
];

export default function LeadershipPage() {
  const [leaders] = useState(mockLeaders);
  const [search, setSearch] = useState("");
  const filtered = leaders.filter(l => !search || l.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between"><div><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Leadership Team</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Users size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{leaders.length} team members displayed on company page</span></p></div><button onClick={() => toast.info("Add member coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold flex items-center gap-2"><Plus className="w-4 h-4" /> Add Member</button></div>
        <div className="relative mb-6"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search team members..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((m, i) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-5 shadow-sm hover:shadow-md transition-all group">
              <div className="aspect-[4/5] mb-4 rounded-[4px] bg-gradient-to-br from-[#0078D4]/10 to-[#6366f1]/10 flex items-center justify-center"><div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#0078D4] to-[#6366f1] flex items-center justify-center text-white font-bold text-xl">{m.name.charAt(0)}</div></div>
              <h3 className="text-[14px] font-bold text-[#323130] dark:text-white">{m.name}</h3>
              <p className="text-[11px] font-bold text-[#0078D4] uppercase tracking-wide mt-1">{m.position}</p>
              <p className="text-[11px] text-[#605E5C] dark:text-white/60 mt-2 line-clamp-2">{m.bio}</p>
              <div className="flex flex-wrap gap-1 mt-3">{m.tags.map(t => <span key={t} className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-medium bg-[#0078D4]/10 text-[#0078D4]">{t}</span>)}</div>
              <div className="flex gap-2 mt-4 pt-3 border-t border-[#EDEBE9]/50 dark:border-white/5 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => toast.info(`Editing ${m.name}`)} className="flex-1 py-1.5 text-[11px] font-medium text-[#0078D4] hover:bg-[#0078D4]/5 rounded-[4px] flex items-center justify-center gap-1"><Edit className="w-3 h-3" /> Edit</button><button onClick={() => toast.info(`Removing ${m.name}`)} className="py-1.5 px-3 text-[11px] font-medium text-[#A4262C] hover:bg-[#A4262C]/5 rounded-[4px]"><Trash2 className="w-3 h-3" /></button></div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
