"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Briefcase, Plus, Search, Edit, Trash2, MapPin, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const mockJobs = [
  { id: "1", title: "Senior Frontend Engineer", department: "Engineering", location: "Remote", type: "Full-time", level: "Senior", applicants: 24, status: "open" },
  { id: "2", title: "Backend Engineer (Go/TS)", department: "Engineering", location: "Remote", type: "Full-time", level: "Mid-Senior", applicants: 18, status: "open" },
  { id: "3", title: "Product Designer", department: "Design", location: "Remote", type: "Full-time", level: "Senior", applicants: 31, status: "open" },
  { id: "4", title: "Product Manager", department: "Product", location: "New York", type: "Full-time", level: "Senior", applicants: 12, status: "open" },
  { id: "5", title: "Enterprise Account Exec", department: "Sales", location: "London", type: "Full-time", level: "Mid-Senior", applicants: 8, status: "closed" },
  { id: "6", title: "DevOps Engineer", department: "Engineering", location: "Berlin", type: "Full-time", level: "Senior", applicants: 5, status: "draft" },
];

const STATUS_COLORS: Record<string, string> = { open: "#107C10", closed: "#A4262C", draft: "#FFB900" };

export default function JobsPage() {
  const [jobs] = useState(mockJobs);
  const [search, setSearch] = useState("");
  const filtered = jobs.filter(j => !search || j.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between"><div><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Open Jobs</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Briefcase size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{jobs.filter(j => j.status === "open").length} open · {jobs.reduce((s, j) => s + j.applicants, 0)} applicants</span></p></div><button onClick={() => toast.info("Job editor coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold flex items-center gap-2"><Plus className="w-4 h-4" /> New Job</button></div>
        <div className="relative mb-6"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search jobs..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider"><th className="px-4 py-3 font-bold">Position</th><th className="px-4 py-3 font-bold hidden md:table-cell">Department</th><th className="px-4 py-3 font-bold">Status</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Location</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Applicants</th><th className="px-4 py-3 font-bold text-right">Actions</th></tr></thead>
            <tbody>{filtered.map(job => (
              <tr key={job.id} className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group">
                <td className="px-4 py-3"><p className="font-semibold text-[#323130] dark:text-white">{job.title}</p><p className="text-[11px] text-[#605E5C]">{job.type} · {job.level}</p></td>
                <td className="px-4 py-3 hidden md:table-cell text-[#605E5C] dark:text-white/60">{job.department}</td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold uppercase" style={{ backgroundColor: `${STATUS_COLORS[job.status]}15`, color: STATUS_COLORS[job.status] }}>{job.status}</span></td>
                <td className="px-4 py-3 hidden lg:table-cell"><span className="flex items-center gap-1 text-[#605E5C] dark:text-white/60 text-xs"><MapPin className="w-3 h-3" />{job.location}</span></td>
                <td className="px-4 py-3 hidden lg:table-cell"><span className="flex items-center gap-1 text-[#323130] dark:text-white font-bold"><Users className="w-3 h-3" />{job.applicants}</span></td>
                <td className="px-4 py-3 text-right"><div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => toast.info(`Editing ${job.title}`)} className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] text-[#0078D4]"><Edit className="w-4 h-4" /></button><button onClick={() => toast.info(`Deleting ${job.title}`)} className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] text-[#A4262C]"><Trash2 className="w-4 h-4" /></button></div></td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
