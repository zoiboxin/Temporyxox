"use client";

import * as React from "react";
import { useState } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { useAppStore } from "@/stores/app-store";
import { OryxLogo } from "@/components/oryxos/shared/oryx-logo";
import { Icon } from "@/components/oryxos/shared/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { MODULES, type ModuleDef } from "@/lib/modules";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Menu,
  X,
  Search,
  Sparkles,
  ShieldCheck,
  Globe,
  Building2,
  Users,
  TrendingUp,
  Heart,
  Lock,
  Server,
  Cpu,
  Mail,
  Phone,
  MapPin,
  Twitter,
  Github,
  Linkedin,
  MessageCircle,
  Target,
  Briefcase,
  DollarSign,
  Workflow,
  Settings,
  Zap,
  Cloud,
  Star,
  ChevronRight,
  Award,
} from "lucide-react";

/* ============================================================================
 * Animation variants
 * ========================================================================== */

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

/* ============================================================================
 * Helpers
 * ========================================================================== */

const NAV_ITEMS: { label: string; view: "products" | "pricing" | "solutions" | "company" | "contact" }[] = [
  { label: "Products", view: "products" },
  { label: "Pricing", view: "pricing" },
  { label: "Solutions", view: "solutions" },
  { label: "Company", view: "company" },
  { label: "Contact", view: "contact" },
];

/* Module grouping for Products page */
type ModuleGroup = "popular" | "modules" | "stack";
interface ModuleCard extends ModuleDef {
  features: string[];
  price: string;
  priceNote: string;
  group: ModuleGroup;
}

const MODULE_CATALOG: ModuleCard[] = MODULES.map((m) => {
  const meta: Record<
    string,
    { features: string[]; price: string; priceNote: string; group: ModuleGroup }
  > = {
    overview: {
      features: ["Real-time KPIs", "Cross-module widgets", "Custom dashboards"],
      price: "Free",
      priceNote: "Included in every plan",
      group: "stack",
    },
    hr: {
      features: ["Employee records", "Attendance & leave", "Payroll management"],
      price: "$12",
      priceNote: "per user / month",
      group: "popular",
    },
    crm: {
      features: ["Lead & deal pipeline", "Customer 360", "Activity timeline"],
      price: "$15",
      priceNote: "per user / month",
      group: "popular",
    },
    erp: {
      features: ["Inventory & stock", "Purchase & sales orders", "Supplier management"],
      price: "$18",
      priceNote: "per user / month",
      group: "modules",
    },
    projects: {
      features: ["Kanban boards", "Milestones & Gantt", "Drag-and-drop tasks"],
      price: "$14",
      priceNote: "per user / month",
      group: "popular",
    },
    collaboration: {
      features: ["Channels & DMs", "Real-time messaging", "File sharing"],
      price: "$10",
      priceNote: "per user / month",
      group: "popular",
    },
    finance: {
      features: ["Invoices & expenses", "Transactions ledger", "P&L reports"],
      price: "$16",
      priceNote: "per user / month",
      group: "modules",
    },
    calendar: {
      features: ["Event scheduling", "Meeting rooms", "Outlook sync"],
      price: "Free",
      priceNote: "Included in every plan",
      group: "stack",
    },
    reports: {
      features: ["Cross-module analytics", "Exportable dashboards", "Scheduled emails"],
      price: "$12",
      priceNote: "per user / month",
      group: "modules",
    },
    goals: {
      features: ["OKRs & key results", "Progress tracking", "Cascading goals"],
      price: "$10",
      priceNote: "per user / month",
      group: "modules",
    },
    knowledge: {
      features: ["Article editor", "Policy library", "Full-text search"],
      price: "$8",
      priceNote: "per user / month",
      group: "modules",
    },
    activity: {
      features: ["Global timeline", "Filters & search", "Audit trail"],
      price: "Free",
      priceNote: "Included in every plan",
      group: "stack",
    },
    pulse: {
      features: ["Polls & surveys", "Engagement scores", "Anonymous feedback"],
      price: "$9",
      priceNote: "per user / month",
      group: "modules",
    },
    automation: {
      features: ["Visual flows", "AI triggers", "200+ integrations"],
      price: "$20",
      priceNote: "per user / month",
      group: "modules",
    },
    directory: {
      features: ["Org chart", "Member profiles", "Reporting lines"],
      price: "$6",
      priceNote: "per user / month",
      group: "modules",
    },
    "ai-assistant": {
      features: ["LLM-powered chat", "Smart suggestions", "Workflow automation"],
      price: "$25",
      priceNote: "per user / month",
      group: "popular",
    },
  };
  const fallback = {
    features: [m.description],
    price: "$10",
    priceNote: "per user / month",
    group: "modules" as ModuleGroup,
  };
  return { ...m, ...(meta[m.id] ?? fallback) };
});

