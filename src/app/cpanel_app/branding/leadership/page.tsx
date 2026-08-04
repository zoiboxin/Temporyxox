"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Trash2, Edit2, Users, Search, Image as ImageIcon, Tag, Hash,
  FileText, User, ChevronUp, ChevronDown, AlertTriangle, Check, Upload,
  X, Loader2,
} from "lucide-react";

interface LeaderMember {
  id: string;
  name: string;
  position: string;
  positionTag: string;
  description: string;
  hashtags: string[];
  image: string;
  sortOrder: number;
}

const EMPTY_FORM = {
  name: "",
  position: "",
  positionTag: "",
  description: "",
  hashtags: "",
  image: "",
  sortOrder: 0,
};

const SAMPLE_IMAGES = [
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?q=80&w=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop",
];

export default function LeadershipTeamPage() {
  const [members, setMembers] = useState<LeaderMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchMembers = useCallback(async () => {
    try {
      const res = await fetch("/api/cpanel/branding/leadership");
      const data = await res.json();
      if (data.success) {
        setMembers(data.data);
      }
    } catch {
      /* non-fatal */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, sortOrder: members.length });
    setEditingId(null);
  };

  const openAdd = () => {
    resetForm();
    setIsEditing(false);
    setIsDialogOpen(true);
  };

  const openEdit = (m: LeaderMember) => {
    setForm({
      name: m.name,
      position: m.position,
      positionTag: m.positionTag,
      description: m.description,
      hashtags: (m.hashtags || []).join(", "),
      image: m.image || "",
      sortOrder: m.sortOrder,
    });
    setEditingId(m.id);
    setIsEditing(true);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setSaving(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Use object URL for instant preview (no upload endpoint in this project)
    setUploading(true);
    const url = URL.createObjectURL(file);
    setTimeout(() => {
      setForm((prev) => ({ ...prev, image: url }));
      setUploading(false);
      setMessage({ type: "success", text: "Image attached. Save to persist." });
      setTimeout(() => setMessage({ type: "", text: "" }), 2500);
    }, 400);
  };

  const fillSampleImage = () => {
    const img = SAMPLE_IMAGES[Math.floor(Math.random() * SAMPLE_IMAGES.length)];
    setForm((prev) => ({ ...prev, image: img }));
  };

  const buildPayload = () => ({
    name: form.name.trim(),
    position: form.position.trim(),
    positionTag: form.positionTag.trim(),
    description: form.description.trim(),
    hashtags: form.hashtags
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean),
    image: form.image,
    sortOrder: form.sortOrder,
  });

  const handleSave = async () => {
    if (!form.name.trim() || !form.position.trim()) {
      setMessage({ type: "error", text: "Name and position are required" });
      return;
    }
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const payload = buildPayload();
      const url = isEditing
        ? `/api/cpanel/branding/leadership/${editingId}`
        : "/api/cpanel/branding/leadership";
      const method = isEditing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setMessage({
          type: "success",
          text: isEditing ? "Member updated successfully!" : "Member added successfully!",
        });
        closeDialog();
        await fetchMembers();
        setTimeout(() => setMessage({ type: "", text: "" }), 3000);
      } else {
        setMessage({ type: "error", text: data.error || "Failed to save member" });
      }
    } catch {
      setMessage({ type: "error", text: "Network error. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/cpanel/branding/leadership/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ type: "success", text: "Member deleted" });
        await fetchMembers();
        setTimeout(() => setMessage({ type: "", text: "" }), 2500);
      } else {
        setMessage({ type: "error", text: data.error || "Failed to delete" });
      }
    } catch {
      setMessage({ type: "error", text: "Network error" });
    }
  };

  const moveOrder = async (m: LeaderMember, dir: -1 | 1) => {
    const sorted = [...members].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = sorted.findIndex((x) => x.id === m.id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const a = sorted[idx];
    const b = sorted[swapIdx];
    const aNew = a.sortOrder;
    a.sortOrder = b.sortOrder;
    b.sortOrder = aNew;
    // Persist both swaps
    await Promise.all([
      fetch(`/api/cpanel/branding/leadership/${a.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder: a.sortOrder }),
      }),
      fetch(`/api/cpanel/branding/leadership/${b.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder: b.sortOrder }),
      }),
    ]);
    await fetchMembers();
  };

  const filtered = members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.position.toLowerCase().includes(search.toLowerCase()) ||
      (m.positionTag && m.positionTag.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase flex items-center gap-2">
            <Users className="h-7 w-7 text-[#0078D4]" />
            Leadership Team
          </h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
            <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
              {members.length} team members displayed on the company page
            </span>
          </p>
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

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C] dark:text-white/60" />
            <input
              type="text"
              placeholder="Search members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 bg-white dark:bg-[#252423] text-[#323130] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4] transition-colors"
            />
          </div>
          <button
            onClick={openAdd}
            className="bg-[#0078D4] hover:bg-[#005A9E] text-white px-4 py-2.5 rounded-[4px] text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Member
          </button>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] overflow-hidden shadow-sm">
          {loading ? (
            <div className="p-16 text-center">
              <Loader2 className="w-8 h-8 border-2 border-[#0078D4]/30 border-t-[#0078D4] rounded-full animate-spin mx-auto mb-3" />
              <p className="text-[#605E5C] dark:text-white/60 text-sm">Loading team members...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-16 text-center text-[#605E5C] dark:text-white/60">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">
                {search ? "No members match your search." : "No members yet. Click \"Add Member\" to create one."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#EDEBE9] dark:border-white/10 bg-[#F9F8F8] dark:bg-white/5">
                    <th className="text-left text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider px-4 py-3 w-16">Image</th>
                    <th className="text-center text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider px-4 py-3 w-24">Order</th>
                    <th className="text-left text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider px-4 py-3">Name</th>
                    <th className="text-left text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider px-4 py-3">Position</th>
                    <th className="text-left text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider px-4 py-3">Tag</th>
                    <th className="text-left text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider px-4 py-3">Hashtags</th>
                    <th className="text-right text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m, i) => (
                    <tr
                      key={m.id}
                      className="border-b border-[#EDEBE9] dark:border-white/10 last:border-0 hover:bg-[#F9F8F8] dark:hover:bg-white/5 group transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="h-10 w-10 rounded-[4px] overflow-hidden border border-[#EDEBE9] dark:border-white/10 bg-[#F9F8F8] dark:bg-white/5 flex items-center justify-center">
                          {m.image ? (
                            <img src={m.image} alt={m.name} className="h-full w-full object-cover" />
                          ) : (
                            <User className="h-5 w-5 text-[#605E5C] dark:text-white/40" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => moveOrder(m, -1)}
                            disabled={i === 0}
                            className="p-1 rounded-[4px] hover:bg-[#0078D4]/10 text-[#605E5C] dark:text-white/60 hover:text-[#0078D4] disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                            title="Move up"
                          >
                            <ChevronUp className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-2 py-0.5 bg-[#F9F8F8] dark:bg-white/5 text-[#323130] dark:text-white rounded-[4px] text-[12px] font-mono border border-[#EDEBE9] dark:border-white/10 min-w-[28px] text-center">
                            {m.sortOrder}
                          </span>
                          <button
                            onClick={() => moveOrder(m, 1)}
                            disabled={i === filtered.length - 1}
                            className="p-1 rounded-[4px] hover:bg-[#0078D4]/10 text-[#605E5C] dark:text-white/60 hover:text-[#0078D4] disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                            title="Move down"
                          >
                            <ChevronDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[14px] font-semibold text-[#323130] dark:text-white">{m.name}</td>
                      <td className="px-4 py-3 text-[13px] text-[#605E5C] dark:text-white/70">{m.position}</td>
                      <td className="px-4 py-3">
                        {m.positionTag ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#0078D4]/10 text-[#0078D4] text-[11px] font-semibold border border-[#0078D4]/20">
                            {m.positionTag}
                          </span>
                        ) : (
                          <span className="text-[#A19F9D] text-[12px]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(m.hashtags || []).slice(0, 2).map((tag, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded-[4px] bg-[#F9F8F8] dark:bg-white/5 border border-[#EDEBE9] dark:border-white/10 text-[10px] text-[#605E5C] dark:text-white/60"
                            >
                              {tag}
                            </span>
                          ))}
                          {(m.hashtags || []).length > 2 && (
                            <span className="text-[10px] text-[#605E5C] dark:text-white/60 mt-0.5">
                              +{m.hashtags.length - 2}
                            </span>
                          )}
                          {(!m.hashtags || m.hashtags.length === 0) && (
                            <span className="text-[#A19F9D] text-[12px]">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEdit(m)}
                            className="p-1.5 rounded-[4px] hover:bg-[#0078D4]/10 text-[#605E5C] dark:text-white/60 hover:text-[#0078D4] transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(m.id, m.name)}
                            className="p-1.5 rounded-[4px] hover:bg-[#A4262C]/10 text-[#605E5C] dark:text-white/60 hover:text-[#A4262C] transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Description preview card */}
        {filtered.length > 0 && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.slice(0, 2).map((m) => (
              <div
                key={`prev-${m.id}`}
                className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-5 flex gap-4 shadow-sm"
              >
                <div className="h-16 w-16 rounded-[4px] overflow-hidden bg-gradient-to-br from-[#0078D4]/10 to-[#0078D4]/5 flex items-center justify-center flex-shrink-0">
                  {m.image ? (
                    <img src={m.image} alt={m.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#0078D4] to-[#005A9E] flex items-center justify-center text-white font-bold text-base">
                      {m.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-bold text-[#323130] dark:text-white">{m.name}</p>
                  <p className="text-[11px] font-bold text-[#0078D4] uppercase tracking-wide mt-0.5">{m.position}</p>
                  <p className="text-[12px] text-[#605E5C] dark:text-white/60 mt-2 line-clamp-2">{m.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Add / Edit Dialog */}
      <AnimatePresence>
        {isDialogOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={closeDialog}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Dialog Header */}
              <div className="flex items-center justify-between p-6 border-b border-[#EDEBE9] dark:border-white/10 sticky top-0 bg-white dark:bg-[#252423] z-10">
                <h2 className="text-[18px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">
                  {isEditing ? "Edit Member" : "Add Member"}
                </h2>
                <button
                  onClick={closeDialog}
                  className="p-1 rounded-[4px] hover:bg-[#F9F8F8] dark:hover:bg-white/5 text-[#605E5C] dark:text-white/60"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Dialog Body */}
              <div className="p-6 space-y-5">
                {/* Profile Image */}
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-2 block">
                    Profile Image
                  </label>
                  <div className="flex items-center gap-4">
                    {form.image ? (
                      <div className="relative w-16 h-16 rounded-[4px] overflow-hidden border border-[#EDEBE9] dark:border-white/10">
                        <img src={form.image} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          className="absolute top-1 right-1 bg-[#A4262C] text-white rounded-full p-0.5 hover:bg-[#A4262C]/80"
                          onClick={() => setForm({ ...form, image: "" })}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-[4px] bg-[#F9F8F8] dark:bg-white/5 border border-dashed border-[#EDEBE9] dark:border-white/15 flex items-center justify-center">
                        <ImageIcon className="w-6 h-6 text-[#605E5C] dark:text-white/40" />
                      </div>
                    )}
                    <div className="flex flex-col gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="flex items-center gap-2 px-3 py-1.5 bg-[#F3F2F1] dark:bg-white/5 hover:bg-[#EDEBE9] dark:hover:bg-white/10 text-[#323130] dark:text-white border border-[#EDEBE9] dark:border-white/10 rounded-[4px] text-[13px] font-semibold transition-colors disabled:opacity-50"
                      >
                        {uploading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        {uploading ? "Uploading..." : "Upload Image"}
                      </button>
                      <button
                        onClick={fillSampleImage}
                        className="text-[11px] text-[#0078D4] hover:underline self-start font-medium"
                      >
                        Auto-fill with sample image
                      </button>
                    </div>
                  </div>
                </div>

                {/* Full Name */}
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">
                    Full Name <span className="text-[#A4262C]">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#605E5C] dark:text-white/40" />
                    <input
                      className="cpanel-input pl-9"
                      placeholder="e.g. Ziya Khan"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                </div>

                {/* Position Tag + Title */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">
                      Position Tag
                    </label>
                    <div className="relative">
                      <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#605E5C] dark:text-white/40" />
                      <input
                        className="cpanel-input pl-9"
                        placeholder="e.g. LEADERSHIP"
                        value={form.positionTag}
                        onChange={(e) => setForm({ ...form, positionTag: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">
                      Position Title <span className="text-[#A4262C]">*</span>
                    </label>
                    <input
                      className="cpanel-input"
                      placeholder="e.g. CEO & Founder"
                      value={form.position}
                      onChange={(e) => setForm({ ...form, position: e.target.value })}
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">
                    Description
                  </label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-3 h-4 w-4 text-[#605E5C] dark:text-white/40" />
                    <textarea
                      className="cpanel-input pl-9 min-h-[80px]"
                      style={{ height: "auto", paddingTop: "8px" }}
                      placeholder="Short bio or description..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </div>

                {/* Sort Order + Hashtags */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      className="cpanel-input"
                      value={form.sortOrder}
                      onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">
                      Hashtags (comma separated)
                    </label>
                    <div className="relative">
                      <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#605E5C] dark:text-white/40" />
                      <input
                        className="cpanel-input pl-9"
                        placeholder="e.g. Strategy, Growth"
                        value={form.hashtags}
                        onChange={(e) => setForm({ ...form, hashtags: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Dialog Footer */}
              <div className="flex items-center justify-end gap-3 p-6 border-t border-[#EDEBE9] dark:border-white/10 sticky bottom-0 bg-white dark:bg-[#252423]">
                <button
                  onClick={closeDialog}
                  disabled={saving}
                  className="px-4 py-2 bg-[#F3F2F1] dark:bg-white/5 hover:bg-[#EDEBE9] dark:hover:bg-white/10 text-[#323130] dark:text-white border border-[#EDEBE9] dark:border-white/10 rounded-[4px] text-[13px] font-semibold transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !form.name.trim() || !form.position.trim()}
                  className="bg-[#0078D4] hover:bg-[#005A9E] text-white rounded-[4px] px-4 py-2 text-[13px] font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  {isEditing ? "Save Changes" : "Create Member"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
}
