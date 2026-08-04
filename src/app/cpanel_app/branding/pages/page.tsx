"use client";

import { useState, useEffect, useCallback } from "react";
import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion, AnimatePresence } from "framer-motion";
import {
  Save, RefreshCw, Eye, Code, Layout, Megaphone, BarChart3, Sparkles,
  Link2, Type, Palette, Check, AlertTriangle, Plus, Trash2, Loader2,
  Twitter, Linkedin, Github, Youtube, Instagram,
} from "lucide-react";

interface StatNumber {
  label: string;
  value: string;
}
interface Feature {
  icon: string;
  title: string;
  description: string;
}
interface SocialLinks {
  twitter: string;
  linkedin: string;
  github: string;
  youtube: string;
  instagram: string;
}
interface PageCustomization {
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  heroBadge: string;
  heroStyle: "gradient" | "mesh" | "solid" | "image";
  heroPrimaryColor: string;
  aboutTagline: string;
  aboutDescription: string;
  statNumbers: StatNumber[];
  features: Feature[];
  socialLinks: SocialLinks;
  footerTagline: string;
  footerCopyright: string;
  announcementBar: string;
  announcementBarEnabled: boolean;
}

const DEFAULTS: PageCustomization = {
  heroHeadline: "The Operating System for Modern Business",
  heroSubheadline:
    "OryxOS unifies HR, CRM, ERP, Projects, and Finance into one intelligent platform — built for teams that move fast.",
  heroCtaPrimary: "Start Free",
  heroCtaSecondary: "Watch Demo",
  heroBadge: "Now with AI Automation",
  heroStyle: "mesh",
  heroPrimaryColor: "#0078D4",
  aboutTagline: "One platform. Every business workflow.",
  aboutDescription:
    "From hiring your first employee to closing enterprise deals, OryxOS grows with you. Replace 12 disconnected tools with a single source of truth.",
  statNumbers: [
    { label: "Active Teams", value: "12,000+" },
    { label: "Workflows Automated", value: "4.2M" },
    { label: "Uptime", value: "99.99%" },
    { label: "Countries", value: "80+" },
  ],
  features: [
    { icon: "Users", title: "Human Resources", description: "Employee records, payroll, leave, attendance, and performance reviews." },
    { icon: "Target", title: "CRM & Sales", description: "Pipeline, leads, deals, and customer 360 with AI scoring." },
    { icon: "Boxes", title: "ERP & Inventory", description: "Products, suppliers, orders, and real-time stock across warehouses." },
    { icon: "KanbanSquare", title: "Project Management", description: "Tasks, milestones, time tracking, and Gantt charts for every team." },
  ],
  socialLinks: {
    twitter: "https://twitter.com/oryxos",
    linkedin: "https://linkedin.com/company/oryxos",
    github: "https://github.com/oryxos",
    youtube: "",
    instagram: "",
  },
  footerTagline: "Built for teams that refuse to settle for fragmented software.",
  footerCopyright: "OryxOS. All rights reserved.",
  announcementBar: "🎉 OryxOS 3.0 is here — now with native AI automations across every module.",
  announcementBarEnabled: true,
};

const HERO_STYLES = [
  { id: "mesh", label: "Animated Mesh", desc: "Gradient blobs" },
  { id: "gradient", label: "Linear Gradient", desc: "Smooth color flow" },
  { id: "solid", label: "Solid Color", desc: "Flat brand color" },
  { id: "image", label: "Image Background", desc: "Custom hero image" },
] as const;

const ICON_OPTIONS = ["Users", "Target", "Boxes", "KanbanSquare", "TrendingUp", "Shield", "Zap", "Globe", "Database", "Bot"];

const SOCIAL_FIELDS = [
  { key: "twitter" as const, label: "Twitter / X", icon: Twitter },
  { key: "linkedin" as const, label: "LinkedIn", icon: Linkedin },
  { key: "github" as const, label: "GitHub", icon: Github },
  { key: "youtube" as const, label: "YouTube", icon: Youtube },
  { key: "instagram" as const, label: "Instagram", icon: Instagram },
];