/* ============================================================================
 * MarketingNavbar
 * ========================================================================== */

function MarketingNavbar() {
  const navigate = useAppStore((s) => s.navigate);
  const setView = useAppStore((s) => s.setView);
  const view = useAppStore((s) => s.view);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setView("landing")}
            className="h-9 gap-1.5 rounded-[4px] px-2.5 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Home</span>
          </Button>
          <Separator orientation="vertical" className="hidden h-6 sm:block" />
          <button
            onClick={() => setView("landing")}
            className="rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-[#0078D4]"
            aria-label="OryxOS home"
          >
            <OryxLogo size={30} />
          </button>
        </div>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.view}
              onClick={() => setView(item.view)}
              className={`rounded-[4px] px-3 py-2 text-sm font-medium transition-colors ${
                view === item.view
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setView("signin")}
            className="rounded-[4px]"
          >
            Sign In
          </Button>
          <Button
            size="sm"
            onClick={() => setView("signup")}
            className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E]"
          >
            Get Started
          </Button>
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen((o) => !o)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] text-foreground md:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-t border-border/70 bg-background md:hidden"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.view}
                  onClick={() => {
                    setView(item.view);
                    setMobileOpen(false);
                  }}
                  className={`rounded-[4px] px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    view === item.view
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <Separator className="my-2" />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setView("signin");
                    setMobileOpen(false);
                  }}
                  className="flex-1 rounded-[4px]"
                >
                  Sign In
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setView("signup");
                    setMobileOpen(false);
                  }}
                  className="flex-1 rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E]"
                >
                  Get Started
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/* ============================================================================
 * MarketingFooter
 * ========================================================================== */

function MarketingFooter() {
  const setView = useAppStore((s) => s.setView);

  const columns: {
    title: string;
    links: { label: string; onClick?: () => void; href?: string }[];
  }[] = [
    {
      title: "Product",
      links: [
        { label: "Modules", onClick: () => setView("products") },
        { label: "Pricing", onClick: () => setView("pricing") },
        { label: "Solutions", onClick: () => setView("solutions") },
        { label: "AI Assistant", onClick: () => setView("products") },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", onClick: () => setView("company") },
        { label: "Contact", onClick: () => setView("contact") },
        { label: "Careers", href: "#" },
        { label: "Blog", href: "#" },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "Documentation", href: "#" },
        { label: "API Reference", href: "#" },
        { label: "Help Center", href: "#" },
        { label: "Community", href: "#" },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Privacy", href: "#" },
        { label: "Terms", href: "#" },
        { label: "Security", href: "#" },
        { label: "GDPR", href: "#" },
      ],
    },
  ];

  const socials = [
    { icon: Twitter, label: "Twitter" },
    { icon: Github, label: "Github" },
    { icon: Linkedin, label: "Linkedin" },
    { icon: MessageCircle, label: "Discord" },
  ];

  return (
    <footer className="mt-auto border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-6">
          <div className="col-span-2">
            <OryxLogo size={32} />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              The unified operating system for modern business — HR, CRM, ERP, Projects,
              Finance and Collaboration in one platform.
            </p>
            <div className="mt-5 flex gap-2">
              {socials.map((s) => (
                <button
                  key={s.label}
                  aria-label={s.label}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-border bg-background text-muted-foreground transition-colors hover:border-[#0078D4] hover:text-[#0078D4]"
                >
                  <s.icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-foreground">{col.title}</h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <button
                      onClick={link.onClick}
                      className="text-left text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <Separator className="my-8" />
        <div className="flex flex-col items-center justify-between gap-3 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} OryxOS Inc. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            SOC 2 Type II · ISO 27001 Certified
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ============================================================================
 * PageLayout
 * ========================================================================== */

function PageLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <MarketingNavbar />
      <main className="flex-1">{children}</main>
      <MarketingFooter />
    </div>
  );
}

/* ============================================================================
 * Section heading helper
 * ========================================================================== */

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.3 }}
      className={
        align === "center"
          ? "mx-auto max-w-2xl text-center"
          : "max-w-2xl text-left"
      }
    >
      {eyebrow && (
        <motion.div variants={fadeUp}>
          <Badge
            variant="secondary"
            className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/15"
          >
            {eyebrow}
          </Badge>
        </motion.div>
      )}
      <motion.h2
        variants={fadeUp}
        className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
      >
        {title}
      </motion.h2>
      {description && (
        <motion.p
          variants={fadeUp}
          className="mt-4 text-base leading-relaxed text-muted-foreground"
        >
          {description}
        </motion.p>
      )}
    </motion.div>
  );
}

/* ============================================================================
 * 1. ProductsPage
 * ========================================================================== */

