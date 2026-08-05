"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Smartphone,
  Monitor,
  Tablet,
  Globe,
  Eye,
  EyeOff,
  KeyRound,
  Fingerprint,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  RefreshCw,
  Download,
  Activity,
  UserX,
  LogOut,
} from "lucide-react";
import { ModuleHeader, StatCard, OFFICE } from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";

interface SecurityItem {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
  icon: any;
  severity: "high" | "medium" | "low";
}

interface Session {
  id: string;
  device: "desktop" | "mobile" | "tablet";
  browser: string;
  os: string;
  ip: string;
  location: string;
  lastActive: string;
  current: boolean;
}

interface AuditLog {
  id: string;
  action: string;
  user: string;
  ip: string;
  timestamp: string;
  status: "success" | "failed" | "warning";
  details: string;
}

interface Threat {
  id: string;
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  source: string;
  blocked: boolean;
  timestamp: string;
}

const initialChecklist: SecurityItem[] = [
  {
    id: "2fa",
    label: "Two-Factor Authentication",
    description: "Require a second factor for all sign-ins.",
    enabled: true,
    icon: Fingerprint,
    severity: "high",
  },
  {
    id: "password-policy",
    label: "Strong Password Policy",
    description: "Min 12 chars, mixed case, numbers, symbols.",
    enabled: true,
    icon: KeyRound,
    severity: "high",
  },
  {
    id: "session-timeout",
    label: "Session Timeout",
    description: "Auto sign-out after 30 minutes of inactivity.",
    enabled: true,
    icon: Clock,
    severity: "medium",
  },
  {
    id: "ip-allowlist",
    label: "IP Allowlist",
    description: "Only allow sign-in from trusted IPs.",
    enabled: false,
    icon: Globe,
    severity: "medium",
  },
  {
    id: "device-mgmt",
    label: "Device Management",
    description: "Require approval for new devices.",
    enabled: true,
    icon: Smartphone,
    severity: "medium",
  },
  {
    id: "audit-log",
    label: "Audit Logging",
    description: "Track all admin & sensitive actions.",
    enabled: true,
    icon: Activity,
    severity: "high",
  },
  {
    id: "encryption",
    label: "Encryption at Rest",
    description: "AES-256 encryption for stored data.",
    enabled: true,
    icon: Lock,
    severity: "high",
  },
  {
    id: "anomaly-detection",
    label: "Anomaly Detection",
    description: "AI-powered sign-in behavior monitoring.",
    enabled: false,
    icon: ShieldAlert,
    severity: "low",
  },
];

const mockSessions: Session[] = [
  {
    id: "s1",
    device: "desktop",
    browser: "Chrome 121",
    os: "macOS Sonoma",
    ip: "203.0.113.42",
    location: "Dubai, UAE",
    lastActive: "2025-12-09T09:15:00Z",
    current: true,
  },
  {
    id: "s2",
    device: "mobile",
    browser: "Safari Mobile",
    os: "iOS 18.1",
    ip: "203.0.113.108",
    location: "Dubai, UAE",
    lastActive: "2025-12-08T22:40:00Z",
    current: false,
  },
  {
    id: "s3",
    device: "desktop",
    browser: "Edge 121",
    os: "Windows 11",
    ip: "198.51.100.7",
    location: "London, UK",
    lastActive: "2025-12-07T14:25:00Z",
    current: false,
  },
  {
    id: "s4",
    device: "tablet",
    browser: "Safari",
    os: "iPadOS 18",
    ip: "203.0.113.42",
    location: "Dubai, UAE",
    lastActive: "2025-12-05T19:10:00Z",
    current: false,
  },
];

