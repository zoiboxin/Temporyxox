"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Mail,
  Phone,
  Briefcase,
  Calendar,
  ExternalLink,
  Globe,
  Clock,
  X,
  CheckCircle2,
  User,
  Search,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

interface CareerApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  department: string;
  fullName: string;
  email: string;
  phone: string;
  resumeUrl: string;
  coverLetter: string;
  portfolio: string;
  experience: string;
  status: "pending" | "reviewed" | "interviewed" | "hired" | "rejected";
  appliedAt: string;
  updatedAt: string;
}

const STATUS_CONFIG: Record<
  string,
  { color: string; bg: string; label: string; description: string }
> = {
  pending: {
    color: "#FFB900",
    bg: "#FFB90015",
    label: "Pending",
    description: "Awaiting initial review",
  },
  reviewed: {
    color: "#0078D4",
    bg: "#0078D415",
    label: "Reviewed",
    description: "Application reviewed",
  },
  interviewed: {
    color: "#5C2D91",
    bg: "#5C2D9115",
    label: "Interviewed",
    description: "Interview scheduled or completed",
  },
  hired: {
    color: "#107C10",
    bg: "#107C1015",
    label: "Hired",
    description: "Offer extended & accepted",
  },
  rejected: {
    color: "#A4262C",
    bg: "#A4262C15",
    label: "Rejected",
    description: "Not moving forward",
  },
};

const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "reviewed", label: "Reviewed" },
  { key: "interviewed", label: "Interviewed" },
  { key: "hired", label: "Hired" },
  { key: "rejected", label: "Rejected" },
];

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}
function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || "")
    .join("");
}

