"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Star, Search, CheckCircle2, Clock, XCircle, ThumbsUp, MessageSquare } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

const STATUS_CONFIG: Record<string, { color: string; icon: any; label: string }> = {
  approved: { color: "#107C10", icon: CheckCircle2, label: "Approved" },
  pending: { color: "#FFB900", icon: Clock, label: "Pending" },
  rejected: { color: "#A4262C", icon: XCircle, label: "Rejected" },
};

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch("/api/reviews").then(r => r.json()).then(d => setReviews(d.reviews || [])).finally(() => setLoading(false));
  }, []);

  const filtered = reviews.filter(r => {
    const matchesSearch = !search || r.authorName?.toLowerCase().includes(search.toLowerCase()) || r.companyName?.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "all" || r.status === filter;
    return matchesSearch && matchesFilter;
  });

  const handleAction = (id: string, action: string) => {
    toast.success(`Review ${action}`);
    setReviews(prev => prev.map(r => r.id === id ? { ...r, status: action === "approve" ? "approved" : "rejected" } : r));
  };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Reviews</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Star size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{reviews.length} reviews · {reviews.filter(r => r.status === "approved").length} approved</span></p>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          {[{ label: "Total Reviews", value: reviews.length, icon: MessageSquare, color: "bg-blue-500/10 text-blue-500" }, { label: "Approved", value: reviews.filter(r => r.status === "approved").length, icon: CheckCircle2, color: "bg-emerald-500/10 text-emerald-500" }, { label: "Avg Rating", value: reviews.length > 0 ? (reviews.reduce((s, r) => s + (r.rating || 5), 0) / reviews.length).toFixed(1) : "—", icon: Star, color: "bg-amber-500/10 text-amber-500" }].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm">
              <div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div>
              <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p>
              <p className="text-[24px] font-bold text-[#323130] dark:text-white">{loading ? "—" : s.value}</p>
            </motion.div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search reviews..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
          <div className="flex gap-1.5">{["all", "approved", "pending", "rejected"].map(f => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-2 rounded-[4px] text-xs font-medium capitalize transition-colors ${filter === f ? "bg-[#0078D4] text-white" : "bg-white dark:bg-[#252423] text-[#605E5C] dark:text-white/60 border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1]"}`}>{f}</button>)}</div>
        </div>

        <div className="space-y-3">
          {loading ? [1,2,3,4].map(i => <div key={i} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"><div className="h-20 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" /></div>)
          : filtered.map((r, i) => {
            const cfg = STATUS_CONFIG[r.status || "pending"] || STATUS_CONFIG.pending;
            return (
              <motion.div key={r.id || i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0078D4] to-[#6366f1] flex items-center justify-center text-white font-bold text-sm shrink-0">{r.authorName?.charAt(0) || "U"}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1"><span className="font-bold text-[#323130] dark:text-white text-sm">{r.authorName}</span><span className="text-[11px] text-[#605E5C] dark:text-white/50">· {r.companyName}</span><span className="text-[11px] text-[#605E5C] dark:text-white/50">· {r.position || ""}</span></div>
                    <div className="flex gap-0.5 mb-2">{[...Array(5)].map((_, j) => <Star key={j} className={`w-3.5 h-3.5 ${j < (r.rating || 5) ? "fill-[#FFB900] text-[#FFB900]" : "text-[#EDEBE9] fill-[#EDEBE9]"}`} />)}</div>
                    <p className="text-[13px] text-[#605E5C] dark:text-white/70 leading-relaxed">"{r.content}"</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] text-[10px] font-bold" style={{ backgroundColor: `${cfg.color}15`, color: cfg.color }}><cfg.icon className="w-3 h-3" />{cfg.label}</span>
                    {r.status === "pending" && <div className="flex gap-1"><button onClick={() => handleAction(r.id, "approve")} className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#107C10]/10 text-[#107C10] hover:bg-[#107C10]/20 transition-colors">Approve</button><button onClick={() => handleAction(r.id, "reject")} className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#A4262C]/10 text-[#A4262C] hover:bg-[#A4262C]/20 transition-colors">Reject</button></div>}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
