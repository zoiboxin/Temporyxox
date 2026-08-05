"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Building2,
  MapPin,
  Calendar,
  Users,
  Globe,
  Linkedin,
  Twitter,
  Facebook,
  Mail,
  Phone,
  ArrowLeft,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  X,
  CheckCircle2,
  Briefcase,
  Newspaper,
  Package,
  Send,
  Search,
  ExternalLink,
  BadgeCheck,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

// =====================================================================
// Public types — exported so the server page can compose them.
// =====================================================================

export interface ProductItem {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  imageColor: string;
  category?: string;
  stock?: number;
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  status: string;
  progress: number;
  color: string;
  dueDate?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email?: string;
  avatarUrl?: string | null;
  department?: string;
}

export interface PostItem {
  id: string;
  title: string;
  excerpt: string;
  date: string;
  category: string;
  readTime?: number;
}

export interface CompanyProfileData {
  found: boolean;
  slug: string;
  tenant: {
    name: string;
    slug: string;
    industry: string | null;
    country: string | null;
    plan: string;
    status: string;
    seats: number;
    tagline: string;
    description: string;
    logoUrl: string | null;
    bannerGradient: string;
    website: string | null;
    foundedYear: number | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    social: { linkedin?: string; twitter?: string; facebook?: string };
  };
  products: ProductItem[];
  projects: ProjectItem[];
  team: TeamMember[];
  posts: PostItem[];
}

// =====================================================================
// Helpers
// =====================================================================

