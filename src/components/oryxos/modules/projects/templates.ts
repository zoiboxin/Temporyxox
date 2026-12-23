"use client";

// ============================================================
// Projects module — Industry template library
//
// Ready-to-use project templates for the industries where
// project management is most used. Each template ships with a
// tailored workflow (kanban stages), milestones and a starter
// task list — everything stays fully editable after creation.
//
// Used by the New Project full-page form (template step) and
// the Projects list "Templates" gallery.
// ============================================================
import {
  Banknote,
  BookOpen,
  Building2,
  ClipboardCheck,
  Factory,
  Gavel,
  GraduationCap,
  HeartPulse,
  Scale,
  ShoppingBag,
  Stethoscope,
  Target,
  Users,
  Wrench,
} from "lucide-react";
import { NEUTRAL, INFO, SUCCESS, WARNING, DANGER, PROJECTS_PURPLE, type Stage } from "./constants";

export interface TemplateTask {
  title: string;
  description?: string;
  type?: string; // task | bug | story | epic
  priority?: string; // low | medium | high | urgent
  dueInDays: number; // relative to project start
  estimate?: number; // hours
  subtasks?: string[];
}

export interface TemplateMilestone {
  title: string;
  description?: string;
  dueInDays: number;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  industry: string;
  icon: any;
  color: string;
  tagline: string;
  description: string;
  tags: string[];
  suggestedBudget?: number;
  workflow: Stage[];
  milestones: TemplateMilestone[];
  tasks: TemplateTask[];
}

const S = (id: string, label: string, color: string): Stage => ({ id, label, color });

