"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { FileText, Save, Settings as SettingsIcon, Globe } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function BlogSettingsPage() {
  const [settings, setSettings] = useState({ blogTitle: "OryxOS Blog", blogDescription: "Insights, guides, and product updates", postsPerPage: 9, allowComments: true, requireCommentApproval: true, enableRSS: true, defaultCategory: "General", autoTweet: false, featuredImageRequired: true });

  const toggle = (k: string) => setSettings(prev => ({ ...prev, [k]: !prev[k] }));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Blog Settings</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><SettingsIcon size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Configure blog display and publishing</span></p></div>
        <div className="max-w-2xl space-y-6">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><FileText className="w-5 h-5 text-[#0078D4]" />General</h2>
            <div className="space-y-4">
              <div><label className="text-[13px] font-bold block mb-1">Blog Title</label><input value={settings.blogTitle} onChange={e => setSettings({ ...settings, blogTitle: e.target.value })} className="cpanel-input w-full" /></div>
              <div><label className="text-[13px] font-bold block mb-1">Blog Description</label><textarea value={settings.blogDescription} onChange={e => setSettings({ ...settings, blogDescription: e.target.value })} rows={2} className="cpanel-input w-full" style={{ height: "auto", minHeight: "60px", paddingTop: "8px" }} /></div>
              <div className="grid grid-cols-2 gap-4"><div><label className="text-[13px] font-bold block mb-1">Posts Per Page</label><input type="number" value={settings.postsPerPage} onChange={e => setSettings({ ...settings, postsPerPage: parseInt(e.target.value) || 9 })} className="cpanel-input w-full" /></div><div><label className="text-[13px] font-bold block mb-1">Default Category</label><select value={settings.defaultCategory} onChange={e => setSettings({ ...settings, defaultCategory: e.target.value })} className="cpanel-input w-full"><option>General</option><option>AI & Automation</option><option>Operations</option><option>Engineering</option></select></div></div>
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Comments & Publishing</h2>
            <div className="space-y-1">
              {[{ k: "allowComments", l: "Allow Comments", d: "Enable comments on blog posts" }, { k: "requireCommentApproval", l: "Require Comment Approval", d: "Comments need admin approval before display" }, { k: "enableRSS", l: "Enable RSS Feed", d: "Generate /blog/rss.xml" }, { k: "autoTweet", l: "Auto-Post to Twitter", d: "Tweet new posts automatically" }, { k: "featuredImageRequired", l: "Featured Image Required", d: "Force posts to have a featured image" }].map(t => (
                <div key={t.k} className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">{t.l}</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">{t.d}</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings[t.k]} onChange={() => toggle(t.k)} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              ))}
            </div>
          </div>
          <div className="flex justify-end"><button onClick={() => toast.success("Blog settings saved!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold flex items-center gap-2 shadow-md"><Save className="w-4 h-4" /> Save Settings</button></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
