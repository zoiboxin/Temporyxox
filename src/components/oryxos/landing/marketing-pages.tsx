"use client";

import * as React from "react";
import { useEffect, useState } from "react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Eye,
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
  ChevronLeft,
  Award,
  Calendar,
  Clock,
  LifeBuoy,
  BookOpen,
  Code,
  BarChart3,
  FileText,
  Download,
  Video,
  GraduationCap,
  Scale,
  MessageSquare,
  ExternalLink,
  Send,
  Headphones,
  FileCode,
  Wrench,
  UsersRound,
  Trophy,
  CreditCard,
  CheckCircle2,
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
            onClick={() => setView("module-selection")}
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
                    setView("module-selection");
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
        { label: "Careers", onClick: () => setView("careers") },
        { label: "Blog", onClick: () => setView("blog") },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "Documentation", onClick: () => setView("support") },
        { label: "API Reference", onClick: () => setView("support") },
        { label: "Help Center", onClick: () => setView("support") },
        { label: "Community", onClick: () => setView("community") },
        { label: "Resources", onClick: () => setView("resources") },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Privacy", onClick: () => setView("privacy") },
        { label: "Terms", onClick: () => setView("terms") },
        { label: "Security", onClick: () => setView("company") },
        { label: "GDPR", onClick: () => setView("privacy") },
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
                              onClick={() => setView("module-selection")}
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
                onClick={() => setView("module-selection")}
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
                onClick={() => setView("module-selection")}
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
 * 6. BlogPage
 * ========================================================================== */

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  date: string;
  readTime: number;
  excerpt: string;
  content: string;
  authorName: string;
  authorRole?: string;
  isFeatured?: boolean;
  isPopular?: boolean;
  tags: string[];
  imageUrl?: string;
  coverGradient?: string;
  views?: number;
  likes?: number;
}

const BLOG_CATEGORIES = [
  "All",
  "CRM",
  "HRM",
  "ERP",
  "Projects",
  "Finance",
  "Inventory",
  "Assets",
  "Procurement",
  "Engineering",
];

