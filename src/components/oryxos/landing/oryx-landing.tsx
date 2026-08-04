"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useAppStore } from "@/stores/app-store";
import { OryxLogo } from "@/components/oryxos/shared/oryx-logo";
import { Icon } from "@/components/oryxos/shared/icon";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Contact,
  Package,
  KanbanSquare,
  MessagesSquare,
  Sparkles,
  ShieldCheck,
  Cloud,
  Zap,
  Building2,
  Globe,
  Check,
  ArrowRight,
  Star,
  Lock,
  Layers,
  Server,
  Cpu,
  Plug,
  TrendingUp,
  Workflow,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";
import { MODULES } from "@/lib/modules";

const ICONS: Record<string, any> = {
  Users, Contact, Package, KanbanSquare, MessagesSquare, Sparkles,
};

export function OryxLanding() {
  const navigate = useAppStore((s) => s.navigate);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* ===== Header ===== */}
      <header className="sticky top-0 z-50 border-b border-border/80 glass">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <OryxLogo />
          <nav className="hidden items-center gap-1 md:flex">
            {[
              { label: "Platform", href: "#platform" },
              { label: "Modules", href: "#modules" },
              { label: "Features", href: "#features" },
              { label: "Pricing", href: "#pricing" },
              { label: "Enterprise", href: "#enterprise" },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="rounded-[4px] px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("signin")}
              className="rounded-[4px]"
            >
              Sign in
            </Button>
            <Button
              size="sm"
              onClick={() => navigate("signup")}
              className="rounded-[4px] bg-primary hover:bg-primary/90"
            >
              Start free
              <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>
          <button
            className="rounded-[4px] p-2 md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {mobileOpen && (
          <div className="border-t border-border bg-background px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-1">
              {["Platform", "Modules", "Features", "Pricing", "Enterprise"].map(
                (item) => (
                  <a
                    key={item}
                    href={`#${item.toLowerCase()}`}
                    className="rounded-[4px] px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent"
                    onClick={() => setMobileOpen(false)}
                  >
                    {item}
                  </a>
                )
              )}
              <div className="mt-2 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 rounded-[4px]"
                  onClick={() => navigate("signin")}
                >
                  Sign in
                </Button>
                <Button
                  size="sm"
                  className="flex-1 rounded-[4px] bg-primary"
                  onClick={() => navigate("signup")}
                >
                  Start free
                </Button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* ===== Hero ===== */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="absolute inset-0 bg-mesh" />
          <div className="absolute inset-0 bg-grid-pattern opacity-40" />
          {/* Animated floating orbs */}
          <motion.div
            className="absolute left-1/4 top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
            animate={{ x: [0, 30, 0], y: [0, -20, 0], opacity: [0.3, 0.5, 0.3] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute right-1/4 bottom-20 h-72 w-72 rounded-full bg-[#5C2D91]/10 blur-3xl"
            animate={{ x: [0, -40, 0], y: [0, 20, 0], opacity: [0.2, 0.4, 0.2] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
            <div className="mx-auto max-w-3xl text-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <Badge
                  variant="secondary"
                  className="mb-6 gap-1.5 rounded-[4px] border border-primary/20 bg-primary/5 px-3 py-1 text-primary"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI-powered multi-tenant business OS
                </Badge>
              </motion.div>
              <motion.h1
                className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                One platform to run your{" "}
                <span className="bg-gradient-to-r from-[#0078D4] via-[#5C2D91] to-[#D83B01] bg-clip-text text-transparent">
                  entire business
                </span>
              </motion.h1>
              <motion.p
                className="mx-auto mt-6 max-w-2xl text-balance text-lg text-muted-foreground"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                OryxOS unifies HR, ERP, CRM, Projects, and Collaboration in a
                single secure, AI-driven workspace. Built on scalable
                microservices for teams of every size.
              </motion.p>
              <motion.div
                className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
              >
                <Button
                  size="lg"
                  onClick={() => navigate("signup")}
                  className="w-full rounded-[4px] bg-primary px-7 hover:bg-primary/90 sm:w-auto"
                >
                  Get started free
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => navigate("signin")}
                  className="w-full rounded-[4px] sm:w-auto"
                >
                  <Lock className="mr-2 h-4 w-4" />
                  Live demo
                </Button>
              </motion.div>
              <motion.p
                className="mt-4 text-xs text-muted-foreground"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.4 }}
              >
                No credit card required · 14-day enterprise trial · Cancel anytime
              </motion.p>
            </div>

            {/* Floating preview */}
            <motion.div
              className="relative mx-auto mt-14 max-w-5xl"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.5 }}
            >
              <div className="overflow-hidden rounded-[4px] border border-border bg-card shadow-2xl ring-1 ring-black/5">
                <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-4 py-2.5">
                  <div className="flex gap-1.5">
                    <div className="h-3 w-3 rounded-full bg-[#FF5F57]" />
                    <div className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
                    <div className="h-3 w-3 rounded-full bg-[#28C840]" />
                  </div>
                  <div className="mx-auto flex items-center gap-2 rounded-[4px] bg-background px-3 py-1 text-xs text-muted-foreground">
                    <Globe className="h-3 w-3" />
                    app.oryxos.com/dashboard
                  </div>
                </div>
                <div className="grid grid-cols-12">
                  {/* sidebar */}
                  <div className="col-span-3 hidden border-r border-border bg-sidebar p-3 sm:block">
                    <div className="space-y-1">
                      {MODULES.slice(0, 6).map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-sm"
                          style={{
                            backgroundColor:
                              m.id === "overview" ? "var(--sidebar-accent)" : "transparent",
                            color:
                              m.id === "overview"
                                ? "var(--sidebar-accent-foreground)"
                                : "var(--sidebar-foreground)",
                          }}
                        >
                          <span
                            className="flex h-6 w-6 items-center justify-center rounded-[4px]"
                            style={{ backgroundColor: m.color }}
                          >
                            {(() => {
                              const Ic = ICONS[m.icon] || Layers;
                              return <Ic className="h-3.5 w-3.5 text-white" />;
                            })()}
                          </span>
                          <span className="font-medium">{m.shortLabel}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* content */}
                  <div className="col-span-12 p-4 sm:col-span-9">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold">Overview</div>
                        <div className="text-xs text-muted-foreground">
                          Welcome back, Sarah
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="h-7 w-7 rounded-[4px] bg-muted" />
                        <div className="h-7 w-7 rounded-[4px] bg-primary" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                      {[
                        { label: "Employees", val: "248", c: "#107C10" },
                        { label: "Revenue", val: "$1.2M", c: "#0078D4" },
                        { label: "Projects", val: "32", c: "#5C2D91" },
                        { label: "Tasks", val: "186", c: "#D83B01" },
                      ].map((s) => (
                        <div
                          key={s.label}
                          className="rounded-[4px] border border-border bg-card p-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-muted-foreground">
                              {s.label}
                            </span>
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: s.c }}
                            />
                          </div>
                          <div className="mt-1 text-xl font-bold">{s.val}</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div className="h-32 rounded-[4px] border border-border bg-card p-3">
                        <div className="text-[11px] font-medium text-muted-foreground">
                          Revenue trend
                        </div>
                        <div className="mt-2 flex h-20 items-end gap-1.5">
                          {[40, 65, 50, 80, 70, 95, 85, 100].map((h, i) => (
                            <div
                              key={i}
                              className="flex-1 rounded-t-[2px] bg-primary/80"
                              style={{ height: `${h}%` }}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="h-32 rounded-[4px] border border-border bg-card p-3">
                        <div className="text-[11px] font-medium text-muted-foreground">
                          Team activity
                        </div>
                        <div className="mt-2 space-y-1.5">
                          {["Sarah closed a deal", "Ahmed merged PR #284", "Layla updated design"].map(
                            (t, i) => (
                              <div
                                key={i}
                                className="flex items-center gap-2 text-[10px]"
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                                <span className="text-muted-foreground">{t}</span>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {/* Floating badges */}
              <div className="absolute -left-4 top-1/4 hidden animate-pulse rounded-[4px] border border-border bg-card p-2.5 shadow-lg lg:block">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#107C10]" />
                  <span className="text-xs font-medium">SOC 2 + GDPR</span>
                </div>
              </div>
              <div className="absolute -right-4 bottom-1/4 hidden animate-pulse rounded-[4px] border border-border bg-card p-2.5 shadow-lg lg:block">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-[#FFB900]" />
                  <span className="text-xs font-medium">99.99% uptime</span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ===== Trusted by ===== */}
        <section className="border-b border-border bg-muted/30 py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Powering 4,000+ growing businesses worldwide
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 opacity-60">
              {["Quantum Systems", "Horizon Enterprises", "Apex Industries", "Vertex Partners", "BrightWave Inc", "NexaCore"].map(
                (name) => (
                  <span
                    key={name}
                    className="text-sm font-bold tracking-tight text-foreground"
                  >
                    {name}
                  </span>
                )
              )}
            </div>
          </div>
        </section>

        {/* ===== Modules grid ===== */}
        <section id="modules" className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <Badge
                variant="secondary"
                className="mb-4 rounded-[4px] bg-primary/10 text-primary"
              >
                Integrated modules
              </Badge>
              <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                Six powerful modules. One source of truth.
              </h2>
              <p className="mt-4 text-muted-foreground">
                Stop juggling disconnected tools. OryxOS connects every part of
                your operations with shared data and AI intelligence.
              </p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {MODULES.filter((m) => m.id !== "overview" && m.id !== "ai-assistant").map(
                (m, i) => {
                  const Ic = ICONS[m.icon] || Layers;
                  return (
                    <motion.div
                      key={m.id}
                      className="group relative overflow-hidden rounded-[4px] border border-border bg-card p-6 transition-all hover:-translate-y-1 hover:shadow-lg"
                      initial={{ opacity: 0, y: 30 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-50px" }}
                      transition={{ duration: 0.4, delay: i * 0.08 }}
                    >
                      <div
                        className="absolute inset-x-0 top-0 h-1"
                        style={{ backgroundColor: m.color }}
                      />
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-[4px] shadow-sm transition-transform group-hover:scale-110"
                        style={{ backgroundColor: m.color }}
                      >
                        <Ic className="h-6 w-6 text-white" />
                      </div>
                      <h3 className="mt-4 text-lg font-semibold">{m.label}</h3>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {m.description}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {moduleFeatures[m.id]?.slice(0, 3).map((f) => (
                          <span
                            key={f}
                            className="rounded-[4px] bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                      <div className="mt-4 flex items-center gap-1 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                        Learn more <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                    </motion.div>
                  );
                }
              )}
              {/* AI Assistant card */}
              <div className="group relative overflow-hidden rounded-[4px] border border-primary/30 bg-gradient-to-br from-primary/10 to-primary/5 p-6">
                <div className="absolute inset-x-0 top-0 h-1 bg-primary" />
                <div className="flex h-12 w-12 items-center justify-center rounded-[4px] bg-primary shadow-sm">
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">AI Assistant</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  LLM-powered automation, insights & natural-language queries
                  across every module.
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {["Smart summaries", "Auto-reports", "Chat ops"].map((f) => (
                    <span
                      key={f}
                      className="rounded-[4px] bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                    >
                      {f}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-1 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                  Meet your copilot <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===== Features split ===== */}
        <section id="features" className="border-y border-border bg-muted/30 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div>
                <Badge className="mb-4 rounded-[4px] bg-[#107C10]/10 text-[#107C10]">
                  Enterprise-grade
                </Badge>
                <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                  Built for scale, secured by design
                </h2>
                <p className="mt-4 text-muted-foreground">
                  From scrappy startups to global enterprises, OryxOS adapts to
                  your scale with microservices architecture, role-based access,
                  and multi-region cloud infrastructure.
                </p>
                <div className="mt-8 space-y-4">
                  {[
                    { icon: ShieldCheck, color: "#107C10", title: "Bank-grade security", desc: "SOC 2 Type II, GDPR, end-to-end encryption, SSO/SAML" },
                    { icon: Cloud, color: "#0078D4", title: "Cloud-native & scalable", desc: "Auto-scaling microservices on AWS, 99.99% SLA" },
                    { icon: Building2, color: "#5C2D91", title: "True multi-tenancy", desc: "Isolated tenant data, custom domains, per-tenant configs" },
                    { icon: Cpu, color: "#D83B01", title: "AI automation", desc: "LLM copilots, smart workflows, predictive insights" },
                  ].map((f) => (
                    <div key={f.title} className="flex gap-4">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px]"
                        style={{ backgroundColor: `${f.color}15` }}
                      >
                        <f.icon className="h-5 w-5" style={{ color: f.color }} />
                      </div>
                      <div>
                        <div className="font-semibold">{f.title}</div>
                        <div className="text-sm text-muted-foreground">{f.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="relative">
                <div className="overflow-hidden rounded-[4px] border border-border bg-card shadow-xl">
                  <div className="border-b border-border bg-gradient-to-r from-primary/10 to-transparent p-5">
                    <div className="flex items-center gap-2">
                      <Server className="h-4 w-4 text-primary" />
                      <span className="text-sm font-semibold">Microservices architecture</span>
                    </div>
                  </div>
                  <div className="space-y-2 p-5">
                    {[
                      { name: "API Gateway", status: "operational", ms: "12ms" },
                      { name: "Auth Service", status: "operational", ms: "8ms" },
                      { name: "HR Microservice", status: "operational", ms: "24ms" },
                      { name: "CRM Microservice", status: "operational", ms: "31ms" },
                      { name: "Notification Service", status: "operational", ms: "5ms" },
                      { name: "Messaging Service", status: "operational", ms: "18ms" },
                      { name: "AI Inference", status: "operational", ms: "142ms" },
                    ].map((s) => (
                      <div
                        key={s.name}
                        className="flex items-center justify-between rounded-[4px] border border-border bg-background px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-[#107C10]" />
                          <span className="text-sm font-medium">{s.name}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground">{s.ms}</span>
                          <Badge
                            variant="secondary"
                            className="rounded-[4px] bg-[#107C10]/10 text-[10px] text-[#107C10]"
                          >
                            online
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===== Stats ===== */}
        <section id="platform" className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 text-center sm:grid-cols-2 lg:grid-cols-4">
              {[
                { val: "4,000+", label: "Organizations", icon: Building2, color: "#0078D4" },
                { val: "1.2M+", label: "Daily operations", icon: Workflow, color: "#107C10" },
                { val: "99.99%", label: "Uptime SLA", icon: TrendingUp, color: "#5C2D91" },
                { val: "180+", label: "Countries served", icon: Globe, color: "#D83B01" },
              ].map((s) => (
                <div key={s.label} className="rounded-[4px] border border-border bg-card p-6">
                  <s.icon className="mx-auto h-7 w-7" style={{ color: s.color }} />
                  <div className="mt-3 text-3xl font-bold">{s.val}</div>
                  <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== Testimonials ===== */}
        <section className="border-y border-border bg-muted/30 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <Badge className="mb-4 rounded-[4px] bg-[#5C2D91]/10 text-[#5C2D91]">
                Customer Stories
              </Badge>
              <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                Loved by teams worldwide
              </h2>
              <p className="mt-4 text-muted-foreground">
                See what business leaders say about running their operations on OryxOS.
              </p>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {[
                {
                  quote: "OryxOS replaced six separate tools. Our team finally has one source of truth — onboarding took a single afternoon.",
                  name: "Jamie Kowalski",
                  role: "COO, Horizon Enterprises",
                  initials: "JK",
                  color: "#0078D4",
                  rating: 5,
                },
                {
                  quote: "The AI Assistant alone saves me 3 hours a week. It summarizes our pipeline and flags at-risk deals automatically.",
                  name: "Sofia Martinez",
                  role: "VP Sales, BrightWave Inc",
                  initials: "SM",
                  color: "#D83B01",
                  rating: 5,
                },
                {
                  quote: "We scaled from 50 to 500 employees without changing systems. The multi-tenant architecture just works.",
                  name: "Liam Chen",
                  role: "CTO, NexaCore",
                  initials: "LC",
                  color: "#107C10",
                  rating: 5,
                },
              ].map((t) => (
                <div
                  key={t.name}
                  className="rounded-[4px] border border-border bg-card p-6 shadow-sm transition-all hover:shadow-md"
                >
                  {/* Stars */}
                  <div className="flex gap-0.5">
                    {[...Array(t.rating)].map((_, i) => (
                      <svg key={i} className="h-4 w-4 fill-[#FFB900]" viewBox="0 0 20 20">
                        <path d="M10 1l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L10 15.4 4.2 18.8l1.6-6.6L.6 7.8l6.8-.5L10 1z" />
                      </svg>
                    ))}
                  </div>
                  {/* Quote */}
                  <p className="mt-4 text-sm leading-relaxed text-foreground">
                    "{t.quote}"
                  </p>
                  {/* Author */}
                  <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-[4px] text-sm font-bold text-white"
                      style={{ backgroundColor: t.color }}
                    >
                      {t.initials}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{t.name}</div>
                      <div className="text-xs text-muted-foreground">{t.role}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== FAQ ===== */}
        <section className="py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <Badge className="mb-4 rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]">
                FAQ
              </Badge>
              <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                Frequently asked questions
              </h2>
              <p className="mt-4 text-muted-foreground">
                Everything you need to know about OryxOS before getting started.
              </p>
            </div>
            <div className="mt-10 space-y-3">
              {[
                {
                  q: "How is OryxOS different from other business tools?",
                  a: "OryxOS unifies HR, ERP, CRM, Projects, Collaboration, Finance, and AI into a single platform with shared data. Instead of juggling 6+ disconnected tools, your team works from one source of truth with cross-module automation.",
                },
                {
                  q: "Is my data secure?",
                  a: "Yes. We're SOC 2 Type II certified and GDPR compliant. All data is encrypted in transit and at rest. Each tenant's data is fully isolated, and we support SSO/SAML for enterprise plans.",
                },
                {
                  q: "Can I migrate from my existing tools?",
                  a: "Absolutely. We offer free migration assistance from popular tools (Salesforce, HubSpot, BambooHR, Asana, Slack, QuickBooks). Our team handles the data import and mapping for you.",
                },
                {
                  q: "How does the AI Assistant work?",
                  a: "Our AI Assistant is powered by GLM-4 and has context-aware access to your workspace data. You can ask it to summarize tasks, analyze pipelines, generate reports, and draft communications — all through natural language.",
                },
                {
                  q: "What's included in the free trial?",
                  a: "The 14-day trial includes full access to all modules, unlimited users, and 50GB storage. No credit card required. You can invite your entire team and explore every feature.",
                },
                {
                  q: "Do you offer on-premise deployment?",
                  a: "Yes, Enterprise plans support on-premise or private cloud deployment. Contact our sales team to discuss your infrastructure requirements and compliance needs.",
                },
              ].map((faq, i) => (
                <details
                  key={i}
                  className="group rounded-[4px] border border-border bg-card p-4 transition-colors hover:border-primary/30"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-3 list-none">
                    <span className="text-sm font-semibold">{faq.q}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
            <div className="mt-8 text-center">
              <p className="text-sm text-muted-foreground">
                Still have questions?{" "}
                <a href="#" className="font-medium text-primary hover:underline">
                  Talk to our team →
                </a>
              </p>
            </div>
          </div>
        </section>

        {/* ===== Pricing ===== */}
        <section id="pricing" className="border-y border-border bg-muted/30 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <Badge className="mb-4 rounded-[4px] bg-primary/10 text-primary">Pricing</Badge>
              <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                Simple, transparent pricing
              </h2>
              <p className="mt-4 text-muted-foreground">
                Start free, scale as you grow. No hidden fees, cancel anytime.
              </p>
            </div>
            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {[
                {
                  name: "Starter",
                  price: "$0",
                  period: "/mo",
                  desc: "For small teams getting started",
                  color: "#605E5C",
                  features: ["Up to 5 users", "Core modules", "1 GB storage", "Community support", "Basic analytics"],
                  cta: "Start free",
                  highlight: false,
                },
                {
                  name: "Growth",
                  price: "$29",
                  period: "/user/mo",
                  desc: "For growing businesses",
                  color: "#0078D4",
                  features: ["Up to 100 users", "All modules", "50 GB storage", "Priority support", "Advanced analytics", "AI assistant", "API access"],
                  cta: "Start 14-day trial",
                  highlight: true,
                },
                {
                  name: "Enterprise",
                  price: "Custom",
                  period: "",
                  desc: "For large organizations",
                  color: "#5C2D91",
                  features: ["Unlimited users", "Custom modules", "Unlimited storage", "Dedicated support", "SSO/SAML", "On-premise option", "SLA 99.99%", "Audit logs"],
                  cta: "Contact sales",
                  highlight: false,
                },
              ].map((p) => (
                <div
                  key={p.name}
                  className={`relative rounded-[4px] border bg-card p-6 ${
                    p.highlight
                      ? "border-primary shadow-xl ring-2 ring-primary/20"
                      : "border-border"
                  }`}
                >
                  {p.highlight && (
                    <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-[4px] bg-primary px-3 py-1 text-[11px]">
                      Most popular
                    </Badge>
                  )}
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="font-semibold">{p.name}</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-bold">{p.price}</span>
                    <span className="text-sm text-muted-foreground">{p.period}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
                  <Button
                    className={`mt-5 w-full rounded-[4px] ${
                      p.highlight ? "bg-primary hover:bg-primary/90" : ""
                    }`}
                    variant={p.highlight ? "default" : "outline"}
                    onClick={() => navigate("signup")}
                  >
                    {p.cta}
                  </Button>
                  <div className="mt-6 space-y-2.5">
                    {p.features.map((f) => (
                      <div key={f} className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 shrink-0 text-[#107C10]" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== Enterprise CTA ===== */}
        <section id="enterprise" className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-[4px] border border-border bg-gradient-to-br from-[#0078D4] to-[#005a9e] p-8 text-white sm:p-12">
              <div className="absolute inset-0 bg-grid-pattern opacity-10" />
              <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center">
                <div>
                  <Badge className="mb-4 rounded-[4px] bg-white/20 text-white">
                    Enterprise
                  </Badge>
                  <h2 className="text-balance text-3xl font-bold sm:text-4xl">
                    Ready to transform your business?
                  </h2>
                  <p className="mt-4 text-white/90">
                    Join thousands of organizations running on OryxOS. Deploy in
                    minutes, scale with confidence, and let AI do the heavy
                    lifting.
                  </p>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <Button
                      size="lg"
                      onClick={() => navigate("signup")}
                      className="rounded-[4px] bg-white text-primary hover:bg-white/90"
                    >
                      Start free trial
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="rounded-[4px] border-white/40 bg-transparent text-white hover:bg-white/10"
                    >
                      Book a demo
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: ShieldCheck, label: "SOC 2 Type II", desc: "Certified" },
                    { icon: Plug, label: "100+ integrations", desc: "Native + API" },
                    { icon: Layers, label: "White-label", desc: "Available" },
                    { icon: Globe, label: "Multi-region", desc: "AWS global" },
                  ].map((f) => (
                    <div
                      key={f.label}
                      className="rounded-[4px] bg-white/10 p-4 backdrop-blur"
                    >
                      <f.icon className="h-5 w-5" />
                      <div className="mt-2 text-sm font-semibold">{f.label}</div>
                      <div className="text-xs text-white/80">{f.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ===== Footer ===== */}
      <footer className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-5">
            <div className="md:col-span-2">
              <OryxLogo />
              <p className="mt-4 max-w-xs text-sm text-muted-foreground">
                The all-in-one business operating platform. Unify your teams,
                data, and workflows in one secure, AI-driven workspace.
              </p>
              <div className="mt-4 flex gap-2">
                {["Globe", "Twitter", "Linkedin", "Github"].map((s) => (
                  <div
                    key={s}
                    className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-border bg-card text-muted-foreground transition-colors hover:text-primary"
                  >
                    <Icon name={s} className="h-4 w-4" />
                  </div>
                ))}
              </div>
            </div>
            {[
              { title: "Platform", links: ["Overview", "Modules", "AI Assistant", "Integrations", "API"] },
              { title: "Company", links: ["About", "Careers", "Blog", "Customers", "Partners"] },
              { title: "Resources", links: ["Documentation", "Help Center", "Status", "Security", "Contact"] },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="text-sm font-semibold">{col.title}</h4>
                <ul className="mt-3 space-y-2">
                  {col.links.map((l) => (
                    <li key={l}>
                      <a
                        href="#"
                        className="text-sm text-muted-foreground transition-colors hover:text-primary"
                      >
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row">
            <p className="text-xs text-muted-foreground">
              © 2025 OryxOS. All rights reserved. Built with scalable microservices.
            </p>
            <div className="flex gap-4 text-xs text-muted-foreground">
              <a href="#" className="hover:text-primary">Privacy</a>
              <a href="#" className="hover:text-primary">Terms</a>
              <a href="#" className="hover:text-primary">Cookies</a>
              <a href="#" className="hover:text-primary">SLA</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

const moduleFeatures: Record<string, string[]> = {
  hr: ["Employee records", "Attendance", "Leave management", "Payroll", "Org charts"],
  crm: ["Lead pipeline", "Deal tracking", "Customer 360", "Activities", "Forecasting"],
  erp: ["Product catalog", "Inventory", "Sales orders", "Suppliers", "Reorder alerts"],
  projects: ["Kanban boards", "Sprints", "Milestones", "Time tracking", "Gantt"],
  collaboration: ["Channels", "Direct messages", "File sharing", "Threaded replies"],
};
