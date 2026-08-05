"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail, Clock, Check, X, Building2, Trash2, AlertTriangle,
  RefreshCw, Hourglass, Calendar, XCircle,
} from "lucide-react";
import { toast } from "sonner";

interface TenantRequest {
  id: string;
  tenantId: string;
  tenantName: string;
  slug: string;
  adminEmail: string;
  plan: string;
  reason: string;
  status: "pending" | "approved" | "rejected" | "completed";
  requestedAt: string;
  resolvedAt?: string | null;
  gracePeriodDays: number;
  deadline: string;
  remainingDays: number;
  remainingHours: number;
  progressPercent: number;
  expired: boolean;
}

interface Stats {
  total: number;
  pending: number;
  resolved: number;
  expired: number;
}

const PLAN_COLORS: Record<string, string> = {
  starter: "#605E5C",
  growth: "#0078D4",
  enterprise: "#5C2D91",
  trial: "#D83B01",
};

export default function TenantRequestsPage() {
  const [requests, setRequests] = useState<TenantRequest[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [filter, setFilter] = useState("pending");
  const [confirmDelete, setConfirmDelete] = useState<TenantRequest | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cpanel/tenant-requests");
      const json = await res.json();
      if (json.success) {
        setRequests(json.data.requests);
        setStats(json.data.stats);
      } else {
        toast.error("Failed to load requests");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAction = async (
    req: TenantRequest,
    action: "approve" | "reject" | "confirm-delete" | "restore"
  ) => {
    setActing(req.tenantId);
    try {
      const res = await fetch("/api/cpanel/tenant-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, tenantId: req.tenantId }),
      });
      const json = await res.json();
      if (json.success) {
        const labels: Record<string, string> = {
          approve: "restored to active",
          reject: "kept suspended",
          "confirm-delete": "permanently deleted",
          restore: "restored to active",
        };
        toast.success(`${req.tenantName} ${labels[action]}`);
        setConfirmDelete(null);
        fetchData();
      } else {
        toast.error(json.error || "Action failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setActing(null);
    }
  };

  const filtered = requests.filter((r) => {
    if (filter === "all") return true;
    if (filter === "pending") return r.status === "pending";
    if (filter === "resolved") return r.status !== "pending";
    return true;
  });

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const filterTabs = [
    { key: "pending", label: "Pending", count: stats?.pending ?? 0 },
    { key: "resolved", label: "Resolved", count: stats?.resolved ?? 0 },
    { key: "all", label: "All", count: stats?.total ?? 0 },
  ];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Tenant Requests</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
            <Mail size={14} className="text-[#0078D4]" />
            <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
              {stats ? `${stats.pending} pending · ${stats.expired} expired · ${stats.total} total` : "Loading..."}
            </span>
          </p>
        </div>

        {/* Filter */}
        <div className="flex gap-1.5 mb-6 flex-wrap">
          {filterTabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              className={`px-3 py-2 rounded-[4px] text-xs font-medium transition-colors flex items-center gap-2 ${
                filter === t.key
                  ? "bg-[#0078D4] text-white"
                  : "bg-white dark:bg-[#252423] text-[#605E5C] dark:text-white/60 border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1] dark:hover:bg-white/5"
              }`}
            >
              {t.label}
              <span className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold ${
                filter === t.key ? "bg-white/20" : "bg-[#F3F2F1] dark:bg-white/10"
              }`}>
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {/* Requests list */}
        <div className="space-y-3">
          {loading ? (
            [1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"
              >
                <div className="h-16 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" />
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-16 text-center shadow-sm">
              <Mail className="w-10 h-10 text-[#EDEBE9] dark:text-white/10 mx-auto mb-3" />
              <p className="text-[#605E5C] dark:text-white/60 text-sm font-medium">No requests found</p>
              <p className="text-[#605E5C] dark:text-white/40 text-xs mt-1">
                {filter === "pending" ? "All caught up — no pending requests" : "No requests match this filter"}
              </p>
            </div>
          ) : (
            filtered.map((req, i) => {
              const isPending = req.status === "pending";
              const isExpired = req.expired && isPending;
              return (
                <motion.div
                  key={req.tenantId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={`bg-white dark:bg-[#252423] border rounded-[4px] p-4 shadow-sm hover:shadow-md transition-all ${
                    isExpired
                      ? "border-[#A4262C]/50 dark:border-[#A4262C]/30"
                      : "border-[#EDEBE9] dark:border-white/10"
                  }`}
                >
                  <div className="flex items-start gap-4 flex-wrap">
                    {/* Icon */}
                    <div className={`w-11 h-11 rounded-[4px] flex items-center justify-center shrink-0 ${
                      isExpired ? "bg-[#A4262C]/10" : "bg-[#FFB900]/10"
                    }`}>
                      {isExpired ? (
                        <AlertTriangle className="w-5 h-5 text-[#A4262C]" />
                      ) : (
                        <Hourglass className="w-5 h-5 text-[#FFB900]" />
                      )}
                    </div>

                    {/* Main info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-bold text-[#323130] dark:text-white text-sm">{req.tenantName}</span>
                        <span className="text-[11px] text-[#605E5C] dark:text-white/60 font-mono">/{req.slug}</span>
                        <span
                          className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold capitalize"
                          style={{
                            backgroundColor: `${PLAN_COLORS[req.plan] || "#605E5C"}15`,
                            color: PLAN_COLORS[req.plan] || "#605E5C",
                          }}
                        >
                          {req.plan}
                        </span>
                        {isExpired && (
                          <span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold uppercase bg-[#A4262C]/10 text-[#A4262C]">
                            Expired
                          </span>
                        )}
                        {!isPending && (
                          <span className={`px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold uppercase ${
                            req.status === "approved" ? "bg-[#107C10]/10 text-[#107C10]" :
                            req.status === "rejected" ? "bg-[#A4262C]/10 text-[#A4262C]" :
                            "bg-[#605E5C]/10 text-[#605E5C]"
                          }`}>
                            {req.status}
                          </span>
                        )}
                      </div>

                      <p className="text-[12px] text-[#605E5C] dark:text-white/60 mb-2">{req.reason}</p>

                      <div className="flex items-center gap-3 text-[11px] text-[#605E5C] dark:text-white/50 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3" />{req.adminEmail}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />Requested {fmtDate(req.requestedAt)}
                        </span>
                        {req.resolvedAt && (
                          <span className="flex items-center gap-1">
                            <Check className="w-3 h-3" />Resolved {fmtDate(req.resolvedAt)}
                          </span>
                        )}
                      </div>

                      {/* Countdown progress bar (only for pending) */}
                      {isPending && (
                        <div className="mt-3">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {isExpired ? "Grace period expired" : "Grace period remaining"}
                            </span>
                            <span className={`text-[11px] font-bold ${
                              isExpired ? "text-[#A4262C]" : "text-[#323130] dark:text-white/80"
                            }`}>
                              {isExpired
                                ? "0 days"
                                : `${req.remainingDays}d ${req.remainingHours}h`}
                            </span>
                          </div>
                          <div className="h-2 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(100, req.progressPercent)}%` }}
                              transition={{ duration: 0.6, ease: "easeOut" }}
                              className={`h-full rounded-[4px] ${
                                req.progressPercent >= 100
                                  ? "bg-[#A4262C]"
                                  : req.progressPercent >= 75
                                  ? "bg-[#FFB900]"
                                  : "bg-[#107C10]"
                              }`}
                            />
                          </div>
                          <p className="text-[10px] text-[#605E5C] dark:text-white/40 mt-1">
                            {req.gracePeriodDays}-day grace period · deadline {fmtDate(req.deadline)}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="shrink-0">
                      {isPending ? (
                        <div className="flex gap-1.5 flex-wrap justify-end">
                          <button
                            onClick={() => handleAction(req, "approve")}
                            disabled={acting === req.tenantId}
                            className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#107C10]/10 text-[#107C10] hover:bg-[#107C10]/20 transition-colors flex items-center gap-1 disabled:opacity-50"
                            title="Restore tenant to active"
                          >
                            <Check className="w-3 h-3" /> Approve
                          </button>
                          <button
                            onClick={() => handleAction(req, "reject")}
                            disabled={acting === req.tenantId}
                            className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#605E5C]/10 text-[#605E5C] dark:text-white/60 hover:bg-[#605E5C]/20 transition-colors flex items-center gap-1 disabled:opacity-50"
                            title="Keep tenant suspended"
                          >
                            <X className="w-3 h-3" /> Reject
                          </button>
                          <button
                            onClick={() => handleAction(req, "restore")}
                            disabled={acting === req.tenantId}
                            className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/20 transition-colors flex items-center gap-1 disabled:opacity-50"
                            title="Restore without resolving"
                          >
                            <RefreshCw className="w-3 h-3" /> Restore
                          </button>
                          <button
                            onClick={() => setConfirmDelete(req)}
                            disabled={acting === req.tenantId}
                            className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#A4262C]/10 text-[#A4262C] hover:bg-[#A4262C]/20 transition-colors flex items-center gap-1 disabled:opacity-50"
                            title="Permanently delete tenant"
                          >
                            <Trash2 className="w-3 h-3" /> Confirm Delete
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleAction(req, "restore")}
                          disabled={acting === req.tenantId}
                          className="px-3 py-1.5 rounded-[4px] text-[11px] font-bold bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/20 transition-colors flex items-center gap-1 disabled:opacity-50"
                        >
                          <RefreshCw className="w-3 h-3" /> Restore
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </motion.div>

      {/* Confirm Delete Dialog */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => setConfirmDelete(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#252423] rounded-[4px] shadow-xl border border-[#EDEBE9] dark:border-white/10 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-[#EDEBE9] dark:border-white/10 flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#A4262C] uppercase tracking-tight flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" /> Confirm Permanent Delete
                </h2>
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="p-1 rounded-[4px] hover:bg-[#F3F2F1] dark:hover:bg-white/10 text-[#605E5C] dark:text-white/60"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-start gap-3 p-3 rounded-[4px] bg-[#A4262C]/5 border border-[#A4262C]/20">
                  <XCircle className="w-5 h-5 text-[#A4262C] shrink-0 mt-0.5" />
                  <p className="text-sm text-[#323130] dark:text-white/80">
                    You are about to permanently delete <strong>{confirmDelete.tenantName}</strong> ({confirmDelete.slug}).
                    This action cannot be undone. All tenant data, users, and historical records will be removed.
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setConfirmDelete(null)}
                    className="px-4 py-2 rounded-[4px] text-sm font-semibold text-[#605E5C] dark:text-white/60 hover:bg-[#F3F2F1] dark:hover:bg-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleAction(confirmDelete, "confirm-delete")}
                    disabled={acting === confirmDelete.tenantId}
                    className="px-4 py-2 rounded-[4px] text-sm font-semibold text-white bg-[#A4262C] hover:bg-[#8E2025] disabled:opacity-50 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    {acting === confirmDelete.tenantId ? "Deleting..." : "Delete Permanently"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
}
