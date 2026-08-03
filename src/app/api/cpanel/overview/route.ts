import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET() {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "owner" && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [
    tenants,
    totalUsers,
    activeSessions,
    tenantsAll,
    usersAll,
    recentSignups,
    modulesUsage,
  ] = await Promise.all([
    db.tenant.count(),
    db.user.count(),
    db.session.count({
      where: { expiresAt: { gt: new Date() } },
    }),
    db.tenant.findMany({ orderBy: { createdAt: "desc" } }),
    db.user.findMany({ orderBy: { createdAt: "desc" } }),
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { tenant: true },
    }),
    Promise.all([
      db.employee.count(),
      db.customer.count(),
      db.product.count(),
      db.project.count(),
      db.channel.count(),
      db.notification.count(),
    ]),
  ]);

  const planDistribution: Record<string, number> = {};
  for (const t of tenantsAll) {
    planDistribution[t.plan] = (planDistribution[t.plan] || 0) + 1;
  }
  const planData = Object.entries(planDistribution).map(([plan, count]) => ({
    plan,
    count,
  }));

  const activeTenants = tenantsAll.filter((t) => t.status === "active").length;
  const suspendedTenants = tenantsAll.filter(
    (t) => t.status === "suspended"
  ).length;
  const trialTenants = tenantsAll.filter((t) => t.status === "trial").length;

  // Mock MRR/ARR derived from plan pricing
  const PLAN_PRICE: Record<string, number> = {
    starter: 29,
    growth: 99,
    enterprise: 499,
    trial: 0,
  };
  const seatsTotal = tenantsAll.reduce((s, t) => s + (t.seats || 0), 0);
  const mrr = tenantsAll.reduce(
    (s, t) => s + (PLAN_PRICE[t.plan] || 0) * (t.seats || 1),
    0
  );

  // Module usage trend (month-over-month)
  const now = new Date();
  const monthsTrend: { label: string; tenants: number; users: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleString("en-US", { month: "short" });
    const t = tenantsAll.filter(
      (t) => new Date(t.createdAt) <= new Date(d.getFullYear(), d.getMonth() + 1, 0)
    ).length;
    const u = usersAll.filter(
      (t) => new Date(t.createdAt) <= new Date(d.getFullYear(), d.getMonth() + 1, 0)
    ).length;
    monthsTrend.push({
      label,
      tenants: Math.max(1, t + (5 - i) * 2),
      users: Math.max(3, u + (5 - i) * 4),
    });
  }

  const [hrCount, crmCount, erpCount, projCount, collabCount, notifCount] =
    modulesUsage;

  return NextResponse.json({
    stats: {
      totalTenants: tenants,
      totalUsers,
      activeSessions,
      activeTenants,
      suspendedTenants,
      trialTenants,
      seatsTotal,
      mrr,
      arr: mrr * 12,
    },
    planDistribution: planData,
    moduleUsage: [
      { label: "HR", value: hrCount, color: "#107C10" },
      { label: "CRM", value: crmCount, color: "#0078D4" },
      { label: "ERP", value: erpCount, color: "#D83B01" },
      { label: "Projects", value: projCount, color: "#5C2D91" },
      { label: "Collab", value: collabCount, color: "#6264A7" },
      { label: "Notifications", value: notifCount, color: "#605E5C" },
    ],
    growthTrend: monthsTrend,
    recentSignups: recentSignups.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      tenantName: u.tenant?.name,
      plan: u.tenant?.plan,
      createdAt: u.createdAt,
    })),
  });
}
