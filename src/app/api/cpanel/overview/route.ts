import { NextResponse } from "next/server";
import { checkAllServices } from "@/lib/api-gateway";
import { db } from "@/lib/db";

// GET /api/cpanel/overview — Platform stats
export async function GET() {
  try {
    const [tenants, users] = await Promise.all([
      db.tenant.count(),
      db.user.count(),
    ]);

    const services = await checkAllServices();

    return NextResponse.json({
      stats: {
        totalTenants: tenants,
        activeTenants: tenants,
        totalUsers: users,
        totalModules: 17,
        activeModules: 17,
        securityScore: "A+",
      },
      services,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