export default function ReviewApplicationsPage() {
  const [apps, setApps] = useState<CareerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedApp, setSelectedApp] = useState<CareerApplication | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cpanel/careers");
      const json = await res.json();
      if (json.success) {
        setApps(json.data.applications);
      } else {
        toast.error("Failed to load applications");
      }
    } catch {
      toast.error("Network error loading applications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const counts = {
    all: apps.length,
    pending: apps.filter((a) => a.status === "pending").length,
    reviewed: apps.filter((a) => a.status === "reviewed").length,
    interviewed: apps.filter((a) => a.status === "interviewed").length,
    hired: apps.filter((a) => a.status === "hired").length,
    rejected: apps.filter((a) => a.status === "rejected").length,
  };

  const filtered = apps.filter((a) => {
    const ms = statusFilter === "all" || a.status === statusFilter;
    const ms2 =
      !search ||
      a.fullName.toLowerCase().includes(search.toLowerCase()) ||
      a.email.toLowerCase().includes(search.toLowerCase()) ||
      a.jobTitle.toLowerCase().includes(search.toLowerCase());
    return ms && ms2;
  });

  const updateStatus = async (id: string, status: string) => {
    setActing(`${id}:${status}`);
    try {
      const res = await fetch(`/api/cpanel/careers/${id}?type=application`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (json.success) {
        setApps(json.data.applications);
        // Update the selectedApp if it's the same one
        setSelectedApp((prev) =>
          prev && prev.id === id ? json.data.application : prev
        );
        toast.success(`Application marked as ${status}`);
      } else {
        toast.error(json.error || "Failed to update");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setActing(null);
    }
  };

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
            Application Review
          </h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
            <FileText size={14} className="text-[#0078D4]" />
            <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
              {apps.length} total · {counts.pending} pending ·{" "}
              {counts.interviewed} interviewed · {counts.hired} hired
            </span>
          </p>
        </div>

        {/* Filter tabs */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or position..."
              className="w-full h-10 pl-10 pr-4 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {FILTER_TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setStatusFilter(t.key)}
                className={`px-3 py-2 rounded-[4px] text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
                  statusFilter === t.key
                    ? "bg-[#0078D4] text-white"
                    : "bg-white dark:bg-[#252423] text-[#605E5C] dark:text-white/60 border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1] dark:hover:bg-white/5"
                }`}
              >
                {t.label}
                <span
                  className={`px-1.5 py-0.5 rounded-[4px] text-[9px] ${
                    statusFilter === t.key
                      ? "bg-white/20"
                      : "bg-[#F3F2F1] dark:bg-white/5"
                  }`}
                >
                  {counts[t.key as keyof typeof counts]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Applications */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-28 bg-[#F3F2F1] dark:bg-white/5 animate-pulse rounded-[4px]"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-[#EDEBE9] mb-3" />
            <p className="text-sm font-semibold text-[#323130] dark:text-white mb-1">
              No applications found
            </p>
            <p className="text-xs text-[#605E5C] dark:text-white/60">
              {apps.length === 0
                ? "Applications submitted via the public careers page will appear here."
                : "Try adjusting your filters or search."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((app, i) => {
              const sc = STATUS_CONFIG[app.status];
              return (
                <motion.div
                  key={app.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.05, 0.3) }}
                  className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0078D4] to-[#5C2D91] flex items-center justify-center text-white font-bold shrink-0">
                      {getInitials(app.fullName)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-bold text-[#323130] dark:text-white text-sm">
                          {app.fullName}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase"
                          style={{ backgroundColor: sc.bg, color: sc.color }}
                        >
                          {sc.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-[#605E5C] dark:text-white/60 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Briefcase className="w-3 h-3" />
                          {app.jobTitle}
                        </span>
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {app.email}
                        </span>
                        {app.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {app.phone}
                          </span>
                        )}
                        {app.experience && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {app.experience}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(app.appliedAt)}
                        </span>
                      </div>
                      {app.coverLetter && (
                        <p className="text-[12px] text-[#605E5C] dark:text-white/60 mt-2 line-clamp-2 italic">
                          &ldquo;{app.coverLetter}&rdquo;
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-2">
                      <button
                        onClick={() => setSelectedApp(app)}
                        className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/20 transition-colors flex items-center gap-1"
                      >
                        <User className="w-3 h-3" /> View
                      </button>
                      {/* Quick actions based on status */}
                      <div className="flex flex-wrap gap-1 justify-end max-w-[180px]">
                        {app.status === "pending" && (
                          <>
                            <button
                              onClick={() => updateStatus(app.id, "reviewed")}
                              disabled={acting === `${app.id}:reviewed`}
                              className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/20 disabled:opacity-50"
                            >
                              Review
                            </button>
                            <button
                              onClick={() => updateStatus(app.id, "rejected")}
                              disabled={acting === `${app.id}:rejected`}
                              className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#A4262C]/10 text-[#A4262C] hover:bg-[#A4262C]/20 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {app.status === "reviewed" && (
                          <button
                            onClick={() =>
                              updateStatus(app.id, "interviewed")
                            }
                            disabled={acting === `${app.id}:interviewed`}
                            className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#5C2D91]/10 text-[#5C2D91] hover:bg-[#5C2D91]/20 disabled:opacity-50"
                          >
                            Interview
                          </button>
                        )}
                        {app.status === "interviewed" && (
                          <>
                            <button
                              onClick={() => updateStatus(app.id, "hired")}
                              disabled={acting === `${app.id}:hired`}
                              className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#107C10]/10 text-[#107C10] hover:bg-[#107C10]/20 disabled:opacity-50"
                            >
                              Hire
                            </button>
                            <button
                              onClick={() => updateStatus(app.id, "rejected")}
                              disabled={acting === `${app.id}:rejected`}
                              className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#A4262C]/10 text-[#A4262C] hover:bg-[#A4262C]/20 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {(app.status === "hired" ||
                          app.status === "rejected") && (
                          <button
                            onClick={() => updateStatus(app.id, "pending")}
                            disabled={acting === `${app.id}:pending`}
                            className="px-2 py-1 rounded-[4px] text-[10px] font-bold bg-[#605E5C]/10 text-[#605E5C] hover:bg-[#605E5C]/20 disabled:opacity-50"
                          >
                            Reopen
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <p className="text-[11px] text-[#605E5C] dark:text-white/50 mt-4 text-center uppercase tracking-wider">
            Showing {filtered.length} of {apps.length} applications
          </p>
        )}
      </motion.div>

      {/* Application Detail Modal */}
      <AnimatePresence>
        {selectedApp && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setSelectedApp(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-[#252423] rounded-[4px] border border-[#EDEBE9] dark:border-white/10 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#EDEBE9] dark:border-white/10 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0078D4] to-[#5C2D91] flex items-center justify-center text-white font-bold">
                    {getInitials(selectedApp.fullName)}
                  </div>
                  <div>
                    <h3 className="text-[16px] font-bold text-[#323130] dark:text-white">
                      {selectedApp.fullName}
                    </h3>
                    <p className="text-[11px] text-[#605E5C] dark:text-white/60">
                      Applied {formatDateTime(selectedApp.appliedAt)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedApp(null)}
                  className="p-2 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C] dark:text-white/60"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto scrollbar-thin space-y-5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="px-2.5 py-1 rounded-[4px] text-[11px] font-bold uppercase"
                    style={{
                      backgroundColor:
                        STATUS_CONFIG[selectedApp.status].bg,
                      color: STATUS_CONFIG[selectedApp.status].color,
                    }}
                  >
                    {STATUS_CONFIG[selectedApp.status].label}
                  </span>
                  <span className="px-2.5 py-1 rounded-[4px] text-[11px] font-bold uppercase bg-[#0078D4]/10 text-[#0078D4]">
                    {selectedApp.jobTitle}
                  </span>
                  <span className="px-2.5 py-1 rounded-[4px] text-[11px] font-bold uppercase bg-[#605E5C]/10 text-[#605E5C] dark:text-white/60">
                    {selectedApp.department}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href={`mailto:${selectedApp.email}`}
                    className="flex items-center gap-3 p-3 rounded-[4px] border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1] dark:hover:bg-white/5 transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#0078D4]" />
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                        Email
                      </p>
                      <p className="text-sm font-semibold text-[#323130] dark:text-white truncate">
                        {selectedApp.email}
                      </p>
                    </div>
                  </a>
                  {selectedApp.phone && (
                    <div className="flex items-center gap-3 p-3 rounded-[4px] border border-[#EDEBE9] dark:border-white/10">
                      <Phone className="w-4 h-4 text-[#0078D4]" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                          Phone
                        </p>
                        <p className="text-sm font-semibold text-[#323130] dark:text-white">
                          {selectedApp.phone}
                        </p>
                      </div>
                    </div>
                  )}
                  {selectedApp.experience && (
                    <div className="flex items-center gap-3 p-3 rounded-[4px] border border-[#EDEBE9] dark:border-white/10">
                      <Clock className="w-4 h-4 text-[#0078D4]" />
                      <div>
                        <p className="text-[10px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                          Experience
                        </p>
                        <p className="text-sm font-semibold text-[#323130] dark:text-white">
                          {selectedApp.experience}
                        </p>
                      </div>
                    </div>
                  )}
                  {selectedApp.portfolio && (
                    <a
                      href={selectedApp.portfolio}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-[4px] border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1] dark:hover:bg-white/5 transition-colors"
                    >
                      <Globe className="w-4 h-4 text-[#0078D4]" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                          Portfolio
                        </p>
                        <p className="text-sm font-semibold text-[#0078D4] truncate">
                          {selectedApp.portfolio}
                        </p>
                      </div>
                      <ExternalLink className="w-3 h-3 text-[#605E5C] ml-auto shrink-0" />
                    </a>
                  )}
                </div>

                <a
                  href={selectedApp.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-[4px] bg-[#0078D4]/5 border border-[#0078D4]/20 hover:bg-[#0078D4]/10 transition-colors group"
                >
                  <FileText className="w-5 h-5 text-[#0078D4]" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                      Resume
                    </p>
                    <p className="text-sm font-semibold text-[#0078D4] truncate">
                      {selectedApp.resumeUrl}
                    </p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#0078D4] group-hover:translate-x-0.5 transition-transform shrink-0" />
                </a>

                {selectedApp.coverLetter && (
                  <div>
                    <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-2">
                      Cover Letter
                    </p>
                    <div className="p-4 rounded-[4px] bg-[#F3F2F1] dark:bg-white/5 border border-[#EDEBE9] dark:border-white/10 text-sm text-[#323130] dark:text-white/80 leading-relaxed whitespace-pre-wrap">
                      {selectedApp.coverLetter}
                    </div>
                  </div>
                )}

                <div className="text-[11px] text-[#605E5C] dark:text-white/50 pt-2 border-t border-[#EDEBE9] dark:border-white/10">
                  Last updated {formatDateTime(selectedApp.updatedAt)}
                </div>
              </div>

              <div className="px-6 py-4 border-t border-[#EDEBE9] dark:border-white/10 shrink-0">
                <p className="text-[10px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-2">
                  Update Status
                </p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(STATUS_CONFIG).map(([key, sc]) => (
                    <button
                      key={key}
                      onClick={() => updateStatus(selectedApp.id, key)}
                      disabled={
                        selectedApp.status === key ||
                        acting === `${selectedApp.id}:${key}`
                      }
                      className="px-3 py-2 rounded-[4px] text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1.5"
                      style={{
                        backgroundColor:
                          selectedApp.status === key ? sc.color : sc.bg,
                        color: selectedApp.status === key ? "#fff" : sc.color,
                      }}
                    >
                      {selectedApp.status === key && (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
}
