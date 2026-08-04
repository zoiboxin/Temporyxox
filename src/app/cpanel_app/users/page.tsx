"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, Search, MoreVertical, Mail, Shield, CheckCircle2, Clock } from "lucide-react";

const ROLE_COLORS: Record<string, string> = { owner: "#5C2D91", admin: "#0078D4", manager: "#107C10", member: "#605E5C", viewer: "#605E5C" };

export default function UsersPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => { fetch("/api/cpanel/users").then(r => r.json()).then(d => setData(d)).finally(() => setLoading(false)); }, []);

  const items = (data?.items || []).filter((u: any) => !search || u.name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">User Management</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Users size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Manage all platform users</span></p>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          {[{ label: "Total Users", value: data?.stats?.total ?? "—", icon: Users, color: "bg-blue-500/10 text-blue-500" }, { label: "Active", value: data?.stats?.active ?? "—", icon: CheckCircle2, color: "bg-emerald-500/10 text-emerald-500" }, { label: "Admins", value: data?.stats?.admins ?? "—", icon: Shield, color: "bg-violet-500/10 text-violet-500" }].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm">
              <div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div>
              <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p>
              <p className="text-[24px] font-bold text-[#323130] dark:text-white">{loading ? "—" : s.value}</p>
            </motion.div>
          ))}
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" />
        </div>

        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                <th className="px-4 py-3 font-bold">User</th><th className="px-4 py-3 font-bold">Role</th><th className="px-4 py-3 font-bold hidden md:table-cell">Tenant</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Status</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Last Login</th>
              </tr></thead>
              <tbody>
                {loading ? [1,2,3,4,5].map(i => <tr key={i} className="border-b border-[#EDEBE9]/50 dark:border-white/5"><td colSpan={5} className="px-4 py-4"><div className="h-5 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" /></td></tr>)
                : items.map((u: any) => (
                  <tr key={u.id} className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#0078D4] flex items-center justify-center text-white text-xs font-bold shrink-0">{u.name?.charAt(0)?.toUpperCase() || "U"}</div>
                        <div><p className="font-semibold text-[#323130] dark:text-white">{u.name}</p><p className="text-[11px] text-[#605E5C] flex items-center gap-1"><Mail className="w-3 h-3" />{u.email}</p></div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold capitalize" style={{ backgroundColor: `${ROLE_COLORS[u.role] || "#605E5C"}15`, color: ROLE_COLORS[u.role] || "#605E5C" }}>{u.role}</span></td>
                    <td className="px-4 py-3 hidden md:table-cell text-[#605E5C] dark:text-white/60">{u.tenantName}</td>
                    <td className="px-4 py-3 hidden lg:table-cell"><span className="flex items-center gap-1.5 text-xs"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: u.status === "active" ? "#107C10" : "#A4262C" }} /><span className="capitalize">{u.status}</span></span></td>
                    <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-xs">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Never"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
