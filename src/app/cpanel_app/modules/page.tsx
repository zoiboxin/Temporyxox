"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Box, Server, Database, Cpu, CheckCircle2, ArrowUpRight, TrendingUp } from "lucide-react";
import { useState, useEffect } from "react";
import { MODULES } from "@/lib/modules";

export default function ModulesPage() {
  const [services, setServices] = useState<Record<string, any>>({});

  useEffect(() => {
    fetch("/api/cpanel/overview").then(r => r.json()).then(d => setServices(d.services || {})).catch(() => {});
  }, []);

  const microservices = [
    { name: "HR Service", port: 3010, db: "hr.db", tables: 5, icon: "Users", color: "#107C10" },
    { name: "CRM Service", port: 3011, db: "crm.db", tables: 4, icon: "Contact", color: "#0078D4" },
    { name: "ERP Service", port: 3012, db: "erp.db", tables: 4, icon: "Package", color: "#D83B01" },
    { name: "Projects Service", port: 3013, db: "projects.db", tables: 3, icon: "KanbanSquare", color: "#5C2D91" },
    { name: "Finance Service", port: 3014, db: "finance.db", tables: 3, icon: "Wallet", color: "#008575" },
    { name: "Notification Service", port: 3001, db: "in-memory", tables: 0, icon: "Bell", color: "#FFB900" },
    { name: "Messaging Service", port: 3003, db: "in-memory", tables: 0, icon: "MessagesSquare", color: "#6264A7" },
  ];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Modules & Microservices</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Server size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">7 microservices with individual databases</span></p>
        </div>

        {/* Microservices Architecture */}
        <div className="mb-8">
          <h2 className="text-[18px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4 flex items-center gap-2"><Server className="w-5 h-5 text-[#0078D4]" />Microservices Architecture</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {microservices.map((svc, i) => {
              const serviceKey = svc.name.toLowerCase().includes("hr") ? "hr" : svc.name.toLowerCase().includes("crm") ? "crm" : svc.name.toLowerCase().includes("erp") ? "erp" : svc.name.toLowerCase().includes("projects") ? "projects" : svc.name.toLowerCase().includes("finance") ? "finance" : svc.name.toLowerCase().includes("notification") ? "notification" : "messaging";
              const healthy = services[serviceKey]?.healthy ?? false;
              return (
                <motion.div key={svc.name} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-5 shadow-sm hover:shadow-md hover:border-[#0078D4]/30 transition-all group">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-11 h-11 rounded-[4px] flex items-center justify-center" style={{ backgroundColor: `${svc.color}15` }}><Server className="w-5 h-5" style={{ color: svc.color }} /></div>
                    <span className={`px-2 py-1 rounded-[4px] text-[10px] font-bold ${healthy ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#A4262C]/10 text-[#A4262C]"} uppercase tracking-wider`}>{healthy ? "Online" : "Offline"}</span>
                  </div>
                  <h3 className="text-[14px] font-bold text-[#323130] dark:text-white mb-1">{svc.name}</h3>
                  <div className="space-y-1 text-[11px] text-[#605E5C] dark:text-white/60">
                    <p className="flex items-center gap-2"><Database className="w-3 h-3" /> Port: <span className="font-mono font-bold">{svc.port}</span></p>
                    <p className="flex items-center gap-2"><Box className="w-3 h-3" /> Database: <span className="font-mono">{svc.db}</span></p>
                    {svc.tables > 0 && <p className="flex items-center gap-2"><Cpu className="w-3 h-3" /> Tables: <span className="font-bold">{svc.tables}</span></p>}
                  </div>
                  <div className="mt-3 h-1 bg-[#F3F2F1] dark:bg-white/5 rounded-full overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: healthy ? "95%" : "0%" }} transition={{ duration: 1, delay: i * 0.1 }} className="h-full rounded-full" style={{ backgroundColor: svc.color }} />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Module Catalog */}
        <div>
          <h2 className="text-[18px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4 flex items-center gap-2"><Box className="w-5 h-5 text-[#0078D4]" />Application Modules</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {MODULES.map((mod, i) => (
              <motion.div key={mod.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm hover:shadow-md hover:border-[#0078D4]/30 transition-all">
                <div className="w-10 h-10 rounded-[4px] flex items-center justify-center mb-3" style={{ backgroundColor: `${mod.color}15` }}><Box className="w-5 h-5" style={{ color: mod.color }} /></div>
                <h3 className="text-[13px] font-bold text-[#323130] dark:text-white">{mod.label}</h3>
                <p className="text-[11px] text-[#605E5C] dark:text-white/60 mt-0.5 line-clamp-2">{mod.description}</p>
                <div className="mt-3 flex items-center justify-between"><span className="px-2 py-0.5 rounded-[4px] text-[9px] font-bold bg-[#107C10]/10 text-[#107C10] uppercase">Active</span><CheckCircle2 className="w-3.5 h-3.5 text-[#107C10]" /></div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
