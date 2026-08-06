"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion, AnimatePresence } from "framer-motion";
import {
  Save, RefreshCw, Bot, Palette, Brain, Settings2, GraduationCap,
  Eye, Send, Check, AlertTriangle, Plus, Trash2, Loader2, MessageCircle,
  Sparkles, X, Clock, Zap,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   Types
   ═══════════════════════════════════════════════════════════════ */
interface FAQPair {
  id: string;
  question: string;
  answer: string;
}
interface QuickReply {
  id: string;
  label: string;
  prompt: string;
}
interface AIConfig {
  botName: string;
  botAvatar: string;
  botColor: string;
  widgetPosition: "bottom-right" | "bottom-left";
  widgetSize: "small" | "medium" | "large";
  welcomeMessage: string;
  placeholder: string;
  model: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
  enabled: boolean;
  showOnMobile: boolean;
  autoOpen: boolean;
  autoOpenDelay: number;
  businessHoursOnly: boolean;
  businessHoursStart: string;
  businessHoursEnd: string;
  maxConversationTurns: number;
  rateLimitPerHour: number;
  collectFeedback: boolean;
  faqPairs: FAQPair[];
  quickReplies: QuickReply[];
  suggestedPrompts: string[];
}

const DEFAULTS: AIConfig = {
  botName: "Zoi",
  botAvatar: "🤖",
  botColor: "#0078D4",
  widgetPosition: "bottom-right",
  widgetSize: "medium",
  welcomeMessage: "Hi! I'm Zoi, your AI assistant. How can I help you today?",
  placeholder: "Ask me anything...",
  model: "glm-4",
  temperature: 0.7,
  maxTokens: 1024,
  systemPrompt:
    "You are Zoi, the AI assistant for OryxOS — a multi-tenant SaaS platform unifying HR, CRM, ERP, Projects, and Finance. Help users with tasks, answer questions about platform features, draft messages, summarize data, and provide actionable insights. Be concise, friendly, and professional. Use Markdown formatting when helpful.",
  enabled: true,
  showOnMobile: true,
  autoOpen: false,
  autoOpenDelay: 5,
  businessHoursOnly: false,
  businessHoursStart: "09:00",
  businessHoursEnd: "18:00",
  maxConversationTurns: 20,
  rateLimitPerHour: 100,
  collectFeedback: true,
  faqPairs: [
    { id: "faq-1", question: "How do I add a new employee?", answer: "Go to HR → Employees → Add Employee." },
    { id: "faq-2", question: "Can I export my CRM pipeline?", answer: "Yes! CRM → Deals → Export icon." },
  ],
  quickReplies: [
    { id: "qr-1", label: "Summarize tasks", prompt: "Summarize my tasks this week" },
    { id: "qr-2", label: "Sales pipeline", prompt: "Overview of sales pipeline" },
  ],
  suggestedPrompts: ["What modules are available?", "Help me draft a status update"],
};

const AVATAR_OPTIONS = ["🤖", "🦾", "✨", "🧠", "🚀", "💡", "🎯", "🔮", "🦊", "🐱"];
const MODEL_OPTIONS = [
  { id: "glm-4", label: "GLM-4 (Recommended)", desc: "Best balance of speed & quality" },
  { id: "glm-4-flash", label: "GLM-4 Flash", desc: "Fastest responses, lighter reasoning" },
  { id: "glm-4-plus", label: "GLM-4 Plus", desc: "Highest quality, slower" },
];

type TabId = "appearance" | "intelligence" | "behavior" | "training";

/* ═══════════════════════════════════════════════════════════════
   Page
   ═══════════════════════════════════════════════════════════════ */
export default function ZoiAISettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<AIConfig>(DEFAULTS);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [activeTab, setActiveTab] = useState<TabId>("appearance");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/cpanel/ai-config");
      const json = await res.json();
      if (json.success && json.data) setData(json.data);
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
      const res = await fetch("/api/cpanel/ai-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
        setMessage({ type: "success", text: "Zoi AI configuration saved!" });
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

  const update = <K extends keyof AIConfig>(key: K, value: AIConfig[K]) =>
    setData((prev) => ({ ...prev, [key]: value }));

  // FAQ CRUD
  const addFAQ = () =>
    setData((p) => ({
      ...p,
      faqPairs: [...p.faqPairs, { id: `faq-${Date.now()}`, question: "", answer: "" }],
    }));
  const updateFAQ = (id: string, field: keyof FAQPair, value: string) =>
    setData((p) => ({
      ...p,
      faqPairs: p.faqPairs.map((f) => (f.id === id ? { ...f, [field]: value } : f)),
    }));
  const removeFAQ = (id: string) =>
    setData((p) => ({ ...p, faqPairs: p.faqPairs.filter((f) => f.id !== id) }));

  // Quick reply CRUD
  const addQR = () =>
    setData((p) => ({
      ...p,
      quickReplies: [...p.quickReplies, { id: `qr-${Date.now()}`, label: "", prompt: "" }],
    }));
  const updateQR = (id: string, field: keyof QuickReply, value: string) =>
    setData((p) => ({
      ...p,
      quickReplies: p.quickReplies.map((q) => (q.id === id ? { ...q, [field]: value } : q)),
    }));
  const removeQR = (id: string) =>
    setData((p) => ({ ...p, quickReplies: p.quickReplies.filter((q) => q.id !== id) }));

  const tabs = [
    { id: "appearance" as TabId, label: "Appearance", icon: Palette },
    { id: "intelligence" as TabId, label: "Intelligence", icon: Brain },
    { id: "behavior" as TabId, label: "Behavior", icon: Settings2 },
    { id: "training" as TabId, label: "Training", icon: GraduationCap },
  ];

  if (loading) {
    return (
      <AdminLayout>
        <div className="max-w-5xl">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-8 shadow-sm">
            <Loader2 className="w-8 h-8 border-2 border-[#0078D4]/30 border-t-[#0078D4] rounded-full animate-spin mb-3" />
            <p className="text-[#605E5C] dark:text-white/60 text-sm">Loading Zoi AI configuration...</p>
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
              <Bot className="h-7 w-7 text-[#0078D4]" />
              Zoi AI Assistant
            </h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
              <span className="uppercase tracking-[0.1em] text-[11px] font-bold">
                Configure your platform AI chatbot — personality, intelligence &amp; behavior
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
              {message.type === "success" ? <Check className="w-4 h-4 flex-shrink-0" /> : <AlertTriangle className="w-4 h-4 flex-shrink-0" />}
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
              {/* ═══ APPEARANCE TAB ═══ */}
              {activeTab === "appearance" && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6 space-y-5">
                  <div className="flex items-center gap-3 mb-1">
                    <Palette size={18} className="text-[#0078D4]" />
                    <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Chatbot Appearance</h3>
                  </div>

                  {/* Bot Name + Avatar */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Bot Name</label>
                      <input className="cpanel-input" value={data.botName} onChange={(e) => update("botName", e.target.value)} />
                    </div>
                    <div>
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Avatar Emoji</label>
                      <div className="flex flex-wrap gap-1.5">
                        {AVATAR_OPTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() => update("botAvatar", emoji)}
                            className={`w-9 h-9 rounded-[4px] border-2 flex items-center justify-center text-[18px] transition-all ${
                              data.botAvatar === emoji ? "border-[#0078D4] bg-[#0078D4]/5" : "border-[#EDEBE9] dark:border-white/10 hover:border-[#605E5C]"
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Brand Color */}
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Brand Color</label>
                    <div className="flex items-center gap-3">
                      <input type="color" value={data.botColor} onChange={(e) => update("botColor", e.target.value)} className="h-10 w-14 rounded-[4px] border border-[#EDEBE9] dark:border-white/10 bg-transparent cursor-pointer" />
                      <input className="cpanel-input font-mono flex-1" value={data.botColor} onChange={(e) => update("botColor", e.target.value)} />
                    </div>
                  </div>

                  {/* Welcome Message */}
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Welcome Message</label>
                    <textarea className="cpanel-input min-h-[60px]" style={{ height: "auto", paddingTop: "8px" }} value={data.welcomeMessage} onChange={(e) => update("welcomeMessage", e.target.value)} />
                  </div>

                  {/* Placeholder + Position + Size */}
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Input Placeholder</label>
                      <input className="cpanel-input" value={data.placeholder} onChange={(e) => update("placeholder", e.target.value)} />
                    </div>
                    <div>
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Position</label>
                      <select className="cpanel-input" value={data.widgetPosition} onChange={(e) => update("widgetPosition", e.target.value as AIConfig["widgetPosition"])}>
                        <option value="bottom-right">Bottom Right</option>
                        <option value="bottom-left">Bottom Left</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Widget Size</label>
                      <select className="cpanel-input" value={data.widgetSize} onChange={(e) => update("widgetSize", e.target.value as AIConfig["widgetSize"])}>
                        <option value="small">Small</option>
                        <option value="medium">Medium</option>
                        <option value="large">Large</option>
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ═══ INTELLIGENCE TAB ═══ */}
              {activeTab === "intelligence" && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6 space-y-5">
                  <div className="flex items-center gap-3 mb-1">
                    <Brain size={18} className="text-[#0078D4]" />
                    <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Intelligence &amp; Model</h3>
                  </div>

                  {/* Model Selection */}
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-2 block">AI Model</label>
                    <div className="space-y-2">
                      {MODEL_OPTIONS.map((m) => (
                        <button
                          key={m.id}
                          onClick={() => update("model", m.id)}
                          className={`w-full p-3 rounded-[4px] border-2 text-left transition-all flex items-center justify-between ${
                            data.model === m.id ? "border-[#0078D4] bg-[#0078D4]/5" : "border-[#EDEBE9] dark:border-white/10 hover:border-[#605E5C]"
                          }`}
                        >
                          <div>
                            <p className="text-[13px] font-bold text-[#323130] dark:text-white">{m.label}</p>
                            <p className="text-[11px] text-[#605E5C] dark:text-white/60 mt-0.5">{m.desc}</p>
                          </div>
                          {data.model === m.id && <Check className="w-4 h-4 text-[#0078D4]" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Temperature */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider">Temperature (Creativity)</label>
                      <span className="text-[13px] font-bold text-[#0078D4] tabular-nums">{data.temperature.toFixed(1)}</span>
                    </div>
                    <input type="range" min="0" max="2" step="0.1" value={data.temperature} onChange={(e) => update("temperature", parseFloat(e.target.value))} className="w-full accent-[#0078D4] h-2" />
                    <div className="flex justify-between text-[10px] text-[#605E5C] dark:text-white/60 mt-1">
                      <span>Precise</span><span>Balanced</span><span>Creative</span>
                    </div>
                  </div>

                  {/* Max Tokens */}
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Max Response Tokens</label>
                    <input type="number" min="128" max="4096" step="128" className="cpanel-input" value={data.maxTokens} onChange={(e) => update("maxTokens", parseInt(e.target.value) || 1024)} />
                    <p className="text-[10px] text-[#605E5C] dark:text-white/60 mt-1">Higher = longer responses. 1024 is a good default.</p>
                  </div>

                  {/* System Prompt */}
                  <div>
                    <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">System Prompt (Personality)</label>
                    <textarea className="cpanel-input min-h-[140px] font-mono text-[12px] leading-relaxed" style={{ height: "auto", paddingTop: "8px" }} value={data.systemPrompt} onChange={(e) => update("systemPrompt", e.target.value)} />
                    <p className="text-[10px] text-[#605E5C] dark:text-white/60 mt-1.5">Defines the bot&apos;s identity, tone, and behavioral rules. This is injected at the start of every conversation.</p>
                  </div>
                </motion.div>
              )}

              {/* ═══ BEHAVIOR TAB ═══ */}
              {activeTab === "behavior" && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6 space-y-5">
                  <div className="flex items-center gap-3 mb-1">
                    <Settings2 size={18} className="text-[#0078D4]" />
                    <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Behavior &amp; Availability</h3>
                  </div>

                  {/* Toggles */}
                  <div className="space-y-3">
                    <ToggleRow label="Chatbot Enabled" desc="Master switch for the AI widget" checked={data.enabled} onChange={(v) => update("enabled", v)} color={data.botColor} />
                    <ToggleRow label="Show on Mobile" desc="Display the widget on mobile devices" checked={data.showOnMobile} onChange={(v) => update("showOnMobile", v)} color={data.botColor} />
                    <ToggleRow label="Auto-Open Widget" desc={`Automatically open after ${data.autoOpenDelay}s delay`} checked={data.autoOpen} onChange={(v) => update("autoOpen", v)} color={data.botColor} />
                    {data.autoOpen && (
                      <div className="pl-4">
                        <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Auto-Open Delay (seconds)</label>
                        <input type="number" min="1" max="60" className="cpanel-input w-32" value={data.autoOpenDelay} onChange={(e) => update("autoOpenDelay", parseInt(e.target.value) || 5)} />
                      </div>
                    )}
                    <ToggleRow label="Business Hours Only" desc="Only show widget during configured hours" checked={data.businessHoursOnly} onChange={(v) => update("businessHoursOnly", v)} color={data.botColor} />
                    {data.businessHoursOnly && (
                      <div className="pl-4 grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block flex items-center gap-1"><Clock className="w-3 h-3" /> Start</label>
                          <input type="time" className="cpanel-input" value={data.businessHoursStart} onChange={(e) => update("businessHoursStart", e.target.value)} />
                        </div>
                        <div>
                          <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block flex items-center gap-1"><Clock className="w-3 h-3" /> End</label>
                          <input type="time" className="cpanel-input" value={data.businessHoursEnd} onChange={(e) => update("businessHoursEnd", e.target.value)} />
                        </div>
                      </div>
                    )}
                    <ToggleRow label="Collect Feedback" desc="Show thumbs up/down on responses" checked={data.collectFeedback} onChange={(v) => update("collectFeedback", v)} color={data.botColor} />
                  </div>

                  {/* Limits */}
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-[#EDEBE9] dark:border-white/10">
                    <div>
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Max Conversation Turns</label>
                      <input type="number" min="5" max="50" className="cpanel-input" value={data.maxConversationTurns} onChange={(e) => update("maxConversationTurns", parseInt(e.target.value) || 20)} />
                    </div>
                    <div>
                      <label className="text-[12px] font-bold text-[#605E5C] dark:text-white/60 uppercase tracking-wider mb-1.5 block">Rate Limit (per hour)</label>
                      <input type="number" min="10" max="1000" step="10" className="cpanel-input" value={data.rateLimitPerHour} onChange={(e) => update("rateLimitPerHour", parseInt(e.target.value) || 100)} />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ═══ TRAINING TAB ═══ */}
              {activeTab === "training" && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                  {/* FAQ Pairs */}
                  <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <GraduationCap size={18} className="text-[#0078D4]" />
                        <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">FAQ Training Pairs</h3>
                      </div>
                      <button onClick={addFAQ} className="text-[11px] font-bold text-[#0078D4] hover:underline flex items-center gap-1">
                        <Plus className="w-3 h-3" /> ADD PAIR
                      </button>
                    </div>
                    <p className="text-[12px] text-[#605E5C] dark:text-white/60 mb-4">Pre-configured Q&amp;A pairs the bot can answer instantly without AI generation.</p>
                    <div className="space-y-3">
                      {data.faqPairs.map((faq) => (
                        <div key={faq.id} className="border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-4 bg-[#F9F8F8] dark:bg-white/5 space-y-2">
                          <div className="flex items-center gap-2">
                            <input className="cpanel-input flex-1" placeholder="Question" value={faq.question} onChange={(e) => updateFAQ(faq.id, "question", e.target.value)} />
                            <button onClick={() => removeFAQ(faq.id)} className="p-2 rounded-[4px] hover:bg-[#A4262C]/10 text-[#605E5C] hover:text-[#A4262C] transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <textarea className="cpanel-input min-h-[50px]" style={{ height: "auto", paddingTop: "8px" }} placeholder="Answer" value={faq.answer} onChange={(e) => updateFAQ(faq.id, "answer", e.target.value)} />
                        </div>
                      ))}
                      {data.faqPairs.length === 0 && <p className="text-[12px] text-[#A19F9D] text-center py-4">No FAQ pairs yet.</p>}
                    </div>
                  </div>

                  {/* Quick Replies */}
                  <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <Zap size={18} className="text-[#0078D4]" />
                        <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Quick Reply Buttons</h3>
                      </div>
                      <button onClick={addQR} className="text-[11px] font-bold text-[#0078D4] hover:underline flex items-center gap-1">
                        <Plus className="w-3 h-3" /> ADD REPLY
                      </button>
                    </div>
                    <p className="text-[12px] text-[#605E5C] dark:text-white/60 mb-4">Shortcut buttons shown above the input for common requests.</p>
                    <div className="space-y-3">
                      {data.quickReplies.map((qr) => (
                        <div key={qr.id} className="flex items-center gap-2">
                          <input className="cpanel-input w-40" placeholder="Button label" value={qr.label} onChange={(e) => updateQR(qr.id, "label", e.target.value)} />
                          <input className="cpanel-input flex-1" placeholder="Prompt sent to AI" value={qr.prompt} onChange={(e) => updateQR(qr.id, "prompt", e.target.value)} />
                          <button onClick={() => removeQR(qr.id)} className="p-2 rounded-[4px] hover:bg-[#A4262C]/10 text-[#605E5C] hover:text-[#A4262C] transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      {data.quickReplies.length === 0 && <p className="text-[12px] text-[#A19F9D] text-center py-4">No quick replies yet.</p>}
                    </div>
                  </div>

                  {/* Suggested Prompts */}
                  <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <Sparkles size={18} className="text-[#0078D4]" />
                      <h3 className="text-[15px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Suggested Prompts</h3>
                    </div>
                    <p className="text-[12px] text-[#605E5C] dark:text-white/60 mb-4">Shown on the welcome screen to help users get started.</p>
                    <div className="space-y-2">
                      {data.suggestedPrompts.map((prompt, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input className="cpanel-input flex-1" value={prompt} onChange={(e) => {
                            const next = [...data.suggestedPrompts];
                            next[i] = e.target.value;
                            update("suggestedPrompts", next);
                          }} />
                          <button onClick={() => update("suggestedPrompts", data.suggestedPrompts.filter((_, idx) => idx !== i))} className="p-2 rounded-[4px] hover:bg-[#A4262C]/10 text-[#605E5C] hover:text-[#A4262C] transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <button onClick={() => update("suggestedPrompts", [...data.suggestedPrompts, "New prompt"])} className="text-[11px] font-bold text-[#0078D4] hover:underline flex items-center gap-1 mt-2">
                        <Plus className="w-3 h-3" /> ADD PROMPT
                      </button>
                    </div>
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
                {saving ? <><RefreshCw className="w-4 h-4 animate-spin" /><span>Saving...</span></> : <><Save className="w-4 h-4" /><span>Save Configuration</span></>}
              </button>
            </div>
          </div>

          {/* Live Chat Preview (right, 2 cols) */}
          <div className="lg:col-span-2">
            <ChatPreview config={data} />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Toggle Row Component
   ═══════════════════════════════════════════════════════════════ */
function ToggleRow({
  label, desc, checked, onChange, color = "#0078D4",
}: {
  label: string; desc: string; checked: boolean; onChange: (v: boolean) => void; color?: string;
}) {
  return (
    <div className="flex items-center justify-between p-3 rounded-[4px] border border-[#EDEBE9] dark:border-white/10 bg-[#F9F8F8] dark:bg-white/5">
      <div>
        <p className="text-[13px] font-bold text-[#323130] dark:text-white">{label}</p>
        <p className="text-[11px] text-[#605E5C] dark:text-white/60 mt-0.5">{desc}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${checked ? "" : "bg-[#EDEBE9] dark:bg-white/20"}`}
        style={checked ? { backgroundColor: color } : undefined}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`} />
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Live Chat Preview Widget — actually talks to the AI backend
   ═══════════════════════════════════════════════════════════════ */
interface PreviewMessage {
  role: "user" | "assistant";
  content: string;
}

function ChatPreview({ config }: { config: AIConfig }) {
  const [isOpen, setIsOpen] = useState(true);
  const [messages, setMessages] = useState<PreviewMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Reset messages when welcome message changes
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{ role: "assistant", content: config.welcomeMessage }]);
    }
  }, [config.welcomeMessage]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const send = async (text: string) => {
    if (!text.trim() || sending) return;
    const userMsg: PreviewMessage = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      const reply = data.content || "Sorry, I couldn't process that.";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "⚠️ Could not reach AI service. Save config and try again." }]);
    } finally {
      setSending(false);
    }
  };

  const widgetHeight = config.widgetSize === "small" ? 360 : config.widgetSize === "large" ? 520 : 440;
  const posClass = config.widgetPosition === "bottom-left" ? "items-start" : "items-end";

  return (
    <div className="sticky top-4">
      <div className="flex items-center gap-2 mb-3">
        <Eye size={16} className="text-[#0078D4]" />
        <h3 className="text-[13px] font-bold text-[#323130] dark:text-white uppercase tracking-wider">Live Chat Preview</h3>
      </div>

      {/* Desktop mockup */}
      <div className="border border-[#EDEBE9] dark:border-white/10 rounded-[4px] overflow-hidden bg-white shadow-sm">
        {/* Browser chrome */}
        <div className="bg-[#F3F2F1] dark:bg-white/5 border-b border-[#EDEBE9] dark:border-white/10 p-2 flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#F1707B]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#FFB900]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#107C10]" />
          <div className="ml-2 text-[10px] text-[#605E5C] dark:text-white/50 font-mono truncate">app.oryxos.com</div>
        </div>

        {/* Fake page content + floating chat widget */}
        <div className={`relative bg-[#F9F8F8] dark:bg-[#1b1a19] flex ${posClass} justify-end p-3`} style={{ minHeight: widgetHeight + 80 }}>
          {/* Fake page lines */}
          <div className="absolute inset-0 p-6 space-y-2 opacity-40 pointer-events-none">
            <div className="h-3 w-1/3 rounded-[4px] bg-[#EDEBE9] dark:bg-white/10" />
            <div className="h-2 w-2/3 rounded-[4px] bg-[#EDEBE9] dark:bg-white/10" />
            <div className="h-2 w-1/2 rounded-[4px] bg-[#EDEBE9] dark:bg-white/10" />
            <div className="mt-6 grid grid-cols-3 gap-2">
              <div className="h-16 rounded-[4px] bg-[#EDEBE9] dark:bg-white/10" />
              <div className="h-16 rounded-[4px] bg-[#EDEBE9] dark:bg-white/10" />
              <div className="h-16 rounded-[4px] bg-[#EDEBE9] dark:bg-white/10" />
            </div>
          </div>

          {/* Chat widget */}
          {isOpen ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="relative z-10 w-full max-w-[300px] bg-white dark:bg-[#252423] rounded-[8px] shadow-2xl border border-[#EDEBE9] dark:border-white/10 overflow-hidden flex flex-col"
              style={{ height: widgetHeight }}
            >
              {/* Header */}
              <div className="p-3 flex items-center gap-2 text-white" style={{ backgroundColor: config.botColor }}>
                <span className="text-[20px]">{config.botAvatar}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold truncate">{config.botName}</p>
                  <p className="text-[10px] opacity-80 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-300 inline-block" /> Online
                  </p>
                </div>
                <button onClick={() => setIsOpen(false)} className="p-1 rounded hover:bg-white/20 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Messages */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#F9F8F8] dark:bg-[#1b1a19]">
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] px-3 py-2 rounded-[8px] text-[12px] leading-relaxed ${
                        m.role === "user"
                          ? "text-white rounded-br-[2px]"
                          : "bg-white dark:bg-[#323130] text-[#323130] dark:text-white border border-[#EDEBE9] dark:border-white/10 rounded-bl-[2px]"
                      }`}
                      style={m.role === "user" ? { backgroundColor: config.botColor } : undefined}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="flex justify-start">
                    <div className="bg-white dark:bg-[#323130] border border-[#EDEBE9] dark:border-white/10 px-3 py-2 rounded-[8px] rounded-bl-[2px] flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#605E5C] animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#605E5C] animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#605E5C] animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                )}
              </div>

              {/* Quick replies */}
              {messages.length <= 1 && config.quickReplies.length > 0 && (
                <div className="px-3 pb-2 flex flex-wrap gap-1 bg-[#F9F8F8] dark:bg-[#1b1a19]">
                  {config.quickReplies.slice(0, 3).map((qr) => (
                    <button
                      key={qr.id}
                      onClick={() => send(qr.prompt)}
                      className="px-2 py-1 text-[10px] font-medium rounded-full border transition-colors"
                      style={{ borderColor: `${config.botColor}40`, color: config.botColor, backgroundColor: `${config.botColor}08` }}
                    >
                      {qr.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="p-2 border-t border-[#EDEBE9] dark:border-white/10 bg-white dark:bg-[#252423] flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") send(input); }}
                  placeholder={config.placeholder}
                  className="flex-1 px-2 py-1.5 text-[12px] bg-[#F9F8F8] dark:bg-white/5 border border-[#EDEBE9] dark:border-white/10 rounded-[4px] outline-none focus:border-[#0078D4] text-[#323130] dark:text-white"
                />
                <button
                  onClick={() => send(input)}
                  disabled={sending || !input.trim()}
                  className="p-1.5 rounded-[4px] text-white disabled:opacity-50 transition-opacity"
                  style={{ backgroundColor: config.botColor }}
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ) : (
            /* Collapsed bubble */
            <motion.button
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              onClick={() => setIsOpen(true)}
              className="relative z-10 w-14 h-14 rounded-full shadow-xl flex items-center justify-center text-[26px] hover:scale-110 transition-transform"
              style={{ backgroundColor: config.botColor }}
            >
              {config.botAvatar}
              <span className="absolute top-0 right-0 w-3 h-3 rounded-full bg-[#107C10] border-2 border-white" />
            </motion.button>
          )}
        </div>
      </div>

      <p className="text-[10px] text-[#605E5C] dark:text-white/50 mt-2 text-center italic">
        Preview sends real messages to the AI. Save config to apply changes.
      </p>
    </div>
  );
}
