"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import {
  BarChart3,
  Eye,
  Heart,
  TrendingUp,
  FileText,
  Clock,
  Download,
  Star,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: "draft" | "published";
  views: number;
  likes: number;
  readTime: number;
  date: string;
  createdAt: string;
  updatedAt: string;
  isFeatured: boolean;
  isPopular: boolean;
}

interface BlogStats {
  total: number;
  published: number;
  draft: number;
  featured: number;
  totalViews: number;
  totalLikes: number;
}

const SUMMARY_CARDS = [
  { key: "totalViews", label: "Total Views", icon: Eye, color: "#0078D4", bg: "bg-[#0078D4]/10" },
  { key: "totalLikes", label: "Total Likes", icon: Heart, color: "#A4262C", bg: "bg-[#A4262C]/10" },
  { key: "avgViews", label: "Avg Views / Post", icon: TrendingUp, color: "#107C10", bg: "bg-[#107C10]/10" },
  { key: "featured", label: "Featured Posts", icon: Star, color: "#FFB900", bg: "bg-[#FFB900]/10" },
] as const;

const CATEGORY_COLORS: Record<string, string> = {
  CRM: "#0078D4",
  HRM: "#107C10",
  ERP: "#D83B01",
  Projects: "#5C2D91",
  Finance: "#6264A7",
  Inventory: "#008272",
  Assets: "#8764B8",
  Procurement: "#CA5010",
  Engineering: "#004B8B",
  Operations: "#605E5C",
  General: "#605E5C",
};

