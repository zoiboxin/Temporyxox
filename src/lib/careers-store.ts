import { db } from "@/lib/db";
import { appCache } from "@/lib/cache";

/* ═══════════════════════════════════════════════════════════════
   Shared careers store — used by all careers API routes.

   Stores jobs + applications as JSON in CPanelSetting:
     - settingKey: "career_jobs"
     - settingKey: "career_applications"

   Seeds 6 default jobs + 3 default applications on first access.
   ═══════════════════════════════════════════════════════════════ */

export const JOBS_KEY = "career_jobs";
export const APPS_KEY = "career_applications";
export const CPANEL_CACHE_KEY = "cpanel:careers";
export const PUBLIC_CACHE_KEY = "public:careers:jobs";

export interface CareerJob {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string; // full-time | part-time | contract | internship
  level: string; // junior | mid | senior | lead
  description: string;
  requirements: string[];
  salary: string | null;
  status: "open" | "closed" | "draft";
  applicants: number;
  createdAt: string;
  updatedAt: string;
}

export interface CareerApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  department: string;
  fullName: string;
  email: string;
  phone: string;
  resumeUrl: string;
  coverLetter: string;
  portfolio: string;
  experience: string;
  status: "pending" | "reviewed" | "interviewed" | "hired" | "rejected";
  appliedAt: string;
  updatedAt: string;
}

