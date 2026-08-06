import type { Metadata } from "next";
import { db } from "@/lib/db";
import {
  CompanyProfileClient,
  type CompanyProfileData,
  type ProductItem,
  type ProjectItem,
  type TeamMember,
  type PostItem,
} from "./company-profile-client";

// =====================================================================
// Mock data — used when the tenant exists but a section (products,
// projects, team, posts) is empty. Keeps the public profile presentable
// for fresh tenants. Pure data, no client behaviour.
// =====================================================================

const INDUSTRY_GRADIENTS: Record<string, string> = {
  Technology: "linear-gradient(135deg, #0078D4 0%, #5C2D91 100%)",
  Software: "linear-gradient(135deg, #0078D4 0%, #5C2D91 100%)",
  Manufacturing: "linear-gradient(135deg, #D83B01 0%, #FFB900 100%)",
  Logistics: "linear-gradient(135deg, #008575 0%, #0078D4 100%)",
  Transport: "linear-gradient(135deg, #008575 0%, #0078D4 100%)",
  Finance: "linear-gradient(135deg, #107C10 0%, #008575 100%)",
  Healthcare: "linear-gradient(135deg, #0078D4 0%, #107C10 100%)",
  Retail: "linear-gradient(135deg, #D83B01 0%, #5C2D91 100%)",
  Consulting: "linear-gradient(135deg, #5C2D91 0%, #6264A7 100%)",
  Media: "linear-gradient(135deg, #5C2D91 0%, #D83B01 100%)",
  Agriculture: "linear-gradient(135deg, #107C10 0%, #FFB900 100%)",
  Research: "linear-gradient(135deg, #0078D4 0%, #5C2D91 100%)",
  Biotechnology: "linear-gradient(135deg, #107C10 0%, #0078D4 100%)",
  default: "linear-gradient(135deg, #0078D4 0%, #5C2D91 100%)",
};

function gradientForIndustry(industry?: string | null): string {
  if (!industry) return INDUSTRY_GRADIENTS.default;
  return INDUSTRY_GRADIENTS[industry] ?? INDUSTRY_GRADIENTS.default;
}

function buildMockProducts(tenantName: string): ProductItem[] {
  return [
    {
      id: "p1",
      name: `${tenantName} — Pro License`,
      description:
        "Annual subscription to the full OryxOS suite for one workspace. Includes HR, CRM, ERP, Projects and Collaboration.",
      price: 1999,
      currency: "USD",
      imageColor: "#0078D4",
      category: "Software",
      stock: 999,
    },
    {
      id: "p2",
      name: `${tenantName} — Onboarding Pack`,
      description:
        "White-glove onboarding with dedicated success manager, data migration assistance, and 4 training sessions.",
      price: 749,
      currency: "USD",
      imageColor: "#107C10",
      category: "Services",
      stock: 50,
    },
    {
      id: "p3",
      name: `${tenantName} — Premium Support`,
      description:
        "24/7 priority support with 1-hour response SLA, dedicated Slack channel, and quarterly business reviews.",
      price: 499,
      currency: "USD",
      imageColor: "#5C2D91",
      category: "Services",
      stock: 100,
    },
    {
      id: "p4",
      name: `${tenantName} — Custom Integration`,
      description:
        "Bespoke integration with your existing tools: accounting, ERP, marketing automation, or proprietary systems.",
      price: 3500,
      currency: "USD",
      imageColor: "#D83B01",
      category: "Services",
      stock: 12,
    },
    {
      id: "p5",
      name: `${tenantName} — Training Credits (10)`,
      description:
        "Pool of 10 training credits redeemable for live workshops, certifications, or self-paced course bundles.",
      price: 899,
      currency: "USD",
      imageColor: "#008575",
      category: "Training",
      stock: 200,
    },
    {
      id: "p6",
      name: `${tenantName} — Add-on Seat Pack (5)`,
      description:
        "Five additional user seats valid for 12 months. Stackable across HR, CRM, and Collaboration modules.",
      price: 1249,
      currency: "USD",
      imageColor: "#6264A7",
      category: "Software",
      stock: 75,
    },
  ];
}

