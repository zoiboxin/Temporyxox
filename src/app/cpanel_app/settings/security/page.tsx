"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Lock, Shield, Key, Eye, EyeOff, Save, AlertTriangle, Check, Globe } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function SecuritySettingsPage() {
  const [settings, setSettings] = useState({
    requireEmailVerification: true,
    twoFactorAuth: true,
    twoFactorAdminOnly: false,
    ipWhitelist: false,
    ipWhitelistValues: "",
    sessionTimeout: 30,
    maxLoginAttempts: 5,
    lockoutDuration: 15,
    rateLimiting: true,
    rateLimitPerMinute: 100,
    auditLogging: true,
    passwordMinLength: 8,
    passwordRequireUppercase: true,
    passwordRequireNumbers: true,
    passwordRequireSpecial: true,
    corsOrigins: "*",
    jwtExpiry: "7d",
  });

  const toggle = (key: string) => setSettings(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Security Settings</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Lock size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Configure authentication, access control, and security policies</span></p>
        </div>

        <div className="max-w-3xl space-y-6">
          {/* Authentication */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Key className="w-5 h-5 text-[#0078D4]" />Authentication</h2>
            <div className="space-y-4">
              <ToggleRow label="Require Email Verification" desc="Force new users to verify their email before first login" checked={settings.requireEmailVerification} onChange={() => toggle("requireEmailVerification")} />
              <ToggleRow label="Two-Factor Authentication" desc="Require 2FA for all user accounts" checked={settings.twoFactorAuth} onChange={() => toggle("twoFactorAuth")} />
              <ToggleRow label="2FA for Admins Only" desc="Only require 2FA for admin and super admin roles" checked={settings.twoFactorAdminOnly} onChange={() => toggle("twoFactorAdminOnly")} />
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Session Timeout (minutes)</label><input type="number" value={settings.sessionTimeout} onChange={e => setSettings({ ...settings, sessionTimeout: parseInt(e.target.value) || 30 })} className="cpanel-input w-full" /></div>
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">JWT Token Expiry</label><input value={settings.jwtExpiry} onChange={e => setSettings({ ...settings, jwtExpiry: e.target.value })} className="cpanel-input w-full" /></div>
              </div>
            </div>
          </div>

          {/* Login Security */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Shield className="w-5 h-5 text-[#0078D4]" />Login Security</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Max Login Attempts</label><input type="number" value={settings.maxLoginAttempts} onChange={e => setSettings({ ...settings, maxLoginAttempts: parseInt(e.target.value) || 5 })} className="cpanel-input w-full" /></div>
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Lockout Duration (minutes)</label><input type="number" value={settings.lockoutDuration} onChange={e => setSettings({ ...settings, lockoutDuration: parseInt(e.target.value) || 15 })} className="cpanel-input w-full" /></div>
              </div>
              <ToggleRow label="Rate Limiting" desc="Limit API requests per minute per IP" checked={settings.rateLimiting} onChange={() => toggle("rateLimiting")} />
              {settings.rateLimiting && <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Rate Limit (requests/minute)</label><input type="number" value={settings.rateLimitPerMinute} onChange={e => setSettings({ ...settings, rateLimitPerMinute: parseInt(e.target.value) || 100 })} className="cpanel-input w-full" /></div>}
              <ToggleRow label="Audit Logging" desc="Log all user actions for compliance and security" checked={settings.auditLogging} onChange={() => toggle("auditLogging")} />
            </div>
          </div>

          {/* IP Whitelist */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-[#FFB900]" />IP Whitelist</h2>
            <ToggleRow label="Enable IP Whitelist" desc="Only allow access from whitelisted IP addresses" checked={settings.ipWhitelist} onChange={() => toggle("ipWhitelist")} />
            {settings.ipWhitelist && <div className="mt-4"><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Whitelisted IPs (one per line)</label><textarea value={settings.ipWhitelistValues} onChange={e => setSettings({ ...settings, ipWhitelistValues: e.target.value })} placeholder="192.168.1.1&#10;10.0.0.0/24" rows={4} className="cpanel-input w-full" style={{ height: "auto", minHeight: "80px", paddingTop: "8px" }} /></div>}
          </div>

          {/* Password Policy */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Lock className="w-5 h-5 text-[#0078D4]" />Password Policy</h2>
            <div className="space-y-4">
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Minimum Password Length</label><input type="number" value={settings.passwordMinLength} onChange={e => setSettings({ ...settings, passwordMinLength: parseInt(e.target.value) || 8 })} className="cpanel-input w-full" /></div>
              <ToggleRow label="Require Uppercase Letters" desc="Passwords must contain at least one uppercase letter" checked={settings.passwordRequireUppercase} onChange={() => toggle("passwordRequireUppercase")} />
              <ToggleRow label="Require Numbers" desc="Passwords must contain at least one number" checked={settings.passwordRequireNumbers} onChange={() => toggle("passwordRequireNumbers")} />
              <ToggleRow label="Require Special Characters" desc="Passwords must contain at least one special character" checked={settings.passwordRequireSpecial} onChange={() => toggle("passwordRequireSpecial")} />
            </div>
          </div>

          {/* CORS */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Globe className="w-5 h-5 text-[#0078D4]" />CORS Configuration</h2>
            <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Allowed Origins</label><p className="text-[11px] text-[#605E5C] dark:text-white/50 mb-2">Comma-separated list of allowed origins, or * for all</p><input value={settings.corsOrigins} onChange={e => setSettings({ ...settings, corsOrigins: e.target.value })} className="cpanel-input w-full" /></div>
          </div>

          <div className="flex justify-end">
            <button onClick={() => toast.success("Security settings saved!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2 shadow-md"><Save className="w-4 h-4" /> Save Security Settings</button>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}

function ToggleRow({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: () => void }) {
  return (
    <div className="flex items-center justify-between py-2">
      <div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">{label}</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">{desc}</p></div>
      <label className="relative inline-flex items-center cursor-pointer">
        <input type="checkbox" checked={checked} onChange={onChange} className="sr-only peer" />
        <div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
      </label>
    </div>
  );
}
