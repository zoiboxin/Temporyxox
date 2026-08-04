"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Star, Save, Settings as SettingsIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function ReviewSettingsPage() {
  const [settings, setSettings] = useState({ autoApprove: false, minRating: 4, showOnLanding: true, maxReviewsLanding: 6, requirePurchase: false, allowAnonymous: true, enablePhotos: false, enableResponse: true });

  const toggle = (k: string) => setSettings(prev => ({ ...prev, [k]: !prev[k] }));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Review Settings</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><SettingsIcon size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Configure review display and moderation</span></p></div>
        <div className="max-w-2xl space-y-6">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Star className="w-5 h-5 text-[#0078D4]" />Moderation</h2>
            <div className="space-y-1">
              {[{ k: "autoApprove", l: "Auto-Approve Reviews", d: "Publish reviews without admin approval" }, { k: "requirePurchase", l: "Require Purchase", d: "Only allow reviews from paying customers" }, { k: "allowAnonymous", l: "Allow Anonymous", d: "Let users submit reviews without name" }].map(t => (
                <div key={t.k} className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">{t.l}</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">{t.d}</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings[t.k]} onChange={() => toggle(t.k)} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              ))}
              <div><label className="text-[13px] font-bold block mb-1 mt-4">Minimum Rating for Display</label><select value={settings.minRating} onChange={e => setSettings({ ...settings, minRating: parseInt(e.target.value) })} className="cpanel-input w-full"><option value={1}>1+ stars</option><option value={2}>2+ stars</option><option value={3}>3+ stars</option><option value={4}>4+ stars</option><option value={5}>5 stars only</option></select></div>
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Display</h2>
            <div className="space-y-1">
              {[{ k: "showOnLanding", l: "Show on Landing Page", d: "Display reviews in the testimonials section" }, { k: "enablePhotos", l: "Enable Review Photos", d: "Allow customers to attach photos" }, { k: "enableResponse", l: "Enable Responses", d: "Allow admins to respond to reviews" }].map(t => (
                <div key={t.k} className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">{t.l}</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">{t.d}</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings[t.k]} onChange={() => toggle(t.k)} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              ))}
              <div><label className="text-[13px] font-bold block mb-1 mt-4">Max Reviews on Landing</label><input type="number" value={settings.maxReviewsLanding} onChange={e => setSettings({ ...settings, maxReviewsLanding: parseInt(e.target.value) || 6 })} className="cpanel-input w-full" /></div>
            </div>
          </div>
          <div className="flex justify-end"><button onClick={() => toast.success("Review settings saved!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold flex items-center gap-2 shadow-md"><Save className="w-4 h-4" /> Save Settings</button></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