function formatDate(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function openBlogInNewTab(slug: string) {
  if (typeof window === "undefined") return;
  window.open(`/?view=blog&blog=${encodeURIComponent(slug)}`, "_blank");
}

/* ── BlogDetailPage — single blog article view ─────────────────── */
function BlogDetailPage({ slug, onBack }: { slug: string; onBack: () => void }) {
  const [post, setPost] = useState<BlogPost | null>(null);
  const [related, setRelated] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/blogs?slug=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (!active) return;
        if (res?.success && res.data) {
          setPost(res.data as BlogPost);
          if (typeof document !== "undefined") {
            document.title = `${res.data.title} — OryxOS Blog`;
          }
        } else {
          setError(res?.error || "Blog post not found");
        }
      })
      .catch(() => active && setError("Unable to load blog post"))
      .finally(() => active && setLoading(false));

    // Fetch related posts (same category, exclude current)
    fetch(`/api/blogs`, { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (!active) return;
        if (res?.success && Array.isArray(res.data)) {
          setRelated(
            (res.data as BlogPost[])
              .filter((p) => p.slug !== slug)
              .slice(0, 3)
          );
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      if (typeof document !== "undefined") {
        document.title = "OryxOS — Blog";
      }
    };
  }, [slug]);

  const handleShare = (platform: "twitter" | "linkedin" | "copy") => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/?view=blog&blog=${encodeURIComponent(slug)}`
        : "";
    const title = post?.title || "OryxOS Blog";
    if (platform === "twitter") {
      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
        "_blank"
      );
    } else if (platform === "linkedin") {
      window.open(
        `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
        "_blank"
      );
    } else if (platform === "copy") {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => {
          setCopied(true);
          toast.success("Link copied to clipboard");
          setTimeout(() => setCopied(false), 2000);
        });
      }
    }
  };

  if (loading) {
    return (
      <PageLayout>
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="h-6 w-32 animate-pulse rounded-[4px] bg-muted mb-6" />
          <div className="h-12 w-3/4 animate-pulse rounded-[4px] bg-muted mb-4" />
          <div className="h-4 w-1/2 animate-pulse rounded-[4px] bg-muted mb-8" />
          <div className="h-64 w-full animate-pulse rounded-[4px] bg-muted mb-8" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-4 w-full animate-pulse rounded-[4px] bg-muted" />
            ))}
          </div>
        </div>
      </PageLayout>
    );
  }

  if (error || !post) {
    return (
      <PageLayout>
        <div className="mx-auto max-w-md px-4 py-20 text-center sm:px-6">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[4px] bg-muted">
            <BookOpen className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold">{error || "Post not found"}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            The article you&apos;re looking for may have been moved or deleted.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4 rounded-[4px]"
            onClick={onBack}
          >
            <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Back to blog
          </Button>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      {/* Hero with cover image */}
      <section className="relative border-b border-border bg-gradient-to-b from-muted/30 to-background">
        <div className="relative mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <button
            onClick={onBack}
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-[#0078D4] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to blog
          </button>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/15">
                {post.category}
              </Badge>
              {post.isFeatured && (
                <Badge className="rounded-[4px] bg-[#FFB900]/15 text-[#FFB900] hover:bg-[#FFB900]/15">
                  <Star className="mr-1 h-3 w-3" /> Featured
                </Badge>
              )}
            </div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
              {post.title}
            </h1>
            <p className="text-lg leading-relaxed text-muted-foreground">
              {post.excerpt}
            </p>
            <div className="flex flex-wrap items-center gap-4 border-t border-border pt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-xs font-semibold text-[#0078D4]">
                  {post.authorName
                    .split(" ")
                    .map((s) => s[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <div>
                  <p className="font-medium text-foreground">{post.authorName}</p>
                  {post.authorRole && (
                    <p className="text-xs">{post.authorRole}</p>
                  )}
                </div>
              </div>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> {formatDate(post.date)}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {post.readTime} min read
              </span>
              {typeof post.views === "number" && (
                <span className="flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" /> {post.views.toLocaleString()} views
                </span>
              )}
              {typeof post.likes === "number" && post.likes > 0 && (
                <span className="flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5" /> {post.likes} likes
                </span>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Cover image */}
      {post.imageUrl && (
        <section className="border-b border-border bg-background">
          <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
            <div className="relative aspect-[16/8] w-full overflow-hidden rounded-[4px] border border-border bg-muted">
              { }
              <img
                src={post.imageUrl}
                alt={post.title}
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
          </div>
        </section>
      )}

      {/* Article body */}
      <section className="bg-background">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
          <motion.article
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="prose prose-lg max-w-none
              [&_h2]:text-[#0078D4] [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-8 [&_h2]:mb-3
              [&_h3]:text-foreground [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:mt-6 [&_h3]:mb-2
              [&_p]:text-base [&_p]:leading-relaxed [&_p]:my-3 [&_p]:text-foreground/90
              [&_blockquote]:border-l-4 [&_blockquote]:border-[#0078D4] [&_blockquote]:pl-4 [&_blockquote]:py-1 [&_blockquote]:my-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground
              [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:text-foreground/90 [&_li]:my-1
              [&_a]:text-[#0078D4] [&_a]:underline [&_a]:underline-offset-2
              [&_strong]:text-foreground [&_strong]:font-semibold"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2 border-t border-border pt-6">
              {post.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-[4px] border border-border bg-muted/30 px-2.5 py-1 text-xs font-medium text-muted-foreground"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* Social share */}
          <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-border pt-6">
            <span className="text-sm font-medium text-muted-foreground mr-2">
              Share:
            </span>
            <Button
              variant="outline"
              size="sm"
              className="rounded-[4px] gap-1.5"
              onClick={() => handleShare("twitter")}
            >
              <Twitter className="h-3.5 w-3.5" /> Tweet
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-[4px] gap-1.5"
              onClick={() => handleShare("linkedin")}
            >
              <Linkedin className="h-3.5 w-3.5" /> LinkedIn
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-[4px] gap-1.5"
              onClick={() => handleShare("copy")}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#107C10]" /> Copied
                </>
              ) : (
                <>
                  <ExternalLink className="h-3.5 w-3.5" /> Copy Link
                </>
              )}
            </Button>
          </div>
        </div>
      </section>

      {/* Related posts */}
      {related.length > 0 && (
        <section className="border-t border-border bg-muted/20">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
            <h2 className="text-xl font-bold tracking-tight text-foreground mb-6">
              Related articles
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <Card
                  key={p.id}
                  className="group h-full cursor-pointer overflow-hidden rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md"
                  onClick={() => openBlogInNewTab(p.slug)}
                >
                  <div className="relative h-32 overflow-hidden bg-muted">
                    {p.imageUrl ? (
                       
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div
                        className={`h-full w-full bg-gradient-to-br ${
                          p.coverGradient ?? "from-[#0078D4] to-[#5C2D91]"
                        }`}
                      />
                    )}
                    <Badge className="absolute left-3 top-3 rounded-[4px] bg-white/85 text-[#0078D4] hover:bg-white/85">
                      {p.category}
                    </Badge>
                  </div>
                  <CardHeader>
                    <CardTitle className="text-base leading-snug group-hover:text-[#0078D4]">
                      {p.title}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 text-sm">
                      {p.excerpt}
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="border-t border-border/60 bg-muted/20 px-6 py-2 text-xs text-muted-foreground">
                    <Clock className="mr-1 h-3 w-3" /> {p.readTime} min
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}
    </PageLayout>
  );
}

function BlogPage() {
  const setView = useAppStore((s) => s.setView);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [page, setPage] = useState(1);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeBlogSlug, setActiveBlogSlug] = useState<string | null>(null);
  const POSTS_PER_PAGE = 6;

  // Pick up ?blog=slug param on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const blogSlug = params.get("blog");
    if (blogSlug) {
      setActiveBlogSlug(blogSlug);
    }
  }, []);

  // Listen for popstate so back button closes detail view
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPop = () => {
      const params = new URLSearchParams(window.location.search);
      const blogSlug = params.get("blog");
      setActiveBlogSlug(blogSlug);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch("/api/blogs", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (!active) return;
        if (res?.success && Array.isArray(res.data)) {
          setPosts(res.data);
        } else {
          setError("Unable to load blog posts right now.");
        }
      })
      .catch(() => active && setError("Unable to load blog posts right now."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // If a blog slug is active, render the detail view instead
  if (activeBlogSlug) {
    return (
      <BlogDetailPage
        slug={activeBlogSlug}
        onBack={() => {
          setActiveBlogSlug(null);
          if (typeof window !== "undefined") {
            const url = new URL(window.location.href);
            url.searchParams.delete("blog");
            window.history.replaceState({}, "", url.toString());
          }
        }}
      />
    );
  }

  const featured = posts.find((p) => p.isFeatured) ?? posts[0] ?? null;
  const secondaryFeatured = posts.filter((p) => p !== featured).slice(0, 4);

  const filtered = posts.filter((p) => {
    const matchCat = category === "All" || p.category === category;
    const q = query.toLowerCase();
    const matchQuery =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.excerpt.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q));
    return matchCat && matchQuery;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / POSTS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pagePosts = filtered.slice(
    (currentPage - 1) * POSTS_PER_PAGE,
    currentPage * POSTS_PER_PAGE
  );

  const onPage = (n: number) => {
    if (n < 1 || n > totalPages) return;
    setPage(n);
    if (typeof window !== "undefined") window.scrollTo({ top: 600, behavior: "smooth" });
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
                <BookOpen className="mr-1 h-3 w-3" />
                Insights & Resources
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              Ideas to help your team{" "}
              <span className="text-[#0078D4]">work smarter</span>
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-5 text-lg leading-relaxed text-muted-foreground"
            >
              Product updates, playbooks from high-growth operators, and deep
              dives from the team building OryxOS.
            </motion.p>
            <motion.div variants={fadeUp} className="mx-auto mt-8 max-w-xl">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search articles — AI, CRM, HR, ERP…"
                  className="h-11 rounded-[4px] border-border bg-background pl-10"
                />
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Category chips */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap gap-2">
            {BLOG_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`rounded-[4px] px-3 py-1.5 text-sm font-medium transition-colors ${
                  category === cat
                    ? "bg-[#0078D4] text-white"
                    : "border border-border bg-background text-muted-foreground hover:border-[#0078D4] hover:text-[#0078D4]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Featured hero post + secondary grid */}
        {!loading && !error && featured && category === "All" && !query && (
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mb-12"
          >
            <Card
              className="grid cursor-pointer overflow-hidden rounded-[4px] border-border/70 transition-all hover:shadow-md lg:grid-cols-2"
              onClick={() => openBlogInNewTab(featured.slug)}
            >
              <div className="relative min-h-[260px] overflow-hidden bg-muted">
                {featured.imageUrl ? (
                   
                  <img
                    src={featured.imageUrl}
                    alt={featured.title}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  <div
                    className={`h-full w-full bg-gradient-to-br ${
                      featured.coverGradient ?? "from-[#0078D4] to-[#5C2D91]"
                    }`}
                  />
                )}
                <Badge className="absolute left-4 top-4 rounded-[4px] bg-white/85 text-[#0078D4] hover:bg-white/85">
                  <Star className="mr-1 h-3 w-3 fill-[#FFB900] text-[#FFB900]" />
                  Featured
                </Badge>
              </div>
              <div className="flex flex-col justify-center gap-3 p-6 sm:p-8">
                <div className="flex items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]"
                  >
                    {featured.category}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(featured.date)} · {featured.readTime} min read
                  </span>
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl group-hover:text-[#0078D4]">
                  {featured.title}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {featured.excerpt}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-xs font-semibold text-[#0078D4]">
                    {featured.authorName
                      .split(" ")
                      .map((s) => s[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {featured.authorName}
                    </p>
                    {featured.authorRole && (
                      <p className="text-xs text-muted-foreground">
                        {featured.authorRole}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    className="ml-auto rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E]"
                  >
                    Read article
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>

            {/* Secondary featured cards */}
            {secondaryFeatured.length > 0 && (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {secondaryFeatured.map((post) => (
                  <Card
                    key={post.id}
                    className="group cursor-pointer overflow-hidden rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md"
                    onClick={() => openBlogInNewTab(post.slug)}
                  >
                    <div className="relative h-28 overflow-hidden bg-muted">
                      {post.imageUrl ? (
                         
                        <img
                          src={post.imageUrl}
                          alt={post.title}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <div
                          className={`h-full w-full bg-gradient-to-br ${
                            post.coverGradient ?? "from-[#0078D4] to-[#5C2D91]"
                          }`}
                        />
                      )}
                      <Badge className="absolute left-2 top-2 rounded-[4px] bg-white/85 text-[#0078D4] hover:bg-white/85 text-[10px]">
                        {post.category}
                      </Badge>
                    </div>
                    <CardHeader className="p-4">
                      <CardTitle className="text-[13px] leading-snug line-clamp-2 group-hover:text-[#0078D4]">
                        {post.title}
                      </CardTitle>
                      <CardDescription className="line-clamp-2 text-xs">
                        {post.excerpt}
                      </CardDescription>
                    </CardHeader>
                    <CardFooter className="px-4 py-2 text-[10px] text-muted-foreground border-t border-border/60 bg-muted/20">
                      <Clock className="mr-1 h-3 w-3" /> {post.readTime} min
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card
                key={i}
                className="overflow-hidden rounded-[4px] border-border/70"
              >
                <div className="h-32 animate-pulse bg-muted" />
                <CardHeader>
                  <div className="h-4 w-20 animate-pulse rounded-[4px] bg-muted" />
                  <div className="mt-2 h-5 w-3/4 animate-pulse rounded-[4px] bg-muted" />
                  <div className="mt-1 h-3 w-full animate-pulse rounded-[4px] bg-muted" />
                </CardHeader>
                <CardFooter>
                  <div className="h-3 w-1/2 animate-pulse rounded-[4px] bg-muted" />
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-[4px] bg-muted">
              <BookOpen className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">Couldn&apos;t load posts</h3>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 rounded-[4px]"
              onClick={() => setPage((p) => p + 1 - (p - 1))}
            >
              Retry
            </Button>
          </div>
        )}

        {/* Posts grid */}
        {!loading && !error && (
          <>
            {pagePosts.length === 0 ? (
              <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-[4px] bg-muted">
                  <Search className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">No articles found</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try a different keyword or category.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 rounded-[4px]"
                  onClick={() => {
                    setQuery("");
                    setCategory("All");
                  }}
                >
                  Clear filters
                </Button>
              </div>
            ) : (
              <motion.div
                variants={staggerContainer}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.1 }}
                className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {pagePosts.map((post) => (
                  <motion.div key={post.id} variants={fadeUp}>
                    <Card
                      className="group h-full cursor-pointer overflow-hidden rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md"
                      onClick={() => openBlogInNewTab(post.slug)}
                    >
                      <div className="relative h-40 overflow-hidden bg-muted">
                        {post.imageUrl ? (
                           
                          <img
                            src={post.imageUrl}
                            alt={post.title}
                            className="h-full w-full object-cover transition-transform group-hover:scale-105"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <div
                            className={`h-full w-full bg-gradient-to-br ${
                              post.coverGradient ?? "from-[#0078D4] to-[#5C2D91]"
                            }`}
                          />
                        )}
                        <Badge className="absolute left-3 top-3 rounded-[4px] bg-white/85 text-[#0078D4] hover:bg-white/85">
                          {post.category}
                        </Badge>
                        {post.isPopular && (
                          <Badge className="absolute right-3 top-3 rounded-[4px] bg-[#D83B01]/90 text-white hover:bg-[#D83B01]/90">
                            <TrendingUp className="mr-1 h-3 w-3" /> Popular
                          </Badge>
                        )}
                      </div>
                      <CardHeader>
                        <CardTitle className="text-base leading-snug group-hover:text-[#0078D4]">
                          {post.title}
                        </CardTitle>
                        <CardDescription className="line-clamp-3 text-sm leading-relaxed">
                          {post.excerpt}
                        </CardDescription>
                      </CardHeader>
                      <CardFooter className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-6 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[10px] font-semibold text-[#0078D4]">
                            {post.authorName
                              .split(" ")
                              .map((s) => s[0])
                              .join("")
                              .slice(0, 2)}
                          </div>
                          <div className="text-xs">
                            <p className="font-medium text-foreground">
                              {post.authorName}
                            </p>
                            <p className="text-muted-foreground">
                              {formatDate(post.date)}
                            </p>
                          </div>
                        </div>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {post.readTime} min
                        </span>
                      </CardFooter>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            )}

            {/* Pagination */}
            {filtered.length > POSTS_PER_PAGE && (
              <div className="mt-12 flex items-center justify-center gap-2">
                <button
                  onClick={() => onPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="h-9 px-3 rounded-[4px] text-sm font-medium transition-colors border border-border bg-background text-muted-foreground hover:border-[#0078D4] hover:text-[#0078D4] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {(() => {
                  // Smart pagination with ellipsis: < 1 2 3 ... 7 8 >
                  const pages: (number | string)[] = [];
                  if (totalPages <= 7) {
                    for (let i = 1; i <= totalPages; i++) pages.push(i);
                  } else {
                    pages.push(1);
                    if (currentPage > 3) pages.push("...");
                    const start = Math.max(2, currentPage - 1);
                    const end = Math.min(totalPages - 1, currentPage + 1);
                    for (let i = start; i <= end; i++) pages.push(i);
                    if (currentPage < totalPages - 2) pages.push("...");
                    pages.push(totalPages);
                  }
                  return pages.map((p, idx) =>
                    typeof p === "string" ? (
                      <span key={`ellipsis-${idx}`} className="px-2 text-muted-foreground text-sm">
                        {p}
                      </span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => onPage(p)}
                        className={`h-9 w-9 rounded-[4px] text-sm font-medium transition-colors ${
                          currentPage === p
                            ? "bg-[#0078D4] text-white"
                            : "border border-border bg-background text-muted-foreground hover:border-[#0078D4] hover:text-[#0078D4]"
                        }`}
                      >
                        {p}
                      </button>
                    )
                  );
                })()}
                <button
                  onClick={() => onPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="h-9 px-3 rounded-[4px] text-sm font-medium transition-colors border border-border bg-background text-muted-foreground hover:border-[#0078D4] hover:text-[#0078D4] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Newsletter CTA */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mx-auto flex max-w-3xl flex-col items-center gap-4 rounded-[4px] border border-border bg-background p-8 text-center"
          >
            <Mail className="h-6 w-6 text-[#0078D4]" />
            <h3 className="text-xl font-bold">Get the OryxOS newsletter</h3>
            <p className="text-sm text-muted-foreground">
              One email every two weeks. New product updates, playbooks, and no spam.
            </p>
            <form
              className="mt-2 flex w-full max-w-md gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                toast.success("You're subscribed! Welcome aboard.");
                (e.currentTarget as HTMLFormElement).reset();
              }}
            >
              <Input
                type="email"
                required
                placeholder="you@company.com"
                className="rounded-[4px]"
              />
              <Button
                type="submit"
                className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E]"
              >
                Subscribe
              </Button>
            </form>
            <Button
              variant="link"
              size="sm"
              onClick={() => setView("module-selection")}
              className="mt-2 text-[#0078D4]"
            >
              Start your free trial instead
              <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </motion.div>
        </div>
      </section>
    </PageLayout>
  );
}

/* ============================================================================
 * 7. CareersPage
 * ========================================================================== */

/* ── Public-facing job shape returned by /api/careers/jobs ── */
interface PublicJob {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string; // full-time | part-time | contract | internship
  level: string; // junior | mid | senior | lead
  description: string;
  requirements: string[];
  salary: string | null;
  status: string;
  createdAt: string;
}

const TYPE_LABELS: Record<string, string> = {
  "full-time": "Full-time",
  "part-time": "Part-time",
  contract: "Contract",
  internship: "Internship",
};
const LEVEL_LABELS: Record<string, string> = {
  junior: "Junior",
  mid: "Mid",
  senior: "Senior",
  lead: "Lead",
};

const BENEFITS = [
  {
    icon: Heart,
    title: "Health & Wellness",
    desc: "Premium medical, dental, and vision for you and your family, plus a mental-health stipend.",
  },
  {
    icon: Globe,
    title: "Remote-First",
    desc: "Work from anywhere. We are a globally distributed team across 14 countries.",
  },
  {
    icon: GraduationCap,
    title: "Learning Budget",
    desc: "$2,500 annual learning budget for courses, conferences, and books.",
  },
  {
    icon: TrendingUp,
    title: "Equity Package",
    desc: "Every full-time employee receives meaningful stock options from day one.",
  },
  {
    icon: Clock,
    title: "Flexible Hours",
    desc: "We hire for outcomes, not hours. Choose the schedule that fits your life.",
  },
  {
    icon: UsersRound,
    title: "Team Retreats",
    desc: "Twice-yearly team retreats in places you actually want to visit.",
  },
];

function CareersPage() {
  const [jobs, setJobs] = useState<PublicJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("All");

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const [showApply, setShowApply] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [applyForm, setApplyForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    portfolio: "",
    resumeUrl: "",
    coverLetter: "",
    experience: "",
  });

  // Fetch open jobs on mount
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/careers/jobs");
        const json = await res.json();
        if (!active) return;
        if (json.success) {
          setJobs(json.data);
          if (json.data.length > 0) setSelectedJobId(json.data[0].id);
        } else {
          setError(json.error || "Failed to load jobs");
        }
      } catch {
        if (!active) return;
        setError("Network error loading jobs");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const departments = ["All", ...Array.from(new Set(jobs.map((j) => j.department)))];

  const filteredJobs = jobs.filter((j) => {
    const ms =
      !search ||
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.department.toLowerCase().includes(search.toLowerCase()) ||
      j.location.toLowerCase().includes(search.toLowerCase());
    const md = dept === "All" || j.department === dept;
    return ms && md;
  });

  const selectedJob = jobs.find((j) => j.id === selectedJobId) || null;

  const openApply = () => {
    setSubmitted(false);
    setApplyForm({
      fullName: "",
      email: "",
      phone: "",
      portfolio: "",
      resumeUrl: "",
      coverLetter: "",
      experience: "",
    });
    setShowApply(true);
  };

  const handleSubmitApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/careers/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: selectedJob.id,
          ...applyForm,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setSubmitted(true);
        setTimeout(() => {
          setShowApply(false);
          setSubmitted(false);
        }, 3000);
      } else {
        toast.error(json.error || "Failed to submit application");
      }
    } catch {
      toast.error("Network error submitting application");
    } finally {
      setSubmitting(false);
    }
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
                <Briefcase className="mr-1 h-3 w-3" />
                We&apos;re hiring
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              Build the future with{" "}
              <span className="text-[#0078D4]">ORYXOS</span>
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-5 text-lg leading-relaxed text-muted-foreground"
            >
              We&apos;re a small, senior team obsessed with shipping software
              that quietly runs the back office of the world&apos;s best
              companies. Come build with us.
            </motion.p>
            <motion.div
              variants={fadeUp}
              className="mt-7 flex flex-wrap items-center justify-center gap-3"
            >
              <span className="text-sm text-muted-foreground">
                {loading
                  ? "Loading open positions…"
                  : `${jobs.length} open position${jobs.length === 1 ? "" : "s"} · ${departments.length - 1} department${departments.length === 2 ? "" : "s"}`}
              </span>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Split view: list + detail */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Open positions"
          title="Find your next role"
          description="Browse open roles, then apply directly — we review every application within 5–7 business days."
          align="left"
        />

        {error && (
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-6 rounded-[4px] border border-[#A4262C]/30 bg-[#A4262C]/5 p-4 text-sm text-[#A4262C]"
          >
            {error}
          </motion.div>
        )}

        {/* Department pills + search */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap gap-2">
            {departments.map((d) => (
              <button
                key={d}
                onClick={() => setDept(d)}
                className={`rounded-[4px] px-3 py-1.5 text-sm font-medium transition-colors ${
                  dept === d
                    ? "bg-[#0078D4] text-white"
                    : "border border-border bg-background text-muted-foreground hover:border-[#0078D4] hover:text-[#0078D4]"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search roles..."
              className="rounded-[4px] pl-9"
            />
          </div>
        </motion.div>

        {/* Split view grid */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-5"
        >
          {/* Left: job list (40%) */}
          <div className="lg:col-span-2">
            <div className="rounded-[4px] border border-border bg-background overflow-hidden">
              <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {loading
                  ? "Loading jobs…"
                  : `${filteredJobs.length} role${filteredJobs.length === 1 ? "" : "s"}`}
              </div>
              <div className="max-h-[560px] overflow-y-auto scrollbar-thin divide-y divide-border">
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className="p-4 animate-pulse"
                    >
                      <div className="h-4 w-2/3 bg-muted rounded-[4px] mb-2" />
                      <div className="h-3 w-1/3 bg-muted/70 rounded-[4px]" />
                    </div>
                  ))
                ) : filteredJobs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    No open roles match your filters right now.
                  </div>
                ) : (
                  filteredJobs.map((job) => {
                    const isActive = selectedJobId === job.id;
                    return (
                      <button
                        key={job.id}
                        onClick={() => setSelectedJobId(job.id)}
                        className={`w-full text-left p-4 transition-colors ${
                          isActive
                            ? "bg-[#0078D4]/5 border-l-2 border-l-[#0078D4]"
                            : "hover:bg-muted/40 border-l-2 border-l-transparent"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-foreground text-sm leading-tight">
                            {job.title}
                          </p>
                          {job.salary && (
                            <span className="text-[10px] font-bold text-[#107C10] whitespace-nowrap">
                              {job.salary}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="secondary"
                            className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] text-[10px]"
                          >
                            {job.department}
                          </Badge>
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {job.location}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            · {TYPE_LABELS[job.type] || job.type}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right: selected job detail (60%) */}
          <div className="lg:col-span-3">
            <div className="rounded-[4px] border border-border bg-background min-h-[400px]">
              {loading ? (
                <div className="p-8 space-y-4 animate-pulse">
                  <div className="h-8 w-2/3 bg-muted rounded-[4px]" />
                  <div className="flex gap-2">
                    <div className="h-6 w-24 bg-muted/70 rounded-[4px]" />
                    <div className="h-6 w-20 bg-muted/70 rounded-[4px]" />
                    <div className="h-6 w-16 bg-muted/70 rounded-[4px]" />
                  </div>
                  <div className="h-4 w-full bg-muted/50 rounded-[4px]" />
                  <div className="h-4 w-5/6 bg-muted/50 rounded-[4px]" />
                  <div className="h-4 w-4/5 bg-muted/50 rounded-[4px]" />
                </div>
              ) : !selectedJob ? (
                <div className="p-12 text-center">
                  <Briefcase className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                  <p className="text-sm font-semibold text-foreground mb-1">
                    Select a job to view details
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Pick any role from the list to see the full description,
                    requirements, and apply.
                  </p>
                </div>
              ) : (
                <div className="p-6 sm:p-8">
                  <h2 className="text-2xl font-bold tracking-tight text-foreground">
                    {selectedJob.title}
                  </h2>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge
                      variant="secondary"
                      className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]"
                    >
                      {selectedJob.department}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className="rounded-[4px] bg-muted text-muted-foreground"
                    >
                      <MapPin className="mr-1 h-3 w-3" />
                      {selectedJob.location}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className="rounded-[4px] bg-muted text-muted-foreground"
                    >
                      {TYPE_LABELS[selectedJob.type] || selectedJob.type}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className="rounded-[4px] bg-muted text-muted-foreground capitalize"
                    >
                      {LEVEL_LABELS[selectedJob.level] || selectedJob.level}
                    </Badge>
                    {selectedJob.salary && (
                      <Badge
                        variant="secondary"
                        className="rounded-[4px] bg-[#107C10]/10 text-[#107C10]"
                      >
                        {selectedJob.salary}
                      </Badge>
                    )}
                  </div>

                  {selectedJob.description && (
                    <div className="mt-6">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-2">
                        About the role
                      </h3>
                      <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
                        {selectedJob.description}
                      </p>
                    </div>
                  )}

                  {selectedJob.requirements.length > 0 && (
                    <div className="mt-6">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-2">
                        Requirements
                      </h3>
                      <ul className="space-y-2">
                        {selectedJob.requirements.map((req, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-sm text-foreground/90"
                          >
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#107C10]" />
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-8 pt-6 border-t border-border">
                    <Button
                      onClick={openApply}
                      className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E]"
                    >
                      Apply Now
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Benefits */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Benefits"
            title="We take care of our team"
            description="Compensation, care, and growth — designed for humans first."
          />
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {BENEFITS.map((b) => (
              <motion.div key={b.title} variants={fadeUp}>
                <Card className="h-full rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md">
                  <CardHeader>
                    <div className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]">
                      <b.icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="mt-3 text-base">{b.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {b.desc}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Apply Form Modal */}
      <AnimatePresence>
        {showApply && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => !submitting && !submitted && setShowApply(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-background rounded-[4px] border border-border shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto scrollbar-thin"
              onClick={(e) => e.stopPropagation()}
            >
              {submitted ? (
                <div className="p-10 text-center">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[#107C10]/10 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8 text-[#107C10]" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">
                    Application Submitted!
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Thank you for your interest in joining OryxOS. We&apos;ll
                    review your application and get back to you within 5–7
                    business days.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-background z-10">
                    <div>
                      <h3 className="text-lg font-bold">
                        Apply for: {selectedJob?.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Fill out the form below to submit your application
                      </p>
                    </div>
                    <button
                      onClick={() => !submitting && setShowApply(false)}
                      disabled={submitting}
                      className="p-2 rounded-[4px] hover:bg-muted text-muted-foreground disabled:opacity-50"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <form
                    onSubmit={handleSubmitApply}
                    className="p-6 space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs font-semibold">
                          Full Name *
                        </Label>
                        <Input
                          value={applyForm.fullName}
                          onChange={(e) =>
                            setApplyForm({
                              ...applyForm,
                              fullName: e.target.value,
                            })
                          }
                          required
                          placeholder="John Smith"
                          className="mt-1 rounded-[4px]"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold">
                          Email *
                        </Label>
                        <Input
                          type="email"
                          value={applyForm.email}
                          onChange={(e) =>
                            setApplyForm({
                              ...applyForm,
                              email: e.target.value,
                            })
                          }
                          required
                          placeholder="john@email.com"
                          className="mt-1 rounded-[4px]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs font-semibold">Phone</Label>
                        <Input
                          value={applyForm.phone}
                          onChange={(e) =>
                            setApplyForm({
                              ...applyForm,
                              phone: e.target.value,
                            })
                          }
                          placeholder="+1-555-0100"
                          className="mt-1 rounded-[4px]"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold">
                          Years of experience
                        </Label>
                        <Input
                          value={applyForm.experience}
                          onChange={(e) =>
                            setApplyForm({
                              ...applyForm,
                              experience: e.target.value,
                            })
                          }
                          placeholder="5 years"
                          className="mt-1 rounded-[4px]"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold">
                        Portfolio / LinkedIn
                      </Label>
                      <Input
                        value={applyForm.portfolio}
                        onChange={(e) =>
                          setApplyForm({
                            ...applyForm,
                            portfolio: e.target.value,
                          })
                        }
                        placeholder="https://..."
                        className="mt-1 rounded-[4px]"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold">
                        Resume URL *
                      </Label>
                      <Input
                        value={applyForm.resumeUrl}
                        onChange={(e) =>
                          setApplyForm({
                            ...applyForm,
                            resumeUrl: e.target.value,
                          })
                        }
                        required
                        placeholder="https://docs.google.com/... or Dropbox link"
                        className="mt-1 rounded-[4px]"
                      />
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Paste a link to your resume (Google Docs, Dropbox,
                        etc.)
                      </p>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold">
                        Cover Letter
                      </Label>
                      <Textarea
                        value={applyForm.coverLetter}
                        onChange={(e) =>
                          setApplyForm({
                            ...applyForm,
                            coverLetter: e.target.value,
                          })
                        }
                        rows={4}
                        placeholder="Tell us why you'd be a great fit..."
                        className="mt-1 rounded-[4px]"
                      />
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowApply(false)}
                        disabled={submitting}
                        className="rounded-[4px]"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={submitting}
                        className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E] disabled:opacity-50"
                      >
                        {submitting ? "Submitting..." : "Submit Application"}
                        {!submitting && (
                          <ArrowRight className="ml-1 h-3 w-3" />
                        )}
                      </Button>
                    </div>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageLayout>
  );
}

/* ============================================================================
 * 8. SupportPage
 * ========================================================================== */

const SUPPORT_CATEGORIES = [
  { icon: Zap, title: "Getting Started", desc: "Set up your workspace, invite teammates, and ship your first workflow.", articles: 24 },
  { icon: Wrench, title: "Configuration", desc: "Customize modules, roles, and settings to fit your organization.", articles: 38 },
  { icon: CreditCard, title: "Account & Billing", desc: "Manage your subscription, payment methods, invoices and seats.", articles: 17 },
  { icon: Code, title: "API & Developers", desc: "REST API reference, webhooks, SDKs, and integration recipes.", articles: 52 },
  { icon: ShieldCheck, title: "Security", desc: "Understand our security posture, compliance, and data residency.", articles: 19 },
  { icon: BarChart3, title: "Reports", desc: "Build dashboards, schedule exports, and surface the right KPIs.", articles: 31 },
];

const SUPPORT_DOCS = [
  { icon: BookOpen, title: "Documentation", desc: "Comprehensive product docs for every module." },
  { icon: FileCode, title: "API Reference", desc: "OpenAPI spec, SDKs, and webhook payloads." },
  { icon: Video, title: "Video Library", desc: "Bite-sized walkthroughs and recorded webinars." },
  { icon: LifeBuoy, title: "Status Page", desc: "Live system status and historical uptime." },
];

const SUPPORT_FAQS = [
  { q: "How do I reset my password?", a: "Click 'Forgot password' on the sign-in screen, or ask an admin on your workspace to send you a reset link from the People module." },
  { q: "Can I export all of my data?", a: "Yes. Every module has a one-click CSV/JSON export. Enterprise plans also support scheduled exports to S3, GCS, or Azure Blob." },
  { q: "What are your support response times?", a: "Professional plans get a 4-hour first-response SLA on business days. Enterprise plans get 1-hour SLA with 24/7 emergency coverage." },
  { q: "Do you offer dedicated onboarding?", a: "Yes — Enterprise customers get a dedicated success manager and white-glove onboarding, including data migration assistance." },
  { q: "Is there a service status page?", a: "Yes — status.oryxos.com publishes live uptime, scheduled maintenance, and post-incident retrospectives." },
];

function SupportPage() {
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "General support",
    priority: "Normal",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      toast.error("Please fill in all required fields.");
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 900));
    setSubmitting(false);
    toast.success("Support ticket created. We'll respond within 4 hours.");
    setForm({ name: "", email: "", subject: "General support", priority: "Normal", message: "" });
  };

  const visibleCategories = SUPPORT_CATEGORIES.filter(
    (c) =>
      !query ||
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      c.desc.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <PageLayout>
      {/* Hero with search */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-[#0078D4]/5 via-muted/40 to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="mx-auto max-w-3xl text-center"
          >
            <motion.div variants={fadeUp}>
              <Badge className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/15">
                <Headphones className="mr-1 h-3 w-3" />
                Help Center
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              How can we help you?
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-5 text-lg leading-relaxed text-muted-foreground"
            >
              Search our knowledge base, browse documentation, or open a support
              ticket — whatever gets you unblocked fastest.
            </motion.p>
            <motion.div variants={fadeUp} className="mx-auto mt-8 max-w-xl">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search articles, e.g. 'reset password'…"
                  className="h-12 rounded-[4px] border-border bg-background pl-10"
                />
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Browse by category"
          title="Pick a topic to explore"
          description="Each category has curated articles, troubleshooting tips, and examples."
        />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleCategories.map((c) => (
            <motion.div key={c.title} variants={fadeUp}>
              <Card className="group h-full rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]">
                      <c.icon className="h-5 w-5" />
                    </div>
                    <Badge
                      variant="secondary"
                      className="rounded-[4px] bg-muted text-muted-foreground"
                    >
                      {c.articles} articles
                    </Badge>
                  </div>
                  <CardTitle className="mt-3 text-base group-hover:text-[#0078D4]">
                    {c.title}
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    {c.desc}
                  </CardDescription>
                </CardHeader>
                <CardFooter>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto rounded-[4px] text-[#0078D4] hover:bg-[#0078D4]/10"
                  >
                    Browse
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Ticket + docs */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
            {/* Ticket form */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              <Card className="rounded-[4px] border-border/70">
                <CardHeader>
                  <CardTitle>Submit a support ticket</CardTitle>
                  <CardDescription>
                    Our team responds within 4 hours on business days.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="sp-name">
                          Name <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="sp-name"
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="Jane Doe"
                          className="rounded-[4px]"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="sp-email">
                          Email <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="sp-email"
                          type="email"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="jane@company.com"
                          className="rounded-[4px]"
                          required
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="sp-subject">Subject</Label>
                        <select
                          id="sp-subject"
                          value={form.subject}
                          onChange={(e) => setForm({ ...form, subject: e.target.value })}
                          className="flex h-9 w-full rounded-[4px] border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option>General support</option>
                          <option>Billing</option>
                          <option>Technical issue</option>
                          <option>Feature request</option>
                          <option>Security incident</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="sp-priority">Priority</Label>
                        <select
                          id="sp-priority"
                          value={form.priority}
                          onChange={(e) => setForm({ ...form, priority: e.target.value })}
                          className="flex h-9 w-full rounded-[4px] border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option>Low</option>
                          <option>Normal</option>
                          <option>High</option>
                          <option>Urgent</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sp-message">
                        Message <span className="text-destructive">*</span>
                      </Label>
                      <Textarea
                        id="sp-message"
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        placeholder="Describe your issue in as much detail as possible…"
                        className="min-h-[120px] rounded-[4px]"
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
                          Submitting…
                        </>
                      ) : (
                        <>
                          Submit ticket
                          <Send className="ml-1 h-3.5 w-3.5" />
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>

            {/* Documentation links */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="space-y-4"
            >
              <div>
                <h3 className="text-lg font-semibold">Documentation & resources</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Skip the queue — most answers live in our docs.
                </p>
              </div>
              {SUPPORT_DOCS.map((d) => (
                <button
                  key={d.title}
                  className="flex w-full items-start gap-4 rounded-[4px] border border-border bg-background p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#0078D4] hover:shadow-sm"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]">
                    <d.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="flex items-center gap-1 text-sm font-medium text-foreground">
                      {d.title}
                      <ExternalLink className="h-3 w-3 text-muted-foreground" />
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {d.desc}
                    </p>
                  </div>
                  <ChevronRight className="mt-1 h-4 w-4 text-muted-foreground" />
                </button>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="FAQ"
            title="Quick answers"
            description="The most common questions we get from customers."
          />
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-10"
          >
            <Accordion type="single" collapsible className="w-full">
              {SUPPORT_FAQS.map((faq, i) => (
                <AccordionItem
                  key={i}
                  value={`spfaq-${i}`}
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
 * 9. CommunityPage
 * ========================================================================== */

const COMMUNITY_EVENTS = [
  { id: "e1", title: "OryxOS Live: 2025 Roadmap Reveal", date: "Feb 18, 2025", time: "10:00 AM PST", type: "Webinar", attending: 1240 },
  { id: "e2", title: "Office Hours with the Engineering Team", date: "Feb 25, 2025", time: "2:00 PM GMT", type: "Office Hours", attending: 320 },
  { id: "e3", title: "Customer Showcase: NorthPeak Logistics", date: "Mar 4, 2025", time: "11:00 AM PST", type: "Showcase", attending: 580 },
  { id: "e4", title: "OryxOS Connect — London Meetup", date: "Mar 12, 2025", time: "6:00 PM GMT", type: "In-person", attending: 95 },
];

const COMMUNITY_FORUMS = [
  { id: "f1", title: "Getting Started", desc: "Onboarding tips and first-week questions.", posts: 1842, icon: Zap },
  { id: "f2", title: "Workflow Automation", desc: "Share flows, triggers, and recipes.", posts: 2310, icon: Workflow },
  { id: "f3", title: "API & Integrations", desc: "Webhooks, SDKs, and custom integrations.", posts: 1567, icon: Code },
  { id: "f4", title: "Reports & Dashboards", desc: "Show off your dashboards and KPIs.", posts: 942, icon: BarChart3 },
  { id: "f5", title: "AI Assistant", desc: "Prompt patterns and use-case ideas.", posts: 1280, icon: Sparkles },
  { id: "f6", title: "Feature Requests", desc: "Vote on what we should build next.", posts: 3105, icon: MessageSquare },
];

const TOP_CONTRIBUTORS = [
  { id: "c1", name: "Alex Rivera", role: "Solutions Architect", posts: 412, badge: "MVP", color: "#0078D4" },
  { id: "c2", name: "Yuki Tanaka", role: "Operations Lead", posts: 318, badge: "Champion", color: "#107C10" },
  { id: "c3", name: "Fatima Khan", role: "Senior Engineer", posts: 287, badge: "Helper", color: "#5C2D91" },
  { id: "c4", name: "Marcus Bauer", role: "RevOps Manager", posts: 244, badge: "Rising Star", color: "#D83B01" },
];

function CommunityPage() {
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
                <UsersRound className="mr-1 h-3 w-3" />
                Community
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              Join the <span className="text-[#0078D4]">ORYXOS</span> Community
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-5 text-lg leading-relaxed text-muted-foreground"
            >
              Connect with 12,000+ operators, engineers, and builders running
              their business on OryxOS. Ask questions, share flows, and shape the roadmap.
            </motion.p>
            <motion.div variants={fadeUp} className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E]">
                Join the community
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                onClick={() => setView("support")}
                className="rounded-[4px]"
              >
                Browse help center
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Upcoming events */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Upcoming events"
          title="Mark your calendar"
          description="Live webinars, customer showcases, and in-person meetups."
          align="left"
        />
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {COMMUNITY_EVENTS.map((ev) => (
            <motion.div key={ev.id} variants={fadeUp}>
              <Card className="flex h-full flex-col rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <Badge
                      variant="secondary"
                      className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]"
                    >
                      {ev.type}
                    </Badge>
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <CardTitle className="mt-3 text-base leading-snug">
                    {ev.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 space-y-1.5 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3 w-3" />
                    {ev.date}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3 w-3" />
                    {ev.time}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Users className="h-3 w-3" />
                    {ev.attending} attending
                  </p>
                </CardContent>
                <CardFooter className="border-t border-border/60 bg-muted/20 px-6 py-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full rounded-[4px]"
                  >
                    Register
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Community forums */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Discussion forums"
            title="Where the conversation happens"
            description="Pick a topic, ask a question, or share a win."
            align="left"
          />
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {COMMUNITY_FORUMS.map((f) => (
              <motion.div key={f.id} variants={fadeUp}>
                <Card className="group h-full rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md">
                  <CardHeader>
                    <div className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]">
                      <f.icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="mt-3 text-base group-hover:text-[#0078D4]">
                      {f.title}
                    </CardTitle>
                    <CardDescription className="text-sm leading-relaxed">
                      {f.desc}
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="flex items-center justify-between border-t border-border/60 bg-muted/20 px-6 py-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="h-3 w-3" />
                      {f.posts.toLocaleString()} posts
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-[#0078D4]" />
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Top contributors */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Top contributors"
            title="This month's heroes"
            description="Recognizing the community members who help others the most."
            align="left"
          />
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {TOP_CONTRIBUTORS.map((c) => (
              <motion.div key={c.id} variants={fadeUp}>
                <Card className="h-full rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md">
                  <CardHeader className="items-center text-center">
                    <div
                      className="flex h-16 w-16 items-center justify-center rounded-[4px] text-lg font-bold text-white"
                      style={{ backgroundColor: c.color }}
                    >
                      {c.name
                        .split(" ")
                        .map((s) => s[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <Badge
                      className="mt-2 rounded-[4px]"
                      style={{
                        backgroundColor: `${c.color}1A`,
                        color: c.color,
                      }}
                    >
                      <Trophy className="mr-1 h-3 w-3" />
                      {c.badge}
                    </Badge>
                    <CardTitle className="mt-2 text-base">{c.name}</CardTitle>
                    <CardDescription className="text-xs">
                      {c.role}
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="justify-center border-t border-border/60 bg-muted/20 px-6 py-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="h-3 w-3" />
                      {c.posts} posts this month
                    </span>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </PageLayout>
  );
}

/* ============================================================================
 * 10. ResourcesPage
 * ========================================================================== */

type ResourceType = "Guides" | "Templates" | "Webinars" | "Case Studies";

interface ResourceItem {
  id: string;
  title: string;
  desc: string;
  type: ResourceType;
  format: string;
  size: string;
}

const RESOURCES: ResourceItem[] = [
  { id: "r1", title: "AI Adoption Playbook", desc: "A 40-page guide to deploying AI inside your operations.", type: "Guides", format: "PDF", size: "4.2 MB" },
  { id: "r2", title: "Remote-First HR Toolkit", desc: "Templates for async onboarding, reviews, and culture.", type: "Guides", format: "PDF", size: "3.1 MB" },
  { id: "r3", title: "CRM Pipeline Health Checklist", desc: "Spot and fix the 5 most common pipeline mistakes.", type: "Templates", format: "Notion", size: "—" },
  { id: "r4", title: "Quarterly OKR Template", desc: "Pre-filled OKR template for cross-functional teams.", type: "Templates", format: "Sheets", size: "120 KB" },
  { id: "r5", title: "Inventory Reorder Calculator", desc: "Calculate safety stock and reorder points in seconds.", type: "Templates", format: "XLSX", size: "88 KB" },
  { id: "r6", title: "Building the OryxOS AI Assistant", desc: "Watch our staff engineers walk through the architecture.", type: "Webinars", format: "Video", size: "48 min" },
  { id: "r7", title: "Unified Operations: A 30-Minute Crash Course", desc: "Everything you need to know about consolidating tools.", type: "Webinars", format: "Video", size: "30 min" },
  { id: "r8", title: "How NorthPeak Cut Software Spend by 38%", desc: "A 2,400-employee logistics company consolidates on OryxOS.", type: "Case Studies", format: "PDF", size: "1.8 MB" },
  { id: "r9", title: "Zenith Capital Cuts Close Cycle from 9 Days to 2", desc: "Finance transformation at a fast-growing asset manager.", type: "Case Studies", format: "PDF", size: "1.4 MB" },
  { id: "r10", title: "Skyline Retail Rolls Out 240 Stores in a Week", desc: "How Skyline deployed OryxOS across its retail footprint.", type: "Case Studies", format: "PDF", size: "2.1 MB" },
];

const RESOURCE_TABS: ("All" | ResourceType)[] = [
  "All",
  "Guides",
  "Templates",
  "Webinars",
  "Case Studies",
];

const RESOURCE_ICON: Record<ResourceType, any> = {
  Guides: BookOpen,
  Templates: FileText,
  Webinars: Video,
  "Case Studies": Briefcase,
};

function ResourcesPage() {
  const [tab, setTab] = useState<"All" | ResourceType>("All");

  const filtered = tab === "All" ? RESOURCES : RESOURCES.filter((r) => r.type === tab);

  const grouped = (["Guides", "Templates", "Webinars", "Case Studies"] as ResourceType[])
    .map((t) => ({ type: t, items: filtered.filter((r) => r.type === t) }))
    .filter((g) => g.items.length > 0);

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
                <BookOpen className="mr-1 h-3 w-3" />
                Resource library
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              Resources to accelerate{" "}
              <span className="text-[#0078D4]">growth</span>
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-5 text-lg leading-relaxed text-muted-foreground"
            >
              Guides, templates, webinars, and customer stories — curated by the
              OryxOS team to help you get the most out of the platform.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Tab filter */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex w-full gap-2 overflow-x-auto pb-1">
            {RESOURCE_TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`shrink-0 rounded-[4px] px-4 py-2 text-sm font-medium transition-colors ${
                  tab === t
                    ? "bg-[#0078D4] text-white"
                    : "border border-border bg-background text-muted-foreground hover:border-[#0078D4] hover:text-[#0078D4]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Grouped resources */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="space-y-14">
          {grouped.map((group) => {
            const IconCmp = RESOURCE_ICON[group.type];
            return (
              <div key={group.type}>
                <motion.div
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  className="flex items-center gap-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-[4px] bg-[#0078D4]/10 text-[#0078D4]">
                    <IconCmp className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-foreground">{group.type}</h2>
                    <p className="text-xs text-muted-foreground">
                      {group.items.length} resource{group.items.length === 1 ? "" : "s"}
                    </p>
                  </div>
                </motion.div>
                <motion.div
                  variants={staggerContainer}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.15 }}
                  className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {group.items.map((r) => (
                    <motion.div key={r.id} variants={fadeUp}>
                      <Card className="group flex h-full flex-col rounded-[4px] border-border/70 transition-all hover:-translate-y-1 hover:shadow-md">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex h-10 w-10 items-center justify-center rounded-[4px] bg-muted text-[#0078D4]">
                              <ResourceIcon type={r.type} />
                            </div>
                            <Badge
                              variant="secondary"
                              className="rounded-[4px] bg-muted text-muted-foreground"
                            >
                              {r.format} · {r.size}
                            </Badge>
                          </div>
                          <CardTitle className="mt-3 text-base group-hover:text-[#0078D4]">
                            {r.title}
                          </CardTitle>
                          <CardDescription className="text-sm leading-relaxed">
                            {r.desc}
                          </CardDescription>
                        </CardHeader>
                        <CardFooter className="mt-auto border-t border-border/60 bg-muted/20 px-6 py-3">
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full rounded-[4px] group-hover:border-[#0078D4] group-hover:text-[#0078D4]"
                            onClick={() => toast.success(`Downloaded: ${r.title}`)}
                          >
                            <Download className="mr-1 h-3.5 w-3.5" />
                            Download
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
      </section>
    </PageLayout>
  );
}

function ResourceIcon({ type }: { type: ResourceType }) {
  const IconCmp = RESOURCE_ICON[type];
  return <IconCmp className="h-5 w-5" />;
}

/* ============================================================================
 * 11. TermsPage
 * ========================================================================== */

const TERMS_SECTIONS = [
  { id: "s1", title: "1. Acceptance of Terms", body: "By accessing or using the OryxOS platform (the \"Service\"), you agree to be bound by these Terms of Service (\"Terms\"). If you do not agree to these Terms, you may not access or use the Service. These Terms form a legally binding agreement between you (or the entity you represent) and OryxOS Inc. (\"OryxOS\", \"we\", or \"us\")." },
  { id: "s2", title: "2. Definitions", body: "\"Service\" refers to the OryxOS web application, mobile applications, APIs, and related services. \"Customer\" refers to the individual or entity that has registered for an account. \"User\" refers to any individual authorized by the Customer to access the Service. \"Content\" refers to any data, information, or materials submitted to the Service by Users." },
  { id: "s3", title: "3. Account Registration", body: "To access the Service, you must register for an account and provide accurate, current, and complete information. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to notify us immediately of any unauthorized use of your account." },
  { id: "s4", title: "4. Acceptable Use", body: "You agree not to: (a) use the Service for any unlawful purpose; (b) upload, post, or transmit any content that infringes the intellectual property rights of any third party; (c) attempt to gain unauthorized access to any portion of the Service; (d) interfere with or disrupt the Service; or (e) reverse engineer, decompile, or disassemble any portion of the Service." },
  { id: "s5", title: "5. Customer Data", body: "You retain all right, title, and interest in and to your Customer Data. You are solely responsible for the accuracy, quality, and legality of Customer Data and the means by which you acquired it. We will process Customer Data in accordance with our Privacy Policy and applicable data protection laws." },
  { id: "s6", title: "6. Intellectual Property", body: "The Service, including all software, designs, text, graphics, and other content, is owned by OryxOS and is protected by intellectual property laws. These Terms do not grant you any right to use our trademarks, service marks, or other branding without our prior written consent." },
  { id: "s7", title: "7. Subscription & Billing", body: "Paid subscriptions are billed in advance on a recurring monthly or annual basis. Fees are non-refundable except where required by law. We may change our fees upon at least 30 days' notice. If you do not agree to a fee change, you may cancel your subscription before the change takes effect." },
  { id: "s8", title: "8. Term & Termination", body: "These Terms begin on the date you first access the Service and continue until terminated. You may cancel your account at any time. We may suspend or terminate your access to the Service if you breach these Terms or if we reasonably believe you have engaged in fraudulent or harmful activity." },
  { id: "s9", title: "9. Disclaimers", body: "THE SERVICE IS PROVIDED \"AS IS\" AND \"AS AVAILABLE\" WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS OR IMPLIED. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, OR SECURE, OR THAT ANY DATA WILL BE RECOVERABLE." },
  { id: "s10", title: "10. Limitation of Liability", body: "TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL ORYXOS BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES, OR FOR ANY LOSS OF PROFITS, REVENUE, DATA, OR GOODWILL, ARISING OUT OF OR RELATED TO THESE TERMS OR THE SERVICE, WHETHER IN CONTRACT, TORT, OR OTHERWISE." },
  { id: "s11", title: "11. Governing Law & Changes", body: "These Terms are governed by the laws of the State of California, without regard to conflict-of-law principles. We may update these Terms from time to time. We will notify Customers of material changes by email or in-app notification at least 30 days before the changes take effect." },
];

function TermsPage() {
  return (
    <PageLayout>
      <section className="border-b border-border bg-gradient-to-b from-muted/40 to-background">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="text-center"
          >
            <motion.div variants={fadeUp}>
              <Badge className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/15">
                <Scale className="mr-1 h-3 w-3" />
                Legal
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
            >
              Terms of Service
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-2 text-sm text-muted-foreground"
            >
              Last updated: January 1, 2025
            </motion.p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          className="space-y-0"
        >
          {TERMS_SECTIONS.map((s, i) => (
            <React.Fragment key={s.id}>
              <motion.article variants={fadeUp} className="space-y-3 py-8">
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  {s.title}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
              </motion.article>
              {i < TERMS_SECTIONS.length - 1 && <Separator />}
            </React.Fragment>
          ))}
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-10 rounded-[4px] border border-border bg-muted/30 p-5 text-center text-sm text-muted-foreground"
        >
          Questions about these terms? Email{" "}
          <a
            href="mailto:legal@oryxos.com"
            className="font-medium text-[#0078D4] hover:underline"
          >
            legal@oryxos.com
          </a>
          .
        </motion.div>
      </section>
    </PageLayout>
  );
}

/* ============================================================================
 * 12. PrivacyPage
 * ========================================================================== */

const PRIVACY_SECTIONS: { id: string; title: string; body?: string; bullets?: string[] }[] = [
  { id: "p1", title: "1. Introduction", body: "This Privacy Policy describes how OryxOS Inc. (\"OryxOS\", \"we\", or \"us\") collects, uses, and discloses information when you use our platform, websites, and services (the \"Service\"). We are committed to protecting your privacy and being transparent about our data practices." },
  { id: "p2", title: "2. Information We Collect", body: "We collect information in the following categories:", bullets: [
      "Account information: name, email address, company name, and password (hashed).",
      "Usage data: features used, modules accessed, time spent, and log data such as IP address and browser type.",
      "Customer data: the content and data you upload to the Service, including HR records, CRM contacts, and financial documents.",
      "Billing information: payment method details processed by our PCI-DSS compliant payment provider.",
    ] },
  { id: "p3", title: "3. How We Use Your Information", body: "We use the information we collect to:", bullets: [
      "Provide, operate, and maintain the Service.",
      "Process transactions and send related confirmations.",
      "Respond to support requests and provide technical assistance.",
      "Detect, prevent, and address technical issues, fraud, and security incidents.",
      "Improve the Service and develop new features.",
      "Comply with legal obligations and enforce our Terms of Service.",
    ] },
  { id: "p4", title: "4. Legal Bases for Processing", body: "For users in the European Economic Area, United Kingdom, and Switzerland, we process personal data under the following legal bases: (a) performance of a contract; (b) compliance with legal obligations; (c) our legitimate interests in operating and securing the Service; and (d) your consent where given." },
  { id: "p5", title: "5. Sharing & Disclosure", body: "We do not sell your personal data. We may share information with: (a) service providers who support our operations under written agreements; (b) authorities where required by law; and (c) successors in connection with a merger, acquisition, or asset sale." },
  { id: "p6", title: "6. International Transfers", body: "Your information may be transferred to and processed in countries other than your country of residence, including the United States. We use appropriate safeguards such as Standard Contractual Clauses to protect cross-border transfers." },
  { id: "p7", title: "7. Data Retention", body: "We retain personal data for as long as your account is active or as needed to provide the Service. After account termination, we retain data for a limited period to comply with legal obligations, resolve disputes, and enforce our agreements, after which it is deleted or anonymized." },
  { id: "p8", title: "8. Your Privacy Rights", body: "Depending on your location, you may have the right to:", bullets: [
      "Access the personal data we hold about you.",
      "Correct inaccurate or incomplete personal data.",
      "Delete your personal data, subject to limited exceptions.",
      "Restrict or object to certain processing activities.",
      "Receive a portable copy of your personal data.",
      "Withdraw consent at any time where processing is based on consent.",
    ] },
  { id: "p9", title: "9. Security", body: "We implement industry-standard technical and organizational measures to protect personal data, including encryption in transit and at rest, role-based access controls, regular security audits, and SOC 2 Type II controls. No method of transmission over the internet is fully secure, and we cannot guarantee absolute security." },
  { id: "p10", title: "10. Children's Privacy", body: "The Service is not intended for individuals under the age of 16. We do not knowingly collect personal data from children. If you believe we have collected information from a child, please contact us and we will promptly delete it." },
  { id: "p11", title: "11. Changes & Contact", body: "We may update this Privacy Policy from time to time. We will notify Customers of material changes by email or in-app notification at least 30 days before the changes take effect. For questions about this Privacy Policy or to exercise your privacy rights, contact us at privacy@oryxos.com or OryxOS Inc., 535 Mission St, 14th Floor, San Francisco, CA 94105." },
];

function PrivacyPage() {
  return (
    <PageLayout>
      <section className="border-b border-border bg-gradient-to-b from-muted/40 to-background">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="text-center"
          >
            <motion.div variants={fadeUp}>
              <Badge className="rounded-[4px] bg-[#0078D4]/10 text-[#0078D4] hover:bg-[#0078D4]/15">
                <Lock className="mr-1 h-3 w-3" />
                Legal
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
            >
              Privacy Policy
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mt-2 text-sm text-muted-foreground"
            >
              Last updated: January 1, 2025
            </motion.p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
        >
          {PRIVACY_SECTIONS.map((s, i) => (
            <React.Fragment key={s.id}>
              <motion.article variants={fadeUp} className="space-y-3 py-8">
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  {s.title}
                </h2>
                {s.body && (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {s.body}
                  </p>
                )}
                {s.bullets && (
                  <ul className="space-y-2 pl-5">
                    {s.bullets.map((b, j) => (
                      <li
                        key={j}
                        className="list-disc text-sm leading-relaxed text-muted-foreground"
                      >
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </motion.article>
              {i < PRIVACY_SECTIONS.length - 1 && <Separator />}
            </React.Fragment>
          ))}
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-10 rounded-[4px] border border-border bg-muted/30 p-5 text-center text-sm text-muted-foreground"
        >
          Questions about your privacy? Email{" "}
          <a
            href="mailto:privacy@oryxos.com"
            className="font-medium text-[#0078D4] hover:underline"
          >
            privacy@oryxos.com
          </a>
          .
        </motion.div>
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
  blog: BlogPage,
  careers: CareersPage,
  support: SupportPage,
  community: CommunityPage,
  resources: ResourcesPage,
  terms: TermsPage,
  privacy: PrivacyPage,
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