function initials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatPrice(price: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${currency} ${price.toLocaleString()}`;
  }
}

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

const PLAN_BADGE: Record<string, { label: string; bg: string; text: string }> = {
  starter: { label: "Starter", bg: "#F3F2F1", text: "#605E5C" },
  growth: { label: "Growth", bg: "#DEECF9", text: "#0078D4" },
  enterprise: { label: "Enterprise", bg: "#EAE3F2", text: "#5C2D91" },
  trial: { label: "Trial", bg: "#FFF4CE", text: "#806B00" },
};

const STATUS_META: Record<string, { label: string; bg: string; text: string }> = {
  active: { label: "Active", bg: "#DFF6DD", text: "#107C10" },
  planning: { label: "Planning", bg: "#DEECF9", text: "#0078D4" },
  "on-hold": { label: "On hold", bg: "#FFF4CE", text: "#806B00" },
  completed: { label: "Completed", bg: "#DFF6DD", text: "#107C10" },
  archived: { label: "Archived", bg: "#EDEBE9", text: "#605E5C" },
};

function statusMeta(status: string) {
  return (
    STATUS_META[status] ?? {
      label: status.charAt(0).toUpperCase() + status.slice(1),
      bg: "#EDEBE9",
      text: "#605E5C",
    }
  );
}

// =====================================================================
// CompanyNotFound — fallback for invalid slugs
// =====================================================================

function CompanyNotFound({ slug }: { slug: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 py-16 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-[8px] bg-[#FDE7E9]">
        <Search className="h-10 w-10 text-[#A4262C]" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-[#323130]">
        Company not found
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#605E5C]">
        We couldn&apos;t find a public profile for{" "}
        <code className="rounded-[4px] bg-[#F3F2F1] px-1.5 py-0.5 text-xs font-mono text-[#323130]">
          {slug}
        </code>
        . The link may be outdated, the company may have changed their slug, or
        their profile may not be public.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
        <Button
          asChild
          className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]"
        >
          <a href="/">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to OryxOS
          </a>
        </Button>
        <Button
          asChild
          variant="outline"
          className="rounded-[4px] border-[#EDEBE9] text-[#323130] hover:bg-[#F3F2F1]"
        >
          <a href="/?view=signup">Start your own workspace</a>
        </Button>
      </div>
    </div>
  );
}

// =====================================================================
// TopNav — slim white header with brand + cart trigger
// =====================================================================

function TopNav({
  cartCount,
  onOpenCart,
}: {
  cartCount: number;
  onOpenCart: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#EDEBE9] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="/" className="flex items-center gap-2 text-[#323130]">
          <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#0078D4] text-[11px] font-bold text-white">
            O
          </span>
          <span className="text-sm font-semibold tracking-tight">OryxOS</span>
          <span className="text-[11px] text-[#605E5C]">· Public Profile</span>
        </a>
        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="rounded-[4px] text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#323130]"
          >
            <a href="/">
              <ArrowLeft className="mr-1 h-4 w-4" /> Home
            </a>
          </Button>
          <Button
            size="sm"
            onClick={onOpenCart}
            className="relative rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE]"
            aria-label="Open cart"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D83B01] px-1 text-[9px] font-bold text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}

// =====================================================================
// Banner + Profile header
// =====================================================================

function ProfileHeader({
  data,
  onOpenCart,
  cartCount,
}: {
  data: CompanyProfileData;
  onOpenCart: () => void;
  cartCount: number;
}) {
  const { tenant } = data;
  const planBadge = PLAN_BADGE[tenant.plan] ?? PLAN_BADGE.starter;

  return (
    <div className="relative">
      {/* Banner — gradient placeholder */}
      <div
        className="h-40 w-full sm:h-52 lg:h-60"
        style={{ background: tenant.bannerGradient }}
      >
        <div className="mx-auto h-full max-w-6xl px-4 sm:px-6">
          <div className="flex h-full items-start justify-end pt-4">
            <Button
              size="sm"
              onClick={onOpenCart}
              className="rounded-[4px] bg-white/20 text-white backdrop-blur hover:bg-white/30 lg:hidden"
            >
              <ShoppingCart className="mr-1 h-4 w-4" />
              {cartCount > 0 ? `Cart (${cartCount})` : "Cart"}
            </Button>
          </div>
        </div>
      </div>

      {/* Profile row — logo + name + actions, overlapping banner */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
          {/* Logo */}
          <div className="-mt-12 sm:-mt-14">
            <div className="flex h-24 w-24 items-center justify-center rounded-[8px] border-4 border-white bg-white shadow-md sm:h-28 sm:w-28">
              {tenant.logoUrl ? (
                <img
                  src={tenant.logoUrl}
                  alt={`${tenant.name} logo`}
                  className="h-full w-full rounded-[4px] object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center rounded-[4px] text-2xl font-bold text-white sm:text-3xl"
                  style={{ background: tenant.bannerGradient }}
                >
                  {initials(tenant.name)}
                </div>
              )}
            </div>
          </div>

          {/* Name + meta */}
          <div className="flex-1 pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#323130] sm:text-3xl">
                {tenant.name}
              </h1>
              <span
                className="inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[11px] font-semibold"
                style={{ backgroundColor: planBadge.bg, color: planBadge.text }}
              >
                <BadgeCheck className="h-3 w-3" />
                {planBadge.label}
              </span>
            </div>
            <p className="mt-1 text-sm text-[#605E5C]">{tenant.tagline}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#605E5C]">
              {tenant.industry && (
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" />
                  {tenant.industry}
                </span>
              )}
              {tenant.country && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {tenant.country}
                </span>
              )}
              {tenant.foundedYear && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Founded {tenant.foundedYear}
                </span>
              )}
              {tenant.seats > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {tenant.seats} seats
                </span>
              )}
              {tenant.website && (
                <a
                  href={tenant.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#0078D4] hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Website
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          {/* Quick actions */}
          <div className="flex items-center gap-2 pb-2">
            <Button
              size="sm"
              variant="outline"
              className="rounded-[4px] border-[#EDEBE9] text-[#323130] hover:bg-[#F3F2F1]"
              onClick={() => {
                const el = document.getElementById("contact-tab-trigger");
                (el as HTMLButtonElement | null)?.click();
                toast.info("Jumped to the contact form");
              }}
            >
              <Mail className="mr-1 h-4 w-4" /> Contact
            </Button>
            <Button
              size="sm"
              onClick={onOpenCart}
              className="rounded-[4px] bg-[#107C10] text-white hover:bg-[#0B5A0B]"
            >
              <ShoppingCart className="mr-1 h-4 w-4" /> Browse Products
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// Tabs section
// =====================================================================

type TabId = "about" | "posts" | "projects" | "team" | "products" | "contact";

const TAB_DEFS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "about", label: "About", icon: Building2 },
  { id: "posts", label: "Posts", icon: Newspaper },
  { id: "projects", label: "Projects", icon: Briefcase },
  { id: "team", label: "Team", icon: Users },
  { id: "products", label: "Products", icon: Package },
  { id: "contact", label: "Contact", icon: Mail },
];

function TabsSection({
  data,
  onAddToCart,
}: {
  data: CompanyProfileData;
  onAddToCart: (p: ProductItem) => void;
}) {
  const [tab, setTab] = useState<TabId>("about");

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <Tabs value={tab} onValueChange={(v) => setTab(v as TabId)}>
        <div className="overflow-x-auto">
          <TabsList className="h-auto w-full justify-start gap-1 rounded-[4px] border border-[#EDEBE9] bg-white p-1 sm:w-auto">
            {TAB_DEFS.map((t) => (
              <TabsTrigger
                key={t.id}
                value={t.id}
                id={t.id === "contact" ? "contact-tab-trigger" : undefined}
                className="rounded-[4px] px-3 py-1.5 text-xs font-medium text-[#605E5C] data-[state=active]:bg-[#0078D4] data-[state=active]:text-white"
              >
                <t.icon className="mr-1.5 h-3.5 w-3.5" />
                {t.label}
                {t.id === "products" && data.products.length > 0 && (
                  <span className="ml-1 rounded-[4px] bg-[#F3F2F1] px-1 text-[10px] data-[state=active]:bg-white/20">
                    {data.products.length}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="about" className="mt-4">
          <AboutTab data={data} />
        </TabsContent>
        <TabsContent value="posts" className="mt-4">
          <PostsTab data={data} />
        </TabsContent>
        <TabsContent value="projects" className="mt-4">
          <ProjectsTab data={data} />
        </TabsContent>
        <TabsContent value="team" className="mt-4">
          <TeamTab data={data} />
        </TabsContent>
        <TabsContent value="products" className="mt-4">
          <ProductsTab data={data} onAddToCart={onAddToCart} />
        </TabsContent>
        <TabsContent value="contact" className="mt-4">
          <ContactTab data={data} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------------- About tab ----------------

function AboutTab({ data }: { data: CompanyProfileData }) {
  const { tenant } = data;

  const facts: { label: string; value: string | null; icon: LucideIcon }[] = [
    { label: "Industry", value: tenant.industry, icon: Building2 },
    { label: "Headquarters", value: tenant.country, icon: MapPin },
    { label: "Founded", value: tenant.foundedYear ? String(tenant.foundedYear) : null, icon: Calendar },
    { label: "Team size", value: tenant.seats > 0 ? `${tenant.seats} seats` : null, icon: Users },
    { label: "Plan", value: tenant.plan ? PLAN_BADGE[tenant.plan]?.label ?? tenant.plan : null, icon: BadgeCheck },
    { label: "Website", value: tenant.website, icon: Globe },
    { label: "Email", value: tenant.email, icon: Mail },
    { label: "Phone", value: tenant.phone, icon: Phone },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <div className="rounded-[4px] border border-[#EDEBE9] bg-white p-5">
        <h2 className="text-base font-semibold text-[#323130]">About {tenant.name}</h2>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#605E5C]">
          {tenant.description}
        </p>

        {Object.keys(tenant.social).length > 0 && (
          <div className="mt-5 border-t border-[#EDEBE9] pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#605E5C]">
              Follow
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {tenant.social.linkedin && (
                <SocialLink href={tenant.social.linkedin} icon={Linkedin} label="LinkedIn" />
              )}
              {tenant.social.twitter && (
                <SocialLink href={tenant.social.twitter} icon={Twitter} label="Twitter / X" />
              )}
              {tenant.social.facebook && (
                <SocialLink href={tenant.social.facebook} icon={Facebook} label="Facebook" />
              )}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-[4px] border border-[#EDEBE9] bg-white p-5">
        <h2 className="text-base font-semibold text-[#323130]">Company facts</h2>
        <dl className="mt-3 space-y-2.5">
          {facts.map((f) => (
            <div key={f.label} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#F3F2F1] text-[#605E5C]">
                <f.icon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <dt className="text-[11px] font-medium uppercase tracking-wide text-[#605E5C]">
                  {f.label}
                </dt>
                <dd className="truncate text-sm font-medium text-[#323130]">
                  {f.value ?? "—"}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function SocialLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#EDEBE9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#323130] transition-colors hover:bg-[#F3F2F1]"
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
      <ExternalLink className="h-3 w-3 text-[#605E5C]" />
    </a>
  );
}

// ---------------- Posts tab ----------------

function PostsTab({ data }: { data: CompanyProfileData }) {
  if (data.posts.length === 0) {
    return <EmptyTabState icon={Newspaper} title="No posts yet" description={`${data.tenant.name} hasn't published any posts.`} />;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {data.posts.map((p) => (
        <article
          key={p.id}
          className="group flex flex-col rounded-[4px] border border-[#EDEBE9] bg-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex items-center gap-2 text-[11px]">
            <span className="rounded-[4px] bg-[#DEECF9] px-1.5 py-0.5 font-semibold text-[#0078D4]">
              {p.category}
            </span>
            <span className="text-[#605E5C]">{formatDate(p.date)}</span>
            {p.readTime && (
              <span className="text-[#605E5C]">· {p.readTime} min read</span>
            )}
          </div>
          <h3 className="mt-2 text-sm font-semibold leading-snug text-[#323130] group-hover:text-[#0078D4]">
            {p.title}
          </h3>
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#605E5C]">
            {p.excerpt}
          </p>
          <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#0078D4]">
            Read more <ArrowLeft className="h-3 w-3 rotate-180" />
          </div>
        </article>
      ))}
    </div>
  );
}

