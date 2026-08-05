"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Mail, Clock, Check, X, Building2, Trash2, UserPlus, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface TenantRequest {
  id: string;
  type: "create" | "delete";
  tenantName: string;
  slug: string;
  requestedBy: string;
  email: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

const mockRequests: TenantRequest[] = [
  { id: "1", type: "create", tenantName: "Quantum Systems", slug: "quantum-systems", requestedBy: "Daniel Carter", email: "daniel@quantumsys.com", reason: "New enterprise customer — 500 seats", status: "pending", createdAt: "2025-02-10" },
  { id: "2", type: "create", tenantName: "NexaCore Labs", slug: "nexacore", requestedBy: "Liam Chen", email: "liam@nexacore.com", reason: "Startup plan — 25 seats", status: "pending", createdAt: "2025-02-08" },
  { id: "3", type: "delete", tenantName: "Old Test Tenant", slug: "old-test", requestedBy: "Sarah Al-Mansoori", email: "admin@oryxos.com", reason: "Test tenant no longer needed", status: "pending", createdAt: "2025-02-05" },
  { id: "4", type: "create", tenantName: "DataFlow Inc", slug: "dataflow", requestedBy: "Emma Wilson", email: "emma@dataflow.com", reason: "Growth plan — 50 seats", status: "approved", createdAt: "2025-01-28" },
  { id: "5", type: "create", tenantName: "Skyline Labs", slug: "skyline-labs", requestedBy: "Noah Patel", email: "noah@skylinelabs.com", reason: "Enterprise — 200 seats", status: "rejected", createdAt: "2025-01-20" },
];

export default function TenantRequestsPage() {
  const [requests, setRequests] = useState<TenantRequest[]>(mockRequests);
  const [filter, setFilter] = useState("pending");

  const filtered = requests.filter(r => filter === "all" || r.status === filter);

  const handleAction = (id: string, action: "approved" | "rejected") => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status: action } : r));
    toast.success(`Request ${action}`);
  };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Tenant Requests</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Mail size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{requests.filter(r => r.status === "pending").length} pending · {requests.length} total</span></p>
        </div>

        <div className="flex gap-1.5 mb-6">
          {["pending", "approved", "rejected", "all"].map(f => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-2 rounded-[4px] text-xs font-medium capitalize transition-colors ${filter === f ? "bg-[#0078D4] text-white" : "bg-white dark:bg-[#252423] text-[#605E5C] dark:text-white/60 border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1]"}`}>{f} ({f === "all" ? requests.length : requests.filter(r => r.status === f).length})</button>)}
        </div>

        <div className="space-y-3">
          {filtered.map((req, i) => (
            <motion.div key={req.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start gap-4">
                <div className={`w-11 h-11 rounded-[4px] flex items-center justify-center shrink-0 ${req.type === "create" ? "bg-[#107C10]/10" : "bg-[#A4262C]/10"}`}>
                  {req.type === "create" ? <UserPlus className="w-5 h-5 text-[#107C10]" /> : <Trash2 className="w-5 h-5 text-[#A4262C]" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-[#323130] dark:text-white text-sm">{req.tenantName}</span>
                    <span className="text-[11px] text-[#605E5C] font-mono">/{req.slug}</span>
                    <span className={`px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold uppercase ${req.type === "create" ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#A4262C]/10 text-[#A4262C]"}`}>{req.type}</span>
                  </div>
                  <p className="text-[12px] text-[#605E5C] dark:text-white/60 mb-1">{req.reason}</p>
                  <div className="flex items-center gap-3 text-[11px] text-[#605E5C] dark:text-white/50">
                    <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{req.email}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(req.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                  </div>
                </div>
                <div className="shrink-0">
                  {req.status === "pending" ? (
                    <div className="flex gap-1.5">
                      <button onClick={() => handleAction(req.id, "approved")} className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#107C10]/10 text-[#107C10] hover:bg-[#107C10]/20 transition-colors flex items-center gap-1"><Check className="w-3 h-3" /> Approve</button>
                      <button onClick={() => handleAction(req.id, "rejected")} className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#A4262C]/10 text-[#A4262C] hover:bg-[#A4262C]/20 transition-colors flex items-center gap-1"><X className="w-3 h-3" /> Reject</button>
                    </div>
                  ) : (
                    <span className={`px-2 py-1 rounded-[4px] text-[10px] font-bold ${req.status === "approved" ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#A4262C]/10 text-[#A4262C]"} uppercase`}>{req.status}</span>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