// Reusable stage patterns
const WF_SOFTWARE: Stage[] = [
  S("backlog", "Backlog", "#6264A7"), S("todo", "To Do", NEUTRAL), S("in-progress", "In Progress", INFO),
  S("code-review", "Code Review", WARNING), S("testing", "Testing", "#008575"), S("done", "Done", SUCCESS),
];
const WF_BUILD: Stage[] = [
  S("planned", "Planned", NEUTRAL), S("permitted", "Permitted", "#6264A7"), S("in-progress", "In Progress", INFO),
  S("inspection", "Inspection", WARNING), S("blocked", "Blocked", DANGER), S("complete", "Complete", SUCCESS),
];
const WF_CREATIVE: Stage[] = [
  S("brief", "Brief", "#6264A7"), S("concept", "Concept", INFO), S("in-review", "In Review", WARNING),
  S("revision", "Revision", DANGER), S("approved", "Approved", SUCCESS),
];
const WF_OPS: Stage[] = [
  S("requested", "Requested", NEUTRAL), S("planned", "Planned", "#6264A7"), S("in-progress", "In Progress", INFO),
  S("verification", "Verification", WARNING), S("done", "Done", SUCCESS),
];
const WF_PIPELINE: Stage[] = [
  S("sourced", "Sourced", NEUTRAL), S("screening", "Screening", "#6264A7"), S("interview", "Interview", INFO),
  S("offer", "Offer", WARNING), S("hired", "Hired", SUCCESS),
];
const WF_RESEARCH: Stage[] = [
  S("proposed", "Proposed", NEUTRAL), S("approved", "Approved", "#6264A7"), S("in-progress", "In Progress", INFO),
  S("analysis", "Analysis", WARNING), S("published", "Published", SUCCESS),
];
const WF_CONTENT: Stage[] = [
  S("draft", "Draft", "#6264A7"), S("in-review", "In Review", WARNING),
  S("revision", "Revision", DANGER), S("published", "Published", SUCCESS),
];
const WF_DEFAULT: Stage[] = [
  S("todo", "To Do", NEUTRAL), S("in-progress", "In Progress", INFO),
  S("review", "Review", WARNING), S("done", "Done", SUCCESS),
];

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  // ── Software & IT ───────────────────────────────────────────
  {
    id: "software-dev",
    name: "Software Development",
    industry: "Software & IT",
    icon: Wrench,
    color: "#0078D4",
    tagline: "Agile sprint board for shipping an app or website release.",
    description:
      "End-to-end software delivery: discovery, design, build, test and release. Board follows the team's agile workflow from backlog to done.",
    tags: ["Agile", "Sprints", "QA", "Release"],
    suggestedBudget: 50000,
    workflow: WF_SOFTWARE,
    milestones: [
      { title: "Requirements sign-off", description: "Scope & user stories approved by stakeholders.", dueInDays: 14 },
      { title: "Beta release", description: "Internal beta available for testing.", dueInDays: 45 },
      { title: "Production launch", description: "Shipped to production with monitoring.", dueInDays: 75 },
    ],
    tasks: [
      { title: "Gather requirements & write user stories", dueInDays: 5, estimate: 12, priority: "high", type: "story", subtasks: ["Stakeholder interviews", "User story mapping", "Acceptance criteria"] },
      { title: "Design system & UI mockups", description: "Wireframes and high-fidelity designs for key screens.", dueInDays: 12, estimate: 20, priority: "high", type: "story" },
      { title: "Set up repository & CI/CD pipeline", dueInDays: 7, estimate: 8, priority: "medium", type: "task" },
      { title: "Build core API endpoints", dueInDays: 25, estimate: 40, priority: "high", type: "task" },
      { title: "Implement frontend screens", dueInDays: 35, estimate: 50, priority: "high", type: "task" },
      { title: "Write automated test suite", dueInDays: 50, estimate: 24, priority: "medium", type: "task" },
      { title: "Security & performance review", dueInDays: 60, estimate: 16, priority: "high", type: "task" },
      { title: "Prepare release notes & deploy", dueInDays: 72, estimate: 6, priority: "medium", type: "task" },
    ],
  },
  {
    id: "website-launch",
    name: "Website / App Launch",
    industry: "Software & IT",
    icon: Target,
    color: "#008575",
    tagline: "Launch checklist, content, SEO and go-live plan.",
    description:
      "Everything needed to take a new website or app live: content, design, SEO, analytics, QA and launch day runbook.",
    tags: ["Launch", "SEO", "QA"],
    workflow: WF_CONTENT,
    milestones: [
      { title: "Content & design freeze", dueInDays: 20 },
      { title: "QA pass complete", dueInDays: 35 },
      { title: "Go-live", dueInDays: 45 },
    ],
    tasks: [
      { title: "Sitemap & information architecture", dueInDays: 5, estimate: 6, priority: "high" },
      { title: "Write copy for all key pages", dueInDays: 15, estimate: 16, priority: "high", subtasks: ["Home", "Product", "Pricing", "About", "Contact"] },
      { title: "On-page SEO setup (meta, schema, sitemap)", dueInDays: 22, estimate: 8, priority: "medium" },
      { title: "Analytics & tracking events", dueInDays: 28, estimate: 6, priority: "medium" },
      { title: "Cross-browser & mobile QA pass", dueInDays: 35, estimate: 12, priority: "high", type: "bug" },
      { title: "DNS cutover & go-live runbook", dueInDays: 44, estimate: 4, priority: "urgent" },
    ],
  },

  // ── Construction & Engineering ──────────────────────────────
  {
    id: "construction",
    name: "Construction Project",
    industry: "Construction & Engineering",
    icon: Building2,
    color: "#D83B01",
    tagline: "Permits, procurement, build phases and inspections.",
    description:
      "Construction delivery from permits to handover. Track procurement, subcontractors, inspections and punch lists through a build-specific workflow.",
    tags: ["Permits", "Inspections", "Subcontractors"],
    suggestedBudget: 500000,
    workflow: WF_BUILD,
    milestones: [
      { title: "Permits approved", dueInDays: 30 },
      { title: "Structural completion", description: "Frame & roof complete.", dueInDays: 90 },
      { title: "Final inspection & handover", dueInDays: 150 },
    ],
    tasks: [
      { title: "Finalize drawings & engineering sign-off", dueInDays: 10, estimate: 24, priority: "high" },
      { title: "Submit permit applications", dueInDays: 15, estimate: 12, priority: "urgent" },
      { title: "Procure long-lead materials", dueInDays: 25, estimate: 16, priority: "high", subtasks: ["Steel", "Concrete", "Electrical", "HVAC"] },
      { title: "Site preparation & excavation", dueInDays: 35, estimate: 40, priority: "high" },
      { title: "Foundation pour & curing", dueInDays: 55, estimate: 40, priority: "high" },
      { title: "Structural framing", dueInDays: 85, estimate: 60, priority: "high" },
      { title: "MEP rough-in & inspections", dueInDays: 110, estimate: 50, priority: "medium" },
      { title: "Finishes & punch list", dueInDays: 140, estimate: 45, priority: "medium" },
    ],
  },

  // ── Marketing & Creative ────────────────────────────────────
  {
    id: "marketing-campaign",
    name: "Marketing Campaign",
    industry: "Marketing & Creative",
    icon: Target,
    color: "#5C2D91",
    tagline: "Creative brief → assets → approval → launch → report.",
    description:
      "Multi-channel marketing campaign: brief, creative production, approvals, scheduling, launch and performance reporting.",
    tags: ["Creative", "Channels", "KPIs"],
    suggestedBudget: 25000,
    workflow: WF_CREATIVE,
    milestones: [
      { title: "Brief & strategy approved", dueInDays: 7 },
      { title: "All assets produced", dueInDays: 21 },
      { title: "Campaign live", dueInDays: 30 },
    ],
    tasks: [
      { title: "Campaign brief & KPI targets", dueInDays: 4, estimate: 6, priority: "high" },
      { title: "Audience & channel plan", dueInDays: 8, estimate: 8, priority: "high" },
      { title: "Produce ad creatives (all formats)", dueInDays: 18, estimate: 20, priority: "high", subtasks: ["Static banners", "Video cutdowns", "Copy variants"] },
      { title: "Landing page & tracking setup", dueInDays: 22, estimate: 10, priority: "medium" },
      { title: "Schedule & launch campaigns", dueInDays: 29, estimate: 8, priority: "urgent" },
      { title: "Performance report & learnings", dueInDays: 45, estimate: 6, priority: "medium" },
    ],
  },
  {
    id: "content-production",
    name: "Content Production",
    industry: "Marketing & Creative",
    icon: BookOpen,
    color: "#6264A7",
    tagline: "Editorial pipeline: draft → review → revise → publish.",
    description:
      "Ongoing editorial calendar for blogs, video and social content with a review-and-revision pipeline.",
    tags: ["Editorial", "Reviews", "Calendar"],
    workflow: WF_CONTENT,
    milestones: [
      { title: "Editorial calendar approved", dueInDays: 7 },
      { title: "First 10 pieces published", dueInDays: 30 },
    ],
    tasks: [
      { title: "Keyword & topic research", dueInDays: 4, estimate: 6, priority: "medium" },
      { title: "Build 90-day editorial calendar", dueInDays: 7, estimate: 4, priority: "high" },
      { title: "Draft first batch of articles", dueInDays: 14, estimate: 20, priority: "high" },
      { title: "Design social snippets per piece", dueInDays: 18, estimate: 10, priority: "low" },
      { title: "Review & publish batch one", dueInDays: 25, estimate: 6, priority: "high" },
    ],
  },

  // ── Manufacturing ───────────────────────────────────────────
  {
    id: "manufacturing-npi",
    name: "Manufacturing / NPI",
    industry: "Manufacturing",
    icon: Factory,
    color: "#A4262C",
    tagline: "New product introduction: design, pilot, validate, ramp.",
    description:
      "New product introduction from design freeze through pilot run, validation and full production ramp.",
    tags: ["NPI", "Quality", "Ramp"],
    suggestedBudget: 120000,
    workflow: WF_OPS,
    milestones: [
      { title: "Design freeze", dueInDays: 20 },
      { title: "Pilot run complete", dueInDays: 60 },
      { title: "Production ramp", dueInDays: 100 },
    ],
    tasks: [
      { title: "BOM finalization & cost check", dueInDays: 10, estimate: 16, priority: "high" },
      { title: "Supplier tooling kickoff", dueInDays: 20, estimate: 24, priority: "high" },
      { title: "Pilot build (50 units)", dueInDays: 55, estimate: 40, priority: "high" },
      { title: "Quality validation & FMEA", dueInDays: 70, estimate: 24, priority: "high" },
      { title: "Line setup & operator training", dueInDays: 85, estimate: 20, priority: "medium" },
      { title: "Full ramp & yield monitoring", dueInDays: 100, estimate: 16, priority: "medium" },
    ],
  },

  // ── Education & Training ────────────────────────────────────
  {
    id: "course-launch",
    name: "Course / Training Launch",
    industry: "Education & Training",
    icon: GraduationCap,
    color: "#107C10",
    tagline: "Curriculum, materials, pilot cohort and rollout.",
    description:
      "Design and launch a training program or online course: curriculum design, content production, pilot cohort and full rollout.",
    tags: ["Curriculum", "Cohorts", "LMS"],
    workflow: WF_OPS,
    milestones: [
      { title: "Curriculum outline approved", dueInDays: 14 },
      { title: "Materials complete", dueInDays: 40 },
      { title: "First cohort starts", dueInDays: 60 },
    ],
    tasks: [
      { title: "Define learning outcomes & modules", dueInDays: 8, estimate: 8, priority: "high" },
      { title: "Write lesson plans & slides", dueInDays: 30, estimate: 30, priority: "high", subtasks: ["Module 1", "Module 2", "Module 3", "Module 4"] },
      { title: "Record video lessons", dueInDays: 42, estimate: 24, priority: "medium" },
      { title: "Set up LMS & enrollments", dueInDays: 50, estimate: 10, priority: "medium" },
      { title: "Pilot cohort feedback round", dueInDays: 75, estimate: 8, priority: "medium" },
    ],
  },

  // ── Healthcare ──────────────────────────────────────────────
  {
    id: "clinic-improvement",
    name: "Clinic Service Improvement",
    industry: "Healthcare",
    icon: Stethoscope,
    color: "#008575",
    tagline: "Patient-flow improvement with compliance checkpoints.",
    description:
      "Quality improvement initiative for a clinic or care team: map patient flow, implement changes, verify compliance and measure outcomes.",
    tags: ["Patient flow", "Compliance", "KPIs"],
    workflow: WF_OPS,
    milestones: [
      { title: "Baseline metrics captured", dueInDays: 14 },
      { title: "Changes implemented", dueInDays: 45 },
      { title: "Outcome review", dueInDays: 75 },
    ],
    tasks: [
      { title: "Map current patient journey", dueInDays: 10, estimate: 12, priority: "high" },
      { title: "Identify bottlenecks & compliance gaps", dueInDays: 18, estimate: 10, priority: "high" },
      { title: "Staff training on new protocol", dueInDays: 35, estimate: 12, priority: "medium" },
      { title: "Update documentation & checklists", dueInDays: 40, estimate: 8, priority: "medium" },
      { title: "Re-measure & publish results", dueInDays: 72, estimate: 10, priority: "high" },
    ],
  },
  {
    id: "med-device-rollout",
    name: "Medical Equipment Rollout",
    industry: "Healthcare",
    icon: HeartPulse,
    color: "#D83B01",
    tagline: "Procure, install, train and validate across sites.",
    description:
      "Roll out new medical equipment across facilities: procurement, installation, staff training and validation checkpoints.",
    tags: ["Procurement", "Training", "Sites"],
    workflow: WF_OPS,
    milestones: [
      { title: "Vendor contract signed", dueInDays: 20 },
      { title: "Flagship site live", dueInDays: 60 },
      { title: "All sites validated", dueInDays: 110 },
    ],
    tasks: [
      { title: "Requirements & vendor shortlist", dueInDays: 10, estimate: 12, priority: "high" },
      { title: "Procurement & delivery schedule", dueInDays: 25, estimate: 10, priority: "high" },
      { title: "Site readiness surveys", dueInDays: 35, estimate: 14, priority: "medium" },
      { title: "Installation & calibration", dueInDays: 70, estimate: 30, priority: "high" },
      { title: "Staff training sessions", dueInDays: 85, estimate: 16, priority: "medium" },
      { title: "Validation & sign-off per site", dueInDays: 105, estimate: 12, priority: "high" },
    ],
  },

  // ── Event Planning ──────────────────────────────────────────
  {
    id: "event-conference",
    name: "Conference / Event",
    industry: "Event Planning",
    icon: Users,
    color: "#6264A7",
    tagline: "Venue, agenda, sponsors, logistics and show day.",
    description:
      "Plan and run a conference or flagship event: venue, agenda, speakers, sponsors, marketing, logistics and show-day run of show.",
    tags: ["Venue", "Sponsors", "Run of show"],
    suggestedBudget: 80000,
    workflow: WF_OPS,
    milestones: [
      { title: "Venue & date locked", dueInDays: 30 },
      { title: "Agenda & speakers confirmed", dueInDays: 60 },
      { title: "Event day", dueInDays: 90 },
    ],
    tasks: [
      { title: "Shortlist & contract venue", dueInDays: 20, estimate: 10, priority: "urgent" },
      { title: "Confirm keynote speakers", dueInDays: 45, estimate: 8, priority: "high" },
      { title: "Sponsor prospectus & outreach", dueInDays: 50, estimate: 12, priority: "high" },
      { title: "Registration page & ticketing live", dueInDays: 55, estimate: 8, priority: "high" },
      { title: "Catering, AV & logistics plan", dueInDays: 75, estimate: 14, priority: "medium" },
      { title: "Run of show & staff briefing", dueInDays: 88, estimate: 8, priority: "urgent" },
    ],
  },

  // ── Research & Development ──────────────────────────────────
  {
    id: "research-study",
    name: "Research Study",
    industry: "Research & Development",
    icon: ClipboardCheck,
    color: "#0078D4",
    tagline: "Proposal → ethics → collection → analysis → publish.",
    description:
      "Academic or industrial research study from proposal through data collection, analysis and publication.",
    tags: ["Ethics", "Data", "Publication"],
    workflow: WF_RESEARCH,
    milestones: [
      { title: "Proposal approved", dueInDays: 21 },
      { title: "Data collection complete", dueInDays: 70 },
      { title: "Paper submitted", dueInDays: 110 },
    ],
    tasks: [
      { title: "Literature review", dueInDays: 14, estimate: 20, priority: "high" },
      { title: "Ethics application", dueInDays: 25, estimate: 10, priority: "urgent" },
      { title: "Design instruments & pilot", dueInDays: 40, estimate: 16, priority: "high" },
      { title: "Recruit participants", dueInDays: 55, estimate: 12, priority: "medium" },
      { title: "Collect & clean data", dueInDays: 75, estimate: 30, priority: "high" },
      { title: "Statistical analysis", dueInDays: 95, estimate: 20, priority: "high" },
      { title: "Write & submit manuscript", dueInDays: 108, estimate: 24, priority: "medium" },
    ],
  },

  // ── Real Estate ─────────────────────────────────────────────
  {
    id: "property-development",
    name: "Property Development",
    industry: "Real Estate",
    icon: Building2,
    color: "#605E5C",
    tagline: "Acquisition, approvals, build, lease-up.",
    description:
      "Property development pipeline: site acquisition, due diligence, approvals, construction coordination and lease-up.",
    tags: ["Due diligence", "Approvals", "Lease-up"],
    suggestedBudget: 1000000,
    workflow: WF_BUILD,
    milestones: [
      { title: "Site acquired", dueInDays: 30 },
      { title: "Approvals received", dueInDays: 75 },
      { title: "First tenants moved in", dueInDays: 180 },
    ],
    tasks: [
      { title: "Market study & site shortlist", dueInDays: 10, estimate: 16, priority: "high" },
      { title: "Due diligence (title, env., survey)", dueInDays: 25, estimate: 20, priority: "urgent" },
      { title: "Financing package", dueInDays: 40, estimate: 16, priority: "high" },
      { title: "Zoning & permit applications", dueInDays: 60, estimate: 24, priority: "high" },
      { title: "Contractor tender & award", dueInDays: 90, estimate: 20, priority: "high" },
      { title: "Marketing & pre-leasing", dueInDays: 130, estimate: 16, priority: "medium" },
    ],
  },

  // ── HR & Recruitment ────────────────────────────────────────
  {
    id: "hiring-pipeline",
    name: "Hiring Pipeline",
    industry: "HR & Recruitment",
    icon: Users,
    color: "#107C10",
    tagline: "Source → screen → interview → offer → onboard.",
    description:
      "Structured hiring drive for one or more roles: sourcing, screening, interviews, offers and onboarding, tracked as a pipeline.",
    tags: ["Sourcing", "Interviews", "Onboarding"],
    workflow: WF_PIPELINE,
    milestones: [
      { title: "Role scorecards defined", dueInDays: 7 },
      { title: "Shortlist complete", dueInDays: 21 },
      { title: "Offers accepted", dueInDays: 45 },
    ],
    tasks: [
      { title: "Write role scorecard & job ad", dueInDays: 5, estimate: 4, priority: "high" },
      { title: "Source candidates (job boards + referrals)", dueInDays: 12, estimate: 10, priority: "high", subtasks: ["LinkedIn", "Job boards", "Referrals"] },
      { title: "Phone screens", dueInDays: 20, estimate: 8, priority: "medium" },
      { title: "Panel interviews", dueInDays: 30, estimate: 12, priority: "high" },
      { title: "Reference checks & offers", dueInDays: 40, estimate: 6, priority: "urgent" },
      { title: "Onboarding plan & equipment", dueInDays: 50, estimate: 6, priority: "medium" },
    ],
  },

  // ── Finance & Audit ─────────────────────────────────────────
  {
    id: "finance-audit",
    name: "Finance Audit",
    industry: "Finance & Audit",
    icon: Banknote,
    color: "#008575",
    tagline: "Plan, fieldwork, findings, remediation.",
    description:
      "Internal or external audit cycle: planning, fieldwork, evidence gathering, findings and remediation tracking.",
    tags: ["Fieldwork", "Evidence", "Findings"],
    workflow: WF_OPS,
    milestones: [
      { title: "Audit plan approved", dueInDays: 10 },
      { title: "Fieldwork complete", dueInDays: 45 },
      { title: "Report issued", dueInDays: 60 },
    ],
    tasks: [
      { title: "Scope & risk assessment", dueInDays: 7, estimate: 10, priority: "high" },
      { title: "Request & organize evidence (PBC list)", dueInDays: 20, estimate: 12, priority: "high" },
      { title: "Test key controls", dueInDays: 40, estimate: 24, priority: "high" },
      { title: "Draft findings & recommendations", dueInDays: 52, estimate: 12, priority: "medium" },
      { title: "Management responses & final report", dueInDays: 60, estimate: 8, priority: "high" },
    ],
  },

  // ── Legal & Compliance ──────────────────────────────────────
  {
    id: "compliance-program",
    name: "Compliance Program",
    industry: "Legal & Compliance",
    icon: Scale,
    color: "#5C2D91",
    tagline: "Gap analysis, policies, training, certification.",
    description:
      "Stand up or renew a compliance program (GDPR, ISO, SOC 2, HIPAA): gap analysis, policy rollout, training and audit readiness.",
    tags: ["GDPR", "ISO", "Policies"],
    workflow: WF_OPS,
    milestones: [
      { title: "Gap analysis complete", dueInDays: 20 },
      { title: "Policies & training rolled out", dueInDays: 50 },
      { title: "Audit-ready", dueInDays: 80 },
    ],
    tasks: [
      { title: "Gap analysis against framework", dueInDays: 15, estimate: 16, priority: "high" },
      { title: "Draft & approve policy set", dueInDays: 35, estimate: 20, priority: "high", subtasks: ["Data protection", "Access control", "Incident response", "Vendor management"] },
      { title: "Company-wide training", dueInDays: 48, estimate: 10, priority: "medium" },
      { title: "Evidence collection & audit prep", dueInDays: 70, estimate: 14, priority: "high" },
      { title: "External assessment", dueInDays: 80, estimate: 10, priority: "urgent" },
    ],
  },
  {
    id: "contract-review",
    name: "Contract Review & Signature",
    industry: "Legal & Compliance",
    icon: Gavel,
    color: "#A4262C",
    tagline: "Redlines, negotiation, approval, signature.",
    description:
      "Track a contract through legal review, redlines, negotiation rounds, internal approval and signature.",
    tags: ["Redlines", "Negotiation", "Approvals"],
    workflow: WF_CREATIVE,
    milestones: [
      { title: "First redlines sent", dueInDays: 7 },
      { title: "Terms agreed", dueInDays: 21 },
      { title: "Signed", dueInDays: 30 },
    ],
    tasks: [
      { title: "Initial legal review & risk flags", dueInDays: 4, estimate: 4, priority: "high" },
      { title: "Prepare redlines", dueInDays: 8, estimate: 6, priority: "high" },
      { title: "Negotiation rounds with counterparty", dueInDays: 20, estimate: 8, priority: "medium" },
      { title: "Internal approvals & signature", dueInDays: 28, estimate: 4, priority: "high" },
    ],
  },

  // ── E-commerce & Retail ─────────────────────────────────────
  {
    id: "product-launch",
    name: "Product Launch (Retail)",
    industry: "E-commerce & Retail",
    icon: ShoppingBag,
    color: "#D83B01",
    tagline: "Sourcing, listing, inventory, campaign, launch day.",
    description:
      "Launch a new product line online or in-store: sourcing, pricing, listings, inventory, launch campaign and post-launch review.",
    tags: ["Sourcing", "Listings", "Campaign"],
    suggestedBudget: 60000,
    workflow: WF_DEFAULT,
    milestones: [
      { title: "Stock received", dueInDays: 30 },
      { title: "Store listings live", dueInDays: 40 },
      { title: "Launch day", dueInDays: 50 },
    ],
    tasks: [
      { title: "Finalize suppliers & MOQs", dueInDays: 10, estimate: 10, priority: "high" },
      { title: "Set pricing & margin model", dueInDays: 15, estimate: 6, priority: "high" },
      { title: "Product photography & listings", dueInDays: 35, estimate: 14, priority: "high" },
      { title: "Inventory plan & fulfillment test", dueInDays: 42, estimate: 8, priority: "medium" },
      { title: "Launch campaign & promos", dueInDays: 48, estimate: 10, priority: "urgent" },
      { title: "Post-launch sales review", dueInDays: 65, estimate: 4, priority: "low" },
    ],
  },

  // ── Operations / PMO ────────────────────────────────────────
  {
    id: "process-improvement",
    name: "Process Improvement (Ops)",
    industry: "Operations & PMO",
    icon: ClipboardCheck,
    color: "#605E5C",
    tagline: "Map, pilot, measure, roll out across teams.",
    description:
      "Cross-team process improvement initiative: map the current process, pilot a better one, measure results and roll out.",
    tags: ["Lean", "KPIs", "Rollout"],
    workflow: WF_OPS,
    milestones: [
      { title: "Current-state map approved", dueInDays: 14 },
      { title: "Pilot results reviewed", dueInDays: 45 },
      { title: "Company-wide rollout", dueInDays: 75 },
    ],
    tasks: [
      { title: "Interview teams & map current process", dueInDays: 10, estimate: 14, priority: "high" },
      { title: "Define target KPIs", dueInDays: 15, estimate: 6, priority: "high" },
      { title: "Design future-state process", dueInDays: 25, estimate: 12, priority: "high" },
      { title: "Pilot with one team", dueInDays: 45, estimate: 16, priority: "medium" },
      { title: "Document playbooks & train", dueInDays: 65, estimate: 12, priority: "medium" },
      { title: "Roll out & monitor KPIs", dueInDays: 80, estimate: 10, priority: "high" },
    ],
  },
];