/* ── Default seed jobs (6) ─────────────────────────────────── */
export const DEFAULT_JOBS: CareerJob[] = [
  {
    id: "job-sfe-001",
    title: "Senior Frontend Engineer",
    department: "Engineering",
    location: "Remote (Global)",
    type: "full-time",
    level: "senior",
    description:
      "Lead the design and implementation of beautiful, performant user interfaces across the OryxOS platform. You will own core UI surfaces, build reusable component systems in React + Next.js, and collaborate closely with design and product to ship delightful experiences for our customers.",
    requirements: [
      "5+ years building production React applications",
      "Deep expertise in TypeScript, Next.js, and Tailwind CSS",
      "Strong eye for design polish and accessibility (WCAG 2.1)",
      "Experience with state management (Zustand, TanStack Query)",
      "Track record of mentoring other frontend engineers",
    ],
    salary: "$150k - $190k",
    status: "open",
    applicants: 24,
    createdAt: "2025-01-20T09:00:00.000Z",
    updatedAt: "2025-02-10T14:30:00.000Z",
  },
  {
    id: "job-be-002",
    title: "Backend Engineer",
    department: "Engineering",
    location: "Remote (US/EU)",
    type: "full-time",
    level: "mid",
    description:
      "Build the reliable, scalable APIs and services that power OryxOS. You will design data models in Prisma, ship REST endpoints in Next.js Route Handlers, and help migrate our SQLite prototype toward a production-grade PostgreSQL deployment.",
    requirements: [
      "4+ years building Node.js / TypeScript backends",
      "Solid experience with Prisma or another ORM",
      "Understanding of multi-tenant data modelling",
      "Familiarity with PostgreSQL and Redis",
      "Experience with automated testing (Vitest / Jest)",
    ],
    salary: "$120k - $160k",
    status: "open",
    applicants: 18,
    createdAt: "2025-01-22T11:30:00.000Z",
    updatedAt: "2025-02-08T10:15:00.000Z",
  },
  {
    id: "job-pd-003",
    title: "Product Designer",
    department: "Design",
    location: "Remote (Global)",
    type: "full-time",
    level: "senior",
    description:
      "Own end-to-end product design for a portion of the OryxOS suite — from research and discovery to high-fidelity design, prototyping, and engineering handoff. You will help evolve our Office 365-inspired design system and shape how thousands of teams experience the product daily.",
    requirements: [
      "5+ years designing B2B SaaS products end-to-end",
      "Expert in Figma — components, variants, auto-layout",
      "Strong portfolio showing product thinking, not just visuals",
      "Comfortable running user research and usability tests",
      "Experience working inside a component-driven design system",
    ],
    salary: "$130k - $170k",
    status: "open",
    applicants: 31,
    createdAt: "2025-01-18T08:15:00.000Z",
    updatedAt: "2025-02-12T16:45:00.000Z",
  },
  {
    id: "job-pm-004",
    title: "Product Manager",
    department: "Product",
    location: "New York, US",
    type: "full-time",
    level: "senior",
    description:
      "Drive the strategy, roadmap, and execution for one of our product pillars. You will partner with engineering, design, and GTM to define what we build and why, ship customer-loved features, and measure the impact using data and qualitative signal.",
    requirements: [
      "5+ years in product management at a B2B SaaS company",
      "Proven record of shipping products that move key metrics",
      "Strong analytical skills — SQL proficiency is a plus",
      "Excellent written and verbal communication",
      "Experience leading discovery with enterprise customers",
    ],
    salary: "$160k - $200k",
    status: "open",
    applicants: 12,
    createdAt: "2025-01-25T13:00:00.000Z",
    updatedAt: "2025-02-05T09:20:00.000Z",
  },
  {
    id: "job-do-005",
    title: "DevOps Engineer",
    department: "Engineering",
    location: "Berlin, DE",
    type: "full-time",
    level: "senior",
    description:
      "Operate and harden the infrastructure that runs OryxOS. You will own our CI/CD pipelines, observability stack, Kubernetes deployment, and security posture — ensuring the platform stays fast, reliable, and compliant as we scale to thousands of tenants.",
    requirements: [
      "5+ years running production cloud infrastructure",
      "Deep expertise in Docker, Kubernetes, and Terraform",
      "Strong Linux networking and security fundamentals",
      "Experience with observability tools (Grafana, Prometheus, OpenTelemetry)",
      "Familiarity with SOC2 / ISO 27001 compliance",
    ],
    salary: "$140k - $180k",
    status: "open",
    applicants: 5,
    createdAt: "2025-01-28T10:45:00.000Z",
    updatedAt: "2025-02-09T11:10:00.000Z",
  },
  {
    id: "job-cm-006",
    title: "Content Marketing Manager",
    department: "Marketing",
    location: "Remote (Global)",
    type: "full-time",
    level: "mid",
    description:
      "Lead our content engine — from blog posts and SEO landing pages to customer stories, guides, and the OryxOS newsletter. You will shape the voice of the brand, build a content calendar that drives organic growth, and partner with product marketing on launches.",
    requirements: [
      "4+ years in B2B SaaS content marketing",
      "Exceptional writing and editing skills",
      "Hands-on experience with SEO and analytics tools",
      "Familiarity with HTML, markdown, and a modern CMS",
      "Portfolio of long-form content that ranks and converts",
    ],
    salary: "$90k - $120k",
    status: "open",
    applicants: 9,
    createdAt: "2025-01-30T15:20:00.000Z",
    updatedAt: "2025-02-11T08:30:00.000Z",
  },
];

