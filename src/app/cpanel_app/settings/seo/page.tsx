"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Search, Globe, FileText, Image as ImageIcon, Save, Eye } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function SEOSettingsPage() {
  const [seo, setSeo] = useState({
    metaTitle: "OryxOS — Intelligent Workspace Platform",
    metaDescription: "All-in-one SaaS platform with CRM, HRM, project management, and more. Built for modern teams.",
    metaKeywords: "OryxOS, SaaS, CRM, HRM, ERP, Project Management, Business Platform",
    ogTitle: "OryxOS — Run Your Entire Business",
    ogDescription: "Unify CRM, HR, Finance, Projects, and Collaboration in one AI-powered platform.",
    ogImage: "",
    twitterCard: "summary_large_image",
    canonicalUrl: "https://oryxos.com",
    robotsTxt: "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /cpanel_app/",
    sitemapEnabled: true,
    googleAnalytics: "",
    googleSearchConsole: "",
  });

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">SEO Settings</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Search size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Configure meta tags, social sharing, and search optimization</span></p>
        </div>

        <div className="max-w-3xl space-y-6">
          {/* Meta Tags */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><FileText className="w-5 h-5 text-[#0078D4]" />Meta Tags</h2>
            <div className="space-y-4">
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Meta Title</label><p className="text-[11px] text-[#605E5C] dark:text-white/50 mb-2">{seo.metaTitle.length}/60 characters</p><input value={seo.metaTitle} onChange={e => setSeo({ ...seo, metaTitle: e.target.value })} className="cpanel-input w-full" /></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Meta Description</label><p className="text-[11px] text-[#605E5C] dark:text-white/50 mb-2">{seo.metaDescription.length}/160 characters</p><textarea value={seo.metaDescription} onChange={e => setSeo({ ...seo, metaDescription: e.target.value })} rows={2} className="cpanel-input w-full" style={{ height: "auto", minHeight: "60px", paddingTop: "8px" }} /></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Meta Keywords</label><input value={seo.metaKeywords} onChange={e => setSeo({ ...seo, metaKeywords: e.target.value })} className="cpanel-input w-full" /></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Canonical URL</label><input value={seo.canonicalUrl} onChange={e => setSeo({ ...seo, canonicalUrl: e.target.value })} className="cpanel-input w-full" /></div>
            </div>
          </div>

          {/* Social Sharing */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Globe className="w-5 h-5 text-[#0078D4]" />Social Sharing (Open Graph)</h2>
            <div className="space-y-4">
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">OG Title</label><input value={seo.ogTitle} onChange={e => setSeo({ ...seo, ogTitle: e.target.value })} className="cpanel-input w-full" /></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">OG Description</label><textarea value={seo.ogDescription} onChange={e => setSeo({ ...seo, ogDescription: e.target.value })} rows={2} className="cpanel-input w-full" style={{ height: "auto", minHeight: "60px", paddingTop: "8px" }} /></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">OG Image URL</label><div className="flex gap-2"><input value={seo.ogImage} onChange={e => setSeo({ ...seo, ogImage: e.target.value })} placeholder="https://..." className="cpanel-input flex-1" /><button onClick={() => toast.info("Image upload coming soon")} className="px-4 bg-[#0078D4] text-white rounded-[4px] text-xs font-semibold hover:bg-[#005A9E]"><ImageIcon className="w-4 h-4" /></button></div></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Twitter Card Type</label><select value={seo.twitterCard} onChange={e => setSeo({ ...seo, twitterCard: e.target.value })} className="cpanel-input w-full"><option value="summary">Summary</option><option value="summary_large_image">Summary with Large Image</option></select></div>
            </div>
          </div>

          {/* Search Engine */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Search className="w-5 h-5 text-[#0078D4]" />Search Engine</h2>
            <div className="space-y-4">
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Google Analytics ID</label><input value={seo.googleAnalytics} onChange={e => setSeo({ ...seo, googleAnalytics: e.target.value })} placeholder="G-XXXXXXXXXX" className="cpanel-input w-full font-mono" /></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Google Search Console Verification</label><input value={seo.googleSearchConsole} onChange={e => setSeo({ ...seo, googleSearchConsole: e.target.value })} placeholder="google-site-verification=..." className="cpanel-input w-full font-mono" /></div>
              <div className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">Enable Sitemap</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">Auto-generate /sitemap.xml</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={seo.sitemapEnabled} onChange={() => setSeo({ ...seo, sitemapEnabled: !seo.sitemapEnabled })} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
            </div>
          </div>

          {/* robots.txt */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">robots.txt</h2>
            <textarea value={seo.robotsTxt} onChange={e => setSeo({ ...seo, robotsTxt: e.target.value })} rows={5} className="cpanel-input w-full font-mono" style={{ height: "auto", minHeight: "100px", paddingTop: "8px" }} />
          </div>

          <div className="flex justify-end">
            <button onClick={() => toast.success("SEO settings saved!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2 shadow-md"><Save className="w-4 h-4" /> Save SEO Settings</button>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
