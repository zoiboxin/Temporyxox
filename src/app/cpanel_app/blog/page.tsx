"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  FileText,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  Star,
  Heart,
  TrendingUp,
  Clock,
  AlertCircle,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  readTime: number;
  imageUrl: string;
  authorName: string;
  isFeatured: boolean;
  isPopular: boolean;
  status: "draft" | "published";
  views: number;
  likes: number;
  date: string;
  updatedAt: string;
}

interface BlogStats {
  total: number;
  published: number;
  draft: number;
  featured: number;
  totalViews: number;
  totalLikes: number;
}

const STATUS_FILTERS = ["all", "published", "draft"] as const;
const CATEGORY_FILTERS = [
  "All",
  "CRM",
  "HRM",
  "ERP",
  "Projects",
  "Finance",
  "Inventory",
  "Assets",
  "Procurement",
  "Engineering",
  "General",
];

const STAT_CARDS = [
  { key: "total", label: "Total Blogs", icon: FileText, color: "#0078D4", bg: "bg-[#0078D4]/10" },
  { key: "published", label: "Published", icon: TrendingUp, color: "#107C10", bg: "bg-[#107C10]/10" },
  { key: "draft", label: "Drafts", icon: Clock, color: "#D83B01", bg: "bg-[#D83B01]/10" },
  { key: "featured", label: "Featured", icon: Star, color: "#FFB900", bg: "bg-[#FFB900]/10" },
  { key: "totalViews", label: "Total Views", icon: Eye, color: "#5C2D91", bg: "bg-[#5C2D91]/10" },
  { key: "totalLikes", label: "Total Likes", icon: Heart, color: "#A4262C", bg: "bg-[#A4262C]/10" },
] as const;

