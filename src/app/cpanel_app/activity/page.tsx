"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Activity, Clock, User, Globe, Shield, Database, Cpu } from "lucide-react";
import { useState, useEffect } from "react";

const ACTION_COLORS: Record<string, string> = {
  login: "#0078D4", logout: "#605E5C", create: "#107C10", update: "#FFB900", delete: "#A4262C", register: "#5C2D91",
};
const ACTION_ICONS: Record<string, string> = { login: "🔐", logout: "🚪", create: "➕", update: "✏️", delete: "🗑️", register: "👤" };

export default function ActivityPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetch("/api/cpanel/activity-log").then(r => r.json()).then(d => setData(d)).finally(() => setLoading(false)); }, []);

  const items = data?.items || [];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Activity Log</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Activity size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Recent system events and audit trail</span></p>
        </div>

        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EDEBE9] dark:border-white/10 flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Recent Events</h2>
            <span className="text-[11px] text-[#605E5C] dark:text-white/60">{items.length} events</span>
          </div>
          <div className="divide-y divide-[#EDEBE9]/50 dark:divide-white/5">
            {loading ? [1,2,3,4,5,6,7,8].map(i => <div key={i} className="px-6 py-4 flex items-center gap-4"><div className="w-10 h-10 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" /><div className="flex-1 space-y-2"><div className="h-4 bg-[#F3F2F1] dark:bg-white/5 rounded w-1/3 animate-pulse" /><div className="h-3 bg-[#F3F2F1] dark:bg-white/5 rounded w-1/4 animate-pulse" /></div></div>)
            : items.length === 0 ? <div className="px-6 py-12 text-center text-[#605E5C]">No activity recorded yet</div>
            : items.map((item: any) => (
              <div key={item.id} className="px-6 py-4 flex items-start gap-4 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors">
                <div className="w-10 h-10 rounded-[4px] flex items-center justify-center text-lg shrink-0" style={{ backgroundColor: `${ACTION_COLORS[item.action] || "#605E5C"}15` }}>{ACTION_ICONS[item.action] || "📋"}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-bold text-[#323130] dark:text-white capitalize">{item.action}</span>
                    {item.resource && <span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold bg-[#0078D4]/10 text-[#0078D4] uppercase">{item.resource}</span>}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-[#605E5C] dark:text-white/60">
                    <span className="flex items-center gap-1"><User className="w-3 h-3" />{item.userName}</span>
                    {item.ip && <span className="flex items-center gap-1"><Globe className="w-3 h-3" />{item.ip}</span>}
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(item.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
