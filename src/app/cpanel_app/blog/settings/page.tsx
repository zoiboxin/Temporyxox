"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Save, User, Tag, FileText, MessageSquare, Share2 } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

interface BlogSettings {
  defaultAuthor: string;
  defaultCategory: string;
  defaultStatus: "draft" | "published";
  autoGenerateSlug: boolean;
  commentsEnabled: boolean;
  socialSharing: boolean;
  blogTitle: string;
  blogDescription: string;
  postsPerPage: number;
}

const DEFAULT_SETTINGS: BlogSettings = {
  defaultAuthor: "OryxOS Editorial",
  defaultCategory: "CRM",
  defaultStatus: "draft",
  autoGenerateSlug: true,
  commentsEnabled: true,
  socialSharing: true,
  blogTitle: "OryxOS Blog",
  blogDescription: "Insights, guides, and product updates from the OryxOS team.",
  postsPerPage: 9,
};

const CATEGORIES = [
  "CRM",
  "HRM",
  "ERP",
  "Projects",
  "Finance",
  "Inventory",
  "Assets",
  "Procurement",
  "Engineering",
  "Operations",
  "General",
];

const SETTINGS_KEY = "blog_settings";

export default function BlogSettingsPage() {
  const [settings, setSettings] = useState<BlogSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/cpanel/settings?key=${SETTINGS_KEY}`, { cache: "no-store" });
        const data = await res.json();
        if (data?.value) {
          try {
            const parsed = JSON.parse(data.value);
            setSettings({ ...DEFAULT_SETTINGS, ...parsed });
          } catch {
            /* keep defaults */
          }
        }
      } catch {
        /* keep defaults */
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const update = <K extends keyof BlogSettings>(k: K, v: BlogSettings[K]) =>
    setSettings((s) => ({ ...s, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/cpanel/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: { [SETTINGS_KEY]: JSON.stringify(settings) },
        }),
      });
      const data = await res.json();
      if (data?.success) {
        toast.success("Blog settings saved successfully");
      } else {
        toast.error(data?.error || "Failed to save settings");
      }
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const toggle = (k: "autoGenerateSlug" | "commentsEnabled" | "socialSharing") =>
    setSettings((s) => ({ ...s, [k]: !s[k] }));

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">
            Blog Settings
          </h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
            <SettingsIcon size={14} className="text-[#0078D4]" />
            <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
              Configure blog defaults, comments, and sharing
            </span>
          </p>
        </div>

        {loading ? (
          <div className="max-w-3xl space-y-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 h-48 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="max-w-3xl space-y-6">
            {/* General */}
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-5 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#0078D4]" /> Blog Display
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">
                    Blog Title
                  </label>
                  <input
                    value={settings.blogTitle}
                    onChange={(e) => update("blogTitle", e.target.value)}
                    className="cpanel-input w-full"
                  />
                </div>
                <div>
                  <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">
                    Blog Description
                  </label>
                  <textarea
                    value={settings.blogDescription}
                    onChange={(e) => update("blogDescription", e.target.value)}
                    rows={2}
                    className="cpanel-input w-full"
                    style={{ height: "auto", minHeight: "60px", paddingTop: "8px" }}
                  />
                </div>
                <div>
                  <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">
                    Posts Per Page
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={36}
                    value={settings.postsPerPage}
                    onChange={(e) => update("postsPerPage", parseInt(e.target.value) || 9)}
                    className="cpanel-input w-full max-w-[180px]"
                  />
                </div>
              </div>
            </div>

            {/* Defaults */}
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-5 flex items-center gap-2">
                <SettingsIcon className="w-5 h-5 text-[#0078D4]" /> Post Defaults
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1 flex items-center gap-1">
                    <User className="w-3 h-3" /> Default Author
                  </label>
                  <input
                    value={settings.defaultAuthor}
                    onChange={(e) => update("defaultAuthor", e.target.value)}
                    className="cpanel-input w-full"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1 flex items-center gap-1">
                    <Tag className="w-3 h-3" /> Default Category
                  </label>
                  <select
                    value={settings.defaultCategory}
                    onChange={(e) => update("defaultCategory", e.target.value)}
                    className="cpanel-input w-full"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1 flex items-center gap-1">
                    <FileText className="w-3 h-3" /> Default Status
                  </label>
                  <select
                    value={settings.defaultStatus}
                    onChange={(e) => update("defaultStatus", e.target.value as BlogSettings["defaultStatus"])}
                    className="cpanel-input w-full"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <div className="flex items-center justify-between py-2 w-full">
                    <div>
                      <p className="text-[13px] font-semibold text-[#323130] dark:text-white">
                        Auto-generate slug
                      </p>
                      <p className="text-[11px] text-[#605E5C] dark:text-white/50">
                        From title when creating new posts
                      </p>
                    </div>
                    <Toggle checked={settings.autoGenerateSlug} onChange={() => toggle("autoGenerateSlug")} />
                  </div>
                </div>
              </div>
            </div>

            {/* Engagement */}
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-5 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#0078D4]" /> Engagement & Sharing
              </h2>
              <div className="space-y-1">
                <div className="flex items-center justify-between py-3 border-b border-[#EDEBE9]/50 dark:border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-[4px] bg-[#0078D4]/10 flex items-center justify-center">
                      <MessageSquare className="w-4 h-4 text-[#0078D4]" />
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-[#323130] dark:text-white">
                        Comments enabled
                      </p>
                      <p className="text-[11px] text-[#605E5C] dark:text-white/50">
                        Allow readers to comment on blog posts
                      </p>
                    </div>
                  </div>
                  <Toggle checked={settings.commentsEnabled} onChange={() => toggle("commentsEnabled")} />
                </div>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-[4px] bg-[#107C10]/10 flex items-center justify-center">
                      <Share2 className="w-4 h-4 text-[#107C10]" />
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-[#323130] dark:text-white">
                        Social sharing
                      </p>
                      <p className="text-[11px] text-[#605E5C] dark:text-white/50">
                        Show Twitter / LinkedIn / Copy Link buttons on posts
                      </p>
                    </div>
                  </div>
                  <Toggle checked={settings.socialSharing} onChange={() => toggle("socialSharing")} />
                </div>
              </div>
            </div>

            {/* Save button */}
            <div className="flex justify-end gap-3 sticky bottom-4">
              <button
                onClick={handleSave}
                disabled={saving}
                className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-8 py-3 rounded-[4px] text-sm font-semibold flex items-center gap-2 shadow-md disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" /> Save Settings
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </AdminLayout>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="relative inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="sr-only peer"
      />
      <div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
    </label>
  );
}