function buildMockProjects(tenantName: string): ProjectItem[] {
  return [
    {
      id: "pr1",
      name: "Atlas Platform Migration",
      description: "Migrate legacy customer portal to the new OryxOS Atlas stack with zero downtime.",
      status: "active",
      progress: 68,
      color: "#0078D4",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 18).toISOString(),
    },
    {
      id: "pr2",
      name: "Q3 Revenue Enablement",
      description: "Roll out updated sales playbook + CRM automation flows across all regions.",
      status: "active",
      progress: 42,
      color: "#5C2D91",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 35).toISOString(),
    },
    {
      id: "pr3",
      name: "Vendor Compliance Refresh",
      description: "Annual recertification of all Tier-1 suppliers against ISO 9001 / SOC 2.",
      status: "planning",
      progress: 12,
      color: "#D83B01",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60).toISOString(),
    },
    {
      id: "pr4",
      name: `${tenantName} Brand Refresh`,
      description: "Updated visual identity, website, and product UI themes — delivery Q4.",
      status: "on-hold",
      progress: 25,
      color: "#FFB900",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90).toISOString(),
    },
    {
      id: "pr5",
      name: "AI Insights Beta",
      description: "Closed beta of AI-powered recommendations across CRM + Projects modules.",
      status: "completed",
      progress: 100,
      color: "#107C10",
      dueDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    },
    {
      id: "pr6",
      name: "Mobile App v2",
      description: "Native iOS / Android companion app for approvals, tasks, and chat.",
      status: "active",
      progress: 55,
      color: "#008575",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 45).toISOString(),
    },
  ];
}

function buildMockTeam(): TeamMember[] {
  return [
    {
      id: "u1",
      name: "Sarah Al-Mansoori",
      role: "Chief Executive Officer",
      email: "ceo@example.com",
      department: "Executive",
      avatarUrl: null,
    },
    {
      id: "u2",
      name: "Ahmed Hassan",
      role: "Chief Operating Officer",
      email: "coo@example.com",
      department: "Operations",
    },
    {
      id: "u3",
      name: "Mei Lin Chen",
      role: "VP of Engineering",
      email: "engineering@example.com",
      department: "Engineering",
    },
    {
      id: "u4",
      name: "David Okonkwo",
      role: "Head of Sales",
      email: "sales@example.com",
      department: "Sales",
    },
    {
      id: "u5",
      name: "Isabella Rossi",
      role: "Finance Director",
      email: "finance@example.com",
      department: "Finance",
    },
    {
      id: "u6",
      name: "Yuki Tanaka",
      role: "People & Culture Lead",
      email: "hr@example.com",
      department: "People",
    },
    {
      id: "u7",
      name: "Lucas Müller",
      role: "Head of Product",
      email: "product@example.com",
      department: "Product",
    },
    {
      id: "u8",
      name: "Priya Sharma",
      role: "Customer Success Manager",
      email: "success@example.com",
      department: "Customer Success",
    },
  ];
}

function buildMockPosts(tenantName: string): PostItem[] {
  return [
    {
      id: "po1",
      title: `${tenantName} raises Series B to scale the operating system for business`,
      excerpt:
        "The round was led by Tier-1 SaaS investors and will fund expansion across EMEA and APAC, plus deeper AI capabilities.",
      date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
      category: "Company",
      readTime: 4,
    },
    {
      id: "po2",
      title: "How we cut onboarding time from 14 days to 36 hours",
      excerpt:
        "A behind-the-scenes look at the playbooks, automations, and product decisions that compressed time-to-value.",
      date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
      category: "Engineering",
      readTime: 7,
    },
    {
      id: "po3",
      title: "Introducing AI Insights — proactive recommendations across your workspace",
      excerpt:
        "Your data already knows what to do next. AI Insights surfaces the next best action in plain language.",
      date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 21).toISOString(),
      category: "Product",
      readTime: 5,
    },
    {
      id: "po4",
      title: "Our path to SOC 2 Type II compliance",
      excerpt:
        "What we learned shipping enterprise-grade security without slowing down the product team.",
      date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 33).toISOString(),
      category: "Security",
      readTime: 6,
    },
  ];
}

// =====================================================================
// Page — server component, fetches real data and falls back to mock.
// =====================================================================

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const tenant = await db.tenant.findUnique({
      where: { slug },
      select: { name: true, industry: true, country: true },
    });
    if (!tenant) {
      return {
        title: "Company not found — OryxOS",
        description: "The company profile you are looking for could not be found.",
      };
    }
    return {
      title: `${tenant.name} — Public Profile · OryxOS`,
      description: `${tenant.name} is a ${tenant.industry ?? "business"} based in ${tenant.country ?? "—"}. View their products, projects and team on OryxOS.`,
    };
  } catch {
    return {
      title: "Company Profile — OryxOS",
      description: "Public company profile on OryxOS.",
    };
  }
}