/* ── Default seed applications (3) ─────────────────────────── */
export const DEFAULT_APPLICATIONS: CareerApplication[] = [
  {
    id: "app-001",
    jobId: "job-sfe-001",
    jobTitle: "Senior Frontend Engineer",
    department: "Engineering",
    fullName: "Daniel Carter",
    email: "daniel.carter@email.com",
    phone: "+1-555-0142",
    resumeUrl: "https://docs.google.com/document/d/daniel-carter-resume",
    coverLetter:
      "Hi OryxOS team — I've spent the last 8 years building design-system-driven React apps at scale, including a multi-tenant SaaS platform serving 40k daily active users. I'd love to bring that experience to your platform.",
    portfolio: "https://danielcarter.dev",
    experience: "8 years",
    status: "pending",
    appliedAt: "2025-02-10T18:24:00.000Z",
    updatedAt: "2025-02-10T18:24:00.000Z",
  },
  {
    id: "app-002",
    jobId: "job-pd-003",
    jobTitle: "Product Designer",
    department: "Design",
    fullName: "Sofia Martinez",
    email: "sofia.martinez@email.com",
    phone: "+34-600-123-456",
    resumeUrl: "https://drive.google.com/file/d/sofia-martinez-cv",
    coverLetter:
      "Designing for B2B SaaS is what I love most. At my previous role I led the redesign of a complex ERP product that lifted NPS by 18 points. Excited by the breadth of modules at OryxOS.",
    portfolio: "https://sofiadesigns.framer.website",
    experience: "5 years",
    status: "reviewed",
    appliedAt: "2025-02-08T11:02:00.000Z",
    updatedAt: "2025-02-09T09:30:00.000Z",
  },
  {
    id: "app-003",
    jobId: "job-be-002",
    jobTitle: "Backend Engineer",
    department: "Engineering",
    fullName: "Liam Chen",
    email: "liam.chen@email.com",
    phone: "+1-555-0199",
    resumeUrl: "https://docs.google.com/document/d/liam-chen-resume",
    coverLetter:
      "I've spent the past 6 years building Node.js + TypeScript backends for multi-tenant SaaS products, including a recent Prisma-to-PostgreSQL migration. I enjoy clean data models and well-tested APIs.",
    portfolio: "https://github.com/liamchen",
    experience: "6 years",
    status: "pending",
    appliedAt: "2025-02-05T14:45:00.000Z",
    updatedAt: "2025-02-05T14:45:00.000Z",
  },
];

export function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export async function readJobs(): Promise<CareerJob[]> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: JOBS_KEY },
  });
  if (!setting || !setting.settingValue) {
    // Seed on first access
    await db.cPanelSetting.upsert({
      where: { settingKey: JOBS_KEY },
      update: {},
      create: {
        settingKey: JOBS_KEY,
        settingValue: JSON.stringify(DEFAULT_JOBS),
        settingType: "system",
      },
    });
    // Also seed applications if missing
    const appsExist = await db.cPanelSetting.findUnique({
      where: { settingKey: APPS_KEY },
    });
    if (!appsExist) {
      await db.cPanelSetting.upsert({
        where: { settingKey: APPS_KEY },
        update: {},
        create: {
          settingKey: APPS_KEY,
          settingValue: JSON.stringify(DEFAULT_APPLICATIONS),
          settingType: "system",
        },
      });
    }
    return DEFAULT_JOBS;
  }
  try {
    const parsed = JSON.parse(setting.settingValue);
    return Array.isArray(parsed) ? (parsed as CareerJob[]) : [];
  } catch {
    return [];
  }
}

export async function writeJobs(jobs: CareerJob[]): Promise<void> {
  await db.cPanelSetting.upsert({
    where: { settingKey: JOBS_KEY },
    update: { settingValue: JSON.stringify(jobs) },
    create: {
      settingKey: JOBS_KEY,
      settingValue: JSON.stringify(jobs),
      settingType: "system",
    },
  });
  appCache.delete(CPANEL_CACHE_KEY);
  appCache.delete(PUBLIC_CACHE_KEY);
}

export async function readApplications(): Promise<CareerApplication[]> {
  const setting = await db.cPanelSetting.findUnique({
    where: { settingKey: APPS_KEY },
  });
  if (!setting || !setting.settingValue) return [];
  try {
    const parsed = JSON.parse(setting.settingValue);
    return Array.isArray(parsed) ? (parsed as CareerApplication[]) : [];
  } catch {
    return [];
  }
}

export async function writeApplications(
  apps: CareerApplication[]
): Promise<void> {
  await db.cPanelSetting.upsert({
    where: { settingKey: APPS_KEY },
    update: { settingValue: JSON.stringify(apps) },
    create: {
      settingKey: APPS_KEY,
      settingValue: JSON.stringify(apps),
      settingType: "system",
    },
  });
  appCache.delete(CPANEL_CACHE_KEY);
}
