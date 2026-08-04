"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Database, Download, Upload, Clock, Check, AlertTriangle, RotateCcw, HardDrive } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function BackupPage() {
  const [backups] = useState([
    { id: "1", name: "Full Backup — 2025-02-10", size: "245 MB", type: "automatic", status: "completed", createdAt: "2025-02-10 03:00" },
    { id: "2", name: "Full Backup — 2025-02-09", size: "242 MB", type: "automatic", status: "completed", createdAt: "2025-02-09 03:00" },
    { id: "3", name: "Manual Backup — Pre-update", size: "238 MB", type: "manual", status: "completed", createdAt: "2025-02-08 14:30" },
    { id: "4", name: "Full Backup — 2025-02-08", size: "235 MB", type: "automatic", status: "completed", createdAt: "2025-02-08 03:00" },
    { id: "5", name: "Full Backup — 2025-02-07", size: "230 MB", type: "automatic", status: "failed", createdAt: "2025-02-07 03:00" },
  ]);

  const [autoBackup, setAutoBackup] = useState(true);
  const [backupFrequency, setBackupFrequency] = useState("daily");
  const [retentionDays, setRetentionDays] = useState(30);

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Backup & Recovery</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Database size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Manage database backups and restore points</span></p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Settings */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Backup Settings</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between py-2">
                  <div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">Automatic Backups</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">Run backups on schedule</p></div>
                  <label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={autoBackup} onChange={() => setAutoBackup(!autoBackup)} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label>
                </div>
                {autoBackup && <>
                  <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Frequency</label><select value={backupFrequency} onChange={e => setBackupFrequency(e.target.value)} className="cpanel-input w-full"><option value="hourly">Hourly</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select></div>
                  <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Retention (days)</label><input type="number" value={retentionDays} onChange={e => setRetentionDays(parseInt(e.target.value) || 30)} className="cpanel-input w-full" /></div>
                </>}
                <button onClick={() => toast.success("Backup settings saved!")} className="w-full bg-[#0078D4] hover:bg-[#005A9E] text-white py-2.5 rounded-[4px] text-sm font-semibold transition-colors">Save Settings</button>
              </div>
            </div>

            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Quick Actions</h2>
              <div className="space-y-3">
                <button onClick={() => toast.success("Backup started! Check progress below.")} className="w-full flex items-center gap-3 p-3 rounded-[4px] border border-[#EDEBE9] dark:border-white/10 hover:bg-[#0078D4]/5 hover:border-[#0078D4]/30 transition-all"><Download className="w-5 h-5 text-[#0078D4]" /><div className="text-left"><p className="text-[13px] font-semibold text-[#323130] dark:text-white">Create Backup Now</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">Full database snapshot</p></div></button>
                <button onClick={() => toast.info("Upload backup file coming soon")} className="w-full flex items-center gap-3 p-3 rounded-[4px] border border-[#EDEBE9] dark:border-white/10 hover:bg-[#107C10]/5 hover:border-[#107C10]/30 transition-all"><Upload className="w-5 h-5 text-[#107C10]" /><div className="text-left"><p className="text-[13px] font-semibold text-[#323130] dark:text-white">Restore from File</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">Upload a backup file</p></div></button>
              </div>
            </div>

            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4">Storage</h2>
              <div className="space-y-3">
                <div className="flex items-center gap-3"><HardDrive className="w-5 h-5 text-[#0078D4]" /><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">Total Backups</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">{backups.length} snapshots · 1.2 GB</p></div></div>
                <div className="h-2 bg-[#F3F2F1] dark:bg-white/5 rounded-full overflow-hidden"><div className="h-full bg-[#0078D4] rounded-full" style={{ width: "35%" }} /></div>
                <p className="text-[10px] text-[#605E5C] dark:text-white/50">1.2 GB of 5 GB used (23%)</p>
              </div>
            </div>
          </div>

          {/* Right: Backup History */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-[#EDEBE9] dark:border-white/10 flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Backup History</h2>
                <span className="text-[11px] text-[#605E5C] dark:text-white/60">{backups.length} backups</span>
              </div>
              <div className="divide-y divide-[#EDEBE9]/50 dark:divide-white/5">
                {backups.map(backup => (
                  <div key={backup.id} className="px-6 py-4 flex items-center gap-4 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors group">
                    <div className={`w-10 h-10 rounded-[4px] flex items-center justify-center shrink-0 ${backup.status === "completed" ? "bg-[#107C10]/10" : "bg-[#A4262C]/10"}`}>
                      {backup.status === "completed" ? <Check className="w-5 h-5 text-[#107C10]" /> : <AlertTriangle className="w-5 h-5 text-[#A4262C]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-[13px] font-semibold text-[#323130] dark:text-white">{backup.name}</p>
                        <span className={`px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold uppercase ${backup.type === "automatic" ? "bg-[#0078D4]/10 text-[#0078D4]" : "bg-[#5C2D91]/10 text-[#5C2D91]"}`}>{backup.type}</span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-[#605E5C] dark:text-white/50">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{backup.createdAt}</span>
                        <span>· {backup.size}</span>
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => toast.info(`Downloading ${backup.name}...`)} className="p-2 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#0078D4]" title="Download"><Download className="w-4 h-4" /></button>
                      <button onClick={() => toast.info(`Restoring from ${backup.name}...`)} className="p-2 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#FFB900]" title="Restore"><RotateCcw className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
