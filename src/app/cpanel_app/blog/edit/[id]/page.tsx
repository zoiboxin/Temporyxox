"use client";

import { motion } from "framer-motion";
import { useRouter, useParams } from "next/navigation";
import {
  FileText,
  Save,
  Image as ImageIcon,
  Eye,
  Star,
  Flame,
  ArrowLeft,
  AlertCircle,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import AdminLayout from "@/components/cpanel/AdminLayout";

interface BlogFormData {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string;
  readTime: number;
  imageUrl: string;
  authorName: string;
  authorRole: string;
  isFeatured: boolean;
  isPopular: boolean;
  layoutSlot: "hero" | "full" | "half" | "quarter";
  status: "draft" | "published";
}

const AVAILABLE_IMAGES = [
  { path: "/blog/analytics.png", label: "Analytics" },
  { path: "/blog/assets.png", label: "Assets" },
  { path: "/blog/billing.png", label: "Billing" },
  { path: "/blog/calendar.png", label: "Calendar" },
  { path: "/blog/crm.png", label: "CRM" },
  { path: "/blog/documents.png", label: "Documents" },
  { path: "/blog/expenses.png", label: "Expenses" },
  { path: "/blog/finance.png", label: "Finance" },
  { path: "/blog/forms.png", label: "Forms" },
  { path: "/blog/hrm.png", label: "HRM" },
  { path: "/blog/inventory.png", label: "Inventory" },
  { path: "/blog/law-firm.png", label: "Law Firm" },
  { path: "/blog/messaging.png", label: "Messaging" },
  { path: "/blog/procurement.png", label: "Procurement" },
  { path: "/blog/projects.png", label: "Projects" },
  { path: "/blog/sales.png", label: "Sales" },
  { path: "/blog/sticky-notes.png", label: "Sticky Notes" },
  { path: "/blog/tasks.png", label: "Tasks" },
  { path: "/blog/visitors.png", label: "Visitors" },
];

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

const LAYOUT_SLOTS = [
  { value: "hero", label: "Hero (large featured)" },
  { value: "full", label: "Full width" },
  { value: "half", label: "Half width" },
  { value: "quarter", label: "Quarter width" },
];

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function BlogEditPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [autoSlug, setAutoSlug] = useState(false);
  const [post, setPost] = useState<BlogFormData | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const res = await fetch(`/api/cpanel/blogs/${id}`, { cache: "no-store" });
        const data = await res.json();
        if (data?.success && data.data) {
          const b = data.data;
          setPost({
            id: b.id,
            title: b.title || "",
            slug: b.slug || "",
            excerpt: b.excerpt || "",
            content: b.content || "",
            category: b.category || "General",
            tags: Array.isArray(b.tags) ? b.tags.join(", ") : "",
            readTime: b.readTime || 5,
            imageUrl: b.imageUrl || "/blog/analytics.png",
            authorName: b.authorName || "OryxOS Editorial",
            authorRole: b.authorRole || "Editorial Team",
            isFeatured: Boolean(b.isFeatured),
            isPopular: Boolean(b.isPopular),
            layoutSlot: b.layoutSlot || "full",
            status: b.status || "draft",
          });
        } else {
          toast.error(data?.error || "Blog not found");
          router.push("/cpanel_app/blog");
        }
      } catch {
        toast.error("Failed to load blog");
        router.push("/cpanel_app/blog");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  // Auto-update slug from title (only when toggled on)
  useEffect(() => {
    if (autoSlug && post) {
      setPost((p) => (p ? { ...p, slug: slugify(p.title) } : p));
    }
  }, [post?.title, autoSlug]);

  const update = <K extends keyof BlogFormData>(k: K, v: BlogFormData[K]) =>
    setPost((p) => (p ? { ...p, [k]: v } : p));

  const handleSave = async (publish = false) => {
    if (!post || !id) return;
    if (!post.title.trim()) {
      toast.error("Title is required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...post,
        status: publish ? "published" : post.status,
        tags: post.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      };
      const res = await fetch(`/api/cpanel/blogs/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data?.success) {
        toast.success(publish ? "Blog published!" : "Blog updated successfully");
        router.push("/cpanel_app/blog");
      } else {
        toast.error(data?.error || "Failed to update blog");
      }
    } catch {
      toast.error("Failed to update blog");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-6 space-y-4">
          <div className="h-8 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] w-1/3 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 h-96 animate-pulse" />
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 h-96 animate-pulse" />
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!post) {
    return (
      <AdminLayout>
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-12 text-center">
          <AlertCircle className="w-10 h-10 mx-auto text-[#A4262C] mb-3" />
          <h3 className="text-[16px] font-bold text-[#323130] dark:text-white mb-1">
            Blog not found
          </h3>
          <p className="text-[12px] text-[#605E5C] dark:text-white/60 mb-4">
            The blog post you&apos;re looking for doesn&apos;t exist.
          </p>
          <button
            onClick={() => router.push("/cpanel_app/blog")}
            className="inline-flex items-center gap-2 bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2 rounded-[4px] text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Blog Dashboard
          </button>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <button
              onClick={() => router.push("/cpanel_app/blog")}
              className="mt-1 p-2 rounded-[4px] border border-[#EDEBE9] dark:border-white/10 text-[#605E5C] dark:text-white/70 hover:bg-[#F3F2F1] dark:hover:bg-white/5 transition-colors"
              title="Back to dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">
                Edit Blog Post
              </h1>
              <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 truncate max-w-md">
                {post.title || "Untitled"}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => router.push("/cpanel_app/blog")}
              disabled={saving}
              className="border border-[#EDEBE9] dark:border-white/10 text-[#605E5C] dark:text-white/70 px-4 py-2.5 rounded-[4px] text-sm font-medium hover:bg-[#F3F2F1] dark:hover:bg-white/5 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={() => handleSave(false)}
              disabled={saving}
              className="border border-[#0078D4] text-[#0078D4] px-4 py-2.5 rounded-[4px] text-sm font-semibold hover:bg-[#0078D4]/5 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Save Changes
            </button>
            <button
              onClick={() => handleSave(true)}
              disabled={saving}
              className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" /> Save & Publish
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main editor */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <div className="space-y-4">
                <div>
                  <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">
                    Title <span className="text-[#A4262C]">*</span>
                  </label>
                  <input
                    value={post.title}
                    onChange={(e) => update("title", e.target.value)}
                    placeholder="Enter blog post title…"
                    className="cpanel-input w-full text-[16px] font-semibold"
                  />
                </div>
                <div>
                  <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1 flex items-center justify-between">
                    <span>Slug</span>
                    <label className="flex items-center gap-2 text-[11px] font-normal text-[#605E5C] dark:text-white/60">
                      <input
                        type="checkbox"
                        checked={autoSlug}
                        onChange={(e) => setAutoSlug(e.target.checked)}
                        className="w-3 h-3 accent-[#0078D4]"
                      />
                      Auto-generate from title
                    </label>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[#605E5C] text-sm font-mono">/blog/</span>
                    <input
                      value={post.slug}
                      onChange={(e) => update("slug", e.target.value)}
                      placeholder="url-slug"
                      className="cpanel-input flex-1 font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">
                    Excerpt
                  </label>
                  <textarea
                    value={post.excerpt}
                    onChange={(e) => update("excerpt", e.target.value)}
                    placeholder="Short summary that appears in blog cards…"
                    rows={2}
                    className="cpanel-input w-full"
                    style={{ height: "auto", minHeight: "60px", paddingTop: "8px" }}
                  />
                </div>
                <div>
                  <label className="text-[13px] font-bold text-[#323130] dark:text-white block mb-1">
                    Content (HTML)
                  </label>
                  <textarea
                    value={post.content}
                    onChange={(e) => update("content", e.target.value)}
                    placeholder="<h2>Introduction</h2><p>Write your blog content here…</p>"
                    rows={12}
                    className="cpanel-input w-full font-mono text-[12px]"
                    style={{ height: "auto", minHeight: "320px", paddingTop: "8px" }}
                  />
                  <p className="text-[11px] text-[#605E5C] dark:text-white/50 mt-1">
                    Supports HTML: &lt;h2&gt;, &lt;h3&gt;, &lt;p&gt;, &lt;blockquote&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;strong&gt;, &lt;a&gt;
                  </p>
                </div>
              </div>
            </div>

            {/* Live preview */}
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4 flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#0078D4]" /> Content Preview
              </h2>
              <div
                className="prose prose-sm max-w-none text-[#323130] dark:text-white/90 [&_h2]:text-[#0078D4] [&_h2]:font-bold [&_h2]:text-[18px] [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-[#323130] dark:[&_h3]:text-white [&_h3]:font-semibold [&_h3]:text-[14px] [&_h3]:mt-3 [&_h3]:mb-1 [&_p]:text-[13px] [&_p]:leading-relaxed [&_p]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-[#0078D4] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-[#605E5C] dark:[&_blockquote]:text-white/70 [&_a]:text-[#0078D4] [&_a]:underline"
                dangerouslySetInnerHTML={{
                  __html:
                    post.content ||
                    "<p class='text-[#605E5C] dark:text-white/40 italic'>Your content preview will appear here…</p>",
                }}
              />
            </div>
          </div>

          {/* Sidebar settings */}
          <div className="space-y-6">
            {/* Featured image */}
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#0078D4]" /> Featured Image
              </h2>
              <div className="w-full h-32 border border-[#EDEBE9] dark:border-white/10 rounded-[4px] overflow-hidden bg-[#F3F2F1]/50 dark:bg-white/5 mb-3 flex items-center justify-center">
                {post.imageUrl ? (
                   
                  <img
                    src={post.imageUrl}
                    alt="Featured"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.opacity = "0";
                    }}
                  />
                ) : (
                  <ImageIcon className="w-8 h-8 text-[#605E5C]/40" />
                )}
              </div>
              <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">
                Choose from library
              </label>
              <select
                value={post.imageUrl}
                onChange={(e) => update("imageUrl", e.target.value)}
                className="cpanel-input w-full mb-3"
              >
                {AVAILABLE_IMAGES.map((img) => (
                  <option key={img.path} value={img.path}>
                    {img.label} ({img.path})
                  </option>
                ))}
              </select>
              <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">
                Or paste a custom URL
              </label>
              <input
                value={post.imageUrl}
                onChange={(e) => update("imageUrl", e.target.value)}
                placeholder="/blog/custom.png or https://…"
                className="cpanel-input w-full"
              />
            </div>

            {/* Post settings */}
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4">
                Post Settings
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">
                    Category
                  </label>
                  <select
                    value={post.category}
                    onChange={(e) => update("category", e.target.value)}
                    className="cpanel-input w-full"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">
                    Author Name
                  </label>
                  <input
                    value={post.authorName}
                    onChange={(e) => update("authorName", e.target.value)}
                    placeholder="Jane Doe"
                    className="cpanel-input w-full"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">
                    Author Role
                  </label>
                  <input
                    value={post.authorRole}
                    onChange={(e) => update("authorRole", e.target.value)}
                    placeholder="Editorial Team"
                    className="cpanel-input w-full"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    value={post.tags}
                    onChange={(e) => update("tags", e.target.value)}
                    placeholder="AI, automation, guide"
                    className="cpanel-input w-full"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">
                    Read Time (minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={post.readTime}
                    onChange={(e) => update("readTime", parseInt(e.target.value) || 5)}
                    className="cpanel-input w-full"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 block mb-1">
                    Layout Slot
                  </label>
                  <select
                    value={post.layoutSlot}
                    onChange={(e) => update("layoutSlot", e.target.value as BlogFormData["layoutSlot"])}
                    className="cpanel-input w-full"
                  >
                    {LAYOUT_SLOTS.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Flags */}
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4">
                Visibility & Flags
              </h2>
              <div className="space-y-1">
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-[#FFB900]" />
                    <div>
                      <p className="text-[13px] font-semibold text-[#323130] dark:text-white">Featured</p>
                      <p className="text-[11px] text-[#605E5C] dark:text-white/50">Show in featured section</p>
                    </div>
                  </div>
                  <Toggle checked={post.isFeatured} onChange={(v) => update("isFeatured", v)} />
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[#D83B01]" />
                    <div>
                      <p className="text-[13px] font-semibold text-[#323130] dark:text-white">Popular</p>
                      <p className="text-[11px] text-[#605E5C] dark:text-white/50">Mark as trending</p>
                    </div>
                  </div>
                  <Toggle checked={post.isPopular} onChange={(v) => update("isPopular", v)} />
                </div>
              </div>
            </div>

            {/* Status */}
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-6 shadow-sm">
              <h2 className="text-[14px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4">
                Status
              </h2>
              <select
                value={post.status}
                onChange={(e) => update("status", e.target.value as BlogFormData["status"])}
                className="cpanel-input w-full"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="relative inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <div className="w-11 h-6 bg-[#EDEBE9] dark:bg-white/10 peer-checked:bg-[#0078D4] rounded-full peer transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
    </label>
  );
}