const mockAuditLog: AuditLog[] = [
  { id: "l1", action: "Sign in", user: "aisha@oryxos.io", ip: "203.0.113.42", timestamp: "2025-12-09T09:15:00Z", status: "success", details: "Successful sign-in from Chrome on macOS" },
  { id: "l2", action: "Update billing", user: "aisha@oryxos.io", ip: "203.0.113.42", timestamp: "2025-12-09T08:50:00Z", status: "success", details: "Updated payment method" },
  { id: "l3", action: "Failed sign-in", user: "unknown@oryxos.io", ip: "45.83.221.10", timestamp: "2025-12-08T23:12:00Z", status: "failed", details: "Incorrect password (3 attempts)" },
  { id: "l4", action: "Add team member", user: "admin@oryxos.io", ip: "203.0.113.42", timestamp: "2025-12-08T16:00:00Z", status: "success", details: "Invited bilal@oryxos.io" },
  { id: "l5", action: "Remove user", user: "admin@oryxos.io", ip: "203.0.113.42", timestamp: "2025-12-07T11:30:00Z", status: "warning", details: "Removed inactive user ex-employee@oryxos.io" },
  { id: "l6", action: "API key generated", user: "aisha@oryxos.io", ip: "203.0.113.42", timestamp: "2025-12-06T14:45:00Z", status: "success", details: "Generated API key for integration" },
  { id: "l7", action: "Settings change", user: "admin@oryxos.io", ip: "198.51.100.7", timestamp: "2025-12-05T10:20:00Z", status: "success", details: "Enabled 2FA requirement" },
  { id: "l8", action: "Failed sign-in", user: "aisha@oryxos.io", ip: "45.83.221.10", timestamp: "2025-12-04T03:15:00Z", status: "failed", details: "Anomalous location blocked" },
];

const mockThreats: Threat[] = [
  { id: "t1", type: "Brute-force attempt", severity: "high", source: "45.83.221.10", blocked: true, timestamp: "2025-12-08T23:12:00Z" },
  { id: "t2", type: "Anomalous sign-in", severity: "medium", source: "198.51.100.7", blocked: true, timestamp: "2025-12-04T03:15:00Z" },
  { id: "t3", type: "Suspicious API call", severity: "low", source: "203.0.113.42", blocked: false, timestamp: "2025-12-06T14:45:00Z" },
  { id: "t4", type: "Phishing link click", severity: "critical", source: "Email gateway", blocked: true, timestamp: "2025-12-02T09:30:00Z" },
];

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const SEVERITY_COLORS: Record<string, string> = {
  low: "#605E5C",
  medium: "#FFB900",
  high: "#D83B01",
  critical: "#A4262C",
};

