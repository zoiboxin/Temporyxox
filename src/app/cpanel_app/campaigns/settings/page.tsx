"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Save, Megaphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function CampaignSettingsPage() {
  const [settings, setSettings] = useState({ autoRotate: true, rotateInterval: 10, defaultLocation: "signin_page", allowVideo: true, maxVideoDuration: 30, defaultStatus: "active", requireApproval: true, maxCampaigns: 5 });

  const toggle = (k: string) => setSettings(prev => ({ ...prev, [k]: !prev[k] }));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Campaign Settings</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><SettingsIcon size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Configure campaign defaults and rules</span></p></div>
        <div className="max-w-2xl space-y-6">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Megaphone className="w-5 h-5 text-[#0078D4]" />Display Settings</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold">Auto-Rotate Campaigns</p><p className="text-[11px] text-[#605E5C]">Cycle through multiple campaigns automatically</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings.autoRotate} onChange={() => toggle("autoRotate")} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              {settings.autoRotate && <div><label className="text-[13px] font-bold block mb-1">Rotation Interval (seconds)</label><input type="number" value={settings.rotateInterval} onChange={e => setSettings({ ...settings, rotateInterval: parseInt(e.target.value) || 10 })} className="cpanel-input w-full" /></div>}
              <div><label className="text-[13px] font-bold block mb-1">Default Display Location</label><select value={settings.defaultLocation} onChange={e => setSettings({ ...settings, defaultLocation: e.target.value })} className="cpanel-input w-full"><option value="signin_page">Sign In Page</option><option value="signup_page">Sign Up Page</option><option value="both">Both Pages</option></select></div>
              <div><label className="text-[13px] font-bold block mb-1">Max Simultaneous Campaigns</label><input type="number" value={settings.maxCampaigns} onChange={e => setSettings({ ...settings, maxCampaigns: parseInt(e.target.value) || 5 })} className="cpanel-input w-full" /></div>
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Video Settings</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold">Allow Video Campaigns</p><p className="text-[11px] text-[#605E5C]">Enable YouTube/Vimeo video ads</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings.allowVideo} onChange={() => toggle("allowVideo")} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              {settings.allowVideo && <div><label className="text-[13px] font-bold block mb-1">Max Video Duration (seconds)</label><input type="number" value={settings.maxVideoDuration} onChange={e => setSettings({ ...settings, maxVideoDuration: parseInt(e.target.value) || 30 })} className="cpanel-input w-full" /></div>}
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Approval</h2>
            <div className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold">Require Approval</p><p className="text-[11px] text-[#605E5C]">New campaigns need admin approval before going live</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings.requireApproval} onChange={() => toggle("requireApproval")} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
          </div>
          <div className="flex justify-end"><button onClick={() => toast.success("Campaign settings saved!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold flex items-center gap-2 shadow-md"><Save className="w-4 h-4" /> Save Settings</button></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
