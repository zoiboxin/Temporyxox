"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Star, Search, Check, X, Edit, Trash2, MessageSquare } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const mockReviews = [
  { id: "1", authorName: "Sarah Chen", companyName: "TechFlow Inc.", content: "ORYXOS transformed how we manage operations.", rating: 5, position: "COO", status: "approved" },
  { id: "2", authorName: "Marcus Rodriguez", companyName: "Global Retail Co.", content: "The inventory module alone saved us $200K.", rating: 5, position: "VP Operations", status: "pending" },
  { id: "3", authorName: "Emily Watson", companyName: "FinServe Group", content: "Best finance tool we have ever used.", rating: 5, position: "CFO", status: "pending" },
  { id: "4", authorName: "David Kim", companyName: "Apex Ventures", content: "We replaced 6 different tools with ORYXOS.", rating: 4, position: "CTO", status: "approved" },
];

export default function ManageReviewsPage() {
  const [reviews, setReviews] = useState(mockReviews);
  const [search, setSearch] = useState("");
  const filtered = reviews.filter(r => !search || r.authorName.toLowerCase().includes(search.toLowerCase()) || r.companyName.toLowerCase().includes(search.toLowerCase()));
  const handleAction = (id: string, action: string) => { setReviews(prev => prev.map(r => r.id === id ? { ...r, status: action } : r)); toast.success(`Review ${action}`); };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Manage Reviews</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Star size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{reviews.filter(r => r.status === "pending").length} pending · {reviews.length} total</span></p></div>
        <div className="relative mb-6"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search reviews..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" /></div>
        <div className="space-y-3">
          {filtered.map((r, i) => (
            <motion.div key={r.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm hover:shadow-md transition-all group">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0078D4] to-[#6366f1] flex items-center justify-center text-white font-bold text-sm shrink-0">{r.authorName.charAt(0)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1"><span className="font-bold text-[#323130] dark:text-white text-sm">{r.authorName}</span><span className="text-[11px] text-[#605E5C]">· {r.companyName}</span><span className="text-[11px] text-[#605E5C]">· {r.position}</span></div>
                  <div className="flex gap-0.5 mb-2">{[...Array(5)].map((_, j) => <Star key={j} className={`w-3.5 h-3.5 ${j < r.rating ? "fill-[#FFB900] text-[#FFB900]" : "text-[#EDEBE9] fill-[#EDEBE9]"}`} />)}</div>
                  <p className="text-[12px] text-[#605E5C] dark:text-white/70">"{r.content}"</p>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-2">
                  <span className={`px-2 py-1 rounded-[4px] text-[10px] font-bold uppercase ${r.status === "approved" ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#FFB900]/10 text-[#926800]"}`}>{r.status}</span>
                  {r.status === "pending" && <div className="flex gap-1"><button onClick={() => handleAction(r.id, "approved")} className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#107C10]/10 text-[#107C10] hover:bg-[#107C10]/20"><Check className="w-3 h-3" /></button><button onClick={() => handleAction(r.id, "rejected")} className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#A4262C]/10 text-[#A4262C] hover:bg-[#A4262C]/20"><X className="w-3 h-3" /></button></div>}
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => toast.info("Edit coming soon")} className="p-1 rounded-[4px] hover:bg-[#F3F2F1] text-[#0078D4]"><Edit className="w-3 h-3" /></button><button onClick={() => setReviews(prev => prev.filter(x => x.id !== r.id))} className="p-1 rounded-[4px] hover:bg-[#F3F2F1] text-[#A4262C]"><Trash2 className="w-3 h-3" /></button></div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
