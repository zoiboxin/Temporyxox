"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Building2, Users, ShieldCheck, Settings, LogOut,
  ChevronLeft, ChevronDown, Activity, Box, Bell, Globe, Lock,
  Megaphone, FileText, Star, Bug, Palette, PlusCircle, Sliders, Search,
} from "lucide-react";

interface MenuItem {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  hasSubmenu?: boolean;
  submenuKey?: string;
  submenu?: { name: string; icon: React.ComponentType<{ className?: string }>; path: string }[];
  section?: string;
}

const defaultMenuItems: MenuItem[] = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app", section: "core" },
  { name: "Tenants", icon: Building2, path: "/cpanel_app/tenants", hasSubmenu: true, submenuKey: "tenants", section: "core",
    submenu: [{ name: "Tenant List", icon: Building2, path: "/cpanel_app/tenants" }, { name: "Domains", icon: Globe, path: "/cpanel_app/tenants" }] },
  { name: "Modules", icon: Box, path: "/cpanel_app/modules", hasSubmenu: true, submenuKey: "modules", section: "core",
    submenu: [{ name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app/modules" }, { name: "Create", icon: PlusCircle, path: "/cpanel_app/modules" }] },
  { name: "User Management", icon: Users, path: "/cpanel_app/users", hasSubmenu: true, submenuKey: "users", section: "core",
    submenu: [{ name: "User List", icon: Users, path: "/cpanel_app/users" }, { name: "Roles", icon: ShieldCheck, path: "/cpanel_app/users" }] },
  { name: "Activity Log", icon: Activity, path: "/cpanel_app/activity", section: "core" },
  { name: "Blog", icon: FileText, path: "/cpanel_app", hasSubmenu: true, submenuKey: "blog", section: "admin",
    submenu: [{ name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app" }, { name: "Create", icon: PlusCircle, path: "/cpanel_app" }] },
  { name: "Campaigns", icon: Megaphone, path: "/cpanel_app", hasSubmenu: true, submenuKey: "campaigns", section: "admin",
    submenu: [{ name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app" }] },
  { name: "Reviews", icon: Star, path: "/cpanel_app", hasSubmenu: true, submenuKey: "reviews", section: "admin",
    submenu: [{ name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app" }] },
  { name: "System Settings", icon: Settings, path: "/cpanel_app/settings", hasSubmenu: true, submenuKey: "settings", section: "admin",
    submenu: [{ name: "General", icon: Sliders, path: "/cpanel_app/settings" }, { name: "Security", icon: Lock, path: "/cpanel_app/settings" }, { name: "SEO", icon: Search, path: "/cpanel_app/settings" }, { name: "Backup", icon: Box, path: "/cpanel_app/settings" }] },
  { name: "Branding", icon: Palette, path: "/cpanel_app", section: "admin" },
  { name: "Issue Tracker", icon: Bug, path: "/cpanel_app", section: "admin" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [manualExpandedMenu, setManualExpandedMenu] = useState<string | null>(null);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  const autoExpandedMenu = defaultMenuItems.find(
    (item) => item.hasSubmenu && item.submenu?.some((sub) => pathname.startsWith(sub.path))
  )?.submenuKey || null;
  const expandedMenu = manualExpandedMenu ?? autoExpandedMenu;

  useEffect(() => {
    fetch("/api/cpanel/auth").then(res => res.json()).then(data => {
      if (data.success && data.user) setSession(data.user);
      else router.push("/cpanel_app/login");
    }).catch(() => router.push("/cpanel_app/login")).finally(() => setLoading(false));
  }, [router]);

  const handleLogout = async () => { try { await fetch("/api/cpanel/auth", { method: "DELETE" }); } catch {} router.push("/cpanel_app/login"); };
  const toggleSubmenu = (menuName: string) => { if (!isSidebarOpen) { setSidebarOpen(true); setManualExpandedMenu(menuName); } else { setManualExpandedMenu(prev => prev === menuName ? null : menuName); } };

  const renderBreadcrumbs = () => {
    const crumbs: { name: string; path: string }[] = [{ name: "Admin", path: "/cpanel_app" }];
    for (const item of defaultMenuItems) {
      if (item.path === pathname) { crumbs.push({ name: item.name, path: item.path }); break; }
      if (item.submenu) { const sub = item.submenu.find(s => pathname.startsWith(s.path)); if (sub) { crumbs.push({ name: item.name, path: item.path }, { name: sub.name, path: sub.path }); break; } }
    }
    return (
      <div className="flex items-center gap-2 overflow-hidden">
        {crumbs.map((crumb, i) => (<React.Fragment key={i}>
          {i > 0 && <span className="text-[#605E5C] opacity-30 text-[10px]">/</span>}
          <span className={`text-[12px] whitespace-nowrap uppercase tracking-wider ${i === crumbs.length - 1 ? "font-bold text-[#323130] dark:text-white" : "font-medium text-[#605E5C] cursor-pointer hover:text-[#0078D4]"}`} onClick={() => i < crumbs.length - 1 && router.push(crumb.path)}>{crumb.name}</span>
        </React.Fragment>))}
      </div>
    );
  };

  const renderMenuItem = (item: MenuItem) => {
    const isActive = pathname === item.path || (item.path !== "/cpanel_app" && pathname.startsWith(item.path));
    const isExpanded = item.hasSubmenu && expandedMenu === item.submenuKey;
    return (
      <div key={item.name} className="relative">
        {item.hasSubmenu ? (
          <div onClick={() => toggleSubmenu(item.submenuKey!)} className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-all cursor-pointer ${isActive ? "bg-[#F3F2F1] dark:bg-white/5 text-[#0078D4]" : "text-[#323130] dark:text-white/80 hover:bg-[#F3F2F1] dark:hover:bg-white/5"}`}>
            <item.icon className={`w-5 h-5 shrink-0 ${isActive ? "text-[#0078D4]" : "text-[#605E5C] dark:text-white/60"}`} />
            {isSidebarOpen && (<><span className={`text-[14px] flex-1 ${isActive ? "font-bold" : "font-medium"}`}>{item.name}</span><ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} /></>)}
            {isActive && <motion.div layoutId="activeTab" className="absolute left-0 w-1 h-6 bg-[#0078D4] rounded-r-full" />}
          </div>
        ) : (
          <Link href={item.path}>
            <div className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-all relative ${isActive ? "bg-[#F3F2F1] dark:bg-white/5 text-[#0078D4]" : "text-[#323130] dark:text-white/80 hover:bg-[#F3F2F1] dark:hover:bg-white/5"}`}>
              <item.icon className={`w-5 h-5 shrink-0 ${isActive ? "text-[#0078D4]" : "text-[#605E5C] dark:text-white/60"}`} />
              {isSidebarOpen && <span className={`text-[14px] ${isActive ? "font-bold" : "font-medium"}`}>{item.name}</span>}
              {isActive && <motion.div layoutId="activeTab" className="absolute left-0 w-1 h-6 bg-[#0078D4] rounded-r-full" />}
            </div>
          </Link>
        )}
        {item.hasSubmenu && (
          <AnimatePresence>
            {isExpanded && isSidebarOpen && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="ml-5 mt-1 space-y-1 border-l border-[#EDEBE9] dark:border-white/10 pl-3 py-1">
                  {item.submenu?.map(sub => (
                    <Link key={sub.name} href={sub.path}><div className={`flex items-center gap-3 px-3 py-2 rounded-[4px] text-[13px] transition-all ${pathname === sub.path ? "bg-[#F3F2F1] dark:bg-white/5 text-[#0078D4] font-bold" : "text-[#605E5C] dark:text-white/60 hover:bg-[#F3F2F1] dark:hover:bg-white/5"}`}><sub.icon className="w-4 h-4 shrink-0" /><span>{sub.name}</span></div></Link>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    );
  };

  if (loading) return (<div className="flex h-screen items-center justify-center bg-[#F3F2F1] dark:bg-[#1b1a19]"><div className="flex flex-col items-center gap-4"><div className="w-8 h-8 border-2 border-[#0078D4]/30 border-t-[#0078D4] rounded-full animate-spin" /><p className="text-[#605E5C] text-sm">Loading session...</p></div></div>);

  const coreItems = defaultMenuItems.filter(i => i.section === "core");
  const adminItems = defaultMenuItems.filter(i => i.section === "admin");

  return (
    <div className="flex h-screen bg-[#F3F2F1] dark:bg-[#1b1a19]">
      <motion.aside initial={false} animate={{ width: isSidebarOpen ? 260 : 64 }} className="bg-white dark:bg-[#252423] border-r border-[#EDEBE9] dark:border-[#323130] flex flex-col z-20 relative shadow-sm">
        <div className="h-12 flex items-center px-4 bg-[#0078D4] text-white overflow-hidden shrink-0">
          <div className="w-8 h-8 rounded-[4px] flex items-center justify-center shrink-0"><LayoutDashboard className="w-5 h-5" /></div>
          <AnimatePresence mode="wait">{isSidebarOpen && <motion.span key="t" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="ml-3 text-[16px] font-bold tracking-tight whitespace-nowrap"><span className="text-white">ORYX</span><span className="opacity-70">OS</span></motion.span>}</AnimatePresence>
        </div>
        <nav className="flex-1 px-2 space-y-1 mt-4 overflow-y-auto scrollbar-hide">
          {coreItems.map(renderMenuItem)}
          {isSidebarOpen && <div className="pt-4 pb-2 mt-4 border-t border-[#EDEBE9] dark:border-white/10"><p className="text-[10px] font-bold text-[#605E5C] uppercase tracking-[0.15em] px-4">Administration</p></div>}
          {!isSidebarOpen && <div className="my-3 border-t border-[#EDEBE9] dark:border-white/10" />}
          {adminItems.map(renderMenuItem)}
        </nav>
        <div className="p-2 border-t border-[#EDEBE9] dark:border-white/10">
          <button onClick={handleLogout} className="flex items-center gap-4 px-3 py-2 w-full rounded-[4px] text-[#A4262C] hover:bg-[#A4262C]/5 transition-all"><LogOut className="w-5 h-5 shrink-0" />{isSidebarOpen && <span className="text-[14px] font-medium">Logout</span>}</button>
        </div>
        <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="absolute -right-3 top-16 w-6 h-6 bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-full flex items-center justify-center shadow-sm hover:bg-[#F3F2F1] transition-colors z-30"><ChevronLeft className={`w-3.5 h-3.5 text-[#605E5C] transition-transform ${!isSidebarOpen ? "rotate-180" : ""}`} /></button>
      </motion.aside>
      <main className="flex-1 flex flex-col overflow-hidden bg-[#F3F2F1] dark:bg-[#1b1a19]">
        <header className="h-12 bg-white dark:bg-[#252423] border-b border-[#EDEBE9] dark:border-[#323130] flex items-center justify-between px-6 shrink-0 z-10 shadow-sm">
          <div className="flex items-center gap-4"><span className="text-[#0078D4] font-semibold text-sm hidden md:block">Admin Center</span><div className="w-px h-4 bg-[#EDEBE9] hidden md:block" />{renderBreadcrumbs()}</div>
          <div className="flex items-center gap-3">
            <button className="p-2 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/5 text-[#605E5C] dark:text-white/60 transition-colors"><Bell className="w-5 h-5" /></button>
            <button className="p-2 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/5 text-[#605E5C] dark:text-white/60 transition-colors"><Settings className="w-5 h-5" /></button>
            <div className="w-px h-4 bg-[#EDEBE9] mx-1" />
            <div className="flex items-center gap-3 pl-2 group cursor-pointer">
              <div className="text-right hidden sm:block"><p className="text-[13px] font-semibold text-[#323130] dark:text-white leading-none">{session?.fullName || session?.username || "Admin"}</p><p className="text-[10px] text-[#0078D4] font-bold uppercase tracking-widest mt-1 opacity-80">{session?.role || "Super Admin"}</p></div>
              <div className="w-8 h-8 rounded-full bg-[#0078D4] flex items-center justify-center text-white font-bold text-xs shadow-sm group-hover:scale-105 transition-transform">{(session?.fullName || session?.username || "SA").charAt(0).toUpperCase()}</div>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-6 md:p-8 scrollbar-hide"><div className="max-w-[1600px] mx-auto">{children}</div></div>
      </main>
    </div>
  );
}
