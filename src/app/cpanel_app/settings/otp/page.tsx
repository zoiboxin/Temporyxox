"use client";

import { useState, useEffect, useCallback } from "react";
import AdminLayout from "@/components/cpanel/AdminLayout";
import { motion, AnimatePresence } from "framer-motion";
import {
  Save, RefreshCw, Mail, Smartphone, MessageSquare, Server,
  Key, Eye, EyeOff, CheckCircle2, Palette, Send, Code, RotateCcw,
  AlertCircle, Lock,
} from "lucide-react";

const DEFAULT_TEMPLATE = `<div style="background-color: #f3f4f6; padding: 40px 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6;">
  <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border-radius: 4px; overflow: hidden; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #ffffff; padding: 32px 40px; text-align: center; border-bottom: 1px solid #f0f0f0;">
      <h1 style="color: #0078D4; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">{app_name}</h1>
    </div>
    <div style="padding: 40px 40px 32px;">
      <h2 style="color: #111827; margin-top: 0; font-size: 22px; font-weight: 600; text-align: center; margin-bottom: 16px;">Verify your identity</h2>
      <p style="color: #4b5563; font-size: 16px; margin-bottom: 32px; text-align: center;">Use the code below to complete the verification process.</p>
      <div style="background-color: #eff6ff; border-radius: 4px; padding: 24px; text-align: center; margin-bottom: 32px; border: 1px solid #dbeafe;">
        <span style="font-family: monospace; font-size: 36px; font-weight: 700; color: #0078D4; letter-spacing: 8px; display: block;">{otp}</span>
      </div>
      <p style="color: #6b7280; font-size: 14px; text-align: center; margin-bottom: 0;">This code expires in <strong>{expiry} minutes</strong>.</p>
    </div>
    <div style="background-color: #fafafa; padding: 24px 40px; text-align: center; border-top: 1px solid #f0f0f0;">
      <p style="color: #9ca3af; font-size: 12px; margin: 0 0 8px;">If you didn't request this code, you can safely ignore this email.</p>
      <p style="color: #d1d5db; font-size: 12px; margin: 0;">&copy; {app_name}. Secure System Notification.</p>
    </div>
  </div>
</div>`;

interface OtpSettings {
  otp_method: string;
  email_otp_expiry: number;
  email_otp_length: number;
  smtp_host: string;
  smtp_port: number;
  smtp_user: string;
  smtp_pass: string;
  email_from: string;
  sms_provider: string;
  twilio_account_sid: string;
  twilio_auth_token: string;
  twilio_from_number: string;
  otp_email_subject: string;
  otp_email_body: string;
}

