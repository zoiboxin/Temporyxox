"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Settings, Lock, Globe, Bell, Database, Search, Zap, Shield, Palette, Server, HardDrive, Wifi } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("general");

  const tabs = [
    { id: "general", label: "General", icon: Settings },
    { id: "security", label: "Security", icon: Lock },
    { id: "performance", label: "Performance", icon: Zap },
    { id: "seo", label: "SEO", icon: Search },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "backup", label: "Backup", icon: Database },
    { id: "regional", label: "Regional", icon: Globe },
    { id: "branding", label: "Branding", icon: Palette },
  ];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">System Settings</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Settings size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Configure platform-wide settings</span></p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Tabs sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-2 shadow-sm sticky top-0">
              {tabs.map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-[13px] font-medium transition-colors ${activeTab === tab.id ? "bg-[#0078D4] text-white" : "text-[#605E5C] dark:text-white/60 hover:bg-[#F3F2F1] dark:hover:bg-white/5"}`}>
                  <tab.icon className="w-4 h-4 shrink-0" />{tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="lg:col-span-3">
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              {activeTab === "general" && (
                <div className="space-y-6">
                  <h2 className="text-[18px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">General Settings</h2>
                  {[
                    { label: "App Name", value: "ORYXOS", desc: "Platform display name" },
                    { label: "App Description", value: "All-in-one SaaS platform", desc: "Meta description for SEO" },
                    { label: "Support Email", value: "support@oryxos.com", desc: "Customer support email address" },
                    { label: "Default Language", value: "English", desc: "Default platform language" },
                  ].map(field => (
                    <div key={field.label}>
                      <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">{field.label}</label>
                      <p className="text-[11px] text-[#605E5C] dark:text-white/50 mb-2">{field.desc}</p>
                      <input defaultValue={field.value} className="cpanel-input w-full" />
                    </div>
                  ))}
                  <button onClick={() => toast.success("Settings saved")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-6 py-2.5 rounded-[4px] text-sm font-semibold transition-colors">Save Changes</button>
                </div>
              )}
              {activeTab === "security" && (
                <div className="space-y-6">
                  <h2 className="text-[18px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Security Settings</h2>
                  {[
                    { label: "Require Email Verification", desc: "Force new users to verify email before login", enabled: true },
                    { label: "Two-Factor Authentication", desc: "Require 2FA for admin accounts", enabled: true },
                    { label: "IP Whitelist", desc: "Only allow access from whitelisted IPs", enabled: false },
                    { label: "Session Timeout", desc: "Auto-logout after inactivity (minutes)", enabled: true, value: "30" },
                    { label: "Rate Limiting", desc: "Limit API requests per minute", enabled: true, value: "100" },
                    { label: "Audit Logging", desc: "Log all user actions for compliance", enabled: true },
                  ].map(s => (
                    <div key={s.label} className="flex items-center justify-between py-3 border-b border-[#EDEBE9]/50 dark:border-white/5">
                      <div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">{s.label}</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">{s.desc}</p></div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked={s.enabled} className="sr-only peer" />
                        <div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
                      </label>
                    </div>
                  ))}
                </div>
              )}
              {activeTab === "performance" && (
                <div className="space-y-6">
                  <h2 className="text-[18px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Performance</h2>
                  <div className="grid grid-cols-2 gap-4">
                    {[{ label: "Cache Driver", value: "Memory", icon: HardDrive }, { label: "Queue Driver", value: "In-Memory", icon: Server }, { label: "DB Connection Pool", value: "5", icon: Database }, { label: "Max Upload Size", value: "50MB", icon: HardDrive }].map(s => (
                      <div key={s.label} className="border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4">
                        <div className="flex items-center gap-2 mb-2"><s.icon className="w-4 h-4 text-[#0078D4]" /><span className="text-[11px] font-bold text-[#605E5C] uppercase tracking-wider">{s.label}</span></div>
                        <p className="text-[16px] font-bold text-[#323130] dark:text-white">{s.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {(activeTab === "seo" || activeTab === "notifications" || activeTab === "backup" || activeTab === "regional" || activeTab === "branding") && (
                <div className="space-y-6">
                  <h2 className="text-[18px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">{tabs.find(t => t.id === activeTab)?.label} Settings</h2>
                  <div className="text-center py-12"><Settings className="w-12 h-12 text-[#605E5C]/30 mx-auto mb-3" /><p className="text-sm text-[#605E5C]">This section is configurable. Full implementation coming soon.</p></div>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
