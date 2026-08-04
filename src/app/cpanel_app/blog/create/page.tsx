"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { FileText, Plus, Save, Eye, Image as ImageIcon, Tag, Clock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function CreateBlogPage() {
  const [post, setPost] = useState({
    title: "", slug: "", category: "General", excerpt: "", content: "", tags: "", readTime: 5, isFeatured: false, status: "draft",
  });

  const generateSlug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Create Blog Post</h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1">Write and publish a new blog article</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => toast.success("Draft saved!")} className="border border-[#EDEBE9] dark:border-white/10 text-[#605E5C] dark:text-white/60 px-4 py-2.5 rounded-[4px] text-sm font-medium hover:bg-[#F3F2F1] transition-colors">Save Draft</button>
            <button onClick={() => toast.success("Blog post published!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2"><Save className="w-4 h-4" /> Publish</button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main editor */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <div className="space-y-4">
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Title</label><input value={post.title} onChange={e => setPost({ ...post, title: e.target.value, slug: generateSlug(e.target.value) })} placeholder="Enter blog post title..." className="cpanel-input w-full text-[16px] font-semibold" /></div>
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Slug</label><div className="flex items-center gap-2"><span className="text-[#605E5C] text-sm font-mono">/blog/</span><input value={post.slug} onChange={e => setPost({ ...post, slug: e.target.value })} placeholder="url-slug" className="cpanel-input flex-1 font-mono" /></div></div>
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Excerpt</label><textarea value={post.excerpt} onChange={e => setPost({ ...post, excerpt: e.target.value })} placeholder="Short summary that appears in blog cards..." rows={2} className="cpanel-input w-full" style={{ height: "auto", minHeight: "60px", paddingTop: "8px" }} /></div>
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Content (HTML/Markdown)</label><textarea value={post.content} onChange={e => setPost({ ...post, content: e.target.value })} placeholder="<h2>Introduction</h2><p>Write your blog content here...</p>" rows={12} className="cpanel-input w-full font-mono text-[12px]" style={{ height: "auto", minHeight: "300px", paddingTop: "8px" }} /></div>
              </div>
            </div>
          </div>

          {/* Sidebar settings */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4">Post Settings</h2>
              <div className="space-y-4">
                <div><label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">Category</label><select value={post.category} onChange={e => setPost({ ...post, category: e.target.value })} className="cpanel-input w-full"><option>General</option><option>AI & Automation</option><option>Operations</option><option>Engineering</option><option>Sales & CRM</option><option>People & HR</option><option>ERP & Supply</option></select></div>
                <div><label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">Tags (comma-separated)</label><input value={post.tags} onChange={e => setPost({ ...post, tags: e.target.value })} placeholder="AI, automation, guide" className="cpanel-input w-full" /></div>
                <div><label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">Read Time (minutes)</label><input type="number" value={post.readTime} onChange={e => setPost({ ...post, readTime: parseInt(e.target.value) || 5 })} className="cpanel-input w-full" /></div>
                <div className="flex items-center justify-between py-2"><div><p className="text-[12px] font-semibold text-[#323130] dark:text-white">Featured Post</p><p className="text-[10px] text-[#605E5C] dark:text-white/50">Show in featured section</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={post.isFeatured} onChange={() => setPost({ ...post, isFeatured: !post.isFeatured })} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4">Featured Image</h2>
              <div className="w-full h-32 border-2 border-dashed border-[#EDEBE9] dark:border-white/10 rounded-[4px] flex items-center justify-center bg-[#F3F2F1]/50 dark:bg-white/5 mb-3"><ImageIcon className="w-8 h-8 text-[#605E5C]/40" /></div>
              <button onClick={() => toast.info("Image upload coming soon")} className="w-full bg-[#0078D4] hover:bg-[#005A9E] text-white py-2 rounded-[4px] text-xs font-semibold transition-colors flex items-center justify-center gap-2"><Plus className="w-3.5 h-3.5" /> Upload Image</button>
            </div>

            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4">Status</h2>
              <select value={post.status} onChange={e => setPost({ ...post, status: e.target.value })} className="cpanel-input w-full"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select>
            </div>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
