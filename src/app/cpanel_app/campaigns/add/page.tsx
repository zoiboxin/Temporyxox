"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Megaphone, Plus, Save, Image as ImageIcon, Video, Upload, Globe, Eye } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function AddCampaignPage() {
  const [campaign, setCampaign] = useState({ name: "", type: "image", tagline: "", companyName: "", link: "", location: "signin_page", imageUrl: "", videoUrl: "", status: "active", startDate: "", endDate: "" });

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between"><div><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Add Campaign</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1">Create a new marketing campaign</p></div><button onClick={() => toast.success("Campaign created!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold flex items-center gap-2"><Save className="w-4 h-4" /> Create Campaign</button></div>
        <div className="max-w-3xl space-y-6">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Campaign Details</h2>
            <div className="space-y-4">
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Campaign Name</label><input value={campaign.name} onChange={e => setCampaign({ ...campaign, name: e.target.value })} placeholder="e.g. Spring Launch 2025" className="cpanel-input w-full" /></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Type</label><div className="flex gap-3">{["image", "video"].map(t => <button key={t} onClick={() => setCampaign({ ...campaign, type: t })} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[4px] text-sm font-medium border transition-colors ${campaign.type === t ? "bg-[#0078D4] text-white border-[#0078D4]" : "border-[#EDEBE9] dark:border-white/10 text-[#605E5C] hover:bg-[#F3F2F1]"}`}>{t === "image" ? <ImageIcon className="w-4 h-4" /> : <Video className="w-4 h-4" />} {t.charAt(0).toUpperCase() + t.slice(1)}</button>)}</div></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Tagline</label><input value={campaign.tagline} onChange={e => setCampaign({ ...campaign, tagline: e.target.value })} placeholder="Catchy headline shown on auth pages" className="cpanel-input w-full" /></div>
              <div className="grid grid-cols-2 gap-4"><div><label className="text-[13px] font-bold block mb-1">Company Name</label><input value={campaign.companyName} onChange={e => setCampaign({ ...campaign, companyName: e.target.value })} className="cpanel-input w-full" /></div><div><label className="text-[13px] font-bold block mb-1">Display Location</label><select value={campaign.location} onChange={e => setCampaign({ ...campaign, location: e.target.value })} className="cpanel-input w-full"><option value="signin_page">Sign In Page</option><option value="signup_page">Sign Up Page</option><option value="both">Both Pages</option></select></div></div>
              <div><label className="text-[13px] font-bold block mb-1">Link URL (optional)</label><input value={campaign.link} onChange={e => setCampaign({ ...campaign, link: e.target.value })} placeholder="https://..." className="cpanel-input w-full" /></div>
              <div><label className="text-[13px] font-bold block mb-1">{campaign.type === "image" ? "Image URL" : "Video URL"}</label><input value={campaign.type === "image" ? campaign.imageUrl : campaign.videoUrl} onChange={e => campaign.type === "image" ? setCampaign({ ...campaign, imageUrl: e.target.value }) : setCampaign({ ...campaign, videoUrl: e.target.value })} placeholder={campaign.type === "image" ? "https://...image.jpg" : "https://youtube.com/..."} className="cpanel-input w-full font-mono" /></div>
              <div className="grid grid-cols-2 gap-4"><div><label className="text-[13px] font-bold block mb-1">Start Date</label><input type="date" value={campaign.startDate} onChange={e => setCampaign({ ...campaign, startDate: e.target.value })} className="cpanel-input w-full" /></div><div><label className="text-[13px] font-bold block mb-1">End Date</label><input type="date" value={campaign.endDate} onChange={e => setCampaign({ ...campaign, endDate: e.target.value })} className="cpanel-input w-full" /></div></div>
            </div>
          </div>
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm"><h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4">Preview</h2><div className="w-full h-32 rounded-[4px] flex items-center justify-center" style={{ background: "linear-gradient(180deg, #0d75e3 0%, #00c3f7 100%)" }}><div className="text-center text-white"><Megaphone className="w-8 h-8 mx-auto mb-2 opacity-50" /><p className="text-sm font-bold">{campaign.tagline || "Campaign tagline preview"}</p><p className="text-[11px] opacity-70">{campaign.companyName || "Company Name"}</p></div></div></div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
