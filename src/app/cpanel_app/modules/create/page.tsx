"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Plus, Save, DollarSign, Star, Check, Eye } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function CreateModulePage() {
  const [mod, setMod] = useState({ name: "", description: "", icon: "Package", color: "#0078D4", price: 0, priceLabel: "/user/mo", category: "Operations", isPopular: false, isStackApp: false, features: "", routePath: "", status: "active" });

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Create Module</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1">Add a new module to the platform catalog</p></div>
          <button onClick={() => toast.success("Module created!")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold flex items-center gap-2"><Save className="w-4 h-4" /> Create Module</button>
        </div>
        <div className="max-w-3xl space-y-6">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-6">Module Details</h2>
            <div className="space-y-4">
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Module Name</label><input value={mod.name} onChange={e => setMod({ ...mod, name: e.target.value })} placeholder="e.g. CRM" className="cpanel-input w-full" /></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Description</label><textarea value={mod.description} onChange={e => setMod({ ...mod, description: e.target.value })} rows={2} className="cpanel-input w-full" style={{ height: "auto", minHeight: "60px", paddingTop: "8px" }} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Icon (Lucide name)</label><input value={mod.icon} onChange={e => setMod({ ...mod, icon: e.target.value })} className="cpanel-input w-full font-mono" /></div>
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Color</label><div className="flex gap-2"><input type="color" value={mod.color} onChange={e => setMod({ ...mod, color: e.target.value })} className="w-12 h-9 rounded-[4px] border border-[#EDEBE9]" /><input value={mod.color} onChange={e => setMod({ ...mod, color: e.target.value })} className="cpanel-input flex-1 font-mono" /></div></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Price ($)</label><input type="number" value={mod.price} onChange={e => setMod({ ...mod, price: parseFloat(e.target.value) || 0 })} className="cpanel-input w-full" /></div>
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Price Label</label><input value={mod.priceLabel} onChange={e => setMod({ ...mod, priceLabel: e.target.value })} className="cpanel-input w-full" /></div>
                <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Category</label><select value={mod.category} onChange={e => setMod({ ...mod, category: e.target.value })} className="cpanel-input w-full"><option>Operations</option><option>Sales</option><option>People</option><option>Finance</option><option>Productivity</option><option>Communication</option><option>Intelligence</option></select></div>
              </div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Features (one per line)</label><textarea value={mod.features} onChange={e => setMod({ ...mod, features: e.target.value })} rows={4} placeholder="Contact Management&#10;Lead Tracking&#10;Sales Pipeline" className="cpanel-input w-full" style={{ height: "auto", minHeight: "100px", paddingTop: "8px" }} /></div>
              <div><label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">Route Path</label><input value={mod.routePath} onChange={e => setMod({ ...mod, routePath: e.target.value })} placeholder="crm" className="cpanel-input w-full font-mono" /></div>
              <div className="flex gap-6 py-2">
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={mod.isPopular} onChange={() => setMod({ ...mod, isPopular: !mod.isPopular })} className="w-4 h-4 accent-[#0078D4]" /><span className="text-[13px] font-medium">Popular Module</span></label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={mod.isStackApp} onChange={() => setMod({ ...mod, isStackApp: !mod.isStackApp })} className="w-4 h-4 accent-[#0078D4]" /><span className="text-[13px] font-medium">Stack App (Free)</span></label>
              </div>
            </div>
          </div>
          {/* Live preview */}
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
            <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4">Live Preview</h2>
            <div className="border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 max-w-xs">
              <div className="flex items-center gap-3 mb-3"><div className="w-10 h-10 rounded-[4px] flex items-center justify-center" style={{ backgroundColor: `${mod.color}15` }}><Eye className="w-5 h-5" style={{ color: mod.color }} /></div>{mod.isPopular && <Star className="w-3 h-3 fill-[#FFB900] text-[#FFB900]" />}{mod.isStackApp && <span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold bg-[#5C2D91]/10 text-[#5C2D91]">FREE</span>}</div>
              <h3 className="text-[14px] font-bold text-[#323130] dark:text-white">{mod.name || "Module Name"}</h3>
              <p className="text-[11px] text-[#605E5C] dark:text-white/60 mt-1">{mod.description || "Module description..."}</p>
              <p className="text-[12px] font-bold mt-2" style={{ color: mod.color }}>{mod.price === 0 ? "Free" : `$${mod.price}`} <span className="text-[10px] text-[#605E5C] font-normal">{mod.priceLabel}</span></p>
            </div>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
