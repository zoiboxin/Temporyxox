"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Users, Plus, Search, Edit, Trash2, Mail, Briefcase, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface TeamMember { id: string; name: string; position: string; email: string; department: string; role: string; status: "active" | "invited" | "inactive"; avatar?: string; }

const mockTeam: TeamMember[] = [
  { id: "1", name: "Sarah Al-Mansoori", position: "Chief Executive Officer", email: "sarah@oryxos.com", department: "Executive", role: "Owner", status: "active" },
  { id: "2", name: "Ahmed Hassan", position: "Chief Technology Officer", email: "ahmed@oryxos.com", department: "Engineering", role: "Admin", status: "active" },
  { id: "3", name: "Layla Noor", position: "Head of Design", email: "layla@oryxos.com", department: "Design", role: "Admin", status: "active" },
  { id: "4", name: "Omar Khalid", position: "VP of Sales", email: "omar@oryxos.com", department: "Sales", role: "Manager", status: "active" },
  { id: "5", name: "Fatima Zahra", position: "HR Director", email: "fatima@oryxos.com", department: "People", role: "Manager", status: "invited" },
  { id: "6", name: "Yusuf Rahman", position: "Senior Engineer", email: "yusuf@oryxos.com", department: "Engineering", role: "Member", status: "active" },
];

const ROLE_COLORS: Record<string, string> = { Owner: "#5C2D91", Admin: "#0078D4", Manager: "#107C10", Member: "#605E5C" };
const STATUS_COLORS: Record<string, string> = { active: "#107C10", invited: "#FFB900", inactive: "#A4262C" };

export default function TeamPage() {
  const [team] = useState<TeamMember[]>(mockTeam);
  const [search, setSearch] = useState("");

  const filtered = team.filter(m => !search || m.name.toLowerCase().includes(search.toLowerCase()) || m.position.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Our Team</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Users size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{team.length} members · {team.filter(m => m.status === "active").length} active</span></p></div>
          <button onClick={() => toast.info("Invite dialog coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold flex items-center gap-2"><Plus className="w-4 h-4" /> Invite Member</button>
        </div>
        <div className="relative mb-6"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search team members..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m, i) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-5 shadow-sm hover:shadow-md transition-all group">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#0078D4] to-[#6366f1] flex items-center justify-center text-white font-bold text-lg shrink-0">{m.name.split(" ").map(n => n[0]).join("")}</div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[14px] font-bold text-[#323130] dark:text-white truncate">{m.name}</h3>
                  <p className="text-[12px] text-[#0078D4] font-medium">{m.position}</p>
                  <div className="flex items-center gap-1 mt-1 text-[10px] text-[#605E5C] dark:text-white/50"><Mail className="w-2.5 h-2.5" />{m.email}</div>
                </div>
                <span className="px-2 py-1 rounded-[4px] text-[9px] font-bold shrink-0" style={{ backgroundColor: `${ROLE_COLORS[m.role]}15`, color: ROLE_COLORS[m.role] }}>{m.role}</span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#EDEBE9]/50 dark:border-white/5">
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1 text-[10px]"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[m.status] }} /><span className="capitalize text-[#605E5C] dark:text-white/60">{m.status}</span></span>
                  <span className="text-[10px] text-[#605E5C] dark:text-white/50">·</span>
                  <span className="text-[10px] text-[#605E5C] dark:text-white/60 flex items-center gap-1"><Briefcase className="w-2.5 h-2.5" />{m.department}</span>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => toast.info(`Editing ${m.name}`)} className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#0078D4]"><Edit className="w-3.5 h-3.5" /></button><button onClick={() => toast.info(`Removing ${m.name}`)} className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#A4262C]"><Trash2 className="w-3.5 h-3.5" /></button></div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