export default async function CompanyProfilePage({ params }: PageProps) {
  const { slug } = await params;

  // Lookup tenant
  let tenant: Awaited<ReturnType<typeof db.tenant.findUnique>> = null;
  try {
    tenant = await db.tenant.findUnique({
      where: { slug },
      include: {
        products: {
          take: 24,
          orderBy: { createdAt: "desc" },
        },
        projects: {
          take: 24,
          orderBy: { createdAt: "desc" },
        },
        users: {
          take: 24,
          orderBy: { createdAt: "asc" },
        },
      },
    });
  } catch {
    tenant = null;
  }

  // If tenant doesn't exist, render the not-found view
  if (!tenant) {
    const notFoundData: CompanyProfileData = {
      found: false,
      slug,
      tenant: {
        name: "",
        slug,
        industry: null,
        country: null,
        plan: "starter",
        status: "active",
        seats: 0,
        tagline: "",
        description: "",
        logoUrl: null,
        bannerGradient: INDUSTRY_GRADIENTS.default,
        website: null,
        foundedYear: null,
        email: null,
        phone: null,
        address: null,
        social: {},
      },
      products: [],
      projects: [],
      team: [],
      posts: [],
    };
    return <CompanyProfileClient data={notFoundData} />;
  }

  // Parse settingsJson (may contain customDomain, branding info etc.)
  let settings: Record<string, unknown> = {};
  try {
    settings = tenant.settingsJson ? JSON.parse(tenant.settingsJson) : {};
  } catch {
    settings = {};
  }

  // Real products → fallback to mock if empty
  const products: ProductItem[] =
    tenant.products && tenant.products.length > 0
      ? tenant.products.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description ?? "",
          price: p.price,
          currency: "USD",
          imageColor: p.category === "Services" ? "#5C2D91" : "#0078D4",
          category: p.category ?? "General",
          stock: p.stockQty,
        }))
      : buildMockProducts(tenant.name);

  // Real projects → fallback to mock if empty
  const projects: ProjectItem[] =
    tenant.projects && tenant.projects.length > 0
      ? tenant.projects.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description ?? "",
          status: p.status,
          progress: p.progress,
          color: p.color,
          dueDate: p.dueDate?.toISOString(),
        }))
      : buildMockProjects(tenant.name);

  // Real users → fallback to mock if empty
  const team: TeamMember[] =
    tenant.users && tenant.users.length > 0
      ? tenant.users.map((u) => ({
          id: u.id,
          name: u.name,
          role: u.jobTitle ?? u.role,
          email: u.email,
          avatarUrl: u.avatarUrl ?? null,
          department: undefined,
        }))
      : buildMockTeam();

  // Posts always use mock for now (no public blog table per tenant)
  const posts = buildMockPosts(tenant.name);

  const data: CompanyProfileData = {
    found: true,
    slug: tenant.slug,
    tenant: {
      name: tenant.name,
      slug: tenant.slug,
      industry: tenant.industry,
      country: tenant.country,
      plan: tenant.plan,
      status: tenant.status,
      seats: tenant.seats,
      tagline:
        (settings.tagline as string | undefined) ??
        `${tenant.industry ?? "Business"} · ${tenant.country ?? "Global"}`,
      description:
        (settings.description as string | undefined) ??
        `${tenant.name} is a ${tenant.industry?.toLowerCase() ?? "modern"} organisation running on OryxOS — the unified operating system for business. They use OryxOS to bring HR, CRM, ERP, Projects and Collaboration together in one beautifully integrated workspace.`,
      logoUrl: (settings.logoUrl as string | null | undefined) ?? null,
      bannerGradient:
        (settings.bannerGradient as string | undefined) ?? gradientForIndustry(tenant.industry),
      website: (settings.website as string | null | undefined) ?? null,
      foundedYear:
        (settings.foundedYear as number | undefined) ?? tenant.createdAt.getFullYear(),
      email: (settings.email as string | undefined) ?? `hello@${tenant.slug}.com`,
      phone: (settings.phone as string | null | undefined) ?? null,
      address: (settings.address as string | null | undefined) ?? null,
      social:
        (settings.social as { linkedin?: string; twitter?: string; facebook?: string } | undefined) ??
        {},
    },
    products,
    projects,
    team,
    posts,
  };

  return <CompanyProfileClient data={data} />;
}