export default function OtpSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [activeTab, setActiveTab] = useState("general");
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [showTwilioToken, setShowTwilioToken] = useState(false);

  const [settings, setSettings] = useState<OtpSettings>({
    otp_method: "email",
    email_otp_expiry: 15,
    email_otp_length: 6,
    smtp_host: "",
    smtp_port: 587,
    smtp_user: "",
    smtp_pass: "",
    email_from: "",
    sms_provider: "twilio",
    twilio_account_sid: "",
    twilio_auth_token: "",
    twilio_from_number: "",
    otp_email_subject: "{app_name} Verification Code",
    otp_email_body: "",
  });

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/cpanel/settings");
      const data = await res.json();
      if (data.success && data.settings) {
        const s = data.settings;
        setSettings((prev) => ({
          ...prev,
          otp_method: s.otp_method ?? prev.otp_method,
          email_otp_expiry: s.email_otp_expiry ? Number(s.email_otp_expiry) : prev.email_otp_expiry,
          email_otp_length: s.email_otp_length ? Number(s.email_otp_length) : prev.email_otp_length,
          smtp_host: s.smtp_host ?? prev.smtp_host,
          smtp_port: s.smtp_port ? Number(s.smtp_port) : prev.smtp_port,
          smtp_user: s.smtp_user ?? prev.smtp_user,
          smtp_pass: s.smtp_pass ?? prev.smtp_pass,
          email_from: s.email_from ?? prev.email_from,
          sms_provider: s.sms_provider ?? prev.sms_provider,
          twilio_account_sid: s.twilio_account_sid ?? prev.twilio_account_sid,
          twilio_auth_token: s.twilio_auth_token ?? prev.twilio_auth_token,
          twilio_from_number: s.twilio_from_number ?? prev.twilio_from_number,
          otp_email_subject: s.otp_email_subject ?? prev.otp_email_subject,
          otp_email_body: s.otp_email_body ?? prev.otp_email_body,
        }));
      }
    } catch {
      /* non-fatal */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async () => {
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const payload = Object.fromEntries(
        Object.entries(settings)
          .filter(([, v]) => v !== undefined && v !== null)
          .map(([k, v]) => [k, String(v)])
      );
      const res = await fetch("/api/cpanel/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: payload, scope: "system" }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ type: "success", text: "OTP settings saved successfully!" });
        await loadSettings();
        setTimeout(() => setMessage({ type: "", text: "" }), 3000);
      } else {
        setMessage({ type: "error", text: data.error || "Failed to save settings" });
      }
    } catch {
      setMessage({ type: "error", text: "Failed to save settings" });
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) {
      setMessage({ type: "error", text: "Recipient email required" });
      return;
    }
    setTesting(true);
    setMessage({ type: "", text: "" });
    try {
      const res = await fetch("/api/cpanel/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: testEmail }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage({
          type: "success",
          text: `Test email sent to ${testEmail}! Code: ${data.otp}`,
        });
        setTimeout(() => setMessage({ type: "", text: "" }), 5000);
      } else {
        setMessage({ type: "error", text: data.error || "Failed to send test email" });
      }
    } catch {
      setMessage({ type: "error", text: "Failed to send test email" });
    } finally {
      setTesting(false);
    }
  };

  const handleChange = (key: keyof OtpSettings, value: unknown) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  const getPreviewHtml = () => {
    let html = settings.otp_email_body || DEFAULT_TEMPLATE;
    html = html.replace(/{app_name}/g, "ORYXOS");
    html = html.replace(/{otp}/g, "123456");
    html = html.replace(/{expiry}/g, String(settings.email_otp_expiry || "15"));
    return html;
  };

  const tabs = [
    { id: "general", label: "Configuration", icon: MessageSquare },
    { id: "email", label: "SMTP Provider", icon: Mail },
    { id: "sms", label: "SMS Gateway", icon: Smartphone },
    { id: "templates", label: "Templates", icon: Palette },
  ];

  const deliveryMethods = [
    { id: "email", label: "Email Primary", icon: Mail, desc: "SMTP preferred" },
    { id: "sms", label: "SMS Primary", icon: Smartphone, desc: "Twilio preferred" },
    { id: "both", label: "Hybrid Flow", icon: Key, desc: "User selection" },
  ];

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex flex-col gap-6 max-w-4xl">
          <div className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] p-8 shadow-sm">
            <div className="cpanel-shimmer h-6 w-48 rounded-[4px] mb-4" />
            <div className="cpanel-shimmer h-10 w-full rounded-[4px] mb-3" />
            <div className="cpanel-shimmer h-10 w-full rounded-[4px]" />
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-[28px] font-bold text-[#323130] dark:text-white tracking-tight uppercase">OTP &amp; Messaging</h1>
            <p className="text-[#605E5C] dark:text-white/60 text-[14px] font-medium mt-1 flex items-center gap-2">
              <Lock size={14} className="text-[#0078D4]" />
              <span className="uppercase tracking-[0.1em] text-[11px] font-bold">Configure One-Time Password delivery methods and providers</span>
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
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
              )}
              <span className="text-[13px] font-semibold">{message.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tabs */}
        <div className="flex gap-1 mb-8 border-b border-[#EDEBE9] dark:border-white/10 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-[12px] font-bold transition-all relative whitespace-nowrap ${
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

        <div className="space-y-6">
          {/* Configuration Tab */}
          {activeTab === "general" && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-8"
            >
              <div className="flex items-center gap-3 mb-1">
                <MessageSquare size={18} className="text-[#0078D4]" />
                <h3 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">OTP Delivery Configuration</h3>
              </div>
              <p className="text-[13px] text-[#605E5C] dark:text-white/60 mb-6">Global behavior and expiration rules</p>

              <div className="space-y-8">
                <div>
                  <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">Primary Delivery Method</label>
                  <p className="text-[11px] text-[#605E5C] dark:text-white/60 mb-3">How the system will prioritize sending verification codes</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {deliveryMethods.map((method) => (
                      <button
                        key={method.id}
                        onClick={() => handleChange("otp_method", method.id)}
                        className={`p-4 rounded-[4px] border-2 text-left transition-all ${
                          settings.otp_method === method.id
                            ? "border-[#0078D4] bg-[#0078D4]/5"
                            : "border-[#EDEBE9] dark:border-white/10 bg-[#F9F8F8] dark:bg-white/5 hover:border-[#605E5C]"
                        }`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <method.icon
                            className={`w-5 h-5 ${
                              settings.otp_method === method.id ? "text-[#0078D4]" : "text-[#605E5C] dark:text-white/60"
                            }`}
                          />
                          {settings.otp_method === method.id && <CheckCircle2 className="w-4 h-4 text-[#0078D4]" />}
                        </div>
                        <p className="text-[13px] font-bold text-[#323130] dark:text-white">{method.label}</p>
                        <p className="text-[11px] text-[#605E5C] dark:text-white/60 mt-1">{method.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">Default Code Length</label>
                    <p className="text-[11px] text-[#605E5C] dark:text-white/60 mb-2">Number of digits in verification tokens</p>
                    <select
                      value={settings.email_otp_length}
                      onChange={(e) => handleChange("email_otp_length", parseInt(e.target.value))}
                      className="cpanel-input w-full"
                    >
                      <option value={4}>4 Digits</option>
                      <option value={6}>6 Digits (Recommended)</option>
                      <option value={8}>8 Digits</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">Token Expiry</label>
                    <p className="text-[11px] text-[#605E5C] dark:text-white/60 mb-2">Time before code invalidation</p>
                    <select
                      value={settings.email_otp_expiry}
                      onChange={(e) => handleChange("email_otp_expiry", parseInt(e.target.value))}
                      className="cpanel-input w-full"
                    >
                      <option value={5}>5 Minutes</option>
                      <option value={10}>10 Minutes</option>
                      <option value={15}>15 Minutes</option>
                      <option value={30}>30 Minutes</option>
                    </select>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* SMTP Provider Tab */}
          {activeTab === "email" && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-8"
            >
              <div className="flex items-center justify-between mb-1 flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <Server size={18} className="text-[#0078D4]" />
                  <h3 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">SMTP Provider</h3>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="email"
                    placeholder="test@email.com"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    className="px-3 py-1.5 bg-[#F9F8F8] dark:bg-white/5 border border-[#EDEBE9] dark:border-white/10 rounded-[4px] text-[11px] w-44 focus:border-[#0078D4] focus:outline-none text-[#323130] dark:text-white"
                  />
                  <button
                    onClick={handleTestEmail}
                    disabled={testing}
                    className="flex items-center gap-2 px-3 py-1.5 bg-[#323130] dark:bg-white dark:text-[#252423] text-white rounded-[4px] text-[11px] font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {testing ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                    TEST
                  </button>
                </div>
              </div>
              <p className="text-[13px] text-[#605E5C] dark:text-white/60 mb-6">Infrastructure for transactional email delivery</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">SMTP Host</label>
                  <input
                    type="text"
                    value={settings.smtp_host}
                    onChange={(e) => handleChange("smtp_host", e.target.value)}
                    className="cpanel-input w-full font-mono"
                    placeholder="smtp.mailgun.org"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">SMTP Port</label>
                  <input
                    type="number"
                    value={settings.smtp_port}
                    onChange={(e) => handleChange("smtp_port", parseInt(e.target.value) || 587)}
                    className="cpanel-input w-full font-mono"
                    placeholder="587"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">SMTP Username</label>
                  <input
                    type="text"
                    value={settings.smtp_user}
                    onChange={(e) => handleChange("smtp_user", e.target.value)}
                    className="cpanel-input w-full"
                    placeholder="postmaster@domain.com"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">SMTP Password</label>
                  <div className="relative">
                    <input
                      type={showSmtpPass ? "text" : "password"}
                      value={settings.smtp_pass}
                      onChange={(e) => handleChange("smtp_pass", e.target.value)}
                      className="cpanel-input w-full pr-10"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSmtpPass(!showSmtpPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#605E5C] dark:text-white/60 hover:text-[#323130] dark:hover:text-white"
                    >
                      {showSmtpPass ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">From Address</label>
                  <p className="text-[11px] text-[#605E5C] dark:text-white/60 mb-2">Format: &quot;Brand Name&quot; &lt;sender@domain.com&gt;</p>
                  <input
                    type="text"
                    value={settings.email_from}
                    onChange={(e) => handleChange("email_from", e.target.value)}
                    className="cpanel-input w-full font-mono"
                    placeholder='"ORYXOS" <noreply@oryxos.com>'
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* SMS Gateway Tab */}
          {activeTab === "sms" && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-8"
            >
              <div className="flex items-center gap-3 mb-1">
                <Smartphone size={18} className="text-[#0078D4]" />
                <h3 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Twilio SMS Gateway</h3>
              </div>
              <p className="text-[13px] text-[#605E5C] dark:text-white/60 mb-6">Configuration for mobile OTP delivery</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">Account SID</label>
                  <input
                    type="text"
                    value={settings.twilio_account_sid}
                    onChange={(e) => handleChange("twilio_account_sid", e.target.value)}
                    className="cpanel-input w-full font-mono"
                    placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">Auth Token</label>
                  <div className="relative">
                    <input
                      type={showTwilioToken ? "text" : "password"}
                      value={settings.twilio_auth_token}
                      onChange={(e) => handleChange("twilio_auth_token", e.target.value)}
                      className="cpanel-input w-full pr-10 font-mono"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTwilioToken(!showTwilioToken)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#605E5C] dark:text-white/60 hover:text-[#323130] dark:hover:text-white"
                    >
                      {showTwilioToken ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">Twilio From Number</label>
                  <input
                    type="text"
                    value={settings.twilio_from_number}
                    onChange={(e) => handleChange("twilio_from_number", e.target.value)}
                    className="cpanel-input w-full font-mono"
                    placeholder="+1234567890"
                  />
                </div>
              </div>

              <div className="mt-6 p-4 rounded-[4px] bg-[#FFF4CE] dark:bg-[#FFF4CE]/10 border border-[#FDE300]/40 flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-[#604000] dark:text-[#FDE300] flex-shrink-0 mt-0.5" />
                <p className="text-[12px] text-[#604000] dark:text-[#FDE300]/90 leading-relaxed">
                  SMS delivery requires an active Twilio account with a purchased phone number. 
                  Test the integration from the Configuration tab after saving credentials.
                </p>
              </div>
            </motion.div>
          )}

          {/* Templates Tab */}
          {activeTab === "templates" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-8"
              >
                <div className="flex items-center gap-3 mb-1">
                  <Code size={18} className="text-[#0078D4]" />
                  <h3 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Template Source</h3>
                </div>
                <p className="text-[13px] text-[#605E5C] dark:text-white/60 mb-6">HTML/CSS customization for OTP emails</p>
                <div className="space-y-6">
                  <div>
                    <label className="block text-[13px] font-bold text-[#323130] dark:text-white mb-1.5">Email Subject</label>
                    <input
                      type="text"
                      value={settings.otp_email_subject}
                      onChange={(e) => handleChange("otp_email_subject", e.target.value)}
                      className="cpanel-input w-full"
                      placeholder="Verify your identity"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[13px] font-bold text-[#323130] dark:text-white">Email HTML Body</label>
                      <button
                        onClick={() => handleChange("otp_email_body", DEFAULT_TEMPLATE)}
                        className="text-[11px] font-bold text-[#0078D4] hover:underline flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> RESET TO DEFAULT
                      </button>
                    </div>
                    <textarea
                      value={settings.otp_email_body || DEFAULT_TEMPLATE}
                      onChange={(e) => handleChange("otp_email_body", e.target.value)}
                      className="cpanel-input w-full min-h-[400px] font-mono text-[12px] leading-relaxed resize-none"
                    />
                    <p className="text-[10px] text-[#605E5C] dark:text-white/60 font-medium uppercase tracking-wider mt-2">
                      Variables:{" "}
                      <span className="text-[#323130] dark:text-white">{"{app_name}"}</span>,{" "}
                      <span className="text-[#323130] dark:text-white">{"{otp}"}</span>,{" "}
                      <span className="text-[#323130] dark:text-white">{"{expiry}"}</span>
                    </p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white dark:bg-[#252423] border border-[#EDEBE9] dark:border-white/10 rounded-[4px] shadow-sm p-8"
              >
                <div className="flex items-center gap-3 mb-1">
                  <Eye size={18} className="text-[#0078D4]" />
                  <h3 className="text-[16px] font-bold text-[#323130] dark:text-white uppercase tracking-tight">Live Preview</h3>
                </div>
                <p className="text-[13px] text-[#605E5C] dark:text-white/60 mb-6">Real-time rendering of the email template</p>
                <div className="border border-[#EDEBE9] dark:border-white/10 rounded-[4px] overflow-hidden bg-[#F9F8F8] dark:bg-white/5 min-h-[500px] flex flex-col">
                  <div className="bg-white dark:bg-[#252423] border-b border-[#EDEBE9] dark:border-white/10 p-3 flex items-center justify-between">
                    <div className="flex gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#F1707B]" />
                      <div className="w-2.5 h-2.5 rounded-full bg-[#FFB900]" />
                      <div className="w-2.5 h-2.5 rounded-full bg-[#107C10]" />
                    </div>
                    <div className="text-[10px] text-[#605E5C] dark:text-white/60 font-mono truncate max-w-[200px]">
                      {settings.otp_email_subject.replace(/{app_name}/g, "ORYXOS")}
                    </div>
                  </div>
                  <div className="overflow-auto bg-white flex-1">
                    <div
                      className="origin-top scale-[0.8] w-[125%] pointer-events-none"
                      dangerouslySetInnerHTML={{ __html: getPreviewHtml() }}
                    />
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </div>

        {/* Save Button */}
        <div className="mt-8 flex items-center gap-4">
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
    </AdminLayout>
  );
}
