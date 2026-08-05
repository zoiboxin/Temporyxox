"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { ShieldCheck, Plus, Search, Lock, Eye, Edit, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Role {
  id: string;
  name: string;
  description: string;
  userCount: number;
  permissions: { module: string; view: boolean; edit: boolean; delete: boolean }[];
  color: string;
}

const mockRoles: Role[] = [
  { id: "1", name: "Super Admin", description: "Full access to all modules and settings", userCount: 1, color: "#5C2D91", permissions: [{ module: "All Modules", view: true, edit: true, delete: true }] },
  { id: "2", name: "Admin", description: "Manage users, tenants, and platform settings", userCount: 2, color: "#0078D4", permissions: [{ module: "HR", view: true, edit: true, delete: false }, { module: "CRM", view: true, edit: true, delete: true }, { module: "Finance", view: true, edit: true, delete: false }] },
  { id: "3", name: "Manager", description: "Manage team and department-level operations", userCount: 3, color: "#107C10", permissions: [{ module: "HR", view: true, edit: true, delete: false }, { module: "Projects", view: true, edit: true, delete: false }] },
  { id: "4", name: "Member", description: "Standard access to assigned modules", userCount: 8, color: "#605E5C", permissions: [{ module: "HR", view: true, edit: false, delete: false }, { module: "CRM", view: true, edit: false, delete: false }] },
  { id: "5", name: "Viewer", description: "Read-only access to dashboards and reports", userCount: 4, color: "#FFB900", permissions: [{ module: "Reports", view: true, edit: false, delete: false }] },
];

export default function RolesPage() {
  const [roles] = useState<Role[]>(mockRoles);
  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  const filtered = roles.filter(r => !search || r.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Roles & Permissions</h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2"><ShieldCheck size={14} className="text-[#0078D4]" /><span className="uppercase tracking-[0.1em] text-[11px] font-bold">{roles.length} roles · {roles.reduce((s, r) => s + r.userCount, 0)} users assigned</span></p>
          </div>
          <button onClick={() => toast.info("Role editor coming soon")} className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2"><Plus className="w-4 h-4" /> New Role</button>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search roles..." className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((role, i) => (
            <motion.div key={role.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-5 shadow-sm hover:shadow-md hover:border-[#0078D4]/30 transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-[4px] flex items-center justify-center" style={{ backgroundColor: `${role.color}15` }}><ShieldCheck className="w-5 h-5" style={{ color: role.color }} /></div>
                  <div><h3 className="text-[14px] font-bold text-[#323130] dark:text-white">{role.name}</h3><p className="text-[11px] text-[#605E5C] dark:text-white/60">{role.description}</p></div>
                </div>
                <span className="flex items-center gap-1 text-[11px] text-[#605E5C] dark:text-white/60"><Users className="w-3 h-3" />{role.userCount}</span>
              </div>
              <div className="space-y-2 mb-4">
                <p className="text-[10px] font-bold text-[#605E5C] dark:text-white/50 uppercase tracking-wider">Permissions</p>
                {role.permissions.map((p, j) => (
                  <div key={j} className="flex items-center justify-between py-1.5 border-b border-[#EDEBE9]/50 dark:border-white/5 last:border-0">
                    <span className="text-[12px] font-medium text-[#323130] dark:text-white">{p.module}</span>
                    <div className="flex gap-1.5">
                      <span className={`px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold ${p.view ? "bg-[#0078D4]/10 text-[#0078D4]" : "bg-[#F3F2F1] dark:bg-white/5 text-[#605E5C]/40"}`}><Eye className="w-2.5 h-2.5 inline" /> View</span>
                      <span className={`px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold ${p.edit ? "bg-[#107C10]/10 text-[#107C10]" : "bg-[#F3F2F1] dark:bg-white/5 text-[#605E5C]/40"}`}><Edit className="w-2.5 h-2.5 inline" /> Edit</span>
                      <span className={`px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold ${p.delete ? "bg-[#A4262C]/10 text-[#A4262C]" : "bg-[#F3F2F1] dark:bg-white/5 text-[#605E5C]/40"}`}><Trash2 className="w-2.5 h-2.5 inline" /> Del</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-2 border-t border-[#EDEBE9]/50 dark:border-white/5">
                <button onClick={() => toast.info(`Editing ${role.name}`)} className="flex-1 py-1.5 text-[11px] font-medium text-[#0078D4] hover:bg-[#0078D4]/5 rounded-[4px] flex items-center justify-center gap-1"><Edit className="w-3 h-3" /> Edit Role</button>
                {role.name !== "Super Admin" && <button onClick={() => toast.info(`Deleting ${role.name}`)} className="py-1.5 px-3 text-[11px] font-medium text-[#A4262C] hover:bg-[#A4262C]/5 rounded-[4px]"><Trash2 className="w-3 h-3" /></button>}
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
