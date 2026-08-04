"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";

export default function Page() {
  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Security Settings</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1">Manage security policies and access controls</p>
        </div>
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-12 shadow-sm text-center">
          <p className="text-[#605E5C] dark:text-white/60 text-sm">This section is under development. Full functionality coming soon.</p>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