export default function BlogDashboardPage() {
  const router = useRouter();
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [stats, setStats] = useState<BlogStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cpanel/blogs", { cache: "no-store" });
      const data = await res.json();
      if (data?.success) {
        setBlogs(data.data || []);
        if (data.stats) setStats(data.stats);
      } else {
        toast.error("Failed to load blogs");
      }
    } catch {
      toast.error("Failed to load blogs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  const filtered = blogs.filter((b) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      b.title.toLowerCase().includes(q) ||
      b.excerpt.toLowerCase().includes(q) ||
      b.authorName.toLowerCase().includes(q) ||
      b.tags.some((t) => t.toLowerCase().includes(q));
    const matchStatus =
      statusFilter === "all" || b.status === statusFilter;
    const matchCategory =
      categoryFilter === "All" ||
      b.category.toLowerCase() === categoryFilter.toLowerCase();
    return matchSearch && matchStatus && matchCategory;
  });

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/cpanel/blogs/${deleteId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data?.success) {
        toast.success("Blog deleted successfully");
        setBlogs((prev) => prev.filter((b) => b.id !== deleteId));
        setStats((prev) =>
          prev
            ? {
                ...prev,
                total: prev.total - 1,
                published: prev.published - (blogs.find((b) => b.id === deleteId)?.status === "published" ? 1 : 0),
                draft: prev.draft - (blogs.find((b) => b.id === deleteId)?.status === "draft" ? 1 : 0),
                featured: prev.featured - (blogs.find((b) => b.id === deleteId)?.isFeatured ? 1 : 0),
                totalViews: prev.totalViews - (blogs.find((b) => b.id === deleteId)?.views || 0),
                totalLikes: prev.totalLikes - (blogs.find((b) => b.id === deleteId)?.likes || 0),
              }
            : prev
        );
      } else {
        toast.error(data?.error || "Delete failed");
      }
    } catch {
      toast.error("Delete failed");
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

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

  const statValue = (key: string): number => {
    if (!stats) return 0;
    return (stats as Record<string, number>)[key] ?? 0;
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
              Blog Management
            </h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
              <FileText size={14} className="text-[#0078D4]" />
              <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
                {stats ? `${stats.total} posts · ${stats.published} published · ${stats.draft} drafts` : "Loading posts…"}
              </span>
            </p>
          </div>
          <button
            onClick={() => router.push("/cpanel_app/blog/create")}
            className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Create Blog
          </button>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          {STAT_CARDS.map((s, i) => (
            <motion.div
              key={s.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-3 shadow-sm"
            >
              <div className={`w-8 h-8 rounded-[4px] ${s.bg} flex items-center justify-center mb-2`}>
                <s.icon className="w-4 h-4" style={{ color: s.color }} />
              </div>
              <p className="text-[10px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                {s.label}
              </p>
              <p className="text-[20px] font-bold text-[#323130] dark:text-white mt-0.5">
                {statValue(s.key).toLocaleString()}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Search + filters */}
        <div className="flex flex-col md:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, author, or tag…"
              className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] transition-colors"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] min-w-[140px]"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s} value={s}>
                {s === "all" ? "All Statuses" : s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] min-w-[140px]"
          >
            {CATEGORY_FILTERS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-12 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" />
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {!loading && filtered.length === 0 && (
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-12 text-center">
            <div className="w-14 h-14 mx-auto rounded-[4px] bg-[#F3F2F1] dark:bg-white/5 flex items-center justify-center mb-4">
              <FileText className="w-6 h-6 text-[#605E5C]" />
            </div>
            <h3 className="text-[16px] font-bold text-[#323130] dark:text-white mb-1">
              No blog posts found
            </h3>
            <p className="text-[12px] text-[#605E5C] dark:text-white/60 mb-4">
              {blogs.length === 0
                ? "Get started by creating your first blog post."
                : "Try adjusting your search or filters."}
            </p>
            {blogs.length === 0 && (
              <button
                onClick={() => router.push("/cpanel_app/blog/create")}
                className="inline-flex items-center gap-2 bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2 rounded-[4px] text-sm font-semibold"
              >
                <Plus className="w-4 h-4" /> Create Blog
              </button>
            )}
          </div>
        )}

        {/* Blog table */}
        {!loading && filtered.length > 0 && (
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider bg-[#FAF9F8] dark:bg-white/5">
                    <th className="px-4 py-3 font-bold">Title</th>
                    <th className="px-4 py-3 font-bold hidden md:table-cell">Category</th>
                    <th className="px-4 py-3 font-bold hidden lg:table-cell">Author</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold hidden sm:table-cell">Views</th>
                    <th className="px-4 py-3 font-bold hidden sm:table-cell">Likes</th>
                    <th className="px-4 py-3 font-bold hidden lg:table-cell">Date</th>
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((blog, i) => (
                    <motion.tr
                      key={blog.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.02 }}
                      className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative w-10 h-10 rounded-[4px] overflow-hidden bg-[#F3F2F1] dark:bg-white/5 flex-shrink-0">
                            {blog.imageUrl ? (
                               
                              <img
                                src={blog.imageUrl}
                                alt={blog.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = "none";
                                }}
                              />
                            ) : (
                              <FileText className="w-5 h-5 m-auto text-[#605E5C]/50" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <button
                              onClick={() => router.push(`/cpanel_app/blog/edit/${blog.id}`)}
                              className="text-[13px] font-semibold text-[#323130] dark:text-white hover:text-[#0078D4] transition-colors text-left line-clamp-1 max-w-xs"
                              title={blog.title}
                            >
                              {blog.title}
                            </button>
                            <p className="text-[10px] text-[#605E5C] dark:text-white/50 line-clamp-1 max-w-xs">
                              {blog.excerpt}
                            </p>
                          </div>
                          {blog.isFeatured && (
                            <Star className="w-3.5 h-3.5 fill-[#FFB900] text-[#FFB900] flex-shrink-0" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-[#0078D4]/10 text-[#0078D4]">
                          {blog.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-[#605E5C] dark:text-white/60 text-[12px]">
                        {blog.authorName}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold ${
                            blog.status === "published"
                              ? "bg-[#107C10]/10 text-[#107C10]"
                              : "bg-[#D83B01]/10 text-[#D83B01]"
                          }`}
                        >
                          {blog.status === "published" ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span className="flex items-center gap-1 text-[12px] font-semibold text-[#323130] dark:text-white">
                          <Eye className="w-3 h-3 text-[#605E5C]" />
                          {blog.views.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span className="flex items-center gap-1 text-[12px] font-semibold text-[#323130] dark:text-white">
                          <Heart className="w-3 h-3 text-[#605E5C]" />
                          {blog.likes}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-[11px] text-[#605E5C] dark:text-white/60">
                        {formatDate(blog.date)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => router.push(`/cpanel_app/blog/edit/${blog.id}`)}
                            className="p-1.5 rounded-[4px] text-[#0078D4] hover:bg-[#0078D4]/10 transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteId(blog.id)}
                            className="p-1.5 rounded-[4px] text-[#A4262C] hover:bg-[#A4262C]/10 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3 border-t border-[#EDEBE9] dark:border-white/10 text-[11px] text-[#605E5C] dark:text-white/60 flex items-center justify-between">
              <span>Showing {filtered.length} of {blogs.length} posts</span>
              <span className="flex items-center gap-1">
                <Star className="w-3 h-3 fill-[#FFB900] text-[#FFB900]" />
                Featured posts appear first
              </span>
            </div>
          </div>
        )}
      </motion.div>

      {/* Delete confirmation modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-[#252423] rounded-[4px] shadow-xl max-w-md w-full p-6"
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-[4px] bg-[#A4262C]/10 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-5 h-5 text-[#A4262C]" />
              </div>
              <div>
                <h3 className="text-[16px] font-bold text-[#323130] dark:text-white">
                  Delete this blog post?
                </h3>
                <p className="text-[12px] text-[#605E5C] dark:text-white/60 mt-1">
                  This action cannot be undone. The blog post, including all its
                  views and likes, will be permanently removed.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeleteId(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-[4px] text-sm font-medium border border-[#EDEBE9] dark:border-white/10 text-[#605E5C] dark:text-white/70 hover:bg-[#F3F2F1] dark:hover:bg-white/5 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 rounded-[4px] text-sm font-semibold bg-[#A4262C] hover:bg-[#7A1F26] text-white transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {deleting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Deleting…
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AdminLayout>
  );
}
