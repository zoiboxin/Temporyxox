"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Globe, Save, RefreshCw, Check, X, Clock, AlertCircle, CheckCircle2,
  DollarSign, ToggleLeft, ToggleRight, Settings2, ListFilter, Loader2,
} from "lucide-react";

interface TenantDomain {
  id: string;
  name: string;
  slug: string;
  customDomain: string | null;
  domainStatus: string | null;
  domainRequestedAt: string | null;
  domainApprovedAt: string | null;
  userCount: number;
}

interface DomainConfig {
  fee: string;
  autoApproval: boolean;
  minLength: number;
  maxLength: number;
  allowedChars: string;
}

const DEFAULT_CONFIG: DomainConfig = {
  fee: "1.00",
  autoApproval: true,
  minLength: 3,
  maxLength: 30,
  allowedChars: "lowercase letters and hyphens",
};

const STATUS_STYLES: Record<
  string,
  { color: string; bg: string; icon: any; label: string }
> = {
  approved: {
    color: "#107C10",
    bg: "#107C1015",
    icon: CheckCircle2,
    label: "Approved",
  },
  pending: {
    color: "#FF8C00",
    bg: "#FF8C0015",
    icon: Clock,
    label: "Pending",
  },
  rejected: {
    color: "#A4262C",
    bg: "#A4262C15",
    icon: X,
    label: "Rejected",
  },
  none: {
    color: "#605E5C",
    bg: "#605E5C15",
    icon: Globe,
    label: "None",
  },
};

