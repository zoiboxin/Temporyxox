// OryxOS seed — extra demo tenants for cpanel Tenants module
// Run: bun run prisma/seed-tenants.ts
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

interface SeedTenant {
  name: string;
  slug: string;
  plan: "starter" | "growth" | "enterprise" | "trial";
  status: "active" | "trial" | "suspended";
  industry: string;
  country: string;
  seats: number;
  customDomain?: string;
  domainStatus?: "pending" | "approved" | "rejected";
  domainRequestedAt?: string;
  domainApprovedAt?: string | null;
  domainFee?: number;
  createdAt?: string;
}

const now = Date.now();
const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();

const tenants: SeedTenant[] = [
  { name: "Horizon Enterprises", slug: "horizon-ent", plan: "enterprise", status: "active", industry: "Manufacturing", country: "United States", seats: 250, customDomain: "portal.horizon-ent.com", domainStatus: "approved", domainRequestedAt: daysAgo(40), domainApprovedAt: daysAgo(38), domainFee: 50, createdAt: daysAgo(120) },
  { name: "Apex Industries", slug: "apex-industries", plan: "growth", status: "active", industry: "Logistics", country: "Germany", seats: 75, customDomain: "crm.apex-industries.com", domainStatus: "pending", domainRequestedAt: daysAgo(5), domainApprovedAt: null, domainFee: 25, createdAt: daysAgo(85) },
  { name: "Vertex Partners", slug: "vertex-partners", plan: "growth", status: "suspended", industry: "Consulting", country: "United Kingdom", seats: 30, customDomain: "erp.vertex-partners.com", domainStatus: "rejected", domainRequestedAt: daysAgo(20), domainApprovedAt: null, domainFee: 25, createdAt: daysAgo(200) },
  { name: "BrightWave Inc", slug: "brightwave", plan: "enterprise", status: "active", industry: "Software", country: "Singapore", seats: 180, customDomain: "workspace.brightwave.io", domainStatus: "approved", domainRequestedAt: daysAgo(60), domainApprovedAt: daysAgo(58), domainFee: 50, createdAt: daysAgo(220) },
  { name: "Quantum Systems", slug: "quantum-systems", plan: "enterprise", status: "trial", industry: "Finance", country: "Switzerland", seats: 500, customDomain: "app.quantum-systems.ch", domainStatus: "pending", domainRequestedAt: daysAgo(2), domainApprovedAt: null, domainFee: 100, createdAt: daysAgo(14) },
  { name: "NexaCore Labs", slug: "nexacore", plan: "starter", status: "trial", industry: "Biotechnology", country: "Canada", seats: 25, createdAt: daysAgo(7) },
  { name: "DataFlow Inc", slug: "dataflow", plan: "growth", status: "active", industry: "Software", country: "United States", seats: 50, customDomain: "app.dataflow.io", domainStatus: "approved", domainRequestedAt: daysAgo(30), domainApprovedAt: daysAgo(28), domainFee: 25, createdAt: daysAgo(150) },
  { name: "Skyline Labs", slug: "skyline-labs", plan: "enterprise", status: "active", industry: "Research", country: "Sweden", seats: 200, createdAt: daysAgo(95) },
  { name: "Pioneer Logistics", slug: "pioneer-logistics", plan: "growth", status: "suspended", industry: "Transport", country: "UAE", seats: 60, createdAt: daysAgo(180) },
  { name: "GreenField AG", slug: "greenfield", plan: "starter", status: "active", industry: "Agriculture", country: "Netherlands", seats: 15, customDomain: "erp.greenfield.nl", domainStatus: "approved", domainRequestedAt: daysAgo(45), domainApprovedAt: daysAgo(43), domainFee: 15, createdAt: daysAgo(70) },
  { name: "Meridian Health", slug: "meridian-health", plan: "enterprise", status: "active", industry: "Healthcare", country: "Australia", seats: 320, customDomain: "portal.meridian-health.au", domainStatus: "approved", domainRequestedAt: daysAgo(90), domainApprovedAt: daysAgo(88), domainFee: 100, createdAt: daysAgo(260) },
  { name: "Cobalt Studios", slug: "cobalt-studios", plan: "starter", status: "trial", industry: "Media", country: "France", seats: 10, createdAt: daysAgo(3) },
  { name: "Atlas Retail Group", slug: "atlas-retail", plan: "growth", status: "active", industry: "Retail", country: "Japan", seats: 90, customDomain: "pos.atlas-retail.jp", domainStatus: "pending", domainRequestedAt: daysAgo(8), domainApprovedAt: null, domainFee: 25, createdAt: daysAgo(110) },
  { name: "Nimbus Cloud Co", slug: "nimbus-cloud", plan: "growth", status: "suspended", industry: "Technology", country: "Ireland", seats: 45, createdAt: daysAgo(160) },
  { name: "Zenith Capital", slug: "zenith-capital", plan: "enterprise", status: "active", industry: "Finance", country: "Hong Kong", seats: 280, customDomain: "trade.zenith-capital.hk", domainStatus: "approved", domainRequestedAt: daysAgo(75), domainApprovedAt: daysAgo(73), domainFee: 100, createdAt: daysAgo(240) },
];

// Plan pricing for revenue calculation (USD per month)
const PLAN_PRICING: Record<string, number> = {
  starter: 49,
  growth: 199,
  enterprise: 599,
  trial: 0,
};

async function main() {
  console.log("🌱 Seeding demo tenants for cpanel...");

  for (const t of tenants) {
    const settingsJson = t.customDomain
      ? JSON.stringify({
          customDomain: t.customDomain,
          domainStatus: t.domainStatus,
          domainRequestedAt: t.domainRequestedAt,
          domainApprovedAt: t.domainApprovedAt,
          domainFee: t.domainFee ?? 25,
        })
      : null;

    const pricing = PLAN_PRICING[t.plan] ?? 0;

    await db.tenant.upsert({
      where: { slug: t.slug },
      update: {
        plan: t.plan,
        status: t.status,
        industry: t.industry,
        country: t.country,
        seats: t.seats,
        settingsJson,
      },
      create: {
        name: t.name,
        slug: t.slug,
        plan: t.plan,
        status: t.status,
        industry: t.industry,
        country: t.country,
        seats: t.seats,
        timezone: "UTC",
        settingsJson,
        createdAt: t.createdAt ?? new Date().toISOString(),
      },
    });
    console.log(`  ✓ ${t.name} (${t.plan}, ${t.status}) — $${pricing}/mo`);
  }

  // Seed delete requests for the Requests page
  const suspended = await db.tenant.findMany({
    where: { status: "suspended" },
    select: { id: true, name: true, slug: true },
  });

  const deleteRequests = suspended.map((t, i) => ({
    tenantId: t.id,
    tenantName: t.name,
    slug: t.slug,
    adminEmail: `admin@${t.slug}.com`,
    plan: tenants.find((x) => x.slug === t.slug)?.plan ?? "starter",
    reason: i === 0 ? "Tenant requested account deletion — end of contract." : "Payment failed for 30+ days, tenant marked for deletion.",
    requestedAt: daysAgo(i === 0 ? 5 : 18),
    status: "pending" as const,
    gracePeriodDays: 15,
  }));

  await db.cPanelSetting.upsert({
    where: { settingKey: "tenant_delete_requests" },
    update: { settingValue: JSON.stringify(deleteRequests) },
    create: {
      settingKey: "tenant_delete_requests",
      settingValue: JSON.stringify(deleteRequests),
      settingType: "system",
    },
  });
  console.log(`  ✓ ${deleteRequests.length} delete requests seeded`);

  console.log("✅ Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