function ProductsPage() {
  const setView = useAppStore((s) => s.setView);
  const [query, setQuery] = useState("");

  const filtered = MODULE_CATALOG.filter(
    (m) =>
      m.label.toLowerCase().includes(query.toLowerCase()) ||
      m.description.toLowerCase().includes(query.toLowerCase())
  );

  const groups: { key: ModuleGroup; title: string; subtitle: string }[] = [
    { key: "popular", title: "Most Popular", subtitle: "Loved by thousands of teams worldwide" },
    { key: "modules", title: "Business Modules", subtitle: "Specialized tools for every department" },
    { key: "stack", title: "Stack — Free Forever", subtitle: "Core collaboration tools, on us" },
  ];

  return (
    <PageLayout>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-muted/40 to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="mx-auto max-w-3xl text-center"
          >
            <motion.div variants={fadeUp}>
              <Badge className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/15">
                <Sparkles className="mr-1 h-3 w-3" />
                16 modules · one platform
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              Find the right module for{" "}
              <span className="text-[#0078D4]">every team</span>
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-5 text-lg leading-relaxed text-muted-foreground"
            >
              From HR and CRM to ERP, Projects and Finance — OryxOS brings every
              business function under one roof, fully integrated and beautifully simple.
            </motion.p>
            <motion.div variants={fadeUp} className="mx-auto mt-8 max-w-xl">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search modules — e.g. payroll, kanban, invoices…"
                  className="h-11 rounded-[4px] border-border bg-background pl-10"
                />
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Module groups */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {filtered.length === 0 ? (
          <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-[4px] bg-muted">
              <Search className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">No modules found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different search term or browse all modules.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 rounded-[4px]"
              onClick={() => setQuery("")}
            >
              Clear search
            </Button>
          </div>
        ) : (
          <div className="space-y-16">
            {groups.map((group) => {
              const items = filtered.filter((m) => m.group === group.key);
              if (items.length === 0) return null;
              return (
                <div key={group.key}>
                  <SectionHeading
                    eyebrow={group.subtitle}
                    title={group.title}
                    align="left"
                  />
                  <motion.div
                    variants={staggerContainer}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.15 }}
                    className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    {items.map((m) => (
                      <motion.div key={m.id} variants={fadeUp}>
                        <Card className="h-full overflow-hidden rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md">
                          <CardHeader>
                            <div className="flex items-start justify-between gap-3">
                              <div
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px]"
                                style={{ backgroundColor: `${m.color}15`, color: m.color }}
                              >
                                <Icon name={m.icon} size={20} />
                              </div>
                              {m.group === "stack" && (
                                <Badge
                                  variant="secondary"
                                  className="rounded-[4px] bg-[#107C10]/10 text-[#107C10]"
                                >
                                  Free
                                </Badge>
                              )}
                              {m.group === "popular" && (
                                <Badge className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#0078D4]">
                                  Popular
                                </Badge>
                              )}
                            </div>
                            <CardTitle className="mt-3 text-base">{m.label}</CardTitle>
                            <CardDescription className="text-sm leading-relaxed">
                              {m.description}
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-2">
                              {m.features.map((f) => (
                                <li
                                  key={f}
                                  className="flex items-start gap-2 text-sm text-muted-foreground"
                                >
                                  <Check
                                    className="mt-0.5 h-4 w-4 shrink-0"
                                    style={{ color: m.color }}
                                  />
                                  <span>{f}</span>
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                          <CardFooter className="flex items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-6 py-4">
                            <div>
                              <div className="text-lg font-bold text-foreground">
                                {m.price}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {m.priceNote}
                              </div>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => setView("signup")}
                              className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E]"
                            >
                              Get Started
                              <ArrowRight className="ml-1 h-3.5 w-3.5" />
                            </Button>
                          </CardFooter>
                        </Card>
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="flex flex-col items-center justify-between gap-6 rounded-[4px] border border-border bg-background p-8 text-center sm:flex-row sm:text-left"
          >
            <div>
              <h3 className="text-xl font-bold">Ready to get started?</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Start free for 14 days. No credit card required.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setView("pricing")}
                className="rounded-[4px]"
              >
                See pricing
              </Button>
              <Button
                size="sm"
                onClick={() => setView("signup")}
                className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E]"
              >
                Start free trial
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </PageLayout>
  );
}

/* ============================================================================
 * 2. PricingPage
 * ========================================================================== */

interface PricingTier {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: string;
  popular?: boolean;
  accent: string;
}

const PRICING_TIERS: PricingTier[] = [
  {
    name: "Starter",
    price: "$29",
    period: "/mo",
    description: "For small teams getting started with OryxOS.",
    features: [
      "Up to 10 users",
      "5 core modules",
      "5 GB storage per user",
      "Email support",
      "Mobile apps",
      "Basic analytics",
    ],
    cta: "Start free trial",
    accent: "#605E5C",
  },
  {
    name: "Professional",
    price: "$79",
    period: "/mo",
    description: "For growing teams that need the full platform.",
    features: [
      "Up to 50 users",
      "All 16 modules",
      "50 GB storage per user",
      "Priority support",
      "Advanced analytics",
      "AI Assistant (1,000 queries/mo)",
      "Custom workflows",
      "API access",
    ],
    cta: "Start free trial",
    popular: true,
    accent: "#0078D4",
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "For organizations with advanced needs.",
    features: [
      "Unlimited users",
      "All modules + add-ons",
      "Unlimited storage",
      "24/7 dedicated support",
      "SSO & SAML",
      "Custom AI models",
      "On-premise option",
      "SLA & compliance",
      "Dedicated CSM",
    ],
    cta: "Contact sales",
    accent: "#5C2D91",
  },
];

const COMPARISON_ROWS: { feature: string; starter: string; pro: string; ent: string }[] = [
  { feature: "Users", starter: "10", pro: "50", ent: "Unlimited" },
  { feature: "Modules", starter: "5 core", pro: "All 16", ent: "All + add-ons" },
  { feature: "Storage / user", starter: "5 GB", pro: "50 GB", ent: "Unlimited" },
  { feature: "AI Assistant queries", starter: "—", pro: "1,000 / mo", ent: "Unlimited" },
  { feature: "Custom workflows", starter: "—", pro: "✓", ent: "✓" },
  { feature: "API access", starter: "—", pro: "✓", ent: "✓" },
  { feature: "SSO / SAML", starter: "—", pro: "—", ent: "✓" },
  { feature: "Audit logs", starter: "30 days", pro: "1 year", ent: "Unlimited" },
  { feature: "Support SLA", starter: "Email", pro: "Priority", ent: "24/7 + CSM" },
];

const PRICING_FAQS = [
  {
    q: "Can I switch plans later?",
    a: "Absolutely. You can upgrade, downgrade or cancel anytime from your workspace settings. Changes take effect immediately and we prorate the difference.",
  },
  {
    q: "Is there a free trial?",
    a: "Yes — every paid plan includes a 14-day free trial with no credit card required. You get full access to all features during the trial.",
  },
  {
    q: "Do you offer discounts for non-profits or education?",
    a: "We offer 30% off for registered non-profits and 50% off for accredited educational institutions. Reach out to our sales team to learn more.",
  },
  {
    q: "How does the AI Assistant usage work?",
    a: "The Professional plan includes 1,000 AI queries per month. Enterprise plans include unlimited queries and the option to bring your own model. Unused queries do not roll over.",
  },
  {
    q: "What payment methods do you accept?",
    a: "We accept all major credit cards (Visa, Mastercard, Amex), PayPal, and bank transfers for annual Enterprise contracts. Invoicing is available for annual plans.",
  },
  {
    q: "Is my data secure?",
    a: "Yes. We are SOC 2 Type II and ISO 27001 certified. All data is encrypted at rest (AES-256) and in transit (TLS 1.3), with daily backups and optional geo-replication.",
  },
];

function PricingPage() {
  const setView = useAppStore((s) => s.setView);

  return (
    <PageLayout>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-muted/40 to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="mx-auto max-w-3xl text-center"
          >
            <motion.div variants={fadeUp}>
              <Badge className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/15">
                Simple, transparent pricing
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              Pricing that scales with your team
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-5 text-lg leading-relaxed text-muted-foreground"
            >
              Start free for 14 days. No credit card required. Cancel anytime.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Tiers */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="grid grid-cols-1 gap-6 lg:grid-cols-3"
        >
          {PRICING_TIERS.map((tier) => (
            <motion.div key={tier.name} variants={fadeUp} className="relative">
              {tier.popular && (
                <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2">
                  <Badge className="rounded-[4px] bg-[#0078D4] px-3 py-1 text-xs text-white hover:bg-[#0078D4]">
                    <Star className="mr-1 h-3 w-3" />
                    Most Popular
                  </Badge>
                </div>
              )}
              <Card
                className={`flex h-full flex-col overflow-hidden rounded-[4px] transition-all hover:-translate-y-1 hover:shadow-md ${
                  tier.popular
                    ? "border-2 border-[#0078D4] shadow-sm"
                    : "border-border/70"
                }`}
              >
                <CardHeader>
                  <div
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[4px]"
                    style={{ backgroundColor: `${tier.accent}15`, color: tier.accent }}
                  >
                    {tier.name === "Starter" && <Zap className="h-5 w-5" />}
                    {tier.name === "Professional" && <Sparkles className="h-5 w-5" />}
                    {tier.name === "Enterprise" && <Building2 className="h-5 w-5" />}
                  </div>
                  <CardTitle className="mt-3 text-xl">{tier.name}</CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    {tier.description}
                  </CardDescription>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-bold tracking-tight text-foreground">
                      {tier.price}
                    </span>
                    <span className="text-sm text-muted-foreground">{tier.period}</span>
                  </div>
                </CardHeader>
                <CardContent className="flex-1">
                  <ul className="space-y-3">
                    {tier.features.map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-2 text-sm text-muted-foreground"
                      >
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: tier.accent }}
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter className="border-t border-border/60 bg-muted/20 px-6 py-4">
                  <Button
                    size="sm"
                    className={`w-full rounded-[4px] ${
                      tier.popular
                        ? "bg-[#0078D4] text-white hover:bg-[#005A9E]"
                        : "bg-foreground text-background hover:bg-foreground/90"
                    }`}
                    onClick={() => setView(tier.name === "Enterprise" ? "contact" : "signup")}
                  >
                    {tier.cta}
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Comparison table */}
      <section className="border-y border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Compare plans"
            title="Feature comparison"
            description="A detailed breakdown of what's included in each plan."
          />
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-10 overflow-hidden rounded-[4px] border border-border bg-background"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="px-5 py-4 text-left font-semibold text-foreground">
                      Feature
                    </th>
                    <th className="px-5 py-4 text-center font-semibold text-foreground">
                      Starter
                    </th>
                    <th className="px-5 py-4 text-center font-semibold text-[#0078D4]">
                      Professional
                    </th>
                    <th className="px-5 py-4 text-center font-semibold text-foreground">
                      Enterprise
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row, i) => (
                    <tr
                      key={row.feature}
                      className={i % 2 === 0 ? "bg-background" : "bg-muted/10"}
                    >
                      <td className="px-5 py-3.5 font-medium text-foreground">
                        {row.feature}
                      </td>
                      <td className="px-5 py-3.5 text-center text-muted-foreground">
                        {row.starter}
                      </td>
                      <td className="px-5 py-3.5 text-center font-medium text-foreground">
                        {row.pro}
                      </td>
                      <td className="px-5 py-3.5 text-center text-muted-foreground">
                        {row.ent}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Pricing FAQ"
          title="Frequently asked questions"
          description="Everything you need to know about our pricing and billing."
        />
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-10"
        >
          <Accordion type="single" collapsible className="w-full">
            {PRICING_FAQS.map((faq, i) => (
              <AccordionItem
                key={i}
                value={`faq-${i}`}
                className="rounded-[4px] border border-border/70 bg-background px-5 mb-3"
              >
                <AccordionTrigger className="text-left font-medium hover:no-underline">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </section>
    </PageLayout>
  );
}

/* ============================================================================
 * 3. SolutionsPage
 * ========================================================================== */

interface Solution {
  id: string;
  icon: typeof Target;
  title: string;
  description: string;
  features: { title: string; description: string; icon: typeof Target }[];
  accent: string;
}

const SOLUTIONS: Solution[] = [
  {
    id: "operations",
    icon: Settings,
    title: "Operations",
    description:
      "Streamline day-to-day operations with a single source of truth for every team, process and asset.",
    accent: "#0078D4",
    features: [
      { title: "Process automation", description: "Trigger workflows across modules with no code.", icon: Workflow },
      { title: "Asset tracking", description: "Real-time inventory and equipment visibility.", icon: Server },
      { title: "Centralized dashboard", description: "KPIs from every team in one view.", icon: Target },
    ],
  },
  {
    id: "finance",
    icon: DollarSign,
    title: "Finance",
    description:
      "Manage invoices, expenses, transactions and reporting with bank-grade security and audit trails.",
    accent: "#008575",
    features: [
      { title: "Invoicing & billing", description: "Create, send and track invoices automatically.", icon: DollarSign },
      { title: "Expense management", description: "Capture receipts and approve reimbursements.", icon: Briefcase },
      { title: "Financial reports", description: "P&L, balance sheet and cash flow in real time.", icon: TrendingUp },
    ],
  },
  {
    id: "sales",
    icon: TrendingUp,
    title: "Sales",
    description:
      "Close more deals with a unified CRM that connects leads, customers, deals and revenue intelligence.",
    accent: "#0078D4",
    features: [
      { title: "Pipeline management", description: "Visual kanban for every deal stage.", icon: Target },
      { title: "Lead scoring", description: "AI-ranked leads so reps focus on what matters.", icon: Star },
      { title: "Revenue forecasting", description: "Predict quarterly revenue with confidence.", icon: TrendingUp },
    ],
  },
  {
    id: "hr",
    icon: Users,
    title: "Human Resources",
    description:
      "From hire to retire — manage employees, attendance, leave, payroll and engagement in one place.",
    accent: "#107C10",
    features: [
      { title: "Employee records", description: "Secure profiles with documents & history.", icon: Users },
      { title: "Attendance & leave", description: "Track time off with auto-approval flows.", icon: Check },
      { title: "Payroll", description: "Run payroll with taxes and deductions.", icon: DollarSign },
    ],
  },
  {
    id: "projects",
    icon: Target,
    title: "Projects",
    description:
      "Plan, execute and deliver projects on time with kanban boards, milestones and Gantt timelines.",
    accent: "#5C2D91",
    features: [
      { title: "Kanban boards", description: "Drag-and-drop task management for any team.", icon: Workflow },
      { title: "Milestones", description: "Track project phases and key deliverables.", icon: Target },
      { title: "Gantt timeline", description: "Visualize dependencies and deadlines.", icon: TrendingUp },
    ],
  },
  {
    id: "management",
    icon: Briefcase,
    title: "Management",
    description:
      "Give executives a 360° view of the business with cross-module analytics, OKRs and audit logs.",
    accent: "#605E5C",
    features: [
      { title: "OKRs & goals", description: "Cascade objectives across the org.", icon: Target },
      { title: "Executive dashboards", description: "Real-time KPIs from every department.", icon: Award },
      { title: "Audit & compliance", description: "Full activity trail for every action.", icon: ShieldCheck },
    ],
  },
];

function SolutionsPage() {
  const setView = useAppStore((s) => s.setView);

  return (
    <PageLayout>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-muted/40 to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="mx-auto max-w-3xl text-center"
          >
            <motion.div variants={fadeUp}>
              <Badge className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/15">
                Solutions for every team
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              Built for the way your business runs
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-5 text-lg leading-relaxed text-muted-foreground"
            >
              OryxOS adapts to your industry and workflows — not the other way around.
              Explore purpose-built solutions for every department.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Solutions — alternating layout */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="space-y-20">
          {SOLUTIONS.map((sol, idx) => {
            const reverse = idx % 2 === 1;
            return (
              <motion.div
                key={sol.id}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-center"
              >
                {/* Text side */}
                <div className={reverse ? "lg:order-2" : ""}>
                  <div
                    className="inline-flex h-12 w-12 items-center justify-center rounded-[4px]"
                    style={{ backgroundColor: `${sol.accent}15`, color: sol.accent }}
                  >
                    <sol.icon className="h-6 w-6" />
                  </div>
                  <h2 className="mt-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {sol.title}
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                    {sol.description}
                  </p>
                  <div className="mt-6 flex gap-3">
                    <Button
                      size="sm"
                      onClick={() => setView("products")}
                      className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E]"
                    >
                      Explore modules
                      <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setView("contact")}
                      className="rounded-[4px]"
                    >
                      Talk to sales
                    </Button>
                  </div>
                </div>
                {/* Feature cards side */}
                <div className={reverse ? "lg:order-1" : ""}>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
                    {sol.features.map((f) => (
                      <Card
                        key={f.title}
                        className="rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md"
                      >
                        <CardContent className="flex items-start gap-3 p-4">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]"
                            style={{ backgroundColor: `${sol.accent}15`, color: sol.accent }}
                          >
                            <f.icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground">{f.title}</p>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                              {f.description}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="flex flex-col items-center justify-between gap-6 rounded-[4px] border border-border bg-background p-8 text-center sm:flex-row sm:text-left"
          >
            <div>
              <h3 className="text-xl font-bold">Don&apos;t see your use case?</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                We build custom solutions for enterprises every day.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setView("contact")}
              className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E]"
            >
              Contact our team
              <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </motion.div>
        </div>
      </section>
    </PageLayout>
  );
}

/* ============================================================================
 * 4. CompanyPage
 * ========================================================================== */

const VALUES = [
  {
    icon: Heart,
    title: "Customer First",
    description: "Every decision starts with what's best for our customers. Their success is our success.",
    accent: "#0078D4",
  },
  {
    icon: Sparkles,
    title: "Innovation",
    description: "We constantly push boundaries with AI, automation and beautifully crafted software.",
    accent: "#5C2D91",
  },
  {
    icon: ShieldCheck,
    title: "Integrity",
    description: "We do what's right — transparent pricing, honest communication and reliable security.",
    accent: "#107C10",
  },
  {
    icon: Globe,
    title: "Global Impact",
    description: "We empower businesses in 90+ countries to operate smarter, faster and more sustainably.",
    accent: "#D83B01",
  },
];

const STATS = [
  { value: "12,000+", label: "Customers", icon: Users },
  { value: "90+", label: "Countries", icon: Globe },
  { value: "99.99%", label: "Uptime SLA", icon: Server },
  { value: "24/7", label: "Support", icon: Heart },
];

const TRUST = [
  {
    icon: Lock,
    title: "Encryption everywhere",
    description: "AES-256 at rest, TLS 1.3 in transit, with per-tenant encryption keys.",
  },
  {
    icon: ShieldCheck,
    title: "Compliance certified",
    description: "SOC 2 Type II, ISO 27001, GDPR and HIPAA-ready infrastructure.",
  },
  {
    icon: Server,
    title: "99.99% uptime",
    description: "Multi-region failover with automatic backups and disaster recovery.",
  },
  {
    icon: Cpu,
    title: "Private by design",
    description: "Your data is never used to train AI models. Full data residency control.",
  },
];

function CompanyPage() {
  const setView = useAppStore((s) => s.setView);

  return (
    <PageLayout>
      {/* About */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-muted/40 to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="mx-auto max-w-3xl text-center"
          >
            <motion.div variants={fadeUp}>
              <Badge className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/15">
                Our story
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              On a mission to unify business software
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-5 text-lg leading-relaxed text-muted-foreground"
            >
              OryxOS was founded in 2021 with a simple belief: businesses deserve better than
              a dozen disconnected tools. We build the operating system that brings HR, CRM,
              ERP, Projects, Finance and Collaboration together — beautifully integrated,
              surprisingly affordable, and powered by AI.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid grid-cols-2 gap-6 lg:grid-cols-4"
          >
            {STATS.map((stat) => (
              <motion.div
                key={stat.label}
                variants={fadeUp}
                className="rounded-[4px] border border-border bg-background p-6 text-center"
              >
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]">
                  <stat.icon className="h-5 w-5" />
                </div>
                <div className="text-3xl font-bold tracking-tight text-foreground">
                  {stat.value}
                </div>
                <div className="mt-1 text-sm text-muted-foreground">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Values */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="What we stand for"
          title="Our core values"
          description="The principles that guide every product decision, customer interaction and hire we make."
        />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {VALUES.map((v) => (
            <motion.div key={v.title} variants={fadeUp}>
              <Card className="h-full rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md">
                <CardHeader>
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-[4px]"
                    style={{ backgroundColor: `${v.accent}15`, color: v.accent }}
                  >
                    <v.icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="mt-3 text-base">{v.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {v.description}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Trust & Security */}
      <section className="border-y border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Trust & Security"
            title="Enterprise-grade by default"
            description="Security isn't a feature — it's the foundation of everything we build."
          />
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {TRUST.map((t) => (
              <motion.div key={t.title} variants={fadeUp}>
                <Card className="h-full rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md">
                  <CardHeader>
                    <div className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-[#107C10]/10 text-[#107C10]">
                      <t.icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="mt-3 text-base">{t.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {t.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA with gradient */}
      <section className="relative overflow-hidden">
        <div className="bg-gradient-to-br from-[#0078D4] via-[#005A9E] to-[#5C2D91] px-4 py-16 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mx-auto max-w-4xl text-center"
          >
            <motion.h2
              variants={fadeUp}
              className="text-3xl font-bold tracking-tight text-white sm:text-4xl"
            >
              Join 12,000+ teams running on OryxOS
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="mt-4 text-base leading-relaxed text-white/85"
            >
              Start your free 14-day trial today. No credit card required.
            </motion.p>
            <motion.div
              variants={fadeUp}
              className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              <Button
                size="lg"
                onClick={() => setView("signup")}
                className="rounded-[4px] bg-white text-[#0078D4] hover:bg-white/90"
              >
                Start free trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => setView("contact")}
                className="rounded-[4px] border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                Contact sales
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </PageLayout>
  );
}

/* ============================================================================
 * 5. ContactPage
 * ========================================================================== */

const OFFICES = [
  {
    city: "San Francisco",
    country: "United States",
    address: "535 Mission St, 14th Floor, San Francisco, CA 94105",
    phone: "+1 (415) 555-0142",
    icon: Building2,
  },
  {
    city: "London",
    country: "United Kingdom",
    address: "1 Finsbury Avenue, London EC2M 2PF, United Kingdom",
    phone: "+44 20 7946 0123",
    icon: Building2,
  },
  {
    city: "Singapore",
    country: "Singapore",
    address: "8 Marina Boulevard, #42-01, Marina Bay Financial Centre, Singapore 018981",
    phone: "+65 6812 4567",
    icon: Building2,
  },
];

const CONTACT_FAQS = [
  {
    q: "How quickly will I get a response?",
    a: "Our sales team typically responds within one business day. Support tickets are answered within 4 hours for Professional plans and 1 hour for Enterprise.",
  },
  {
    q: "Can I schedule a product demo?",
    a: "Yes — choose 'Product demo' as your subject and include a few preferred time slots. A solutions engineer will reach out to confirm.",
  },
  {
    q: "Do you offer on-premise deployment?",
    a: "On-premise and private cloud deployments are available on the Enterprise plan. Contact our sales team for a tailored quote.",
  },
];

const CONTACT_SOCIALS = [
  { icon: Twitter, label: "Twitter", handle: "@oryxos" },
  { icon: Github, label: "Github", handle: "github.com/oryxos" },
  { icon: Linkedin, label: "Linkedin", handle: "linkedin.com/company/oryxos" },
  { icon: MessageCircle, label: "Discord", handle: "discord.gg/oryxos" },
];

function ContactPage() {
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "General inquiry",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      toast.error("Please fill in all required fields.");
      return;
    }
    setSubmitting(true);
    // Simulated submit — in a real app this would POST to /api/contact
    await new Promise((r) => setTimeout(r, 900));
    setSubmitting(false);
    toast.success("Thanks! We'll be in touch within 1 business day.");
    setForm({ name: "", email: "", subject: "General inquiry", message: "" });
  };

  return (
    <PageLayout>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-muted/40 to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="mx-auto max-w-3xl text-center"
          >
            <motion.div variants={fadeUp}>
              <Badge className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/15">
                We&apos;d love to hear from you
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              Get in touch
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-5 text-lg leading-relaxed text-muted-foreground"
            >
              Questions about pricing, demos, enterprise plans or partnerships?
              Our team is here to help.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Form + offices */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* Form */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <Card className="rounded-[4px] border-border/70">
              <CardHeader>
                <CardTitle>Send us a message</CardTitle>
                <CardDescription>
                  Fill out the form below and we&apos;ll respond within one business day.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="name">
                        Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Jane Doe"
                        className="rounded-[4px]"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">
                        Email <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="jane@company.com"
                        className="rounded-[4px]"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="subject">Subject</Label>
                    <select
                      id="subject"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="flex h-9 w-full rounded-[4px] border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option>General inquiry</option>
                      <option>Product demo</option>
                      <option>Pricing question</option>
                      <option>Enterprise / SSO</option>
                      <option>Partnership</option>
                      <option>Support</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="message">
                      Message <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                      id="message"
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Tell us how we can help…"
                      className="min-h-[140px] rounded-[4px]"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <span className="mr-2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        Sending…
                      </>
                    ) : (
                      <>
                        Send message
                        <ArrowRight className="ml-1 h-3.5 w-3.5" />
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>

          {/* Offices + socials */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-6"
          >
            <div>
              <h3 className="text-lg font-semibold">Our offices</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Visit us in person — our doors are always open.
              </p>
            </div>
            <div className="space-y-3">
              {OFFICES.map((office) => (
                <Card
                  key={office.city}
                  className="rounded-[4px] border-border/70 transition-all hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <CardContent className="flex items-start gap-4 p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]">
                      <office.icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-baseline gap-2">
                        <p className="font-semibold text-foreground">{office.city}</p>
                        <p className="text-xs text-muted-foreground">{office.country}</p>
                      </div>
                      <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                        <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                        {office.address}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3 shrink-0" />
                        {office.phone}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Separator />

            <div>
              <h3 className="text-lg font-semibold">Connect with us</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Follow us on social media for product updates and tips.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {CONTACT_SOCIALS.map((s) => (
                  <button
                    key={s.label}
                    className="flex items-center gap-3 rounded-[4px] border border-border bg-background p-3 text-left transition-all hover:-translate-y-0.5 hover:border-[#0078D4] hover:shadow-sm"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]">
                      <s.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{s.label}</p>
                      <p className="text-xs text-muted-foreground">{s.handle}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <Separator />

            <div className="rounded-[4px] border border-border bg-muted/30 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Mail className="h-4 w-4 text-[#0078D4]" />
                General inquiries
              </div>
              <p className="mt-1 text-sm text-muted-foreground">hello@oryxos.com</p>
              <div className="mt-3 flex items-center gap-2 text-sm font-medium text-foreground">
                <Phone className="h-4 w-4 text-[#0078D4]" />
                Sales line
              </div>
              <p className="mt-1 text-sm text-muted-foreground">+1 (415) 555-0142</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Contact FAQ"
            title="Quick answers"
            description="Common questions about reaching out to our team."
          />
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-10"
          >
            <Accordion type="single" collapsible className="w-full">
              {CONTACT_FAQS.map((faq, i) => (
                <AccordionItem
                  key={i}
                  value={`cfaq-${i}`}
                  className="mb-3 rounded-[4px] border border-border/70 bg-background px-5"
                >
                  <AccordionTrigger className="text-left font-medium hover:no-underline">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </section>
    </PageLayout>
  );
}

/* ============================================================================
 * MarketingPages — view router with AnimatePresence
 * ========================================================================== */

const MARKETING_PAGE_MAP: Record<string, React.ComponentType> = {
  products: ProductsPage,
  pricing: PricingPage,
  solutions: SolutionsPage,
  company: CompanyPage,
  contact: ContactPage,
};

export function MarketingPages() {
  const view = useAppStore((s) => s.view);
  const PageComponent = MARKETING_PAGE_MAP[view];
  if (!PageComponent) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={view}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        <PageComponent />
      </motion.div>
    </AnimatePresence>
  );
}