export default function DomainSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tenants, setTenants] = useState<TenantDomain[]>([]);
  const [config, setConfig] = useState<DomainConfig>(DEFAULT_CONFIG);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected" | "none">("all");
  const [search, setSearch] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: string; text: string }>({
    type: "",
    text: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tenantsRes, feeRes, settingsRes] = await Promise.all([
        fetch("/api/cpanel/tenants").then((r) => r.json()),
        fetch("/api/cpanel/domain-fee").then((r) => r.json()),
        fetch("/api/cpanel/settings").then((r) => r.json()),
      ]);

      if (tenantsRes?.items) {
        setTenants(
          tenantsRes.items.map((t: any) => ({
            id: t.id,
            name: t.name,
            slug: t.slug,
            customDomain: t.customDomain,
            domainStatus: t.domainStatus,
            domainRequestedAt: t.domainRequestedAt,
            domainApprovedAt: t.domainApprovedAt,
            userCount: t.userCount || 0,
          }))
        );
      }

      if (feeRes?.fee) {
        setConfig((c) => ({ ...c, fee: feeRes.fee }));
      }

      const s = settingsRes?.settings || {};
      setConfig((c) => ({
        ...c,
        autoApproval: s.domain_auto_approval !== "false",
        minLength: s.domain_min_length ? Number(s.domain_min_length) : 3,
        maxLength: s.domain_max_length ? Number(s.domain_max_length) : 30,
        allowedChars: s.domain_allowed_chars || c.allowedChars,
      }));
    } catch {
      /* non-fatal */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      // Save fee
      const feeRes = await fetch("/api/cpanel/domain-fee", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fee: config.fee }),
      });
      const feeData = await feeRes.json();
      if (!feeData.success) throw new Error(feeData.error);

      // Save other settings
      await fetch("/api/cpanel/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            domain_auto_approval: String(config.autoApproval),
            domain_min_length: String(config.minLength),
            domain_max_length: String(config.maxLength),
            domain_allowed_chars: config.allowedChars,
          },
          scope: "system",
        }),
      });

      setMessage({ type: "success", text: "Domain settings saved successfully!" });
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    } catch (e: any) {
      setMessage({
        type: "error",
        text: e?.message || "Failed to save settings",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (tenantId: string) => {
    setProcessingId(tenantId);
    try {
      const res = await fetch("/api/cpanel/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: tenantId, action: "approve-domain" }),
      });
      const data = await res.json();
      if (data.item) {
        toast.success("Domain approved", {
          description: "The tenant slug has been updated to the custom domain.",
        });
        await load();
      } else {
        throw new Error(data.error || "Failed to approve");
      }
    } catch (e: any) {
      toast.error("Approval failed", { description: e?.message });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (tenantId: string) => {
    setProcessingId(tenantId);
    try {
      const res = await fetch("/api/cpanel/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: tenantId, action: "reject-domain" }),
      });
      const data = await res.json();
      if (data.item) {
        toast.success("Domain rejected");
        await load();
      } else {
        throw new Error(data.error || "Failed to reject");
      }
    } catch (e: any) {
      toast.error("Rejection failed", { description: e?.message });
    } finally {
      setProcessingId(null);
    }
  };

  const filtered = tenants.filter((t) => {
    const status = t.domainStatus || "none";
    const matchesFilter = filter === "all" || status === filter;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.slug.toLowerCase().includes(q) ||
      (t.customDomain || "").toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const stats = {
    total: tenants.length,
    pending: tenants.filter((t) => t.domainStatus === "pending").length,
    approved: tenants.filter((t) => t.domainStatus === "approved").length,
    rejected: tenants.filter((t) => t.domainStatus === "rejected").length,
  };

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">
              Domain Settings
            </h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
              <Globe size={14} className="text-[#0078D4]" />
              <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
                Configure custom domain registration fee, rules, and approvals
              </span>
            </p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 hover:bg-[#F3F2F1] dark:hover:bg-white/5 text-[#0078D4] px-4 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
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
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
              )}
              <span className="text-[13px] font-semibold">{message.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Total Tenants", value: stats.total, color: "#0078D4" },
            { label: "Pending", value: stats.pending, color: "#FF8C00" },
            { label: "Approved", value: stats.approved, color: "#107C10" },
            { label: "Rejected", value: stats.rejected, color: "#A4262C" },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"
            >
              <div
                className="w-10 h-10 rounded-[4px] flex items-center justify-center mb-3"
                style={{ backgroundColor: `${s.color}15`, color: s.color }}
              >
                <Globe className="w-5 h-5" />
              </div>
              <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">
                {s.label}
              </p>
              <p className="text-[24px] font-bold text-[#323130] dark:text-white">
                {s.value}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Configuration */}
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm mb-6">
          <div className="p-6 border-b border-[#EDEBE9] dark:border-white/10">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-[#0078D4]" />
              Domain Registration Configuration
            </h2>
            <p className="text-[13px] text-[#605E5C] dark:text-white/60 mt-1">
              Set the registration fee, auto-approval behavior, and domain rules.
            </p>
          </div>

          <div className="p-6 space-y-6">
            {/* Fee + Auto-approval */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">
                  Registration Fee (USD)
                </label>
                <p className="text-[11px] text-[#605E5C] dark:text-white/60 mb-2">
                  One-time, non-refundable fee charged per domain registration
                </p>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605E5C]" />
                  <input
                    type="text"
                    value={config.fee}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        fee: e.target.value.replace(/[^0-9.]/g, "").slice(0, 6),
                      }))
                    }
                    placeholder="1.00"
                    className="cpanel-input w-full pl-9"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">
                  Auto-approval
                </label>
                <p className="text-[11px] text-[#605E5C] dark:text-white/60 mb-2">
                  If ON, domains auto-approve after 24 hours. If OFF, manual
                  approval required.
                </p>
                <button
                  onClick={() =>
                    setConfig((c) => ({ ...c, autoApproval: !c.autoApproval }))
                  }
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-[4px] border-2 transition-all ${
                    config.autoApproval
                      ? "border-[#107C10] bg-[#107C10]/5"
                      : "border-[#EDEBE9] dark:border-white/10 bg-[#F9F8F8] dark:bg-white/5"
                  }`}
                >
                  {config.autoApproval ? (
                    <ToggleRight className="w-6 h-6 text-[#107C10]" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-[#605E5C]" />
                  )}
                  <div className="text-left">
                    <p className="text-[13px] font-bold text-[#323130] dark:text-white">
                      {config.autoApproval ? "Enabled" : "Disabled"}
                    </p>
                    <p className="text-[10px] text-[#605E5C] dark:text-white/60">
                      {config.autoApproval
                        ? "Domains auto-approve after 24h"
                        : "Manual approval required"}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Rules */}
            <div className="pt-4 border-t border-[#EDEBE9] dark:border-white/10">
              <h3 className="text-[13px] font-bold text-[#323130] dark:text-white uppercase tracking-tight mb-4">
                Domain Rules
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-[#605E5C] dark:text-white/60 mb-1.5">
                    Min Length
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={config.minLength}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        minLength: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="cpanel-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#605E5C] dark:text-white/60 mb-1.5">
                    Max Length
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={60}
                    value={config.maxLength}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        maxLength: Math.max(3, Number(e.target.value) || 30),
                      }))
                    }
                    className="cpanel-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#605E5C] dark:text-white/60 mb-1.5">
                    Allowed Characters
                  </label>
                  <input
                    type="text"
                    value={config.allowedChars}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, allowedChars: e.target.value }))
                    }
                    className="cpanel-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Save */}
            <div className="flex justify-end pt-4 border-t border-[#EDEBE9] dark:border-white/10">
              <button
                onClick={handleSaveConfig}
                disabled={saving}
                className="bg-[#0078D4] hover:bg-[#005A9E] disabled:opacity-50 text-white px-5 py-2.5 rounded-[4px] text-sm font-semibold transition-colors flex items-center gap-2"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {saving ? "Saving…" : "Save Configuration"}
              </button>
            </div>
          </div>
        </div>

        {/* Requests table */}
        <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm">
          <div className="p-6 border-b border-[#EDEBE9] dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListFilter className="w-5 h-5 text-[#0078D4]" />
              <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">
                Domain Requests
              </h2>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tenants…"
                className="w-full sm:w-64 h-9 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#252423] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
              />
              <div className="flex gap-1 overflow-x-auto">
                {(["all", "pending", "approved", "rejected", "none"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1.5 rounded-[4px] text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                      filter === f
                        ? "bg-[#0078D4] text-white"
                        : "bg-[#F3F2F1] dark:bg-white/5 text-[#605E5C] dark:text-white/60 hover:bg-[#EDEBE9]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-14 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <Globe className="w-10 h-10 mx-auto text-[#605E5C]/40 mb-3" />
              <p className="text-sm font-semibold text-[#605E5C]">
                No domain requests match the current filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                    <th className="px-4 py-3 font-bold">Tenant</th>
                    <th className="px-4 py-3 font-bold">Current Slug</th>
                    <th className="px-4 py-3 font-bold">Requested Domain</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold hidden md:table-cell">
                      Requested
                    </th>
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => {
                    const status = t.domainStatus || "none";
                    const sc = STATUS_STYLES[status] || STATUS_STYLES.none;
                    const StatusIcon = sc.icon;
                    return (
                      <tr
                        key={t.id}
                        className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-[4px] bg-[#0078D4]/10 flex items-center justify-center shrink-0">
                              <Globe className="w-4 h-4 text-[#0078D4]" />
                            </div>
                            <div>
                              <p className="font-semibold text-[#323130] dark:text-white text-[13px]">
                                {t.name}
                              </p>
                              <p className="text-[10px] text-[#605E5C] dark:text-white/60">
                                {t.userCount} users
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <code className="text-[12px] font-mono text-[#605E5C] dark:text-white/70">
                            {t.slug}
                          </code>
                        </td>
                        <td className="px-4 py-3">
                          {t.customDomain ? (
                            <code className="text-[12px] font-mono font-semibold text-[#323130] dark:text-white">
                              {t.customDomain}.localhost:3000
                            </code>
                          ) : (
                            <span className="text-[11px] text-[#605E5C]/70">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] text-[10px] font-bold w-fit"
                            style={{ backgroundColor: sc.bg, color: sc.color }}
                          >
                            <StatusIcon className="w-3 h-3" />
                            {sc.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          {t.domainRequestedAt ? (
                            <span className="text-[11px] text-[#605E5C] dark:text-white/60">
                              {new Date(t.domainRequestedAt).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#605E5C]/70">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {status === "pending" ? (
                            <div className="flex justify-end gap-1">
                              <button
                                onClick={() => handleApprove(t.id)}
                                disabled={processingId === t.id}
                                className="p-1.5 rounded-[4px] hover:bg-[#107C10]/10 text-[#107C10] transition-colors disabled:opacity-50"
                                title="Approve domain"
                              >
                                {processingId === t.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Check className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                onClick={() => handleReject(t.id)}
                                disabled={processingId === t.id}
                                className="p-1.5 rounded-[4px] hover:bg-[#A4262C]/10 text-[#A4262C] transition-colors disabled:opacity-50"
                                title="Reject domain"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : status === "approved" ? (
                            <span className="text-[11px] text-[#107C10] font-semibold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Live
                            </span>
                          ) : status === "rejected" ? (
                            <span className="text-[11px] text-[#A4262C] font-semibold inline-flex items-center gap-1">
                              <X className="w-3.5 h-3.5" /> Rejected
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#605E5C]/70">
                              No request
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </motion.div>
    </AdminLayout>
  );
}