// ---------------- Projects tab ----------------

function ProjectsTab({ data }: { data: CompanyProfileData }) {
  if (data.projects.length === 0) {
    return <EmptyTabState icon={Briefcase} title="No public projects" description={`${data.tenant.name} hasn't shared any projects yet.`} />;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {data.projects.map((p) => {
        const sm = statusMeta(p.status);
        return (
          <div
            key={p.id}
            className="group flex flex-col rounded-[4px] border border-[#EDEBE9] bg-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] text-white"
                style={{ backgroundColor: p.color }}
              >
                <Briefcase className="h-3.5 w-3.5" />
              </span>
              <span
                className="rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold"
                style={{ backgroundColor: sm.bg, color: sm.text }}
              >
                {sm.label}
              </span>
            </div>
            <h3 className="mt-2 text-sm font-semibold leading-snug text-[#323130]">
              {p.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#605E5C]">
              {p.description}
            </p>
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-[10px] text-[#605E5C]">
                <span>Progress</span>
                <span className="font-semibold">{p.progress}%</span>
              </div>
              <Progress
                value={p.progress}
                className="h-1.5 rounded-[4px]"
                style={{ "--progress-color": p.color } as React.CSSProperties}
              />
            </div>
            {p.dueDate && (
              <div className="mt-2 text-[10px] text-[#605E5C]">
                Due {formatDate(p.dueDate)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------------- Team tab ----------------

function TeamTab({ data }: { data: CompanyProfileData }) {
  if (data.team.length === 0) {
    return <EmptyTabState icon={Users} title="No team members listed" description={`${data.tenant.name} hasn't added team members yet.`} />;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {data.team.map((m) => (
        <div
          key={m.id}
          className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] bg-white p-3 transition-all hover:shadow-sm"
        >
          <Avatar className="h-11 w-11 rounded-[4px]">
            <AvatarFallback className="rounded-[4px] bg-[#0078D4] text-xs font-semibold text-white">
              {initials(m.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-[#323130]">{m.name}</div>
            <div className="truncate text-xs text-[#605E5C]">{m.role}</div>
            {m.department && (
              <div className="mt-0.5">
                <span className="rounded-[4px] bg-[#F3F2F1] px-1.5 py-0 text-[10px] font-medium text-[#605E5C]">
                  {m.department}
                </span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------- Products tab ----------------

function ProductsTab({
  data,
  onAddToCart,
}: {
  data: CompanyProfileData;
  onAddToCart: (p: ProductItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of data.products) if (p.category) set.add(p.category);
    return ["All", ...Array.from(set).sort()];
  }, [data.products]);

  const filtered = useMemo(() => {
    return data.products.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (query && !p.name.toLowerCase().includes(query.toLowerCase()) && !p.description.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [data.products, query, category]);

  if (data.products.length === 0) {
    return <EmptyTabState icon={Package} title="No products available" description={`${data.tenant.name} hasn't listed any products yet.`} />;
  }

  return (
    <div>
      {/* Filter bar */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#605E5C]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products…"
            className="h-9 rounded-[4px] border-[#EDEBE9] pl-8 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={cn(
                "rounded-[4px] border px-2.5 py-1 text-xs font-medium transition-colors",
                category === c
                  ? "border-[#0078D4] bg-[#0078D4] text-white"
                  : "border-[#EDEBE9] bg-white text-[#605E5C] hover:bg-[#F3F2F1]"
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => (
          <div
            key={p.id}
            className="group flex flex-col overflow-hidden rounded-[4px] border border-[#EDEBE9] bg-white transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            {/* Image placeholder */}
            <div
              className="relative flex h-32 items-center justify-center"
              style={{
                background: `linear-gradient(135deg, ${p.imageColor} 0%, ${p.imageColor}99 100%)`,
              }}
            >
              <Package className="h-10 w-10 text-white/90" />
              {p.category && (
                <span className="absolute left-2 top-2 rounded-[4px] bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#323130]">
                  {p.category}
                </span>
              )}
              {typeof p.stock === "number" && p.stock <= 0 && (
                <span className="absolute right-2 top-2 rounded-[4px] bg-[#A4262C] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  Sold out
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col p-3">
              <h3 className="text-sm font-semibold leading-snug text-[#323130]">
                {p.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#605E5C]">
                {p.description}
              </p>

              <div className="mt-3 flex items-center justify-between">
                <span className="text-base font-bold text-[#323130]">
                  {formatPrice(p.price, p.currency)}
                </span>
                <Button
                  size="sm"
                  disabled={typeof p.stock === "number" && p.stock <= 0}
                  onClick={() => onAddToCart(p)}
                  className="rounded-[4px] bg-[#107C10] text-white hover:bg-[#0B5A0B] disabled:opacity-50"
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add to Cart
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-sm text-[#605E5C]">
          No products match your filters.
        </div>
      )}
    </div>
  );
}

// ---------------- Contact tab ----------------

function ContactTab({ data }: { data: CompanyProfileData }) {
  const { tenant } = data;
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please fill in your name, email and message.");
      return;
    }
    setSubmitting(true);
    // Simulate async submit — the form is for public marketing only
    setTimeout(() => {
      setSubmitting(false);
      toast.success("Message sent", {
        description: `${tenant.name}'s team will get back to you within 1 business day.`,
      });
      setForm({ name: "", email: "", subject: "", message: "" });
    }, 700);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr]">
      {/* Contact info */}
      <div className="rounded-[4px] border border-[#EDEBE9] bg-white p-5">
        <h2 className="text-base font-semibold text-[#323130]">Get in touch</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#605E5C]">
          Reach out to {tenant.name} directly. Their team typically responds
          within one business day.
        </p>

        <dl className="mt-4 space-y-3">
          {tenant.email && (
            <ContactRow icon={Mail} label="Email" value={tenant.email} href={`mailto:${tenant.email}`} />
          )}
          {tenant.phone && (
            <ContactRow icon={Phone} label="Phone" value={tenant.phone} href={`tel:${tenant.phone}`} />
          )}
          {tenant.address && (
            <ContactRow icon={MapPin} label="Address" value={tenant.address} />
          )}
          {tenant.website && (
            <ContactRow icon={Globe} label="Website" value={tenant.website} href={tenant.website} />
          )}
        </dl>
      </div>

      {/* Contact form */}
      <form
        onSubmit={onSubmit}
        className="rounded-[4px] border border-[#EDEBE9] bg-white p-5"
      >
        <h2 className="text-base font-semibold text-[#323130]">Send a message</h2>
        <p className="mt-1 text-xs text-[#605E5C]">
          Your message goes straight to {tenant.name}&apos;s inbox.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cp-name" className="text-xs font-medium text-[#323130]">
              Your name
            </Label>
            <Input
              id="cp-name"
              value={form.name}
              onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
              placeholder="Jane Doe"
              className="h-9 rounded-[4px] border-[#EDEBE9] text-sm"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cp-email" className="text-xs font-medium text-[#323130]">
              Your email
            </Label>
            <Input
              id="cp-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
              placeholder="jane@example.com"
              className="h-9 rounded-[4px] border-[#EDEBE9] text-sm"
              required
            />
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          <Label htmlFor="cp-subject" className="text-xs font-medium text-[#323130]">
            Subject
          </Label>
          <Input
            id="cp-subject"
            value={form.subject}
            onChange={(e) => setForm((s) => ({ ...s, subject: e.target.value }))}
            placeholder="How can we help?"
            className="h-9 rounded-[4px] border-[#EDEBE9] text-sm"
          />
        </div>

        <div className="mt-3 space-y-1.5">
          <Label htmlFor="cp-message" className="text-xs font-medium text-[#323130]">
            Message
          </Label>
          <Textarea
            id="cp-message"
            value={form.message}
            onChange={(e) => setForm((s) => ({ ...s, message: e.target.value }))}
            placeholder="Write your message…"
            rows={5}
            className="rounded-[4px] border-[#EDEBE9] text-sm"
            required
          />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-[11px] text-[#605E5C]">
            By sending, you agree to be contacted by {tenant.name}.
          </p>
          <Button
            type="submit"
            disabled={submitting}
            className="rounded-[4px] bg-[#0078D4] text-white hover:bg-[#106EBE] disabled:opacity-50"
          >
            <Send className="mr-1.5 h-4 w-4" />
            {submitting ? "Sending…" : "Send message"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  href?: string;
}) {
  const content = (
    <>
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#F3F2F1] text-[#605E5C]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-[11px] font-medium uppercase tracking-wide text-[#605E5C]">
          {label}
        </dt>
        <dd className="truncate text-sm font-medium text-[#323130]">{value}</dd>
      </div>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        className="flex items-start gap-2.5 rounded-[4px] p-1 transition-colors hover:bg-[#F3F2F1]"
      >
        {content}
      </a>
    );
  }
  return <div className="flex items-start gap-2.5">{content}</div>;
}

// ---------------- Empty state helper ----------------

function EmptyTabState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#EDEBE9] bg-white py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F3F2F1]">
        <Icon className="h-6 w-6 text-[#605E5C]" />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-[#323130]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-[#605E5C]">{description}</p>
    </div>
  );
}

// =====================================================================
// Cart panel — slides in from the right
// =====================================================================

interface CartLine {
  product: ProductItem;
  qty: number;
}

function CartSheet({
  open,
  onOpenChange,
  lines,
  onQty,
  onRemove,
  onCheckout,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  lines: CartLine[];
  onQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onCheckout: () => void;
}) {
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  const currency = lines[0]?.product.currency ?? "USD";
  const itemCount = lines.reduce((sum, l) => sum + l.qty, 0);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-[#EDEBE9] bg-white p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b border-[#EDEBE9] p-4">
          <SheetTitle className="flex items-center gap-2 text-base font-semibold text-[#323130]">
            <ShoppingCart className="h-4 w-4 text-[#0078D4]" />
            Your cart
            {itemCount > 0 && (
              <Badge className="rounded-[4px] bg-[#0078D4]/10 text-[10px] text-[#0078D4]">
                {itemCount} item{itemCount === 1 ? "" : "s"}
              </Badge>
            )}
          </SheetTitle>
          <SheetDescription className="text-xs text-[#605E5C]">
            Items from {lines[0]?.product.name?.split(" — ")[0] ?? "the storefront"}.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          {lines.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F3F2F1]">
                <ShoppingCart className="h-7 w-7 text-[#605E5C]" />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#323130]">
                Your cart is empty
              </p>
              <p className="mt-1 text-xs text-[#605E5C]">
                Browse the Products tab to add items.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EDEBE9]">
              <AnimatePresence initial={false}>
                {lines.map((l) => (
                  <motion.div
                    key={l.product.id}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18 }}
                    className="flex gap-3 p-4"
                  >
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[4px]"
                      style={{
                        background: `linear-gradient(135deg, ${l.product.imageColor} 0%, ${l.product.imageColor}99 100%)`,
                      }}
                    >
                      <Package className="h-6 w-6 text-white/90" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-xs font-semibold text-[#323130]">
                        {l.product.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#605E5C]">
                        {formatPrice(l.product.price, l.product.currency)} each
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-1 rounded-[4px] border border-[#EDEBE9]">
                          <button
                            onClick={() => onQty(l.product.id, -1)}
                            className="flex h-6 w-6 items-center justify-center text-[#605E5C] hover:bg-[#F3F2F1]"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-6 text-center text-xs font-semibold text-[#323130]">
                            {l.qty}
                          </span>
                          <button
                            onClick={() => onQty(l.product.id, +1)}
                            className="flex h-6 w-6 items-center justify-center text-[#605E5C] hover:bg-[#F3F2F1]"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#323130]">
                            {formatPrice(l.product.price * l.qty, l.product.currency)}
                          </span>
                          <button
                            onClick={() => onRemove(l.product.id)}
                            className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[#A4262C] hover:bg-[#FDE7E9]"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>

        {lines.length > 0 && (
          <SheetFooter className="border-t border-[#EDEBE9] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs text-[#605E5C]">Subtotal</span>
              <span className="text-lg font-bold text-[#323130]">
                {formatPrice(subtotal, currency)}
              </span>
            </div>
            <div className="mb-3 flex items-center gap-2 rounded-[4px] border border-dashed border-[#EDEBE9] bg-[#FAFAFA] p-2 text-[11px] text-[#605E5C]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#107C10]" />
              Taxes and shipping calculated at checkout. Demo only — no real payment is processed.
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1 rounded-[4px] border-[#EDEBE9] text-[#323130] hover:bg-[#F3F2F1]"
              >
                Continue browsing
              </Button>
              <Button
                onClick={onCheckout}
                className="flex-1 rounded-[4px] bg-[#107C10] text-white hover:bg-[#0B5A0B]"
              >
                Checkout
              </Button>
            </div>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

// =====================================================================
// Main client component
// =====================================================================

export function CompanyProfileClient({ data }: { data: CompanyProfileData }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);

  const addToCart = (p: ProductItem) => {
    setCart((prev) => ({ ...prev, [p.id]: (prev[p.id] ?? 0) + 1 }));
    toast.success("Added to cart", {
      description: p.name,
    });
  };

  const changeQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = { ...prev };
      const newQty = (next[id] ?? 0) + delta;
      if (newQty <= 0) delete next[id];
      else next[id] = newQty;
      return next;
    });
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const cartLines: CartLine[] = useMemo(() => {
    return Object.entries(cart)
      .map(([id, qty]) => {
        const product = data.products.find((p) => p.id === id);
        return product ? { product, qty } : null;
      })
      .filter((x): x is CartLine => x !== null);
  }, [cart, data.products]);

  const cartCount = cartLines.reduce((sum, l) => sum + l.qty, 0);

  const checkout = () => {
    toast.success("Order placed (demo)", {
      description: `${cartCount} item${cartCount === 1 ? "" : "s"} · total ${formatPrice(
        cartLines.reduce((s, l) => s + l.product.price * l.qty, 0),
        cartLines[0]?.product.currency ?? "USD"
      )}`,
    });
    setCart({});
    setCartOpen(false);
  };

  if (!data.found) {
    return <CompanyNotFound slug={data.slug} />;
  }

  return (
    <div className="min-h-screen bg-white text-[#323130]">
      <TopNav cartCount={cartCount} onOpenCart={() => setCartOpen(true)} />
      <ProfileHeader
        data={data}
        onOpenCart={() => setCartOpen(true)}
        cartCount={cartCount}
      />
      <TabsSection data={data} onAddToCart={addToCart} />

      {/* Footer */}
      <footer className="mt-auto border-t border-[#EDEBE9] bg-[#FAFAFA]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-6 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2 text-xs text-[#605E5C]">
            <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#0078D4] text-[10px] font-bold text-white">
              O
            </span>
            <span>
              Public profile powered by{" "}
              <a href="/" className="font-semibold text-[#0078D4] hover:underline">
                OryxOS
              </a>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#605E5C]">
            <a href="/" className="hover:text-[#323130]">Home</a>
            <a href="/?view=pricing" className="hover:text-[#323130]">Pricing</a>
            <a href="/?view=contact" className="hover:text-[#323130]">Contact OryxOS</a>
            <a href="/?view=terms" className="hover:text-[#323130]">Terms</a>
            <a href="/?view=privacy" className="hover:text-[#323130]">Privacy</a>
          </div>
        </div>
      </footer>

      <CartSheet
        open={cartOpen}
        onOpenChange={setCartOpen}
        lines={cartLines}
        onQty={changeQty}
        onRemove={removeFromCart}
        onCheckout={checkout}
      />

      {/* Floating cart button on mobile (when items exist) */}
      <AnimatePresence>
        {cartCount > 0 && !cartOpen && (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            onClick={() => setCartOpen(true)}
            className="fixed bottom-4 right-4 z-20 flex items-center gap-2 rounded-[4px] bg-[#107C10] px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-[#0B5A0B] sm:hidden"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartCount} item{cartCount === 1 ? "" : "s"}
            <X className="h-3 w-3 opacity-60" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
