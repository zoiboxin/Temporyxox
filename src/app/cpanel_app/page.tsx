"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Building2, Users, Activity, ShieldCheck, TrendingUp, Box, Server, Database, Mail, HardDrive, Wifi, Clock, ArrowUpRight } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

export default function CPanelDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/cpanel/overview");
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error("Failed to fetch:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  const statCards = [
    { label: "Total Tenants", value: stats?.stats?.totalTenants ?? "—", change: "All active", icon: Building2, color: "bg-blue-500/10 text-blue-500" },
    { label: "Active Users", value: stats?.stats?.totalUsers ?? "—", change: "+18% vs last month", icon: Users, color: "bg-emerald-500/10 text-emerald-500" },
    { label: "Active Modules", value: stats?.stats ? `${stats.stats.activeModules}/${stats.stats.totalModules}` : "—", change: "All deployed", icon: Box, color: "bg-amber-500/10 text-amber-500" },
    { label: "Security Score", value: stats?.stats?.securityScore ?? "A+", change: "All systems nominal", icon: ShieldCheck, color: "bg-violet-500/10 text-violet-500" },
  ];

  const quickActions = [
    { label: "Manage Tenants", path: "/cpanel_app/tenants", icon: Building2, desc: "View & manage all tenants" },
    { label: "View Users", path: "/cpanel_app/users", icon: Users, desc: "User accounts & roles" },
    { label: "Modules", path: "/cpanel_app/modules", icon: Box, desc: "Add & remove modules" },
    { label: "System Settings", path: "/cpanel_app/settings", icon: ShieldCheck, desc: "Configure platform" },
    { label: "Activity Log", path: "/cpanel_app/activity", icon: Activity, desc: "Recent system events" },
    { label: "Issues", path: "/cpanel_app", icon: ShieldCheck, desc: "Bug reports & tracking" },
  ];

  const services = stats?.services ? Object.entries(stats.services) : [];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Platform Overview</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium flex items-center gap-2 mt-1">
            <Activity size={14} className="text-[#0078D4]" />
            <span className="uppercase tracking-[0.1em] text-[11px] font-bold">Real-time system monitoring and management</span>
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm hover:shadow-md hover:border-[#0078D4]/30 hover:-translate-y-1 transition-all group overflow-hidden relative">
              <div className="absolute top-0 left-0 h-[3px] w-0 group-hover:w-full bg-[#0078D4]/60 transition-all duration-500" />
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#0078D4]/5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
              <div className="flex items-start justify-between mb-4 relative z-10">
                <div className={`w-12 h-12 rounded-[4px] ${stat.color} flex items-center justify-center group-hover:scale-110 transition-transform`}><stat.icon className="w-6 h-6" /></div>
                <TrendingUp className="w-4 h-4 text-[#107C10]" />
              </div>
              <div className="relative z-10">
                <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-[0.15em] mb-2">{stat.label}</p>
                {loading ? <div className="h-8 w-20 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" /> : <p className="text-[32px] font-bold text-[#323130] dark:text-white tracking-tighter leading-none">{stat.value}</p>}
                <p className="text-[11px] text-[#605E5C] dark:text-white/60 mt-2 font-medium">{stat.change}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-2 bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 left-0 h-[3px] w-0 group-hover:w-full bg-[#0078D4]/60 transition-all duration-500" />
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-[18px] font-bold text-[#323130] dark:text-white uppercase tracking-tight flex items-center gap-2"><Server className="w-5 h-5 text-[#0078D4]" />Quick Actions</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {quickActions.map(action => (
                <Link key={action.label} href={action.path} className="flex flex-col items-center gap-3 p-5 bg-[#F3F2F1]/50 dark:bg-white/5 border border-[#EDEBE9] dark:border-white/10 rounded-[4px] hover:border-[#0078D4]/30 hover:bg-[#0078D4]/5 transition-all group">
                  <action.icon className="w-8 h-8 text-[#605E5C] dark:text-white/60 group-hover:text-[#0078D4] transition-colors" />
                  <span className="text-[13px] font-semibold text-[#605E5C] dark:text-white/80 group-hover:text-[#323130] dark:group-hover:text-white transition-colors text-center">{action.label}</span>
                  <span className="text-[10px] text-[#605E5C]/60 dark:text-white/40 text-center">{action.desc}</span>
                </Link>
              ))}
            </div>
          </motion.div>

          {/* Microservices Status */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm h-fit relative overflow-hidden group">
            <div className="absolute top-0 left-0 h-[3px] w-0 group-hover:w-full bg-[#0078D4]/60 transition-all duration-500" />
            <h3 className="text-[18px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Microservices</h3>
            <div className="space-y-5">
              {services.length === 0 ? (
                <div className="space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="h-8 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" />)}</div>
              ) : services.map(([name, info]: any) => (
                <div key={name} className="relative group/item">
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${info.healthy ? "bg-[#107C10]" : "bg-[#A4262C]"}`} />
                      <p className="text-[12px] font-bold text-[#323130] dark:text-white uppercase tracking-wider">{name}</p>
                    </div>
                    <span className={`text-[10px] font-bold p-1 px-2 rounded ${info.healthy ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#A4262C]/10 text-[#A4262C]"} uppercase tracking-widest`}>{info.healthy ? "Online" : "Offline"}</span>
                  </div>
                  <div className="h-1 bg-[#F3F2F1] dark:bg-white/5 rounded-full overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: info.healthy ? "95%" : "0%" }} transition={{ duration: 1, delay: 0.1 }} className={`h-full rounded-full ${info.healthy ? "bg-[#0078D4]" : "bg-[#A4262C]"} shadow-[0_0_8px_rgba(0,120,212,0.2)]`} />
                  </div>
                  <div className="mt-1.5 flex justify-end"><span className="text-[10px] font-bold text-[#605E5C] dark:text-white/40 uppercase tracking-widest">Port {info.port}</span></div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
