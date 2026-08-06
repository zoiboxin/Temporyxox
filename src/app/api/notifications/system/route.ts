import { NextResponse } from "next/server";

// Mock system notifications — non-persistent, contextual to the OryxOS workspace.
const SYSTEM_NOTIFICATIONS = [
  {
    id: "sys-1",
    type: "deployment",
    severity: "success",
    title: "Deployment succeeded",
    body: "v2.4.0 was deployed to production by Elena Petrova.",
    at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    module: "Automation",
    actionUrl: "/deployments/2025-08-15-0900",
  },
  {
    id: "sys-2",
    type: "incident",
    severity: "warning",
    title: "API latency spike detected",
    body: "p95 latency on /api/orders exceeded 800ms for 6 minutes. Auto-rollback triggered.",
    at: new Date(Date.now() - 1000 * 60 * 22).toISOString(),
    module: "Security Center",
    actionUrl: "/incidents/INC-2025-018",
  },
  {
    id: "sys-3",
    type: "security",
    severity: "info",
    title: "New sign-in from Chrome on macOS",
    body: "Aisha Khan signed in from Dubai, UAE at 09:14 GST.",
    at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    module: "Security Center",
    actionUrl: "/security/activity",
  },
  {
    id: "sys-4",
    type: "backup",
    severity: "success",
    title: "Nightly backup completed",
    body: "12.4 GB snapshot saved to off-site storage. Retention: 30 days.",
    at: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    module: "Settings",
    actionUrl: "/settings/backup",
  },
  {
    id: "sys-5",
    type: "billing",
    severity: "info",
    title: "Invoice ready: August 2025",
    body: "Your monthly subscription invoice for $1,420.00 is now available.",
    at: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    module: "Finance",
    actionUrl: "/finance/invoices/INV-2025-008",
  },
  {
    id: "sys-6",
    type: "maintenance",
    severity: "warning",
    title: "Scheduled maintenance window",
    body: "Platform will be in read-only mode on Saturday 02:00–02:30 GST for database upgrades.",
    at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    module: "Settings",
    actionUrl: "/settings/maintenance",
  },
  {
    id: "sys-7",
    type: "quota",
    severity: "info",
    title: "Storage at 32% utilization",
    body: "Workspace storage: 6.4 GB / 20 GB. Consider archiving old files.",
    at: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
    module: "Workspace",
    actionUrl: "/workspace/documents",
  },
  {
    id: "sys-8",
    type: "incident",
    severity: "critical",
    title: "Failed login attempts blocked",
    body: "12 failed sign-in attempts on user 'admin' from IP 203.0.113.42 — IP blocked for 1h.",
    at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    module: "Security Center",
    actionUrl: "/security/activity",
  },
];

export async function GET() {
  // Simulate network latency
  await new Promise((r) => setTimeout(r, 250));
  return NextResponse.json({ items: SYSTEM_NOTIFICATIONS });
}
