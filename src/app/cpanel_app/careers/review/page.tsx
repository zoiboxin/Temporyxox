"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { FileText, Check, X, Mail, Briefcase, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const mockApplications = [
  { id: "1", name: "Daniel Carter", email: "daniel@email.com", position: "Senior Frontend Engineer", experience: "8 years", status: "pending", date: "2025-02-10", rating: 4 },
  { id: "2", name: "Sofia Martinez", email: "sofia@email.com", position: "Product Designer", experience: "5 years", status: "reviewed", date: "2025-02-08", rating: 5 },
  { id: "3", name: "Liam Chen", email: "liam@email.com", position: "Backend Engineer", experience: "6 years", status: "pending", date: "2025-02-05", rating: 4 },
  { id: "4", name: "Emma Wilson", email: "emma@email.com", position: "Product Manager", experience: "7 years", status: "interviewed", date: "2025-02-01", rating: 5 },
  { id: "5", name: "Noah Patel", email: "noah@email.com", position: "DevOps Engineer", experience: "4 years", status: "rejected", date: "2025-01-28", rating: 3 },
];

const STATUS_CONFIG: Record<string, { color: string; bg: string }> = { pending: { color: "#FFB900", bg: "#FFB90015" }, reviewed: { color: "#0078D4", bg: "#0078D415" }, interviewed: { color: "#5C2D91", bg: "#5C2D9115" }, rejected: { color: "#A4262C", bg: "#A4262C15" } };

export default function ReviewApplicationsPage() {
  const [apps, setApps] = useState(mockApplications);
  const handleAction = (id: string, status: string) => { setApps(prev => prev.map(a => a.id === id ? { ...a, status } : a)); toast.success(`Application ${status}`); };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Application Review</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><FileText size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{apps.filter(a => a.status === "pending").length} pending · {apps.length} total</span></p></div>
        <div className="space-y-3">
          {apps.map((app, i) => { const sc = STATUS_CONFIG[app.status]; return (
            <motion.div key={app.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0078D4] to-[#6366f1] flex items-center justify-center text-white font-bold shrink-0">{app.name.charAt(0)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1"><span className="font-bold text-[#323130] dark:text-white text-sm">{app.name}</span><span className="flex items-center gap-0.5">{[...Array(5)].map((_, j) => <Star key={j} className={`w-2.5 h-2.5 ${j < app.rating ? "fill-[#FFB900] text-[#FFB900]" : "text-[#EDEBE9] fill-[#EDEBE9]"}`} />)}</span></div>
                  <div className="flex items-center gap-3 text-[11px] text-[#605E5C] dark:text-white/60"><span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{app.position}</span><span className="flex items-center gap-1"><Mail className="w-3 h-3" />{app.email}</span><span>· {app.experience} exp</span><span>· {app.date}</span></div>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-2"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold uppercase" style={{ backgroundColor: sc.bg, color: sc.color }}>{app.status}</span>{app.status === "pending" && <div className="flex gap-1"><button onClick={() => handleAction(app.id, "reviewed")} className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/20">Review</button><button onClick={() => handleAction(app.id, "rejected")} className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#A4262C]/10 text-[#A4262C] hover:bg-[#A4262C]/20">Reject</button></div>}{app.status === "reviewed" && <button onClick={() => handleAction(app.id, "interviewed")} className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#5C2D91]/10 text-[#5C2D91] hover:bg-[#5C2D91]/20">Interview</button>}</div>
              </div>
            </motion.div>
          ); })}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
