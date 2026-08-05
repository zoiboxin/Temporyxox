"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { FileText, TrendingUp, Eye, MousePointerClick, BarChart3, Megaphone } from "lucide-react";

const mockReports = [
  { id: "1", name: "Spring Launch 2025", impressions: 4520, clicks: 234, ctr: 5.2, conversions: 12, location: "signin_page" },
  { id: "2", name: "Product Demo Video", impressions: 3120, clicks: 189, ctr: 6.1, conversions: 8, location: "signup_page" },
  { id: "3", name: "Enterprise Plan Promo", impressions: 1890, clicks: 78, ctr: 4.1, conversions: 3, location: "signin_page" },
  { id: "4", name: "Holiday Special", impressions: 5600, clicks: 312, ctr: 5.6, conversions: 15, location: "signup_page" },
];

export default function CampaignReportsPage() {
  const totalImpressions = mockReports.reduce((s, c) => s + c.impressions, 0);
  const totalClicks = mockReports.reduce((s, c) => s + c.clicks, 0);
  const totalConversions = mockReports.reduce((s, c) => s + c.conversions, 0);
  const avgCtr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(1) : "0";

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Campaign Reports</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><BarChart3 size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Performance analytics across all campaigns</span></p></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[{ label: "Total Impressions", value: totalImpressions.toLocaleString(), icon: Eye, color: "bg-[#0078D4]/10 text-[#0078D4]" }, { label: "Total Clicks", value: totalClicks.toLocaleString(), icon: MousePointerClick, color: "bg-[#107C10]/10 text-[#107C10]" }, { label: "Avg CTR", value: `${avgCtr}%`, icon: TrendingUp, color: "bg-[#5C2D91]/10 text-[#5C2D91]" }, { label: "Conversions", value: totalConversions, icon: Megaphone, color: "bg-[#D83B01]/10 text-[#D83B01]" }].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"><div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div><p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p><p className="text-[24px] font-bold text-[#323130] dark:text-white">{s.value}</p></motion.div>
          ))}
        </div>
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider"><th className="px-4 py-3 font-bold">Campaign</th><th className="px-4 py-3 font-bold">Location</th><th className="px-4 py-3 font-bold">Impressions</th><th className="px-4 py-3 font-bold">Clicks</th><th className="px-4 py-3 font-bold">CTR</th><th className="px-4 py-3 font-bold">Conversions</th></tr></thead>
            <tbody>{mockReports.map(c => (
              <tr key={c.id} className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors">
                <td className="px-4 py-3 font-semibold text-[#323130] dark:text-white">{c.name}</td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#F3F2F1] dark:bg-white/5 text-[#605E5C] font-mono">{c.location}</span></td>
                <td className="px-4 py-3 font-bold text-[#323130] dark:text-white">{c.impressions.toLocaleString()}</td>
                <td className="px-4 py-3 font-bold text-[#323130] dark:text-white">{c.clicks}</td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#107C10]/10 text-[#107C10]">{c.ctr}%</span></td>
                <td className="px-4 py-3 font-bold text-[#323130] dark:text-white">{c.conversions}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
