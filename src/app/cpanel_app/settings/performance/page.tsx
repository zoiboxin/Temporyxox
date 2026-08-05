"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Zap, Save, Cpu, HardDrive, Server, Database, Gauge } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function PerformanceSettingsPage() {
  const [settings, setSettings] = useState({ cacheDriver: "memory", cacheTtl: 3600, queueDriver: "memory", dbPoolMax: 5, dbPoolTimeout: 15, maxUploadSize: 50, compressionEnabled: true, lazyLoading: true, cdnEnabled: false, cdnUrl: "", imageOptimization: true, minifyAssets: true });

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Performance Settings</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Zap size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Optimize caching, uploads, and asset delivery</span></p></div>
        <div className="max-w-3xl space-y-6">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Database className="w-5 h-5 text-[#0078D4]" />Caching</h2>
            <div className="space-y-4">
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Cache Driver</label><select value={settings.cacheDriver} onChange={e => setSettings({ ...settings, cacheDriver: e.target.value })} className="cpanel-input w-full"><option value="memory">In-Memory</option><option value="redis">Redis</option><option value="file">File System</option></select></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Cache TTL (seconds)</label><input type="number" value={settings.cacheTtl} onChange={e => setSettings({ ...settings, cacheTtl: parseInt(e.target.value) || 3600 })} className="cpanel-input w-full" /></div>
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Database className="w-5 h-5 text-[#0078D4]" />Database</h2>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Connection Pool Max</label><input type="number" value={settings.dbPoolMax} onChange={e => setSettings({ ...settings, dbPoolMax: parseInt(e.target.value) || 5 })} className="cpanel-input w-full" /></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Pool Timeout (seconds)</label><input type="number" value={settings.dbPoolTimeout} onChange={e => setSettings({ ...settings, dbPoolTimeout: parseInt(e.target.value) || 15 })} className="cpanel-input w-full" /></div>
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Server className="w-5 h-5 text-[#0078D4]" />File Uploads</h2>
            <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Max Upload Size (MB)</label><input type="number" value={settings.maxUploadSize} onChange={e => setSettings({ ...settings, maxUploadSize: parseInt(e.target.value) || 50 })} className="cpanel-input w-full" /></div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Gauge className="w-5 h-5 text-[#0078D4]" />Optimization</h2>
            <div className="space-y-1">
              {[{ k: "compressionEnabled", l: "Gzip Compression", d: "Compress HTTP responses" }, { k: "lazyLoading", l: "Lazy Loading", d: "Defer non-critical resources" }, { k: "imageOptimization", l: "Image Optimization", d: "Auto-compress uploaded images" }, { k: "minifyAssets", l: "Minify Assets", d: "Minify CSS/JS in production" }].map(t => (
                <div key={t.k} className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">{t.l}</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">{t.d}</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings[t.k]} onChange={() => setSettings(prev => ({ ...prev, [t.k]: !prev[t.k] }))} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              ))}
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><HardDrive className="w-5 h-5 text-[#0078D4]" />CDN</h2>
            <div className="space-y-4"><div className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">Enable CDN</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">Serve static assets via CDN</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings.cdnEnabled} onChange={() => setSettings(prev => ({ ...prev, cdnEnabled: !prev.cdnEnabled }))} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              {settings.cdnEnabled && <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">CDN URL</label><input value={settings.cdnUrl} onChange={e => setSettings({ ...settings, cdnUrl: e.target.value })} placeholder="https://cdn.oryxos.com" className="cpanel-input w-full font-mono" /></div>}
            </div>
          </div>
          <div className="flex justify-end"><button onClick={() => toast.success("Performance settings saved!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold flex items-center gap-2 shadow-md"><Save className="w-4 h-4" /> Save Settings</button></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
