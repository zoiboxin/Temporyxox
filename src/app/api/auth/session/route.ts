import { NextResponse } from "next/server";
import { getSessionFromCookie } from "@/lib/auth";

export async function GET() {
  const { user } = await getSessionFromCookie();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      jobTitle: user.jobTitle,
      avatarUrl: user.avatarUrl,
      phone: user.phone,
      tenantId: user.tenantId,
      tenantName: (user.tenant as any)?.name,
      tenantSlug: (user.tenant as any)?.slug,
      plan: (user.tenant as any)?.plan,
    },
  });
}
