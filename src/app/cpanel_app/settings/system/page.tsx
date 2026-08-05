"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Monitor, Cpu, HardDrive, Server, Database, Wifi, Activity, Zap, Clock, Check } from "lucide-react";
import { useState, useEffect } from "react";

export default function SystemInfoPage() {
  const [services, setServices] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/cpanel/overview").then(r => r.json()).then(d => { setServices(d.services || {}); }).finally(() => setLoading(false));
  }, []);

  const systemInfo = [
    { label: "Platform", value: "OryxOS v2.4.0", icon: Monitor },
    { label: "Framework", value: "Next.js 16.1.1", icon: Server },
    { label: "Runtime", value: "Bun 1.2.x", icon: Zap },
    { label: "Database", value: "SQLite (multi-service)", icon: Database },
    { label: "Node.js", value: "v22.x", icon: Cpu },
    { label: "Storage", value: "Local filesystem", icon: HardDrive },
  ];

  const serviceList = Object.entries(services);

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">System Information</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Monitor size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">View server info and system health</span></p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* System Info */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Server className="w-5 h-5 text-[#0078D4]" />System Details</h2>
            <div className="space-y-3">
              {systemInfo.map(info => (
                <div key={info.label} className="flex items-center gap-3 py-2 border-b border-[#EDEBE9]/50 dark:border-white/5 last:border-0">
                  <div className="w-9 h-9 rounded-[4px] bg-[#0078D4]/10 flex items-center justify-center shrink-0"><info.icon className="w-4 h-4 text-[#0078D4]" /></div>
                  <div className="flex-1"><p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">{info.label}</p><p className="text-[13px] font-semibold text-[#323130] dark:text-white font-mono">{info.value}</p></div>
                </div>
              ))}
            </div>
          </div>

          {/* Microservices Health */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Activity className="w-5 h-5 text-[#0078D4]" />Microservices Health</h2>
            {loading ? <div className="space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" />)}</div> : (
              <div className="space-y-3">
                {serviceList.map(([name, info]: any) => (
                  <div key={name} className="flex items-center gap-3 py-2 border-b border-[#EDEBE9]/50 dark:border-white/5 last:border-0">
                    <div className={`w-9 h-9 rounded-[4px] flex items-center justify-center shrink-0 ${info.healthy ? "bg-[#107C10]/10" : "bg-[#A4262C]/10"}`}>
                      {info.healthy ? <Check className="w-4 h-4 text-[#107C10]" /> : <Activity className="w-4 h-4 text-[#A4262C]" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2"><p className="text-[13px] font-semibold text-[#323130] dark:text-white capitalize">{name}</p><span className="text-[10px] font-mono text-[#605E5C] dark:text-white/50">:{info.port}</span></div>
                      <p className="text-[11px] text-[#605E5C] dark:text-white/50">{info.healthy ? "Online" : "Offline"} · {info.uptime ? `${Math.floor(info.uptime / 60)}min uptime` : ""}</p>
                    </div>
                    <div className={`px-2 py-1 rounded-[4px] text-[10px] font-bold ${info.healthy ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#A4262C]/10 text-[#A4262C]"} uppercase`}>{info.healthy ? "Healthy" : "Down"}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Performance Metrics */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm lg:col-span-2">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Zap className="w-5 h-5 text-[#0078D4]" />Performance Metrics</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Avg Response Time", value: "45ms", icon: Activity, color: "text-[#107C10]" },
                { label: "Memory Usage", value: "2.4 GB", icon: HardDrive, color: "text-[#0078D4]" },
                { label: "CPU Usage", value: "12%", icon: Cpu, color: "text-[#5C2D91]" },
                { label: "Active Connections", value: "47", icon: Wifi, color: "text-[#D83B01]" },
              ].map(m => (
                <div key={m.label} className="border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4">
                  <m.icon className={`w-6 h-6 ${m.color} mb-2`} />
                  <p className="text-[20px] font-bold text-[#323130] dark:text-white">{m.value}</p>
                  <p className="text-[10px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">{m.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