export default function PageCustomizationPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<PageCustomization>(DEFAULTS);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [activeTab, setActiveTab] = useState<"hero" | "about" | "features" | "social" | "footer">("hero");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/cpanel/branding/pages");
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      }
    } catch {
      /* non-fatal */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const res = await fetch("/api/cpanel/branding/pages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
        setMessage({ type: "success", text: "Page customization saved successfully!" });
        setTimeout(() => setMessage({ type: "", text: "" }), 3000);
      } else {
        setMessage({ type: "error", text: json.error || "Failed to save" });
      }
    } catch {
      setMessage({ type: "error", text: "Network error" });
    } finally {
      setSaving(false);
    }
  };

  const update = <K extends keyof PageCustomization>(key: K, value: PageCustomization[K]) =>
    setData((prev) => ({ ...prev, [key]: value }));

  const updateStat = (idx: number, field: keyof StatNumber, value: string) => {
    setData((prev) => {
      const next = [...prev.statNumbers];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, statNumbers: next };
    });
  };
  const addStat = () =>
    setData((prev) => ({ ...prev, statNumbers: [...prev.statNumbers, { label: "New Stat", value: "0" }] }));
  const removeStat = (idx: number) =>
    setData((prev) => ({ ...prev, statNumbers: prev.statNumbers.filter((_, i) => i !== idx) }));

  const updateFeature = (idx: number, field: keyof Feature, value: string) => {
    setData((prev) => {
      const next = [...prev.features];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, features: next };
    });
  };
  const addFeature = () =>
    setData((prev) => ({ ...prev, features: [...prev.features, { icon: "Zap", title: "New Feature", description: "Describe this feature." }] }));
  const removeFeature = (idx: number) =>
    setData((prev) => ({ ...prev, features: prev.features.filter((_, i) => i !== idx) }));

  const updateSocial = (key: keyof SocialLinks, value: string) =>
    setData((prev) => ({ ...prev, socialLinks: { ...prev.socialLinks, [key]: value } }));

  const heroBg = (() => {
    const c = data.heroPrimaryColor;
    switch (data.heroStyle) {
      case "solid":
        return { background: c };
      case "gradient":
        return { background: `linear-gradient(135deg, ${c} 0%, ${c}cc 100%)` };
      case "mesh":
        return {
          background: `radial-gradient(circle at 20% 30%, ${c}55 0%, transparent 45%), radial-gradient(circle at 80% 70%, ${c}33 0%, transparent 45%), ${c}11`,
        };
      default:
        return { background: `linear-gradient(135deg, ${c}22 0%, ${c}11 100%)` };
    }
  })();

  const tabs = [
    { id: "hero" as const, label: "Hero Section", icon: Layout },
    { id: "about" as const, label: "About & Stats", icon: BarChart3 },
    { id: "features" as const, label: "Features", icon: Sparkles },
    { id: "social" as const, label: "Social Links", icon: Link2 },
    { id: "footer" as const, label: "Footer & Banner", icon: Type },
  ];

  if (loading) {
    return (
      <AdminLayout>
        <div className="max-w-5xl">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-8 shadow-sm">
            <Loader2 className="w-8 h-8 border-2 border-[#0078D4]/30 border-t-[#0078D4] rounded-full animate-spin mb-3" />
            <p className="text-[#605E5C] dark:text-white/60 text-sm">Loading page customization...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-6xl">
        {/* Header */}
        <div className="mb-6">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase flex items-center gap-2">
              <Palette className="h-7 w-7 text-[#0078D4]" />
              Page Customization
            </h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
              <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
                Customize the public-facing landing &amp; company page content
              </span>
            </p>
          </motion.div>
        </div>

        {/* Message */}
        <AnimatePresence>
          {message.text && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`mb-6 p-4 rounded-[4px] border flex items-center gap-3 ${
                message.type === "success"
                  ? "bg-[#107C10]/10 border-[#107C10]/20 text-[#107C10]"
                  : "bg-[#A4262C]/10 border-[#A4262C]/20 text-[#A4262C]"
              }`}
            >
              {message.type === "success" ? (
                <Check className="w-4 h-4 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              )}
              <span className="text-[13px] font-semibold">{message.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Editor (left, 3 cols) */}
          <div className="lg:col-span-3">
            {/* Tabs */}
            <div className="flex gap-1 mb-5 border-b border-[#EDEBE9] dark:border-white/10 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3 py-3 text-[12px] font-bold transition-all relative whitespace-nowrap ${
                    activeTab === tab.id
                      ? "text-[#0078D4] after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-0.5 after:bg-[#0078D4]"
                      : "text-[#605E5C] dark:text-white/60 hover:text-[#323130] dark:hover:text-white hover:bg-[#F3F2F1] dark:hover:bg-white/5"
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  {tab.label.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="space-y-5">
              {/* HERO TAB */}
              {activeTab === "hero" && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6 space-y-5">
                  <div className="flex items-center gap-3 mb-1">
                    <Layout size={18} className="text-[#0078D4]" />
                    <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Hero Section</h3>
                  </div>

                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Badge Text</label>
                    <input className="cpanel-input" value={data.heroBadge} onChange={(e) => update("heroBadge", e.target.value)} placeholder="e.g. Now with AI Automation" />
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Headline</label>
                    <input className="cpanel-input" value={data.heroHeadline} onChange={(e) => update("heroHeadline", e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Subheadline</label>
                    <textarea className="cpanel-input min-h-[72px]" style={{ height: "auto", paddingTop: "8px" }} value={data.heroSubheadline} onChange={(e) => update("heroSubheadline", e.target.value)} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Primary CTA</label>
                      <input className="cpanel-input" value={data.heroCtaPrimary} onChange={(e) => update("heroCtaPrimary", e.target.value)} />
                    </div>
                    <div>
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Secondary CTA</label>
                      <input className="cpanel-input" value={data.heroCtaSecondary} onChange={(e) => update("heroCtaSecondary", e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Hero Style</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {HERO_STYLES.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => update("heroStyle", s.id)}
                          className={`p-3 rounded-[4px] border-2 text-left transition-all ${
                            data.heroStyle === s.id
                              ? "border-[#0078D4] bg-[#0078D4]/5"
                              : "border-[#EDEBE9] dark:border-white/10 hover:border-[#605E5C]"
                          }`}
                        >
                          <p className="text-[12px] font-bold text-[#323130] dark:text-white">{s.label}</p>
                          <p className="text-[10px] text-[#605E5C] dark:text-white/60 mt-0.5">{s.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Primary Brand Color</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={data.heroPrimaryColor}
                        onChange={(e) => update("heroPrimaryColor", e.target.value)}
                        className="h-10 w-14 rounded-[4px] border border-[#EDEBE9] dark:border-white/10 bg-transparent cursor-pointer"
                      />
                      <input className="cpanel-input font-mono" value={data.heroPrimaryColor} onChange={(e) => update("heroPrimaryColor", e.target.value)} />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ABOUT + STATS TAB */}
              {activeTab === "about" && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6 space-y-5">
                  <div className="flex items-center gap-3 mb-1">
                    <BarChart3 size={18} className="text-[#0078D4]" />
                    <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">About &amp; Stats</h3>
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">About Tagline</label>
                    <input className="cpanel-input" value={data.aboutTagline} onChange={(e) => update("aboutTagline", e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">About Description</label>
                    <textarea className="cpanel-input min-h-[80px]" style={{ height: "auto", paddingTop: "8px" }} value={data.aboutDescription} onChange={(e) => update("aboutDescription", e.target.value)} />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">Stat Numbers</label>
                      <button onClick={addStat} className="text-[11px] font-bold text-[#0078D4] hover:underline flex items-center gap-1">
                        <Plus className="w-3 h-3" /> ADD STAT
                      </button>
                    </div>
                    <div className="space-y-2">
                      {data.statNumbers.map((stat, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input className="cpanel-input flex-1" placeholder="Value" value={stat.value} onChange={(e) => updateStat(i, "value", e.target.value)} />
                          <input className="cpanel-input flex-1" placeholder="Label" value={stat.label} onChange={(e) => updateStat(i, "label", e.target.value)} />
                          <button onClick={() => removeStat(i)} className="p-2 rounded-[4px] hover:bg-[#A4262C]/10 text-[#605E5C] hover:text-[#A4262C] transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* FEATURES TAB */}
              {activeTab === "features" && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6 space-y-5">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-3">
                      <Sparkles size={18} className="text-[#0078D4]" />
                      <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Feature Highlights</h3>
                    </div>
                    <button onClick={addFeature} className="text-[11px] font-bold text-[#0078D4] hover:underline flex items-center gap-1">
                      <Plus className="w-3 h-3" /> ADD FEATURE
                    </button>
                  </div>
                  <div className="space-y-3">
                    {data.features.map((f, i) => (
                      <div key={i} className="border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 space-y-3 bg-[#F9F8F8] dark:bg-white/5">
                        <div className="flex items-center gap-2">
                          <select className="cpanel-input w-40" value={f.icon} onChange={(e) => updateFeature(i, "icon", e.target.value)}>
                            {ICON_OPTIONS.map((ic) => (
                              <option key={ic} value={ic}>{ic}</option>
                            ))}
                          </select>
                          <input className="cpanel-input flex-1" placeholder="Title" value={f.title} onChange={(e) => updateFeature(i, "title", e.target.value)} />
                          <button onClick={() => removeFeature(i)} className="p-2 rounded-[4px] hover:bg-[#A4262C]/10 text-[#605E5C] hover:text-[#A4262C] transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <textarea className="cpanel-input min-h-[60px]" style={{ height: "auto", paddingTop: "8px" }} placeholder="Description" value={f.description} onChange={(e) => updateFeature(i, "description", e.target.value)} />
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* SOCIAL TAB */}
              {activeTab === "social" && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6 space-y-4">
                  <div className="flex items-center gap-3 mb-1">
                    <Link2 size={18} className="text-[#0078D4]" />
                    <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Social Links</h3>
                  </div>
                  {SOCIAL_FIELDS.map(({ key, label, icon: Icon }) => (
                    <div key={key}>
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">{label}</label>
                      <div className="relative">
                        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#605E5C] dark:text-white/40" />
                        <input
                          className="cpanel-input pl-9"
                          placeholder={`https://${key}.com/...`}
                          value={data.socialLinks[key]}
                          onChange={(e) => updateSocial(key, e.target.value)}
                        />
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}

              {/* FOOTER TAB */}
              {activeTab === "footer" && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6 space-y-5">
                  <div className="flex items-center gap-3 mb-1">
                    <Type size={18} className="text-[#0078D4]" />
                    <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Footer &amp; Announcement</h3>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">Announcement Bar</label>
                      <button
                        onClick={() => update("announcementBarEnabled", !data.announcementBarEnabled)}
                        className={`relative w-11 h-6 rounded-full transition-colors ${data.announcementBarEnabled ? "bg-[#0078D4]" : "bg-[#EDEBE9] dark:bg-white/20"}`}
                      >
                        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${data.announcementBarEnabled ? "translate-x-5" : ""}`} />
                      </button>
                    </div>
                    {data.announcementBarEnabled && (
                      <input className="cpanel-input" value={data.announcementBar} onChange={(e) => update("announcementBar", e.target.value)} placeholder="Announcement text..." />
                    )}
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Footer Tagline</label>
                    <textarea className="cpanel-input min-h-[64px]" style={{ height: "auto", paddingTop: "8px" }} value={data.footerTagline} onChange={(e) => update("footerTagline", e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Footer Copyright</label>
                    <input className="cpanel-input" value={data.footerCopyright} onChange={(e) => update("footerCopyright", e.target.value)} />
                  </div>
                </motion.div>
              )}
            </div>

            {/* Save */}
            <div className="mt-6">
              <button
                onClick={handleSave}
                disabled={saving}
                className="bg-[#0078D4] hover:bg-[#005A9E] text-white rounded-[4px] h-11 px-6 font-semibold text-[13px] transition-colors disabled:opacity-60 flex items-center justify-center gap-2 min-w-[140px]"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Live Preview (right, 2 cols) */}
          <div className="lg:col-span-2">
            <div className="sticky top-4">
              <div className="flex items-center gap-2 mb-3">
                <Eye size={16} className="text-[#0078D4]" />
                <h3 className="text-[13px] font-bold text-[#323130] dark:text-white uppercase tracking-wider">Live Preview</h3>
              </div>
              <div className="border border-[#EDEBE9] dark:border-white/10 rounded-[4px] overflow-hidden bg-white shadow-sm">
                {/* Browser chrome */}
                <div className="bg-[#F3F2F1] dark:bg-white/5 border-b border-[#EDEBE9] dark:border-white/10 p-2 flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#F1707B]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FFB900]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#107C10]" />
                  <div className="ml-2 text-[10px] text-[#605E5C] dark:text-white/50 font-mono truncate">oryxos.com</div>
                </div>
                {/* Rendered preview */}
                <div className="overflow-y-auto max-h-[600px]">
                  {/* Announcement bar */}
                  {data.announcementBarEnabled && data.announcementBar && (
                    <div className="px-3 py-1.5 text-center text-[10px] font-semibold text-white" style={{ background: data.heroPrimaryColor }}>
                      {data.announcementBar}
                    </div>
                  )}
                  {/* Hero */}
                  <div className="p-6 text-center" style={heroBg}>
                    {data.heroBadge && (
                      <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold mb-2" style={{ background: `${data.heroPrimaryColor}22`, color: data.heroPrimaryColor }}>
                        {data.heroBadge}
                      </span>
                    )}
                    <h2 className="text-[16px] font-extrabold text-[#323130] dark:text-white leading-tight">{data.heroHeadline}</h2>
                    <p className="text-[10px] text-[#605E5C] dark:text-white/60 mt-2 leading-relaxed">{data.heroSubheadline}</p>
                    <div className="flex items-center justify-center gap-2 mt-3">
                      <span className="px-3 py-1 rounded-[4px] text-[10px] font-bold text-white" style={{ background: data.heroPrimaryColor }}>
                        {data.heroCtaPrimary}
                      </span>
                      <span className="px-3 py-1 rounded-[4px] text-[10px] font-bold border" style={{ borderColor: data.heroPrimaryColor, color: data.heroPrimaryColor }}>
                        {data.heroCtaSecondary}
                      </span>
                    </div>
                  </div>
                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-px bg-[#EDEBE9] dark:bg-white/10">
                    {data.statNumbers.slice(0, 4).map((s, i) => (
                      <div key={i} className="bg-white dark:bg-[#252423] p-3 text-center">
                        <p className="text-[14px] font-extrabold" style={{ color: data.heroPrimaryColor }}>{s.value}</p>
                        <p className="text-[9px] text-[#605E5C] dark:text-white/60 uppercase tracking-wide mt-0.5">{s.label}</p>
                      </div>
                    ))}
                  </div>
                  {/* About */}
                  <div className="p-5 border-t border-[#EDEBE9] dark:border-white/10">
                    <p className="text-[12px] font-bold text-[#323130] dark:text-white">{data.aboutTagline}</p>
                    <p className="text-[10px] text-[#605E5C] dark:text-white/60 mt-1 leading-relaxed">{data.aboutDescription}</p>
                  </div>
                  {/* Features */}
                  <div className="p-5 border-t border-[#EDEBE9] dark:border-white/10 grid grid-cols-2 gap-3">
                    {data.features.slice(0, 4).map((f, i) => (
                      <div key={i} className="flex flex-col gap-1">
                        <div className="w-6 h-6 rounded-[4px] flex items-center justify-center" style={{ background: `${data.heroPrimaryColor}15` }}>
                          <Sparkles className="w-3 h-3" style={{ color: data.heroPrimaryColor }} />
                        </div>
                        <p className="text-[10px] font-bold text-[#323130] dark:text-white">{f.title}</p>
                        <p className="text-[9px] text-[#605E5C] dark:text-white/60 leading-snug line-clamp-2">{f.description}</p>
                      </div>
                    ))}
                  </div>
                  {/* Footer */}
                  <div className="p-4 border-t border-[#EDEBE9] dark:border-white/10 bg-[#F9F8F8] dark:bg-white/5">
                    <p className="text-[9px] text-[#605E5C] dark:text-white/60 leading-relaxed">{data.footerTagline}</p>
                    <div className="flex items-center gap-2 mt-2">
                      {SOCIAL_FIELDS.filter(({ key }) => data.socialLinks[key]).map(({ key, icon: Icon }) => (
                        <div key={key} className="w-5 h-5 rounded-[4px] flex items-center justify-center" style={{ background: `${data.heroPrimaryColor}15` }}>
                          <Icon className="w-2.5 h-2.5" style={{ color: data.heroPrimaryColor }} />
                        </div>
                      ))}
                    </div>
                    <p className="text-[8px] text-[#A19F9D] mt-2">© {new Date().getFullYear()} {data.footerCopyright}</p>
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-[#605E5C] dark:text-white/50 mt-2 text-center italic">
                Preview is a scaled representation. Actual page may vary.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
