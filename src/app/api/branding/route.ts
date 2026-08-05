import { NextResponse } from "next/server";

// GET /api/branding — Returns app branding settings
export async function GET() {
  return NextResponse.json({
    success: true,
    settings: {
      app_name: "ORYXOS",
      app_description: "All-in-one SaaS platform with CRM, HRM, project management, and more.",
      logo_url: "",
      favicon_url: "/favicon.ico",
    },
  });
}