/** Industries covered (for filter chips) */
export const TEMPLATE_INDUSTRIES: string[] = Array.from(
  new Set(PROJECT_TEMPLATES.map((t) => t.industry))
);

/** Turn template data + a start date into API-ready seed payloads */
export function buildSeedPayload(t: ProjectTemplate, startDate?: string | null) {
  const base = startDate ? new Date(`${startDate}T00:00:00`) : new Date();
  if (isNaN(base.getTime())) base.setTime(Date.now());
  const ymd = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const plus = (n: number) => {
    const x = new Date(base);
    x.setDate(x.getDate() + n);
    return x;
  };
  return {
    milestones: t.milestones.map((m) => ({
      title: m.title,
      description: m.description || null,
      dueDate: ymd(plus(m.dueInDays)),
      status: "planned",
    })),
    tasks: t.tasks.map((task, i) => ({
      title: task.title,
      description: task.description || null,
      type: task.type || "task",
      priority: task.priority || "medium",
      // Start every seeded task in the template workflow's FIRST stage so
      // the tasks appear in the correct kanban column immediately
      // (e.g. "Sourced" for the hiring pipeline, not the default "todo").
      status: t.workflow[0]?.id || "todo",
      dueDate: ymd(plus(task.dueInDays)),
      estimate: task.estimate ?? null,
      estimatedHours: task.estimate ?? null,
      order: i,
      subtasks: task.subtasks || null,
    })),
  };
}
