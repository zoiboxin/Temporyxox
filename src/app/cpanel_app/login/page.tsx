"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, AlertCircle, Loader2, ShieldCheck, Zap, Globe } from "lucide-react";

export default function CPanelLogin() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(e.currentTarget as HTMLFormElement);
    const username = form.get("username") as string;
    const password = form.get("password") as string;
    try {
      const res = await fetch("/api/cpanel/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Login failed"); return; }
      router.push("/cpanel_app");
    } catch { setError("Network error. Please try again."); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left: Form */}
      <div className="flex items-center justify-center p-6 sm:p-8 lg:p-12 relative bg-[#F9FAFB] dark:bg-[#1b1a19]">
        <a href="/" className="absolute top-6 left-6 flex items-center gap-2 p-2 hover:bg-gray-200 dark:hover:bg-white/5 rounded-[4px] transition-colors group z-10">
          <ArrowLeft className="w-4 h-4 text-gray-500 group-hover:text-gray-900 dark:group-hover:text-white" />
          <span className="text-xs font-bold text-gray-500 group-hover:text-gray-900 dark:group-hover:text-white uppercase tracking-widest">Home</span>
        </a>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-[440px] space-y-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[4px] bg-[#0078D4] flex items-center justify-center text-white font-bold text-sm shadow-sm">O</div>
              <span className="text-xl font-extrabold tracking-tight text-black dark:text-white">ORYX<span className="text-[#0d75e3]">OS</span></span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight pt-2">Admin Control Panel</h1>
            <p className="text-sm text-muted-foreground">Sign in to manage the platform</p>
          </div>
          {error && <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-[4px] flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4 bg-white dark:bg-card p-8 rounded-[4px] shadow-sm border border-gray-100 dark:border-border">
            <div className="space-y-1.5">
              <label className="text-[14px] font-semibold text-[#111827] dark:text-foreground">Username</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input name="username" type="text" required defaultValue="admin" placeholder="admin" className="w-full h-11 bg-secondary/50 border border-border rounded-[4px] pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0078D4]/20 focus:border-[#0078D4] transition-colors placeholder:text-muted-foreground" />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[14px] font-semibold text-[#111827] dark:text-foreground">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input name="password" type={showPassword ? "text" : "password"} required defaultValue="OryxOS2025!" placeholder="••••••••" className="w-full h-11 bg-secondary/50 border border-border rounded-[4px] pl-10 pr-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0078D4]/20 focus:border-[#0078D4] transition-colors placeholder:text-muted-foreground" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full bg-[#0078D4] text-white hover:bg-[#005A9E] rounded-[4px] h-11 font-semibold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}{loading ? "Signing in..." : "Sign In to Control Panel"}
            </button>
            <div className="text-center pt-2"><p className="text-xs text-muted-foreground">Demo: admin / OryxOS2025!</p></div>
          </form>
        </motion.div>
      </div>
      {/* Right: Brand panel */}
      <div className="hidden lg:flex relative overflow-hidden" style={{ background: "linear-gradient(180deg, #0d75e3 0%, #00c3f7 100%)" }}>
        <div className="absolute inset-0 opacity-10"><div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-white/20 blur-3xl" /><div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl" /></div>
        <div className="relative z-10 flex flex-col items-center justify-center p-12 w-full text-center text-white">
          <div className="space-y-8">
            <div className="w-20 h-20 mx-auto rounded-2xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner backdrop-blur-sm"><ShieldCheck className="w-10 h-10 text-emerald-400" /></div>
            <h2 className="text-3xl font-bold tracking-tight">Platform Control Center</h2>
            <p className="text-white/70 text-sm leading-relaxed max-w-md">Manage tenants, users, modules, billing, security, and system settings from one centralized admin panel.</p>
            <div className="space-y-4 w-full max-w-sm">
              {[{ icon: ShieldCheck, label: "SOC 2 + GDPR Compliant", value: "Enterprise-grade security", color: "from-cyan-400/20 to-blue-500/20" }, { icon: Zap, label: "99.99% Uptime SLA", value: "Microservices architecture", color: "from-emerald-400/20 to-green-500/20" }, { icon: Globe, label: "7 Microservices", value: "Independent databases", color: "from-violet-400/20 to-purple-500/20" }].map((c, i) => (
                <motion.div key={c.label} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.2 }} className={`flex items-center gap-4 p-4 rounded-[4px] bg-gradient-to-r ${c.color} backdrop-blur-xl border border-white/15`}>
                  <div className="w-10 h-10 rounded-[4px] bg-white/15 flex items-center justify-center"><c.icon className="h-5 w-5 text-white" /></div>
                  <div><p className="text-xs text-white/60 font-medium">{c.label}</p><p className="text-lg font-bold text-white">{c.value}</p></div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
