"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Bell, Mail, MessageSquare, Smartphone, Save, Globe } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function NotificationSettingsPage() {
  const [settings, setSettings] = useState({
    emailNotifications: true, emailFrom: "noreply@oryxos.com", emailFromName: "OryxOS Notifications",
    pushNotifications: true, pushSound: "default",
    smsNotifications: false, smsProvider: "twilio", smsFrom: "+1234567890",
    slackWebhook: "", discordWebhook: "",
    inAppNotifications: true, digestEmail: true, digestFrequency: "daily",
    newUserRegistration: true, tenantCreated: true, paymentReceived: true, errorAlerts: true, securityAlerts: true, weeklyReport: true,
  });

  const toggle = (key: string) => setSettings(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Notification Settings</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><Bell size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Configure email, push, SMS, and webhook notifications</span></p></div>
        <div className="max-w-3xl space-y-6">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Mail className="w-5 h-5 text-[#0078D4]" />Email Notifications</h2>
            <div className="space-y-4"><div className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">Enable Email Notifications</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">Send transactional emails to users</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings.emailNotifications} onChange={() => toggle("emailNotifications")} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              {settings.emailNotifications && <><div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">From Email</label><input value={settings.emailFrom} onChange={e => setSettings({ ...settings, emailFrom: e.target.value })} className="cpanel-input w-full" /></div><div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">From Name</label><input value={settings.emailFromName} onChange={e => setSettings({ ...settings, emailFromName: e.target.value })} className="cpanel-input w-full" /></div></>}
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Smartphone className="w-5 h-5 text-[#0078D4]" />Push & SMS</h2>
            <div className="space-y-4"><div className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">Push Notifications</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">Browser push notifications</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings.pushNotifications} onChange={() => toggle("pushNotifications")} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div><div className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">SMS Notifications</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">Send SMS via Twilio</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings.smsNotifications} onChange={() => toggle("smsNotifications")} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              {settings.smsNotifications && <div className="grid grid-cols-2 gap-4"><div><label className="text-[13px] font-bold block mb-1">Provider</label><select value={settings.smsProvider} onChange={e => setSettings({ ...settings, smsProvider: e.target.value })} className="cpanel-input w-full"><option value="twilio">Twilio</option><option value="nexmo">Nexmo</option></select></div><div><label className="text-[13px] font-bold block mb-1">From Number</label><input value={settings.smsFrom} onChange={e => setSettings({ ...settings, smsFrom: e.target.value })} className="cpanel-input w-full font-mono" /></div></div>}
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><MessageSquare className="w-5 h-5 text-[#0078D4]" />Webhooks</h2>
            <div className="space-y-4"><div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Slack Webhook URL</label><input value={settings.slackWebhook} onChange={e => setSettings({ ...settings, slackWebhook: e.target.value })} placeholder="https://hooks.slack.com/services/..." className="cpanel-input w-full font-mono" /></div><div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Discord Webhook URL</label><input value={settings.discordWebhook} onChange={e => setSettings({ ...settings, discordWebhook: e.target.value })} placeholder="https://discord.com/api/webhooks/..." className="cpanel-input w-full font-mono" /></div></div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Notification Triggers</h2>
            <div className="space-y-1">
              {[{ k: "newUserRegistration", l: "New User Registration", d: "When a new user signs up" }, { k: "tenantCreated", l: "Tenant Created", d: "When a new tenant is provisioned" }, { k: "paymentReceived", l: "Payment Received", d: "When a payment is processed" }, { k: "errorAlerts", l: "Error Alerts", d: "When system errors occur" }, { k: "securityAlerts", l: "Security Alerts", d: "Failed logins, suspicious activity" }, { k: "weeklyReport", l: "Weekly Report", d: "Weekly summary email" }].map(t => (
                <div key={t.k} className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">{t.l}</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">{t.d}</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings[t.k]} onChange={() => toggle(t.k)} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              ))}
            </div>
          </div>
          <div className="flex justify-end"><button onClick={() => toast.success("Notification settings saved!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold flex items-center gap-2 shadow-md"><Save className="w-4 h-4" /> Save Settings</button></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
