"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Briefcase, Plus, Search, MapPin, Clock, Users, Edit, Trash2, Eye } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Job {
  id: string; title: string; department: string; location: string; type: string; level: string; status: "open" | "closed" | "draft"; applicants: number; createdAt: string;
}

const mockJobs: Job[] = [
  { id: "1", title: "Senior Frontend Engineer", department: "Engineering", location: "Remote", type: "Full-time", level: "Senior", status: "open", applicants: 24, createdAt: "2025-02-01" },
  { id: "2", title: "Backend Engineer (Go/TS)", department: "Engineering", location: "Remote", type: "Full-time", level: "Mid-Senior", status: "open", applicants: 18, createdAt: "2025-01-28" },
  { id: "3", title: "Product Designer", department: "Design", location: "Remote", type: "Full-time", level: "Senior", status: "open", applicants: 31, createdAt: "2025-01-25" },
  { id: "4", title: "Product Manager", department: "Product", location: "New York", type: "Full-time", level: "Senior", status: "open", applicants: 12, createdAt: "2025-01-20" },
  { id: "5", title: "Enterprise Account Exec", department: "Sales", location: "London", type: "Full-time", level: "Mid-Senior", status: "closed", applicants: 8, createdAt: "2025-01-10" },
  { id: "6", title: "DevOps Engineer", department: "Engineering", location: "Berlin", type: "Full-time", level: "Senior", status: "draft", applicants: 0, createdAt: "2025-02-05" },
];

const STATUS_CONFIG: Record<string, { color: string; bg: string }> = {
  open: { color: "#107C10", bg: "#107C1015" },
  closed: { color: "#A4262C", bg: "#A4262C15" },
  draft: { color: "#FFB900", bg: "#FFB90015" },
};

export default function CareersDashboardPage() {
  const [jobs] = useState<Job[]>(mockJobs);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");

  const departments = ["all", ...Array.from(new Set(jobs.map(j => j.department)))];
  const filtered = jobs.filter(j => {
    const ms = !search || j.title.toLowerCase().includes(search.toLowerCase());
    const md = deptFilter === "all" || j.department === deptFilter;
    return ms && md;
  });

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Careers Dashboard</h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Briefcase size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{jobs.filter(j => j.status === "open").length} open positions · {jobs.reduce((s, j) => s + j.applicants, 0)} total applicants</span></p>
          </div>
          <button onClick={() => toast.info("Job editor coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2"><Plus className="w-4 h-4" /> New Job</button>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          {[{ label: "Open Positions", value: jobs.filter(j => j.status === "open").length, color: "bg-[#107C10]/10 text-[#107C10]" }, { label: "Total Applicants", value: jobs.reduce((s, j) => s + j.applicants, 0), color: "bg-[#0078D4]/10 text-[#0078D4]" }, { label: "Departments", value: new Set(jobs.map(j => j.department)).size, color: "bg-[#5C2D91]/10 text-[#5C2D91]" }].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm">
              <div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}><Briefcase className="w-5 h-5" /></div>
              <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p>
              <p className="text-[24px] font-bold text-[#323130] dark:text-white">{s.value}</p>
            </motion.div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search jobs..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
          <div className="flex gap-1.5 flex-wrap">{departments.map(d => <button key={d} onClick={() => setDeptFilter(d)} className={`px-3 py-2 rounded-[4px] text-xs font-medium capitalize transition-colors ${deptFilter === d ? "bg-[#0078D4] text-white" : "bg-white dark:bg-[#252423] text-[#605E5C] dark:text-white/60 border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1]"}`}>{d}</button>)}</div>
        </div>

        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                <th className="px-4 py-3 font-bold">Position</th><th className="px-4 py-3 font-bold hidden md:table-cell">Department</th><th className="px-4 py-3 font-bold">Status</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Location</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Applicants</th><th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr></thead>
              <tbody>
                {filtered.map(job => {
                  const sc = STATUS_CONFIG[job.status];
                  return (
                    <tr key={job.id} className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group">
                      <td className="px-4 py-3"><p className="font-semibold text-[#323130] dark:text-white">{job.title}</p><p className="text-[11px] text-[#605E5C]">{job.type} · {job.level}</p></td>
                      <td className="px-4 py-3 hidden md:table-cell text-[#605E5C] dark:text-white/60">{job.department}</td>
                      <td className="px-4 py-3"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold uppercase" style={{ backgroundColor: sc.bg, color: sc.color }}>{job.status}</span></td>
                      <td className="px-4 py-3 hidden lg:table-cell"><span className="flex items-center gap-1 text-[#605E5C] dark:text-white/60 text-xs"><MapPin className="w-3 h-3" />{job.location}</span></td>
                      <td className="px-4 py-3 hidden lg:table-cell"><span className="flex items-center gap-1 text-[#323130] dark:text-white font-bold"><Users className="w-3 h-3" />{job.applicants}</span></td>
                      <td className="px-4 py-3 text-right"><div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => toast.info(`Viewing ${job.title}`)} className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#0078D4]" title="View"><Eye className="w-4 h-4" /></button><button onClick={() => toast.info(`Editing ${job.title}`)} className="p-1.5 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C]" title="Edit"><Edit className="w-4 h-4" /></button></div></td>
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