export function SecurityCenterModule() {
  const [checklist, setChecklist] = useState<SecurityItem[]>(initialChecklist);
  const [sessions, setSessions] = useState<Session[]>(mockSessions);
  const [auditLog] = useState<AuditLog[]>(mockAuditLog);
  const [threats] = useState<Threat[]>(mockThreats);

  const score = useMemo(() => {
    const weights: Record<string, number> = { high: 20, medium: 12, low: 8 };
    let total = 0;
    let earned = 0;
    checklist.forEach((item) => {
      total += weights[item.severity];
      if (item.enabled) earned += weights[item.severity];
    });
    return total > 0 ? Math.round((earned / total) * 100) : 0;
  }, [checklist]);

  const toggleItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((i) => (i.id === id ? { ...i, enabled: !i.enabled } : i))
    );
    const item = checklist.find((i) => i.id === id);
    toast.success(`${item?.label} ${item?.enabled ? "disabled" : "enabled"}`, {
      description: item?.enabled ? "Security score may decrease." : "Security posture improved.",
    });
  };

  const revokeSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    toast.success("Session revoked");
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={Shield}
        accent={OFFICE.purple}
        title="Security Center"
        description="Monitor security posture, manage sessions and review audit logs."
        actions={
          <Button
            variant="outline"
            className="rounded-[4px] border-[#EDEBE9]"
            onClick={() => toast.success("Security report exported")}
          >
            <Download className="h-4 w-4" /> Export Report
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
        {/* Score gauge */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="flex flex-col items-center p-6">
            <SecurityGauge score={score} />
            <div className="mt-3 text-center">
              <div
                className="text-sm font-semibold uppercase tracking-wide"
                style={{ color: OFFICE.muted }}
              >
                Security Score
              </div>
              <div
                className="mt-1 text-xs text-muted-foreground"
                style={{ color: OFFICE.muted }}
              >
                {score >= 80
                  ? "Excellent posture"
                  : score >= 60
                  ? "Good — some improvements"
                  : "Needs attention"}
              </div>
            </div>
            <div className="mt-4 grid w-full grid-cols-3 gap-2">
              <div className="rounded-[4px] bg-[#DFF6DD] p-2 text-center">
                <div className="text-lg font-bold text-[#107C10]">
                  {checklist.filter((i) => i.enabled).length}
                </div>
                <div className="text-[10px] uppercase text-[#107C10]">Active</div>
              </div>
              <div className="rounded-[4px] bg-[#FFF4CE] p-2 text-center">
                <div className="text-lg font-bold text-[#806B00]">
                  {checklist.filter((i) => !i.enabled && i.severity === "medium").length}
                </div>
                <div className="text-[10px] uppercase text-[#806B00]">Pending</div>
              </div>
              <div className="rounded-[4px] bg-[#FDE7E9] p-2 text-center">
                <div className="text-lg font-bold text-[#A4262C]">
                  {checklist.filter((i) => !i.enabled && i.severity === "high").length}
                </div>
                <div className="text-[10px] uppercase text-[#A4262C]">At Risk</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Checklist */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <ShieldCheck className="h-4 w-4 text-[#5C2D91]" /> Security Checklist
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-3">
            {checklist.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-3"
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-[4px]"
                    )}
                    style={{
                      backgroundColor: item.enabled
                        ? `${OFFICE.success}15`
                        : `${SEVERITY_COLORS[item.severity]}15`,
                    }}
                  >
                    <Icon
                      className="h-4 w-4"
                      style={{
                        color: item.enabled ? OFFICE.success : SEVERITY_COLORS[item.severity],
                      }}
                    />
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium" style={{ color: OFFICE.text }}>
                        {item.label}
                      </span>
                      <Badge
                        variant="secondary"
                        className="rounded-[3px] text-[10px]"
                        style={{
                          backgroundColor: `${SEVERITY_COLORS[item.severity]}15`,
                          color: SEVERITY_COLORS[item.severity],
                        }}
                      >
                        {item.severity}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                  <Switch checked={item.enabled} onCheckedChange={() => toggleItem(item.id)} />
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Threats row */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={ShieldAlert}
          label="Threats Blocked (30d)"
          value={threats.filter((t) => t.blocked).length}
          accent={OFFICE.danger}
        />
        <StatCard
          icon={AlertTriangle}
          label="Open Threats"
          value={threats.filter((t) => !t.blocked).length}
          accent={OFFICE.warning}
        />
        <StatCard
          icon={CheckCircle2}
          label="Active Sessions"
          value={sessions.length}
          accent={OFFICE.primary}
        />
        <StatCard
          icon={Activity}
          label="Audit Events (7d)"
          value={auditLog.length}
          accent={OFFICE.teal}
        />
      </div>

      {/* Active Sessions */}
      <Card className="mt-4 rounded-[4px] border-[#EDEBE9]">
        <CardHeader className="flex flex-row items-center justify-between p-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
            <Monitor className="h-4 w-4 text-[#0078D4]" /> Active Sessions
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            className="rounded-[4px]"
            onClick={() => {
              setSessions((prev) => prev.filter((s) => s.current));
              toast.success("Revoked all other sessions");
            }}
          >
            <LogOut className="h-3.5 w-3.5" /> Revoke All Others
          </Button>
        </CardHeader>
        <CardContent className="p-3">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Device</th>
                  <th className="px-3 py-2 font-medium">Browser</th>
                  <th className="px-3 py-2 font-medium">IP Address</th>
                  <th className="px-3 py-2 font-medium">Location</th>
                  <th className="px-3 py-2 font-medium">Last Active</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => {
                  const DeviceIcon = s.device === "desktop" ? Monitor : s.device === "mobile" ? Smartphone : Tablet;
                  return (
                    <tr
                      key={s.id}
                      className="border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]"
                    >
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <DeviceIcon className="h-4 w-4 text-[#605E5C]" />
                          <span className="text-xs">{s.os}</span>
                          {s.current ? (
                            <Badge variant="secondary" className="rounded-[3px] bg-[#DFF6DD] text-[10px] text-[#107C10]">
                              Current
                            </Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs">{s.browser}</td>
                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{s.ip}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1 text-xs">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          {s.location}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">
                        {timeAgo(s.lastActive)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {s.current ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-[4px] text-[#A4262C]"
                            onClick={() => revokeSession(s.id)}
                          >
                            <UserX className="h-3.5 w-3.5" /> Revoke
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Threat indicators + Audit log */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <ShieldAlert className="h-4 w-4 text-[#A4262C]" /> Threat Indicators
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-3">
            {threats.map((t) => (
              <div
                key={t.id}
                className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-2"
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${SEVERITY_COLORS[t.severity]}15` }}
                >
                  {t.blocked ? (
                    <XCircle className="h-4 w-4" style={{ color: SEVERITY_COLORS[t.severity] }} />
                  ) : (
                    <AlertTriangle className="h-4 w-4" style={{ color: SEVERITY_COLORS[t.severity] }} />
                  )}
                </span>
                <div className="flex-1">
                  <div className="text-sm font-medium" style={{ color: OFFICE.text }}>
                    {t.type}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    From {t.source} • {timeAgo(t.timestamp)}
                  </div>
                </div>
                <Badge
                  variant="secondary"
                  className="rounded-[3px]"
                  style={{
                    backgroundColor: t.blocked ? "#DFF6DD" : "#FFF4CE",
                    color: t.blocked ? "#107C10" : "#806B00",
                  }}
                >
                  {t.blocked ? "Blocked" : "Open"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="flex flex-row items-center justify-between p-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold" style={{ color: OFFICE.text }}>
              <Activity className="h-4 w-4 text-[#5C2D91]" /> Audit Log
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-[4px]"
              onClick={() => toast.success("Audit log refreshed")}
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="max-h-96 space-y-1 overflow-y-auto p-3">
            {auditLog.map((l) => (
              <div
                key={l.id}
                className="flex items-start gap-3 rounded-[4px] p-2 hover:bg-[#FAF9F8]"
              >
                <span
                  className="mt-1 h-2 w-2 flex-shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      l.status === "success"
                        ? OFFICE.success
                        : l.status === "failed"
                        ? OFFICE.danger
                        : OFFICE.warning,
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium" style={{ color: OFFICE.text }}>
                      {l.action}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{timeAgo(l.timestamp)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{l.details}</div>
                  <div className="text-[10px] text-muted-foreground">
                    {l.user} • {l.ip}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Circular SVG Score Gauge
// ────────────────────────────────────────────────────────────────────────────
function SecurityGauge({ score }: { score: number }) {
  const radius = 70;
  const stroke = 12;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color =
    score >= 80 ? OFFICE.success : score >= 60 ? OFFICE.warning : OFFICE.danger;

  return (
    <div className="relative h-44 w-44">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="#EDEBE9"
          strokeWidth={stroke}
        />
        <motion.circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="text-4xl font-bold"
          style={{ color }}
        >
          {score}
        </motion.div>
        <div className="text-xs uppercase tracking-wide text-muted-foreground">/ 100</div>
      </div>
    </div>
  );
}
