"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { BarChart3, Eye, Clock, TrendingUp, FileText, Star } from "lucide-react";

const mockStats = [
  { id: "1", title: "How AI is Transforming Business Operations", views: 1247, avgReadTime: "6:32", category: "AI & Automation", published: "2025-01-15" },
  { id: "2", title: "The Complete Guide to CRM Implementation", views: 892, avgReadTime: "8:45", category: "CRM", published: "2025-01-10" },
  { id: "3", title: "5 Financial Reporting Mistakes", views: 634, avgReadTime: "4:12", category: "Finance", published: "2025-01-05" },
  { id: "4", title: "Building a Remote-First Culture", views: 445, avgReadTime: "5:23", category: "Culture", published: "2024-11-28" },
  { id: "5", title: "Inventory Management: Spreadsheets to Automation", views: 312, avgReadTime: "7:15", category: "Inventory", published: "2024-11-20" },
];

export default function BlogReportPage() {
  const totalViews = mockStats.reduce((s, p) => s + p.views, 0);
  const avgViews = Math.round(totalViews / mockStats.length);

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Blog Reports</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><BarChart3 size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Analytics and performance for blog posts</span></p></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[{ label: "Total Views", value: totalViews.toLocaleString(), icon: Eye, color: "bg-[#0078D4]/10 text-[#0078D4]" }, { label: "Avg Views/Post", value: avgViews.toLocaleString(), icon: TrendingUp, color: "bg-[#107C10]/10 text-[#107C10]" }, { label: "Total Posts", value: mockStats.length, icon: FileText, color: "bg-[#5C2D91]/10 text-[#5C2D91]" }, { label: "Avg Read Time", value: "6:25", icon: Clock, color: "bg-[#D83B01]/10 text-[#D83B01]" }].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"><div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div><p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p><p className="text-[24px] font-bold text-[#323130] dark:text-white">{s.value}</p></motion.div>
          ))}
        </div>
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider"><th className="px-4 py-3 font-bold">Post Title</th><th className="px-4 py-3 font-bold hidden md:table-cell">Category</th><th className="px-4 py-3 font-bold">Views</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Avg Read Time</th><th className="px-4 py-3 font-bold hidden lg:table-cell">Published</th></tr></thead>
            <tbody>{mockStats.map(p => (
              <tr key={p.id} className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors">
                <td className="px-4 py-3 font-semibold text-[#323130] dark:text-white max-w-xs truncate">{p.title}</td>
                <td className="px-4 py-3 hidden md:table-cell"><span className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#0078D4]/10 text-[#0078D4]">{p.category}</span></td>
                <td className="px-4 py-3 font-bold text-[#323130] dark:text-white">{p.views.toLocaleString()}</td>
                <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 font-mono">{p.avgReadTime}</td>
                <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-xs">{p.published}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