export default function BlogReportPage() {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [stats, setStats] = useState<BlogStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cpanel/blogs", { cache: "no-store" });
      const data = await res.json();
      if (data?.success) {
        setBlogs(data.data || []);
        if (data.stats) setStats(data.stats);
      } else {
        toast.error("Failed to load blog reports");
      }
    } catch {
      toast.error("Failed to load blog reports");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  const published = blogs.filter((b) => b.status === "published");
  const totalViews = stats?.totalViews ?? blogs.reduce((s, b) => s + (b.views || 0), 0);
  const totalLikes = stats?.totalLikes ?? blogs.reduce((s, b) => s + (b.likes || 0), 0);
  const avgViews = blogs.length > 0 ? Math.round(totalViews / blogs.length) : 0;

  // Top 10 by views
  const topByViews = [...blogs].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 10);
  const maxViews = topByViews.length > 0 ? Math.max(...topByViews.map((b) => b.views || 0)) : 1;

  const mostViewed = topByViews[0];
  const topByLikes = [...blogs].sort((a, b) => (b.likes || 0) - (a.likes || 0)).slice(0, 5);
  const mostLiked = topByLikes[0];

  // Category breakdown
  const categoryMap = new Map<string, number>();
  for (const b of blogs) {
    categoryMap.set(b.category, (categoryMap.get(b.category) || 0) + 1);
  }
  const categoryBreakdown = Array.from(categoryMap.entries())
    .map(([cat, count]) => ({ cat, count }))
    .sort((a, b) => b.count - a.count);
  const maxCategoryCount = categoryBreakdown.length > 0
    ? Math.max(...categoryBreakdown.map((c) => c.count))
    : 1;

  // Recent activity
  const recentActivity = [...blogs]
    .sort((a, b) => new Date(b.updatedAt || b.date).getTime() - new Date(a.updatedAt || a.date).getTime())
    .slice(0, 6);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return iso;
    }
  };

  const formatRelative = (iso: string) => {
    try {
      const diff = Date.now() - new Date(iso).getTime();
      const days = Math.floor(diff / 86_400_000);
      if (days === 0) return "Today";
      if (days === 1) return "Yesterday";
      if (days < 7) return `${days} days ago`;
      if (days < 30) return `${Math.floor(days / 7)}w ago`;
      if (days < 365) return `${Math.floor(days / 30)}mo ago`;
      return `${Math.floor(days / 365)}y ago`;
    } catch {
      return "";
    }
  };

  const exportCsv = () => {
    const headers = ["Title", "Slug", "Category", "Status", "Views", "Likes", "ReadTime", "Featured", "Popular", "Date"];
    const rows = blogs.map((b) => [
      `"${b.title.replace(/"/g, '""')}"`,
      b.slug,
      b.category,
      b.status,
      b.views || 0,
      b.likes || 0,
      b.readTime || 0,
      b.isFeatured ? "Yes" : "No",
      b.isPopular ? "Yes" : "No",
      b.date,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `blog-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported successfully");
  };

  const summaryValue = (key: string): number => {
    if (key === "totalViews") return totalViews;
    if (key === "totalLikes") return totalLikes;
    if (key === "avgViews") return avgViews;
    if (key === "featured") return stats?.featured ?? blogs.filter((b) => b.isFeatured).length;
    return 0;
  };

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">
              Blog Reports
            </h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
              <BarChart3 size={14} className="text-[#0078D4]" />
              <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
                Analytics & performance for {blogs.length} posts
              </span>
            </p>
          </div>
          <button
            onClick={exportCsv}
            disabled={blogs.length === 0}
            className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>

        {loading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 h-24 animate-pulse" />
              ))}
            </div>
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 h-96 animate-pulse" />
          </div>
        ) : (
          <>
            {/* Summary cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {SUMMARY_CARDS.map((s, i) => (
                <motion.div
                  key={s.key}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"
                >
                  <div className={`w-10 h-10 rounded-[4px] ${s.bg} flex items-center justify-center mb-3`}>
                    <s.icon className="w-5 h-5" style={{ color: s.color }} />
                  </div>
                  <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">
                    {s.label}
                  </p>
                  <p className="text-[24px] font-bold text-[#323130] dark:text-white">
                    {summaryValue(s.key).toLocaleString()}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Most viewed & most liked */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
              {mostViewed && (
                <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <Eye className="w-4 h-4 text-[#0078D4]" />
                    <h2 className="text-[13px] font-bold text-[#323130] dark:text-white uppercase tracking-wider">
                      Most Viewed
                    </h2>
                  </div>
                  <p className="text-[15px] font-semibold text-[#323130] dark:text-white mb-1 line-clamp-1">
                    {mostViewed.title}
                  </p>
                  <div className="flex items-center gap-3 text-[12px]">
                    <span className="flex items-center gap-1 text-[#0078D4] font-bold">
                      <Eye className="w-3 h-3" /> {mostViewed.views.toLocaleString()}
                    </span>
                    <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-[#0078D4]/10 text-[#0078D4]">
                      {mostViewed.category}
                    </span>
                    <span className="text-[#605E5C] dark:text-white/50 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {mostViewed.readTime} min
                    </span>
                  </div>
                </div>
              )}
              {mostLiked && (
                <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <Heart className="w-4 h-4 text-[#A4262C]" />
                    <h2 className="text-[13px] font-bold text-[#323130] dark:text-white uppercase tracking-wider">
                      Most Liked
                    </h2>
                  </div>
                  <p className="text-[15px] font-semibold text-[#323130] dark:text-white mb-1 line-clamp-1">
                    {mostLiked.title}
                  </p>
                  <div className="flex items-center gap-3 text-[12px]">
                    <span className="flex items-center gap-1 text-[#A4262C] font-bold">
                      <Heart className="w-3 h-3" /> {mostLiked.likes}
                    </span>
                    <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-[#0078D4]/10 text-[#0078D4]">
                      {mostLiked.category}
                    </span>
                    <span className="text-[#605E5C] dark:text-white/50">
                      {formatDate(mostLiked.date)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Bar chart — views by blog (top 10) */}
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm mb-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#0078D4]" />
                  <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">
                    Views by Blog — Top 10
                  </h2>
                </div>
                <span className="text-[11px] text-[#605E5C] dark:text-white/50">
                  {published.length} published · {blogs.length - published.length} drafts
                </span>
              </div>
              <div className="space-y-3">
                {topByViews.map((b, i) => (
                  <div key={b.id} className="flex items-center gap-3">
                    <span className="text-[11px] font-bold text-[#605E5C] dark:text-white/50 w-5 text-right">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[12px] font-medium text-[#323130] dark:text-white truncate pr-3">
                          {b.title}
                          {b.isFeatured && (
                            <Star className="w-3 h-3 inline-block ml-1 fill-[#FFB900] text-[#FFB900]" />
                          )}
                        </span>
                        <span className="text-[12px] font-bold text-[#0078D4]">
                          {(b.views || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${maxViews > 0 ? ((b.views || 0) / maxViews) * 100 : 0}%` }}
                          transition={{ duration: 0.6, delay: i * 0.04 }}
                          className="h-full rounded-[4px]"
                          style={{ backgroundColor: CATEGORY_COLORS[b.category] || "#0078D4" }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {topByViews.length === 0 && (
                  <div className="text-center py-8 text-[13px] text-[#605E5C] dark:text-white/50">
                    No blog data yet
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Category breakdown */}
              <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-5">
                  <FileText className="w-4 h-4 text-[#0078D4]" />
                  <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">
                    Posts per Category
                  </h2>
                </div>
                <div className="space-y-3">
                  {categoryBreakdown.map((c, i) => (
                    <div key={c.cat} className="flex items-center gap-3">
                      <span className="text-[12px] font-semibold text-[#323130] dark:text-white w-24 truncate">
                        {c.cat}
                      </span>
                      <div className="flex-1 h-6 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${maxCategoryCount > 0 ? (c.count / maxCategoryCount) * 100 : 0}%` }}
                          transition={{ duration: 0.6, delay: i * 0.04 }}
                          className="h-full rounded-[4px] flex items-center justify-end pr-2"
                          style={{ backgroundColor: CATEGORY_COLORS[c.cat] || "#0078D4" }}
                        >
                          <span className="text-[10px] font-bold text-white">
                            {c.count}
                          </span>
                        </motion.div>
                      </div>
                    </div>
                  ))}
                  {categoryBreakdown.length === 0 && (
                    <div className="text-center py-8 text-[13px] text-[#605E5C] dark:text-white/50">
                      No categories yet
                    </div>
                  )}
                </div>
              </div>

              {/* Recent activity */}
              <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-5">
                  <Clock className="w-4 h-4 text-[#0078D4]" />
                  <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">
                    Recent Activity
                  </h2>
                </div>
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {recentActivity.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-start gap-3 py-2 border-b border-[#EDEBE9]/50 dark:border-white/5 last:border-0"
                    >
                      <div
                        className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[b.category] || "#0078D4" }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-semibold text-[#323130] dark:text-white line-clamp-1">
                          {b.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold bg-[#0078D4]/10 text-[#0078D4]">
                            {b.category}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold ${
                              b.status === "published"
                                ? "bg-[#107C10]/10 text-[#107C10]"
                                : "bg-[#D83B01]/10 text-[#D83B01]"
                            }`}
                          >
                            {b.status === "published" ? "Published" : "Draft"}
                          </span>
                          <span className="text-[10px] text-[#605E5C] dark:text-white/50">
                            {formatRelative(b.updatedAt || b.date)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {recentActivity.length === 0 && (
                    <div className="text-center py-8 text-[13px] text-[#605E5C] dark:text-white/50">
                      No recent activity
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Full data table */}
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden mt-6">
              <div className="px-4 py-3 border-b border-[#EDEBE9] dark:border-white/10">
                <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">
                  All Posts — Performance
                </h2>
              </div>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-[#FAF9F8] dark:bg-white/5 z-10">
                    <tr className="text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider border-b border-[#EDEBE9] dark:border-white/10">
                      <th className="px-4 py-3 font-bold">Post Title</th>
                      <th className="px-4 py-3 font-bold hidden md:table-cell">Category</th>
                      <th className="px-4 py-3 font-bold">Views</th>
                      <th className="px-4 py-3 font-bold hidden sm:table-cell">Likes</th>
                      <th className="px-4 py-3 font-bold hidden lg:table-cell">Read Time</th>
                      <th className="px-4 py-3 font-bold hidden lg:table-cell">Published</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...blogs]
                      .sort((a, b) => (b.views || 0) - (a.views || 0))
                      .map((b) => (
                        <tr
                          key={b.id}
                          className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors"
                        >
                          <td className="px-4 py-3 font-semibold text-[#323130] dark:text-white max-w-xs truncate">
                            {b.title}
                            {b.isFeatured && (
                              <Star className="w-3 h-3 inline-block ml-1 fill-[#FFB900] text-[#FFB900]" />
                            )}
                          </td>
                          <td className="px-4 py-3 hidden md:table-cell">
                            <span className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#0078D4]/10 text-[#0078D4]">
                              {b.category}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-[#323130] dark:text-white">
                            {(b.views || 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 hidden sm:table-cell text-[#605E5C] dark:text-white/60">
                            {b.likes}
                          </td>
                          <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 font-mono text-[11px]">
                            {b.readTime} min
                          </td>
                          <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-[11px]">
                            {formatDate(b.date)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </AdminLayout>
  );
}
