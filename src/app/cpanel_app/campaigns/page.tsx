"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Megaphone, Plus, Image as ImageIcon, Video, FileText, Clock, TrendingUp, Eye } from "lucide-react";
import { toast } from "sonner";

export default function CampaignsPage() {
  const campaigns = [
    { id: "1", name: "Spring Launch 2025", type: "image", status: "active", location: "signin_page", impressions: 4520, clicks: 234, companyName: "OryxOS" },
    { id: "2", name: "Product Demo Video", type: "video", status: "active", location: "signup_page", impressions: 3120, clicks: 189, companyName: "OryxOS" },
    { id: "3", name: "Enterprise Plan Promo", type: "image", status: "paused", location: "signin_page", impressions: 1890, clicks: 78, companyName: "OryxOS Enterprise" },
    { id: "4", name: "Holiday Special", type: "image", status: "ended", location: "signup_page", impressions: 5600, clicks: 312, companyName: "OryxOS" },
  ];

  const TYPE_ICONS: Record<string, any> = { image: ImageIcon, video: Video, text: FileText };
  const STATUS_COLORS: Record<string, string> = { active: "#107C10", paused: "#FFB900", ended: "#605E5C" };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Campaigns</h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Megaphone size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{campaigns.length} campaigns · {campaigns.filter(c => c.status === "active").length} active</span></p>
          </div>
          <button onClick={() => toast.info("Campaign builder coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2"><Plus className="w-4 h-4" /> New Campaign</button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[{ label: "Total Impressions", value: "15,130", icon: Eye, color: "bg-blue-500/10 text-blue-500" }, { label: "Total Clicks", value: "813", icon: TrendingUp, color: "bg-emerald-500/10 text-emerald-500" }, { label: "CTR", value: "5.4%", icon: Megaphone, color: "bg-amber-500/10 text-amber-500" }, { label: "Active Campaigns", value: "2", icon: Clock, color: "bg-violet-500/10 text-violet-500" }].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm">
              <div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div>
              <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p>
              <p className="text-[24px] font-bold text-[#323130] dark:text-white">{s.value}</p>
            </motion.div>
          ))}
        </div>

        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                <th className="px-4 py-3 font-bold">Campaign</th><th className="px-4 py-3 font-bold">Type</th><th className="px-4 py-3 font-bold">Status</th><th className="px-4 py-3 font-bold hidden md:table-cell">Location</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Impressions</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Clicks</th><th className="px-4 py-3 font-bold hidden lg:table-cell">CTR</th>
              </tr></thead>
              <tbody>
                {campaigns.map(c => {
                  const Icon = TYPE_ICONS[c.type] || FileText;
                  const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(1) : "0";
                  return (
                    <tr key={c.id} className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group">
                      <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-[4px] bg-[#0078D4]/10 flex items-center justify-center shrink-0"><Icon className="w-4 h-4 text-[#0078D4]" /></div><div><p className="font-semibold text-[#323130] dark:text-white">{c.name}</p><p className="text-[11px] text-[#605E5C]">{c.companyName}</p></div></div></td>
                      <td className="px-4 py-3"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#F3F2F1] dark:bg-white/5 text-[#605E5C] dark:text-white/60 uppercase">{c.type}</span></td>
                      <td className="px-4 py-3"><span className="flex items-center gap-1.5 text-xs"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[c.status] }} /><span className="capitalize">{c.status}</span></span></td>
                      <td className="px-4 py-3 hidden md:table-cell text-[#605E5C] dark:text-white/60 font-mono text-xs">{c.location}</td>
                      <td className="px-4 py-3 hidden lg:table-cell text-[#323130] dark:text-white font-bold">{c.impressions.toLocaleString()}</td>
                      <td className="px-4 py-3 hidden lg:table-cell text-[#323130] dark:text-white font-bold">{c.clicks}</td>
                      <td className="px-4 py-3 hidden lg:table-cell"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#107C10]/10 text-[#107C10]">{ctr}%</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
