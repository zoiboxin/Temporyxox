"use client";

import AdminLayout from "@/components/cpanel/AdminLayout";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock, Plus, Search, Trash2, Shield, Ban, Globe, Check,
  X, Building2, Hash, AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

interface RegisteredDomain {
  tenantId: string;
  tenantName: string;
  slug: string;
  plan: string;
  tenantStatus: string;
  domain: string;
  status: string;
  fee: number | null;
}

interface Data {
  reserved: string[];
  blocked: string[];
  registeredDomains: RegisteredDomain[];
  stats: {
    totalReserved: number;
    totalBlocked: number;
    totalRegistered: number;
    approved: number;
    pending: number;
    rejected: number;
  };
}

export default function ReservedWordsPage() {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  const [reservedSearch, setReservedSearch] = useState("");
  const [blockedSearch, setBlockedSearch] = useState("");
  const [newReserved, setNewReserved] = useState("");
  const [newBlocked, setNewBlocked] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cpanel/domain-rules");
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        toast.error("Failed to load domain rules");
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

  const addWord = async (word: string, list: "reserved" | "blocked") => {
    const cleaned = word.toLowerCase().trim().replace(/[^a-z0-9-]/g, "");
    if (!cleaned) {
      toast.error("Please enter a valid word");
      return;
    }
    setActing(`add-${list}-${cleaned}`);
    try {
      const res = await fetch("/api/cpanel/domain-rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: cleaned, list }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(`"${cleaned}" added to ${list} list`);
        if (list === "reserved") setNewReserved("");
        else setNewBlocked("");
        fetchData();
      } else {
        toast.error(json.error || "Add failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setActing(null);
    }
  };

  const removeWord = async (word: string, list: "reserved" | "blocked") => {
    setActing(`rm-${list}-${word}`);
    try {
      const res = await fetch(
        `/api/cpanel/domain-rules?word=${encodeURIComponent(word)}&list=${list}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (json.success) {
        toast.success(`"${word}" removed from ${list} list`);
        fetchData();
      } else {
        toast.error(json.error || "Remove failed");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setActing(null);
    }
  };

  const filteredReserved = (data?.reserved || []).filter(
    (w) => !reservedSearch || w.includes(reservedSearch.toLowerCase())
  );
  const filteredBlocked = (data?.blocked || []).filter(
    (w) => !blockedSearch || w.includes(blockedSearch.toLowerCase())
  );

  const statsCards = data
    ? [
        { label: "Reserved Words", value: data.stats.totalReserved, icon: Lock, color: "bg-[#0078D4]/10 text-[#0078D4]" },
        { label: "Blocked Words", value: data.stats.totalBlocked, icon: Ban, color: "bg-[#A4262C]/10 text-[#A4262C]" },
        { label: "Registered Domains", value: data.stats.totalRegistered, icon: Globe, color: "bg-[#107C10]/10 text-[#107C10]" },
        { label: "Approved Domains", value: data.stats.approved, icon: Check, color: "bg-[#5C2D91]/10 text-[#5C2D91]" },
      ]
    : [];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">Reserved Words</h1>
          <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
            <Lock size={14} className="text-[#0078D4]" />
            <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
              {data ? `${data.stats.totalReserved} reserved · ${data.stats.totalBlocked} blocked · ${data.stats.totalRegistered} registered` : "Loading..."}
            </span>
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {statsCards.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 shadow-sm"
            >
              <div className={`w-10 h-10 rounded-[4px] ${s.color} flex items-center justify-center mb-3`}>
                <s.icon className="w-5 h-5" />
              </div>
              <p className="text-[11px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1">{s.label}</p>
              <p className="text-[24px] font-bold text-[#323130] dark:text-white">{loading ? "—" : s.value}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Reserved Words Section */}
          <WordListCard
            title="Reserved Words"
            icon={Shield}
            iconColor="#0078D4"
            description="Tenants cannot use these slugs when signing up"
            words={filteredReserved}
            search={reservedSearch}
            onSearch={setReservedSearch}
            newValue={newReserved}
            onNewChange={setNewReserved}
            onAdd={() => addWord(newReserved, "reserved")}
            onRemove={(w) => removeWord(w, "reserved")}
            acting={acting}
            loading={loading}
            placeholder="e.g. billing"
            accent="#0078D4"
          />

          {/* Blocked Words Section */}
          <WordListCard
            title="Blocked Words"
            icon={Ban}
            iconColor="#A4262C"
            description="Domains containing these words are rejected"
            words={filteredBlocked}
            search={blockedSearch}
            onSearch={setBlockedSearch}
            newValue={newBlocked}
            onNewChange={setNewBlocked}
            onAdd={() => addWord(newBlocked, "blocked")}
            onRemove={(w) => removeWord(w, "blocked")}
            acting={acting}
            loading={loading}
            placeholder="e.g. spam"
            accent="#A4262C"
          />
        </div>

        {/* Registered Domains */}
        <div className="mt-6 bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EDEBE9] dark:border-white/10 flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#107C10]" />
              Registered Domains
              <span className="text-[11px] font-medium text-[#605E5C] dark:text-white/60 normal-case tracking-normal ml-2">
                (read-only — manage via Domains tab)
              </span>
            </h2>
            <span className="text-xs text-[#605E5C] dark:text-white/60 flex items-center gap-1">
              <Hash className="w-3 h-3" />
              {data?.registeredDomains.length ?? 0} domains
            </span>
          </div>

          {loading ? (
            <div className="p-6 space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse" />
              ))}
            </div>
          ) : !data || data.registeredDomains.length === 0 ? (
            <div className="p-12 text-center">
              <Globe className="w-10 h-10 text-[#EDEBE9] dark:text-white/10 mx-auto mb-3" />
              <p className="text-[#605E5C] dark:text-white/60 text-sm font-medium">No registered domains</p>
              <p className="text-[#605E5C] dark:text-white/40 text-xs mt-1">
                Custom domains will appear here once tenants configure them
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#EDEBE9] dark:border-white/10 text-left text-[11px] text-[#605E5C] dark:text-white/60 uppercase tracking-wider">
                    <th className="px-6 py-3 font-bold">Domain</th>
                    <th className="px-6 py-3 font-bold">Tenant</th>
                    <th className="px-6 py-3 font-bold">Plan</th>
                    <th className="px-6 py-3 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.registeredDomains.map((d) => (
                    <tr
                      key={d.tenantId}
                      className="border-b border-[#EDEBE9]/50 dark:border-white/5 hover:bg-[#F3F2F1]/50 dark:hover:bg-white/5 transition-colors"
                    >
                      <td className="px-6 py-3">
                        <span className="font-mono text-[13px] font-semibold text-[#323130] dark:text-white">{d.domain}</span>
                      </td>
                      <td className="px-6 py-3">
                        <span className="text-[#605E5C] dark:text-white/60 flex items-center gap-1.5 text-xs">
                          <Building2 className="w-3.5 h-3.5" />{d.tenantName}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <span className="text-[10px] font-bold capitalize px-2 py-0.5 rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]">
                          {d.plan}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-[4px] ${
                            d.status === "approved"
                              ? "bg-[#107C10]/10 text-[#107C10]"
                              : d.status === "pending"
                              ? "bg-[#FFB900]/10 text-[#926800]"
                              : d.status === "rejected"
                              ? "bg-[#A4262C]/10 text-[#A4262C]"
                              : "bg-[#605E5C]/10 text-[#605E5C]"
                          }`}
                        >
                          {d.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </motion.div>
    </AdminLayout>
  );
}

/* ── Reusable word-list card ─────────────────────────────── */
function WordListCard({
  title, icon: Icon, iconColor, description,
  words, search, onSearch,
  newValue, onNewChange, onAdd, onRemove,
  acting, loading, placeholder, accent,
}: {
  title: string;
  icon: any;
  iconColor: string;
  description: string;
  words: string[];
  search: string;
  onSearch: (v: string) => void;
  newValue: string;
  onNewChange: (v: string) => void;
  onAdd: () => void;
  onRemove: (w: string) => void;
  acting: string | null;
  loading: boolean;
  placeholder: string;
  accent: string;
}) {
  const inputCls =
    "flex-1 h-10 px-3 text-sm border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]";

  return (
    <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 border-b border-[#EDEBE9] dark:border-white/10">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight flex items-center gap-2">
            <Icon className="w-5 h-5" style={{ color: iconColor }} />
            {title}
          </h2>
          <span
            className="px-2 py-1 rounded-[4px] text-[10px] font-bold uppercase"
            style={{ backgroundColor: `${accent}15`, color: accent }}
          >
            {words.length}
          </span>
        </div>
        <p className="text-[11px] text-[#605E5C] dark:text-white/60">{description}</p>
      </div>

      {/* Add form */}
      <div className="px-6 py-4 border-b border-[#EDEBE9] dark:border-white/10 flex gap-2">
        <input
          value={newValue}
          onChange={(e) => onNewChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onAdd()}
          placeholder={placeholder}
          className={inputCls}
        />
        <button
          onClick={onAdd}
          disabled={acting === `add-${title.toLowerCase().includes("reserved") ? "reserved" : "blocked"}-${newValue.toLowerCase().trim()}`}
          className="px-4 py-2 rounded-[4px] text-sm font-semibold text-white disabled:opacity-50 flex items-center gap-2"
          style={{ backgroundColor: accent }}
        >
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      {/* Search */}
      <div className="px-6 py-3 border-b border-[#EDEBE9] dark:border-white/10">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#605E5C]" />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search words..."
            className="w-full h-8 pl-8 pr-3 text-xs border border-[#EDEBE9] dark:border-white/10 dark:bg-[#1b1a19] dark:text-white rounded-[4px] outline-none focus:border-[#0078D4]"
          />
        </div>
      </div>

      {/* Word chips */}
      <div className="p-4 flex flex-wrap gap-2 max-h-96 overflow-y-auto">
        {loading ? (
          [1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-7 w-20 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] animate-pulse"
            />
          ))
        ) : words.length === 0 ? (
          <div className="w-full py-6 text-center">
            <AlertCircle className="w-6 h-6 text-[#EDEBE9] dark:text-white/10 mx-auto mb-2" />
            <p className="text-[#605E5C] dark:text-white/40 text-xs">No words found</p>
          </div>
        ) : (
          words.map((w) => {
            const key = `rm-${title.toLowerCase().includes("reserved") ? "reserved" : "blocked"}-${w}`;
            return (
              <motion.div
                key={w}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="group flex items-center gap-2 px-3 py-1.5 bg-[#F3F2F1] dark:bg-white/5 rounded-[4px] border border-[#EDEBE9] dark:border-white/10"
              >
                <span className="text-[12px] font-mono font-medium text-[#323130] dark:text-white">{w}</span>
                <button
                  onClick={() => onRemove(w)}
                  disabled={acting === key}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-[#A4262C] hover:text-[#A4262C]/70 disabled:opacity-30"
                  title="Remove"
                >
                  <X className="w-3 h-3" />
                </button>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
