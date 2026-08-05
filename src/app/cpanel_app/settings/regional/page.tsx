"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Globe, Save, Clock, Languages } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function RegionalSettingsPage() {
  const [settings, setSettings] = useState({ timezone: "Asia/Qatar", dateFormat: "DD/MM/YYYY", timeFormat: "24h", language: "en", currency: "USD", currencySymbol: "$", weekStart: "sunday", numberFormat: "1,234.56" });

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Regional Settings</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Globe size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Configure timezone, language, and locale</span></p></div>
        <div className="max-w-2xl space-y-6">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Clock className="w-5 h-5 text-[#0078D4]" />Time & Date</h2>
            <div className="space-y-4">
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Timezone</label><select value={settings.timezone} onChange={e => setSettings({ ...settings, timezone: e.target.value })} className="cpanel-input w-full"><option>Asia/Qatar</option><option>Asia/Dubai</option><option>Europe/London</option><option>America/New_York</option><option>America/Los_Angeles</option><option>Asia/Tokyo</option><option>UTC</option></select></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Date Format</label><select value={settings.dateFormat} onChange={e => setSettings({ ...settings, dateFormat: e.target.value })} className="cpanel-input w-full"><option value="DD/MM/YYYY">DD/MM/YYYY</option><option value="MM/DD/YYYY">MM/DD/YYYY</option><option value="YYYY-MM-DD">YYYY-MM-DD</option></select></div>
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Time Format</label><select value={settings.timeFormat} onChange={e => setSettings({ ...settings, timeFormat: e.target.value })} className="cpanel-input w-full"><option value="24h">24-hour</option><option value="12h">12-hour (AM/PM)</option></select></div>
              </div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Week Starts On</label><select value={settings.weekStart} onChange={e => setSettings({ ...settings, weekStart: e.target.value })} className="cpanel-input w-full"><option value="sunday">Sunday</option><option value="monday">Monday</option><option value="saturday">Saturday</option></select></div>
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Languages className="w-5 h-5 text-[#0078D4]" />Language & Currency</h2>
            <div className="space-y-4">
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Default Language</label><select value={settings.language} onChange={e => setSettings({ ...settings, language: e.target.value })} className="cpanel-input w-full"><option value="en">English</option><option value="ar">Arabic</option><option value="fr">French</option><option value="es">Spanish</option><option value="de">German</option><option value="hi">Hindi</option></select></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Currency</label><select value={settings.currency} onChange={e => setSettings({ ...settings, currency: e.target.value })} className="cpanel-input w-full"><option value="USD">USD - US Dollar</option><option value="QAR">QAR - Qatari Riyal</option><option value="EUR">EUR - Euro</option><option value="GBP">GBP - British Pound</option><option value="AED">AED - UAE Dirham</option><option value="INR">INR - Indian Rupee</option></select></div>
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Currency Symbol</label><input value={settings.currencySymbol} onChange={e => setSettings({ ...settings, currencySymbol: e.target.value })} className="cpanel-input w-full" /></div>
              </div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Number Format</label><select value={settings.numberFormat} onChange={e => setSettings({ ...settings, numberFormat: e.target.value })} className="cpanel-input w-full"><option value="1,234.56">1,234.56 (US)</option><option value="1.234,56">1.234,56 (EU)</option><option value="1,23,456.78">1,23,456.78 (IN)</option></select></div>
            </div>
          </div>
          <div className="flex justify-end"><button onClick={() => toast.success("Regional settings saved!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold flex items-center gap-2 shadow-md"><Save className="w-4 h-4" /> Save Settings</button></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
