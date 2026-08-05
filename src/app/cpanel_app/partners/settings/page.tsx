"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Save, Handshake, DollarSign, Percent } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function PartnerSettingsPage() {
  const [settings, setSettings] = useState({ defaultCommission: 25, minCommission: 10, maxCommission: 40, payoutFrequency: "monthly", payoutMethod: "bank_transfer", autoApprovePartners: false, requireContract: true, partnerPortalEnabled: true, dealRegistrationPeriod: 90, marketingMaterials: true, coBranding: false });

  const toggle = (k: string) => setSettings(prev => ({ ...prev, [k]: !prev[k] }));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8"><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Partner Settings</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><SettingsIcon size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">Configure partner program settings</span></p></div>
        <div className="max-w-3xl space-y-6">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><DollarSign className="w-5 h-5 text-[#0078D4]" />Commission</h2>
            <div className="grid grid-cols-3 gap-4 mb-4"><div><label className="text-[13px] font-bold block mb-1">Default (%)</label><input type="number" value={settings.defaultCommission} onChange={e => setSettings({ ...settings, defaultCommission: parseInt(e.target.value) || 25 })} className="cpanel-input w-full" /></div><div><label className="text-[13px] font-bold block mb-1">Min (%)</label><input type="number" value={settings.minCommission} onChange={e => setSettings({ ...settings, minCommission: parseInt(e.target.value) || 10 })} className="cpanel-input w-full" /></div><div><label className="text-[13px] font-bold block mb-1">Max (%)</label><input type="number" value={settings.maxCommission} onChange={e => setSettings({ ...settings, maxCommission: parseInt(e.target.value) || 40 })} className="cpanel-input w-full" /></div></div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6 flex items-center gap-2"><Handshake className="w-5 h-5 text-[#0078D4]" />Program</h2>
            <div className="space-y-1">
              {[{ k: "autoApprovePartners", l: "Auto-Approve Partners", d: "Automatically approve new partner applications" }, { k: "requireContract", l: "Require Contract", d: "Partners must sign contract before activation" }, { k: "partnerPortalEnabled", l: "Partner Portal", d: "Enable self-service partner portal" }, { k: "marketingMaterials", l: "Marketing Materials", d: "Provide co-branded marketing assets" }, { k: "coBranding", l: "Co-Branding", d: "Allow partners to use OryxOS branding" }].map(t => (
                <div key={t.k} className="flex items-center justify-between py-2"><div><p className="text-[13px] font-semibold text-[#323130] dark:text-white">{t.l}</p><p className="text-[11px] text-[#605E5C] dark:text-white/50">{t.d}</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked={settings[t.k]} onChange={() => toggle(t.k)} className="sr-only peer" /><div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" /></label></div>
              ))}
              <div className="grid grid-cols-2 gap-4 mt-4"><div><label className="text-[13px] font-bold block mb-1">Payout Frequency</label><select value={settings.payoutFrequency} onChange={e => setSettings({ ...settings, payoutFrequency: e.target.value })} className="cpanel-input w-full"><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option></select></div><div><label className="text-[13px] font-bold block mb-1">Deal Registration (days)</label><input type="number" value={settings.dealRegistrationPeriod} onChange={e => setSettings({ ...settings, dealRegistrationPeriod: parseInt(e.target.value) || 90 })} className="cpanel-input w-full" /></div></div>
            </div>
          </div>
          <div className="flex justify-end"><button onClick={() => toast.success("Partner settings saved!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold flex items-center gap-2 shadow-md"><Save className="w-4 h-4" /> Save Settings</button></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
