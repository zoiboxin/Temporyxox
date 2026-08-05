"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Building2, Users, ShieldCheck, Settings, LogOut,
  ChevronLeft, ChevronDown, Activity, Box, Bell, Globe, Lock,
  Megaphone, FileText, Star, Bug, Palette, PlusCircle, Sliders, Search,
  Target, Handshake, Briefcase, Mail, Database, Cpu, Monitor, Zap,
  MessageSquare, Bot, Upload, Image as ImageIcon, Layout,
} from "lucide-react";

/* ── Notification bell — fetches from /api/cpanel/notifications/summary
 *    every 60s and shows a red badge + dropdown panel ───────────── */
interface NotificationCategory {
  key: string;
  label: string;
  count: number;
  icon: string;
  link: string;
}
interface NotificationSummary {
  categories: NotificationCategory[];
  total: number;
}

const ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  Building2,
  Target,
  Handshake,
  Briefcase,
  Star,
  Bug,
  Globe,
};

function NotificationBell() {
  const [summary, setSummary] = useState<NotificationSummary | null>(null);
  const [open, setOpen] = useState(false);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/cpanel/notifications/summary");
      const json = await res.json();
      if (json.success) {
        setSummary(json.data);
      }
    } catch {
      // silent fail — don't disrupt the admin UI
    }
  }, []);

  useEffect(() => {
    fetchSummary();
    const interval = setInterval(fetchSummary, 60_000); // every 60s
    return () => clearInterval(interval);
  }, [fetchSummary]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);

  const total = summary?.total ?? 0;
  const categories = summary?.categories ?? [];
  const activeCategories = categories.filter((c) => c.count > 0);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="p-2 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/5 text-[#605E5C] dark:text-white/60 transition-colors relative"
        aria-label={`Notifications${total > 0 ? ` (${total} unread)` : ""}`}
      >
        <Bell className="w-5 h-5" />
        {total > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#A4262C] text-white text-[9px] font-bold flex items-center justify-center leading-none"
          >
            {total > 99 ? "99+" : total}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* invisible backdrop to close on outside click */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-xl z-50 overflow-hidden"
            >
              {/* Header */}
              <div className="px-4 py-3 border-b border-[#EDEBE9] dark:border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#0078D4]" />
                  <h3 className="text-[13px] font-bold text-[#323130] dark:text-white uppercase tracking-wider">
                    Notifications
                  </h3>
                </div>
                {total > 0 && (
                  <span className="text-[10px] font-bold text-white bg-[#A4262C] px-2 py-0.5 rounded-full">
                    {total} new
                  </span>
                )}
              </div>

              {/* Body */}
              <div className="max-h-[360px] overflow-y-auto scrollbar-thin">
                {!summary ? (
                  <div className="p-6 text-center">
                    <div className="w-6 h-6 mx-auto border-2 border-[#0078D4]/30 border-t-[#0078D4] rounded-full animate-spin mb-2" />
                    <p className="text-[11px] text-[#605E5C] dark:text-white/60">
                      Loading...
                    </p>
                  </div>
                ) : activeCategories.length === 0 ? (
                  <div className="p-6 text-center">
                    <div className="w-10 h-10 mx-auto rounded-full bg-[#107C10]/10 flex items-center justify-center mb-2">
                      <Bell className="w-5 h-5 text-[#107C10]" />
                    </div>
                    <p className="text-sm font-semibold text-[#323130] dark:text-white mb-1">
                      You&apos;re all caught up
                    </p>
                    <p className="text-[11px] text-[#605E5C] dark:text-white/60">
                      No pending items across your admin center.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#EDEBE9]/50 dark:divide-white/5">
                    {activeCategories.map((cat) => {
                      const Icon = ICON_MAP[cat.icon] || Bell;
                      return (
                        <Link
                          key={cat.key}
                          href={cat.link}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-[#F3F2F1] dark:hover:bg-white/5 transition-colors group"
                        >
                          <div className="w-9 h-9 rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-[#323130] dark:text-white truncate">
                              {cat.label}
                            </p>
                            <p className="text-[11px] text-[#605E5C] dark:text-white/60">
                              {cat.count} pending{cat.count === 1 ? "" : "s"}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-white bg-[#A4262C] px-2 py-0.5 rounded-full shrink-0">
                            {cat.count}
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 -rotate-90 text-[#605E5C] group-hover:text-[#0078D4] transition-colors shrink-0" />
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-4 py-2.5 border-t border-[#EDEBE9] dark:border-white/10 bg-[#F3F2F1]/50 dark:bg-white/5">
                <Link
                  href="/cpanel_app"
                  onClick={() => setOpen(false)}
                  className="text-[11px] font-bold text-[#0078D4] hover:text-[#005A9E] uppercase tracking-wider flex items-center justify-center gap-1"
                >
                  Go to Dashboard
                  <ChevronDown className="w-3 h-3 -rotate-90" />
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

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
  {
    name: "Tenants", icon: Building2, path: "/cpanel_app/tenants", hasSubmenu: true, submenuKey: "tenants", section: "core",
    submenu: [
      { name: "Tenant List", icon: Building2, path: "/cpanel_app/tenants" },
      { name: "Domains", icon: Globe, path: "/cpanel_app/tenants/domains" },
      { name: "Requests", icon: Mail, path: "/cpanel_app/tenants/requests" },
      { name: "Reserved Words", icon: Lock, path: "/cpanel_app/tenants/reserved_words" },
    ],
  },
  {
    name: "Module & Price", icon: Box, path: "/cpanel_app/modules", hasSubmenu: true, submenuKey: "modules", section: "core",
    submenu: [
      { name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app/modules" },
      { name: "Create Module", icon: PlusCircle, path: "/cpanel_app/modules/create" },
      { name: "Adopt Module", icon: Cpu, path: "/cpanel_app/modules/adopt" },
      { name: "Price Plans", icon: Sliders, path: "/cpanel_app/modules/plans" },
      { name: "Settings", icon: Settings, path: "/cpanel_app/modules/settings" },
    ],
  },
  {
    name: "User Management", icon: Users, path: "/cpanel_app/users", hasSubmenu: true, submenuKey: "users", section: "core",
    submenu: [
      { name: "User List", icon: Users, path: "/cpanel_app/users" },
      { name: "Roles", icon: ShieldCheck, path: "/cpanel_app/roles" },
      { name: "Our Team", icon: Users, path: "/cpanel_app/users/team" },
    ],
  },
  { name: "Activity Log", icon: Activity, path: "/cpanel_app/activity", section: "core" },

  // Admin section
  {
    name: "Investor", icon: Target, path: "/cpanel_app/investors", hasSubmenu: true, submenuKey: "investors", section: "admin",
    submenu: [
      { name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app/investors" },
      { name: "Investor List", icon: Users, path: "/cpanel_app/investors/list" },
      { name: "Requests", icon: MessageSquare, path: "/cpanel_app/investors/requests" },
    ],
  },
  {
    name: "Partners", icon: Handshake, path: "/cpanel_app/partners", hasSubmenu: true, submenuKey: "partners", section: "admin",
    submenu: [
      { name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app/partners" },
      { name: "Manage", icon: Users, path: "/cpanel_app/partners/manage" },
      { name: "Settings", icon: Settings, path: "/cpanel_app/partners/settings" },
    ],
  },
  {
    name: "Blog", icon: FileText, path: "/cpanel_app/blog", hasSubmenu: true, submenuKey: "blog", section: "admin",
    submenu: [
      { name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app/blog" },
      { name: "Create Blog", icon: PlusCircle, path: "/cpanel_app/blog/create" },
      { name: "Report", icon: FileText, path: "/cpanel_app/blog/report" },
      { name: "Settings", icon: Settings, path: "/cpanel_app/blog/settings" },
    ],
  },
  {
    name: "Careers", icon: Briefcase, path: "/cpanel_app/careers", hasSubmenu: true, submenuKey: "careers", section: "admin",
    submenu: [
      { name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app/careers" },
      { name: "Open Jobs", icon: Briefcase, path: "/cpanel_app/careers/jobs" },
      { name: "Review", icon: FileText, path: "/cpanel_app/careers/review" },
    ],
  },
  {
    name: "Campaigns", icon: Megaphone, path: "/cpanel_app/campaigns", hasSubmenu: true, submenuKey: "campaigns", section: "admin",
    submenu: [
      { name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app/campaigns" },
      { name: "Add Campaign", icon: PlusCircle, path: "/cpanel_app/campaigns/add" },
      { name: "Reports", icon: FileText, path: "/cpanel_app/campaigns/reports" },
      { name: "Settings", icon: Settings, path: "/cpanel_app/campaigns/settings" },
    ],
  },
  {
    name: "Reviews", icon: Star, path: "/cpanel_app/reviews", hasSubmenu: true, submenuKey: "reviews", section: "admin",
    submenu: [
      { name: "Dashboard", icon: LayoutDashboard, path: "/cpanel_app/reviews" },
      { name: "Manage Reviews", icon: MessageSquare, path: "/cpanel_app/reviews/manage" },
      { name: "Settings", icon: Settings, path: "/cpanel_app/reviews/settings" },
    ],
  },
  {
    name: "System Settings", icon: Settings, path: "/cpanel_app/settings", hasSubmenu: true, submenuKey: "settings", section: "admin",
    submenu: [
      { name: "General", icon: Sliders, path: "/cpanel_app/settings" },
      { name: "Performance", icon: Zap, path: "/cpanel_app/settings/performance" },
      { name: "Security", icon: Lock, path: "/cpanel_app/settings/security" },
      { name: "OTP & Messaging", icon: MessageSquare, path: "/cpanel_app/settings/otp" },
      { name: "SEO", icon: Search, path: "/cpanel_app/settings/seo" },
      { name: "Notifications", icon: Bell, path: "/cpanel_app/settings/notifications" },
      { name: "Regional", icon: Globe, path: "/cpanel_app/settings/regional" },
      { name: "Backup", icon: Database, path: "/cpanel_app/settings/backup" },
      { name: "System Info", icon: Monitor, path: "/cpanel_app/settings/system" },
    ],
  },
  {
    name: "Branding", icon: Palette, path: "/cpanel_app/branding", hasSubmenu: true, submenuKey: "branding", section: "admin",
    submenu: [
      { name: "Logo & App Name", icon: ImageIcon, path: "/cpanel_app/branding" },
      { name: "Page Customization", icon: Layout, path: "/cpanel_app/branding/pages" },
      { name: "Leadership Team", icon: Users, path: "/cpanel_app/branding/leadership" },
    ],
  },
  { name: "Issue Tracker", icon: Bug, path: "/cpanel_app/issues", section: "admin" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [manualExpandedMenu, setManualExpandedMenu] = useState<string | null>(null);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(null);
  const pathname = usePathname();
  const router = useRouter();

  // Auto-expand based on pathname
  const autoExpandedMenu = useCallback(() => {
    for (const item of defaultMenuItems) {
      if (item.hasSubmenu && item.submenu) {
        if (item.submenu.some(sub => pathname.startsWith(sub.path))) return item.submenuKey;
      }
    }
    return null;
  }, [pathname]);

  const expandedMenu = manualExpandedMenu ?? autoExpandedMenu();

  useEffect(() => {
    fetch("/api/cpanel/auth").then(res => res.json()).then(data => {
      if (data.success && data.user) setSession(data.user);
      else router.push("/cpanel_app/login");
    }).catch(() => router.push("/cpanel_app/login")).finally(() => setLoading(false));

    // Fetch branding settings
    fetch("/api/branding").then(r => r.json()).then(d => setSettings(d.settings || d)).catch(() => {});
  }, [router]);

  const handleLogout = async () => {
    try { await fetch("/api/cpanel/auth", { method: "DELETE" }); } catch {}
    router.push("/cpanel_app/login");
  };

  const toggleSubmenu = (menuName: string) => {
    if (!isSidebarOpen) { setSidebarOpen(true); setManualExpandedMenu(menuName); }
    else { setManualExpandedMenu(prev => prev === menuName ? null : menuName); }
  };

  const appName = settings?.app_name || "ORYXOS";
  const logoUrl = settings?.logo_url;

  const renderBreadcrumbs = () => {
    const crumbs: { name: string; path: string }[] = [{ name: "Admin", path: "/cpanel_app" }];
    for (const item of defaultMenuItems) {
      if (item.path === pathname) { crumbs.push({ name: item.name, path: item.path }); break; }
      if (item.submenu) {
        const sub = item.submenu.find(s => pathname === s.path || (s.path !== "/cpanel_app" && pathname.startsWith(s.path)));
        if (sub) { crumbs.push({ name: item.name, path: item.path }, { name: sub.name, path: sub.path }); break; }
      }
    }
    return (
      <div className="flex items-center gap-2 overflow-hidden">
        {crumbs.map((crumb, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span className="text-[#605E5C] opacity-30 text-[10px]">/</span>}
            <span className={`text-[12px] whitespace-nowrap uppercase tracking-wider ${i === crumbs.length - 1 ? "font-bold text-[#323130] dark:text-white" : "font-medium text-[#605E5C] cursor-pointer hover:text-[#0078D4]"}`} onClick={() => i < crumbs.length - 1 && router.push(crumb.path)}>{crumb.name}</span>
          </React.Fragment>
        ))}
      </div>
    );
  };

  const renderMenuItem = (item: MenuItem) => {
    const isActive = pathname === item.path || (item.path !== "/cpanel_app" && pathname.startsWith(item.path) && !item.hasSubmenu);
    const isSubActive = item.hasSubmenu && item.submenu?.some(sub => pathname === sub.path || (sub.path !== "/cpanel_app" && pathname.startsWith(sub.path)));
    const active = isActive || isSubActive;
    const isExpanded = item.hasSubmenu && expandedMenu === item.submenuKey;

    return (
      <div key={item.name} className="relative">
        {item.hasSubmenu ? (
          <div onClick={() => toggleSubmenu(item.submenuKey!)} className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-all cursor-pointer ${active ? "bg-[#F3F2F1] dark:bg-white/5 text-[#0078D4]" : "text-[#323130] dark:text-white/80 hover:bg-[#F3F2F1] dark:hover:bg-white/5"}`}>
            <item.icon className={`w-5 h-5 shrink-0 ${active ? "text-[#0078D4]" : "text-[#605E5C] dark:text-white/60"}`} />
            {isSidebarOpen && (<>
              <span className={`text-[14px] flex-1 ${active ? "font-bold" : "font-medium"}`}>{item.name}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
            </>)}
            {active && <motion.div layoutId="activeTab" className="absolute left-0 w-1 h-6 bg-[#0078D4] rounded-r-full" />}
          </div>
        ) : (
          <Link href={item.path}>
            <div className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-all relative ${active ? "bg-[#F3F2F1] dark:bg-white/5 text-[#0078D4]" : "text-[#323130] dark:text-white/80 hover:bg-[#F3F2F1] dark:hover:bg-white/5"}`}>
              <item.icon className={`w-5 h-5 shrink-0 ${active ? "text-[#0078D4]" : "text-[#605E5C] dark:text-white/60"}`} />
              {isSidebarOpen && <span className={`text-[14px] ${active ? "font-bold" : "font-medium"}`}>{item.name}</span>}
              {active && <motion.div layoutId="activeTab" className="absolute left-0 w-1 h-6 bg-[#0078D4] rounded-r-full" />}
            </div>
          </Link>
        )}
        {item.hasSubmenu && (
          <AnimatePresence>
            {isExpanded && isSidebarOpen && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="ml-5 mt-1 space-y-1 border-l border-[#EDEBE9] dark:border-white/10 pl-3 py-1">
                  {item.submenu?.map(sub => {
                    const subActive = pathname === sub.path;
                    return (
                      <Link key={sub.name} href={sub.path}>
                        <div className={`flex items-center gap-3 px-3 py-2 rounded-[4px] text-[13px] transition-all ${subActive ? "bg-[#F3F2F1] dark:bg-white/5 text-[#0078D4] font-bold" : "text-[#605E5C] dark:text-white/60 hover:bg-[#F3F2F1] dark:hover:bg-white/5"}`}>
                          <sub.icon className="w-4 h-4 shrink-0" />
                          <span>{sub.name}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    );
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-[#F3F2F1] dark:bg-[#1b1a19]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-2 border-[#0078D4]/30 border-t-[#0078D4] rounded-full animate-spin" />
        <p className="text-[#605E5C] text-sm">Loading session...</p>
      </div>
    </div>
  );

  const coreItems = defaultMenuItems.filter(i => i.section === "core");
  const adminItems = defaultMenuItems.filter(i => i.section === "admin");

  return (
    <div className="flex h-screen bg-[#F3F2F1] dark:bg-[#1b1a19]">
      {/* Sidebar */}
      <motion.aside initial={false} animate={{ width: isSidebarOpen ? 260 : 64 }} className="bg-white dark:bg-[#252423] border-r border-[#EDEBE9] dark:border-[#323130] flex flex-col z-20 relative shadow-sm">
        {/* Logo Section */}
        <div className="h-12 flex items-center px-4 bg-[#0078D4] text-white overflow-hidden shrink-0">
          <div className="w-8 h-8 rounded-[4px] flex items-center justify-center shrink-0 hover:bg-white/10 cursor-pointer transition-colors overflow-hidden">
            {logoUrl && (logoUrl.startsWith("/uploads/") || logoUrl.startsWith("http")) ? (
              <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
            ) : (
              <LayoutDashboard className="w-5 h-5" />
            )}
          </div>
          <AnimatePresence mode="wait">
            {isSidebarOpen && (
              <motion.span key="title" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="ml-3 text-[16px] font-bold tracking-tight whitespace-nowrap">
                <span className="text-white">{appName.slice(0, -2)}</span>
                <span className="opacity-70">{appName.slice(-2)}</span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 space-y-1 mt-4 overflow-y-auto scrollbar-hide">
          {/* Core Section */}
          {coreItems.map(renderMenuItem)}

          {/* Admin Section */}
          {isSidebarOpen && (
            <div className="pt-4 pb-2 mt-4 border-t border-[#EDEBE9] dark:border-white/10">
              <p className="text-[10px] font-bold text-[#605E5C] uppercase tracking-[0.15em] px-4">Administration</p>
            </div>
          )}
          {!isSidebarOpen && <div className="my-3 border-t border-[#EDEBE9] dark:border-white/10" />}
          {adminItems.map(renderMenuItem)}
        </nav>

        {/* Logout */}
        <div className="p-2 border-t border-[#EDEBE9] dark:border-white/10">
          <button onClick={handleLogout} className="flex items-center gap-4 px-3 py-2 w-full rounded-[4px] text-[#A4262C] hover:bg-[#A4262C]/5 transition-all">
            <LogOut className="w-5 h-5 shrink-0" />
            {isSidebarOpen && <span className="text-[14px] font-medium">Logout</span>}
          </button>
        </div>

        {/* Collapse toggle */}
        <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="absolute -right-3 top-16 w-6 h-6 bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-full flex items-center justify-center shadow-sm hover:bg-[#F3F2F1] transition-colors z-30">
          <ChevronLeft className={`w-3.5 h-3.5 text-[#605E5C] transition-transform ${!isSidebarOpen ? "rotate-180" : ""}`} />
        </button>
      </motion.aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#F3F2F1] dark:bg-[#1b1a19]">
        {/* Header */}
        <header className="h-12 bg-white dark:bg-[#252423] border-b border-[#EDEBE9] dark:border-[#323130] flex items-center justify-between px-6 shrink-0 z-10 shadow-sm">
          <div className="flex items-center gap-4">
            <span className="text-[#0078D4] font-semibold text-sm hidden md:block">Admin Center</span>
            <div className="w-px h-4 bg-[#EDEBE9] hidden md:block" />
            {renderBreadcrumbs()}
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <button className="p-2 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/5 text-[#605E5C] dark:text-white/60 transition-colors">
              <Settings className="w-5 h-5" />
            </button>
            <div className="w-px h-4 bg-[#EDEBE9] mx-1" />
            <div className="flex items-center gap-3 pl-2 group cursor-pointer">
              <div className="text-right hidden sm:block">
                <p className="text-[13px] font-semibold text-[#323130] dark:text-white leading-none">{session?.fullName || session?.username || "Admin"}</p>
                <p className="text-[10px] text-[#0078D4] font-bold uppercase tracking-widest mt-1 opacity-80">{session?.role || "Super Admin"}</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#0078D4] flex items-center justify-center text-white font-bold text-xs shadow-sm group-hover:scale-105 transition-transform">
                {(session?.fullName || session?.username || "SA").charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 scrollbar-hide">
          <div className="max-w-[1600px] mx-auto">{children}</div>
        </div>
      </main>
    </div>
  );
}
