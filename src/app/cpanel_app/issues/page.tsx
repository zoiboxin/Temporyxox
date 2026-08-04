"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Bug, Plus, Search, AlertTriangle, CheckCircle2, Clock, MessageSquare, Filter } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Issue {
  id: string;
  title: string;
  description: string;
  priority: "critical" | "high" | "medium" | "low";
  status: "open" | "in-progress" | "resolved" | "closed";
  reporter: string;
  assignee: string | null;
  module: string;
  createdAt: string;
}

const mockIssues: Issue[] = [
  { id: "ISS-001", title: "Login page crashes on Safari 17", description: "Users on Safari 17 experience a blank page after clicking Sign In", priority: "critical", status: "open", reporter: "Sarah Chen", assignee: null, module: "Auth", createdAt: "2025-02-10" },
  { id: "ISS-002", title: "CRM kanban drag-drop not working on mobile", description: "Touch events not registering on iOS devices", priority: "high", status: "in-progress", reporter: "Marcus R.", assignee: "Ahmed Hassan", module: "CRM", createdAt: "2025-02-08" },
  { id: "ISS-003", title: "Invoice PDF export missing tax column", description: "Generated PDFs don't include the tax amount column", priority: "medium", status: "open", reporter: "Emily W.", assignee: null, module: "Finance", createdAt: "2025-02-05" },
  { id: "ISS-004", title: "Dark mode toggle resets on refresh", description: "Theme preference not persisting in some browsers", priority: "low", status: "resolved", reporter: "David K.", assignee: "Layla Noor", module: "UI", createdAt: "2025-02-01" },
  { id: "ISS-005", title: "Notification badge count incorrect", description: "Shows 3 unread but only 1 exists in dropdown", priority: "medium", status: "closed", reporter: "Lisa T.", assignee: "Ahmed Hassan", module: "Notifications", createdAt: "2025-01-28" },
  { id: "ISS-006", title: "Calendar event time zone offset wrong", description: "Events showing 3 hours ahead for Qatar timezone", priority: "high", status: "in-progress", reporter: "James M.", assignee: "Yusuf Rahman", module: "Calendar", createdAt: "2025-01-25" },
];

const PRIORITY_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  critical: { color: "#A4262C", bg: "#A4262C15", label: "Critical" },
  high: { color: "#D83B01", bg: "#D83B0115", label: "High" },
  medium: { color: "#FFB900", bg: "#FFB90015", label: "Medium" },
  low: { color: "#605E5C", bg: "#605E5C15", label: "Low" },
};
const STATUS_CONFIG: Record<string, { color: string; icon: any }> = {
  open: { color: "#A4262C", icon: AlertTriangle },
  "in-progress": { color: "#0078D4", icon: Clock },
  resolved: { color: "#107C10", icon: CheckCircle2 },
  closed: { color: "#605E5C", icon: CheckCircle2 },
};

export default function IssuesPage() {
  const [issues] = useState<Issue[]>(mockIssues);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const filtered = issues.filter(i => {
    const ms = !search || i.title.toLowerCase().includes(search.toLowerCase()) || i.id.toLowerCase().includes(search.toLowerCase());
    const mst = statusFilter === "all" || i.status === statusFilter;
    const mp = priorityFilter === "all" || i.priority === priorityFilter;
    return ms && mst && mp;
  });

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Issue Tracker</h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Bug size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{issues.filter(i => i.status === "open").length} open · {issues.filter(i => i.status === "in-progress").length} in progress · {issues.length} total</span></p>
          </div>
          <button onClick={() => toast.info("Issue reporter coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2"><Plus className="w-4 h-4" /> Report Issue</button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          {["critical", "high", "medium", "low"].map((p, i) => {
            const cfg = PRIORITY_CONFIG[p];
            const count = issues.filter(iss => iss.priority === p && iss.status !== "closed").length;
            return (
              <motion.div key={p} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm">
                <div className="w-10 h-10 rounded-[4px] flex items-center justify-center mb-3" style={{ backgroundColor: cfg.bg }}><AlertTriangle className="w-5 h-5" style={{ color: cfg.color }} /></div>
                <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{cfg.label}</p>
                <p className="text-[24px] font-bold text-[#323130] dark:text-white">{count}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search issues..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none capitalize"><option value="all">All Status</option><option value="open">Open</option><option value="in-progress">In Progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select>
          <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none capitalize"><option value="all">All Priority</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select>
        </div>

        {/* Issue Cards */}
        <div className="space-y-3">
          {filtered.map((issue, i) => {
            const pcfg = PRIORITY_CONFIG[issue.priority];
            const scfg = STATUS_CONFIG[issue.status];
            return (
              <motion.div key={issue.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-[4px] flex items-center justify-center shrink-0" style={{ backgroundColor: pcfg.bg }}><scfg.icon className="w-5 h-5" style={{ color: scfg.color }} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-[11px] font-bold text-[#0078D4]">{issue.id}</span>
                      <span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold" style={{ backgroundColor: pcfg.bg, color: pcfg.color }}>{pcfg.label}</span>
                      <span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold capitalize" style={{ backgroundColor: `${scfg.color}15`, color: scfg.color }}>{issue.status.replace("-", " ")}</span>
                      <span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold bg-[#F3F2F1] dark:bg-white/5 text-[#605E5C] dark:text-white/60">{issue.module}</span>
                    </div>
                    <h3 className="text-[13px] font-bold text-[#323130] dark:text-white mb-1">{issue.title}</h3>
                    <p className="text-[12px] text-[#605E5C] dark:text-white/60 mb-2">{issue.description}</p>
                    <div className="flex items-center gap-3 text-[11px] text-[#605E5C] dark:text-white/50">
                      <span>By {issue.reporter}</span>
                      {issue.assignee && <span>· Assigned to {issue.assignee}</span>}
                      <span>· {new Date(issue.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                    </div>
                  </div>
                  <button onClick={() => toast.info(`Viewing ${issue.id}`)} className="p-2 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/5 text-[#605E5C] dark:text-white/60 shrink-0"><MessageSquare className="w-4 h-4" /></button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
