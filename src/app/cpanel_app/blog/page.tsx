"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { FileText, Plus, Search, Clock, Eye, Edit, Trash2, Star } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function BlogDashboardPage() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/blogs").then(r => r.json()).then(d => { setBlogs(d.data || []); }).finally(() => setLoading(false));
  }, []);

  const filtered = blogs.filter(b => !search || b.title?.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Blog Management</h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><FileText size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{blogs.length} published posts</span></p>
          </div>
          <button onClick={() => toast.info("Blog editor coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2"><Plus className="w-4 h-4" /> New Post</button>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search blog posts..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? [1,2,3,4,5,6].map(i => <div key={i} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"><div className="h-32 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse mb-3" /><div className="h-4 bg-[#F3F2F1] dark:bg-white/5 rounded w-3/4 animate-pulse mb-2" /><div className="h-3 bg-[#F3F2F1] dark:bg-white/5 rounded w-1/2 animate-pulse" /></div>)
          : filtered.map((blog, i) => (
            <motion.div key={blog.id || i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm hover:shadow-md hover:border-[#0078D4]/30 transition-all group overflow-hidden">
              <div className="h-32 bg-gradient-to-br from-[#0078D4]/10 to-[#6366f1]/10 flex items-center justify-center"><FileText className="w-8 h-8 text-[#0078D4]/30" /></div>
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2"><span className="px-2 py-0.5 rounded-[4px] text-[9px] font-bold bg-[#0078D4]/10 text-[#0078D4]">{blog.category || "General"}</span>{blog.isFeatured && <Star className="w-3 h-3 fill-[#FFB900] text-[#FFB900]" />}</div>
                <h3 className="text-[14px] font-bold text-[#323130] dark:text-white mb-1 line-clamp-2">{blog.title}</h3>
                <p className="text-[11px] text-[#605E5C] dark:text-white/60 line-clamp-2 mb-3">{blog.excerpt}</p>
                <div className="flex items-center justify-between text-[10px] text-[#605E5C] dark:text-white/50">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{blog.readTime || 5} min</span>
                  <span>{blog.authorName || "ORYXOS Team"}</span>
                </div>
                <div className="mt-3 pt-3 border-t border-[#EDEBE9]/50 dark:border-white/5 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => toast.info("Edit coming soon")} className="flex-1 py-1.5 text-[11px] font-medium text-[#0078D4] hover:bg-[#0078D4]/5 rounded-[4px] flex items-center justify-center gap-1"><Edit className="w-3 h-3" /> Edit</button>
                  <button onClick={() => toast.info("Delete coming soon")} className="py-1.5 px-2 text-[11px] font-medium text-[#A4262C] hover:bg-[#A4262C]/5 rounded-[4px]"><Trash2 className="w-3 h-3" /></button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
