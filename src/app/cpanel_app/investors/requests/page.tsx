"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Mail, Clock, Check, X, DollarSign, Building2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const mockRequests = [
  { id: "1", name: "Sarah Williams", email: "sarah@angelventures.com", company: "Angel Ventures", type: "Angel", range: "$500K - $1M", message: "Interested in early-stage SaaS platforms with strong growth metrics.", date: "2025-02-10", status: "pending" },
  { id: "2", name: "Raj Patel", email: "raj@growthfund.io", company: "Growth Fund LP", type: "PE", range: "$10M - $25M", message: "Looking for Series B opportunities in the MENA region.", date: "2025-02-08", status: "pending" },
  { id: "3", name: "Khalid Al-Rashid", email: "khalid@gulfcapital.com", company: "Gulf Capital", type: "PE", range: "$25M+", message: "Seeking enterprise SaaS with multi-tenant architecture.", date: "2025-02-05", status: "pending" },
  { id: "4", name: "James Morrison", email: "james@swiftvc.com", company: "Swift VC", type: "VC", range: "$2M - $5M", message: "Impressed by the microservices architecture.", date: "2025-02-01", status: "approved" },
];

export default function InvestorRequestsPage() {
  const [requests, setRequests] = useState(mockRequests);
  const handleAction = (id: string, action: string) => { setRequests(prev => prev.map(r => r.id === id ? { ...r, status: action } : r)); toast.success(`Request ${action}`); };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Investor Requests</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Mail size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{requests.filter(r => r.status === "pending").length} pending</span></p></div>
        <div className="space-y-3">
          {requests.map((req, i) => (
            <motion.div key={req.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0078D4] to-[#6366f1] flex items-center justify-center text-white font-bold shrink-0">{req.name.charAt(0)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1"><span className="font-bold text-[#323130] dark:text-white text-sm">{req.name}</span><span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold bg-[#5C2D91]/10 text-[#5C2D91]">{req.type}</span><span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold bg-[#107C10]/10 text-[#107C10]">{req.range}</span></div>
                  <div className="flex items-center gap-3 text-[11px] text-[#605E5C] dark:text-white/60 mb-2"><span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{req.company}</span><span className="flex items-center gap-1"><Mail className="w-3 h-3" />{req.email}</span><span className="flex items-center gap-1"><Clock className="w-3 h-3" />{req.date}</span></div>
                  <p className="text-[12px] text-[#605E5C] dark:text-white/70 italic">"{req.message}"</p>
                </div>
                <div className="shrink-0">{req.status === "pending" ? <div className="flex gap-1.5"><button onClick={() => handleAction(req.id, "approved")} className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#107C10]/10 text-[#107C10] hover:bg-[#107C10]/20 flex items-center gap-1"><Check className="w-3 h-3" /> Approve</button><button onClick={() => handleAction(req.id, "rejected")} className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#A4262C]/10 text-[#A4262C] hover:bg-[#A4262C]/20 flex items-center gap-1"><X className="w-3 h-3" /> Reject</button></div> : <span className={`px-2 py-1 rounded-[4px] text-[10px] font-bold uppercase ${req.status === "approved" ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#A4262C]/10 text-[#A4262C]"}`}>{req.status}</span>}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
