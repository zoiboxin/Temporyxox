"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { DollarSign, Plus, Edit, Trash2, Users, TrendingUp, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Plan { id: string; name: string; price: number; period: string; maxUsers: string; storage: string; features: string[]; popular: boolean; }

const mockPlans: Plan[] = [
  { id: "1", name: "Starter", price: 29, period: "/mo", maxUsers: "5", storage: "10GB", features: ["3 modules", "Email support", "Basic reporting"], popular: false },
  { id: "2", name: "Professional", price: 79, period: "/mo", maxUsers: "25", storage: "100GB", features: ["All modules", "Priority support", "Advanced analytics", "API access", "Workflow automation"], popular: true },
  { id: "3", name: "Enterprise", price: 0, period: "Custom", maxUsers: "Unlimited", storage: "Unlimited", features: ["All modules", "24/7 dedicated support", "SSO & SAML", "Custom integrations", "SLA guarantee"], popular: false },
];

export default function PricePlansPage() {
  const [plans] = useState<Plan[]>(mockPlans);

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div><h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Price Plans</h1><p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><DollarSign size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{plans.length} pricing tiers</span></p></div>
          <button onClick={() => toast.info("Plan editor coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold flex items-center gap-2"><Plus className="w-4 h-4" /> New Plan</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan, i) => (
            <motion.div key={plan.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className={`bg-white dark:bg-[#252423] border rounded-[4px] p-6 shadow-sm hover:shadow-md transition-all relative ${plan.popular ? "border-[#0078D4]/50 ring-2 ring-[#0078D4]/20" : "border-[#EDEBE9] dark:border-white/10"}`}>
              {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2"><span className="bg-[#0078D4] text-white px-3 py-1 rounded-[4px] text-[10px] font-bold uppercase tracking-wider">Most Popular</span></div>}
              <h3 className="text-[18px] font-bold text-[#323130] dark:text-white">{plan.name}</h3>
              <div className="mt-2 mb-4"><span className="text-[32px] font-bold text-[#323130] dark:text-white">{plan.price === 0 ? "Custom" : `$${plan.price}`}</span><span className="text-[14px] text-[#605E5C]">{plan.period}</span></div>
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-[12px] text-[#605E5C] dark:text-white/60"><Users className="w-3.5 h-3.5" /> {plan.maxUsers} users</div>
                <div className="flex items-center gap-2 text-[12px] text-[#605E5C] dark:text-white/60"><Check className="w-3.5 h-3.5" /> {plan.storage} storage</div>
              </div>
              <div className="space-y-2 mb-6 pt-4 border-t border-[#EDEBE9]/50 dark:border-white/5">
                {plan.features.map(f => <div key={f} className="flex items-center gap-2 text-[12px] text-[#323130] dark:text-white"><Check className="w-3.5 h-3.5 text-[#107C10] shrink-0" /> {f}</div>)}
              </div>
              <div className="flex gap-2"><button onClick={() => toast.info(`Editing ${plan.name}`)} className="flex-1 py-2 text-[11px] font-medium text-[#0078D4] hover:bg-[#0078D4]/5 rounded-[4px] flex items-center justify-center gap-1"><Edit className="w-3 h-3" /> Edit</button><button onClick={() => toast.info(`Deleting ${plan.name}`)} className="py-2 px-3 text-[11px] font-medium text-[#A4262C] hover:bg-[#A4262C]/5 rounded-[4px]"><Trash2 className="w-3 h-3" /></button></div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
