"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Palette, Upload, Image as ImageIcon, Check, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function BrandingPage() {
  const [form, setForm] = useState({
    app_name: "ORYXOS",
    app_description: "All-in-one SaaS platform with CRM, HRM, project management, and more.",
    logo_url: "",
    favicon_url: "/favicon.ico",
    primary_color: "#0078D4",
    accent_color: "#6366f1",
  });

  const handleSave = () => {
    toast.success("Branding settings saved successfully!");
  };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Branding</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
            <Palette size={14} className="text-[#0078D4]" />
            <span className="uppercase tracking-[0.1em] text-[11px] font-bold">Customize app title, logo, favicon, and colors</span>
          </p>
        </div>

        <div className="max-w-3xl space-y-6">
          {/* App Identity */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">App Identity</h2>
            <div className="space-y-5">
              <div>
                <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-2">App Name</label>
                <p className="text-[11px] text-[#605E5C] dark:text-white/50 mb-2">The name displayed in the sidebar, browser tab, and auth pages</p>
                <input value={form.app_name} onChange={e => setForm({ ...form, app_name: e.target.value })} className="cpanel-input w-full" />
              </div>
              <div>
                <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-2">App Description</label>
                <p className="text-[11px] text-[#605E5C] dark:text-white/50 mb-2">Meta description used for SEO and social sharing</p>
                <textarea value={form.app_description} onChange={e => setForm({ ...form, app_description: e.target.value })} rows={2} className="cpanel-input w-full" style={{ height: "auto", minHeight: "60px", paddingTop: "8px" }} />
              </div>
            </div>
          </div>

          {/* Logo Upload */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Logo</h2>
            <div className="flex items-start gap-6">
              <div className="w-24 h-24 border-2 border-dashed border-[#EDEBE9] dark:border-white/10 rounded-[4px] flex items-center justify-center bg-[#F3F2F1]/50 dark:bg-white/5">
                {form.logo_url ? <img src={form.logo_url} alt="Logo" className="w-full h-full object-contain rounded-[4px]" /> : <ImageIcon className="w-8 h-8 text-[#605E5C]/40" />}
              </div>
              <div className="flex-1">
                <p className="text-[13px] font-medium text-[#323130] dark:text-white mb-2">Upload Logo</p>
                <p className="text-[11px] text-[#605E5C] dark:text-white/50 mb-3">Recommended: 256x256px PNG or SVG. Max 2MB.</p>
                <div className="flex gap-3">
                  <button onClick={() => toast.info("File upload coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2 rounded-[4px] text-xs font-semibold transition-colors flex items-center gap-2">
                    <Upload className="w-3.5 h-3.5" /> Upload Logo
                  </button>
                  {form.logo_url && <button onClick={() => { setForm({ ...form, logo_url: "" }); toast.success("Logo removed"); }} className="border border-[#EDEBE9] dark:border-white/10 text-[#605E5C] dark:text-white/60 px-4 py-2 rounded-[4px] text-xs font-medium hover:bg-[#F3F2F1] transition-colors">Remove</button>}
                </div>
              </div>
            </div>
          </div>

          {/* Favicon */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Favicon</h2>
            <div className="flex items-start gap-6">
              <div className="w-16 h-16 border-2 border-dashed border-[#EDEBE9] dark:border-white/10 rounded-[4px] flex items-center justify-center bg-[#F3F2F1]/50 dark:bg-white/5">
                <img src={form.favicon_url} alt="Favicon" className="w-8 h-8 object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />
              </div>
              <div className="flex-1">
                <p className="text-[13px] font-medium text-[#323130] dark:text-white mb-2">Upload Favicon</p>
                <p className="text-[11px] text-[#605E5C] dark:text-white/50 mb-3">Recommended: 32x32px or 16x16px ICO or PNG.</p>
                <button onClick={() => toast.info("File upload coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2 rounded-[4px] text-xs font-semibold transition-colors flex items-center gap-2">
                  <Upload className="w-3.5 h-3.5" /> Upload Favicon
                </button>
              </div>
            </div>
          </div>

          {/* Color Theme */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Color Theme</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-2">Primary Color</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={form.primary_color} onChange={e => setForm({ ...form, primary_color: e.target.value })} className="w-12 h-10 rounded-[4px] border border-[#EDEBE9] cursor-pointer" />
                  <input value={form.primary_color} onChange={e => setForm({ ...form, primary_color: e.target.value })} className="cpanel-input flex-1 font-mono" />
                </div>
              </div>
              <div>
                <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-2">Accent Color</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={form.accent_color} onChange={e => setForm({ ...form, accent_color: e.target.value })} className="w-12 h-10 rounded-[4px] border border-[#EDEBE9] cursor-pointer" />
                  <input value={form.accent_color} onChange={e => setForm({ ...form, accent_color: e.target.value })} className="cpanel-input flex-1 font-mono" />
                </div>
              </div>
            </div>
          </div>

          {/* Preview */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Preview</h2>
            <div className="flex items-center gap-3 p-4 bg-[#0078D4] rounded-[4px]" style={{ backgroundColor: form.primary_color }}>
              <div className="w-8 h-8 rounded-[4px] flex items-center justify-center bg-white/20 backdrop-blur">
                {form.logo_url ? <img src={form.logo_url} alt="" className="w-full h-full object-contain rounded-[4px]" /> : <span className="text-white font-bold text-sm">{form.app_name.charAt(0)}</span>}
              </div>
              <span className="text-white font-bold text-[16px] tracking-tight">{form.app_name.slice(0, -2)}<span className="opacity-70">{form.app_name.slice(-2)}</span></span>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button onClick={handleSave} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2 shadow-md">
              <Save className="w-4 h-4" /> Save All Changes
            </button>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
