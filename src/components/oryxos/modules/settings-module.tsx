"use client";

import * as React from "react";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/lib/api-client";
import { useAppStore, type SettingsSubTab } from "@/stores/app-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import {
  Settings as SettingsIcon,
  User,
  Building2,
  Bell,
  Shield,
  Palette,
  Mail,
  Phone,
  Briefcase,
  MapPin,
  Globe,
  Clock,
  Check,
  Smartphone,
  Monitor,
  Moon,
  Sun,
  Laptop,
  Lock,
  KeyRound,
  Smartphone as SmartphoneIcon,
  LogOut,
  Eye,
  EyeOff,
  Loader2,
  Camera,
  Crown,
  Users,
  Languages,
  CheckCircle2,
  AlertCircle,
  Archive,
  CreditCard,
  Database,
  Download,
  FileDown,
  HardDrive,
  Receipt,
  RotateCcw,
  Server,
  Sparkles,
  Trash2,
  UserPlus,
  // Marketplace icons
  Crown as CrownIcon,
  Star,
  Package,
  ShoppingCart,
  Target,
  Wallet,
  FileText,
  MessageSquare,
  TrendingUp,
  CheckSquare,
  Wrench,
  ClipboardList,
  Plus,
  Minus,
  X,
  Zap,
  Scale,
  Calendar,
  Layers,
  StickyNote,
  Box,
  UserCheck,
  BookUser,
  Activity,
  ArrowRight,
} from "lucide-react";
import { PLAN_LABELS } from "@/lib/modules";

const SETTINGS_ACCENT = "#605E5C";

const COUNTRIES = [
  "Qatar",
  "United Arab Emirates",
  "Saudi Arabia",
  "Kuwait",
  "Bahrain",
  "Oman",
  "Egypt",
  "Jordan",
  "United States",
  "United Kingdom",
  "Germany",
  "France",
  "Singapore",
  "Japan",
  "Australia",
];

const TIMEZONES = [
  "UTC",
  "Asia/Qatar",
  "Asia/Dubai",
  "Asia/Riyadh",
  "Asia/Kuwait",
  "Asia/Bahrain",
  "Asia/Muscat",
  "Africa/Cairo",
  "Asia/Amman",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
];

const INDUSTRIES = [
  "Technology",
  "Finance",
  "Healthcare",
  "Education",
  "Manufacturing",
  "Retail",
  "Real Estate",
  "Construction",
  "Media",
  "Government",
  "Non-profit",
  "Other",
];

function initialsOf(name?: string) {
  if (!name) return "U";
  return name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// ============ Main Module ============
export function SettingsModule() {
  const { settingsSubTab, setSettingsSubTab } = useAppStore();

  const { data, isLoading } = useQuery({
    queryKey: ["auth-profile"],
    queryFn: () => api.get<{ item: any }>("/api/auth/profile"),
  });

  const profile = data?.item;

  const subTabs: { id: SettingsSubTab; label: string; icon: any }[] = [
    { id: "system", label: "System", icon: Server },
    { id: "configuration", label: "Configuration", icon: SettingsIcon },
    { id: "users", label: "Users", icon: Users },
    { id: "roles", label: "Roles", icon: Shield },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "backup", label: "Backup", icon: Database },
    { id: "upgrade", label: "Upgrade", icon: Crown },
  ];

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-[4px]"
          style={{ backgroundColor: `${SETTINGS_ACCENT}15` }}
        >
          <SettingsIcon className="h-5 w-5" style={{ color: SETTINGS_ACCENT }} />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage your account, workspace, and preferences
          </p>
        </div>
      </div>

      {/* Sub-navigation pills (mirrors sidebar submenu) */}
      <div className="mb-4 flex flex-wrap gap-1.5 border-b border-border pb-3">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const isActive = settingsSubTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSettingsSubTab(t.id)}
              className={`flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div>
        {isLoading ? (
          <Card className="rounded-[4px]">
            <CardContent className="p-6">
              <div className="space-y-3">
                <Skeleton className="h-8 w-48 rounded-[4px]" />
                <Skeleton className="h-4 w-32 rounded-[4px]" />
                <div className="mt-4 grid gap-3">
                  <Skeleton className="h-16 w-full rounded-[4px]" />
                  <Skeleton className="h-16 w-full rounded-[4px]" />
                  <Skeleton className="h-16 w-full rounded-[4px]" />
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {settingsSubTab === "system" && <SystemPage profile={profile} />}
            {settingsSubTab === "configuration" && (
              <ConfigurationPage profile={profile} />
            )}
            {settingsSubTab === "users" && <UsersPage />}
            {settingsSubTab === "roles" && <RolesPage />}
            {settingsSubTab === "appearance" && <AppearanceTab />}
            {settingsSubTab === "backup" && <BackupPage />}
            {settingsSubTab === "upgrade" && <UpgradePage profile={profile} />}
          </>
        )}
      </div>
    </div>
  );
}

// ============ System Page ============
function SystemPage({ profile }: { profile?: any }) {
  const tenant = profile?.tenant;
  const plan = PLAN_LABELS[tenant?.plan || "starter"] || PLAN_LABELS.starter;

  return (
    <div className="space-y-4">
      {/* Reuse existing WorkspaceTab content for tenant overview + details + plan */}
      <WorkspaceTab profile={profile} />

      {/* System Health */}
      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">System Health</CardTitle>
          <p className="text-xs text-muted-foreground">
            Real-time status of platform services
          </p>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <HealthBox label="API Gateway" status="operational" />
            <HealthBox label="Database" status="operational" />
            <HealthBox label="Realtime" status="operational" />
            <HealthBox label="Background Jobs" status="degraded" />
          </div>
        </CardContent>
      </Card>

      {/* Storage Usage */}
      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Storage Usage</CardTitle>
          <p className="text-xs text-muted-foreground">
            Storage consumption across your workspace
          </p>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          <StorageRow label="Files &amp; Documents" used="4.2 GB" total="10 GB" value={42} />
          <StorageRow label="Database" used="1.8 GB" total="5 GB" value={36} />
          <StorageRow label="Media Library" used="2.1 GB" total="10 GB" value={21} />
          <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
            <span className="font-medium">Total Used</span>
            <span className="font-semibold">
              {plan.label} plan · 8.1 / 25 GB
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function HealthBox({
  label,
  status,
}: {
  label: string;
  status: "operational" | "degraded" | "down";
}) {
  const colors = {
    operational: { dot: "#107C10", bg: "#DFF6DD", text: "#107C10", label: "Operational" },
    degraded: { dot: "#FFB900", bg: "#FFF4CE", text: "#926300", label: "Degraded" },
    down: { dot: "#D83B01", bg: "#FDE7E9", text: "#D83B01", label: "Down" },
  } as const;
  const c = colors[status];
  return (
    <div className="rounded-[4px] border border-border p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium">{label}</span>
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.dot }} />
      </div>
      <div
        className="mt-2 inline-block rounded-[4px] px-2 py-0.5 text-[10px] font-semibold"
        style={{ backgroundColor: c.bg, color: c.text }}
      >
        {c.label}
      </div>
    </div>
  );
}

function StorageRow({
  label,
  used,
  total,
  value,
}: {
  label: string;
  used: string;
  total: string;
  value: number;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">
          {used} / {total}
        </span>
      </div>
      <Progress value={value} className="h-2 rounded-[4px]" />
    </div>
  );
}

// ============ Configuration Page ============
type ConfigTab = "organization" | "regional" | "temporal" | "billing" | "notifications" | "branding" | "security" | "profile" | "delete";

const CONFIG_TABS: { key: ConfigTab; label: string; icon: React.ElementType; description: string }[] = [
  { key: "profile", label: "Profile", icon: User, description: "Personal information" },
  { key: "organization", label: "Organization", icon: Building2, description: "Company identity" },
  { key: "regional", label: "Regional", icon: Globe, description: "Country, currency, locale" },
  { key: "temporal", label: "Temporal", icon: Calendar, description: "Timezone & formats" },
  { key: "billing", label: "Billing & Invoice", icon: FileText, description: "Tax & invoice config" },
  { key: "notifications", label: "Notifications", icon: Bell, description: "Email & push alerts" },
  { key: "branding", label: "Branding", icon: Palette, description: "Colors & styling" },
  { key: "security", label: "Security", icon: Shield, description: "2FA & password policy" },
  { key: "delete", label: "Delete", icon: Trash2, description: "Retention & purge" },
];

function ConfigurationPage({ profile }: { profile?: any }) {
  const [configTab, setConfigTab] = useState<ConfigTab>("profile");
  const [saving, setSaving] = useState(false);

  // Regional settings
  const [regional, setRegional] = useState({
    country: "Qatar",
    currency: "QAR",
    currencySymbol: "ر.ق",
    dialingCode: "+974",
    locale: "ar-QA",
    language: "Arabic",
    numberFormat: "1,234.56",
    measurementSystem: "Metric",
  });

  // Temporal settings
  const [temporal, setTemporal] = useState({
    timezone: "Asia/Qatar",
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    calendarStartDay: "Sunday",
    fiscalYearStart: "January",
  });

  // Billing settings
  const [billing, setBilling] = useState({
    invoicePrefix: "INV-",
    invoiceNextNumber: "1001",
    quotationPrefix: "QT-",
    quotationNextNumber: "1001",
    paymentTerms: "30",
    lateFeePercent: "0",
    taxRate: "10",
    invoiceNotes: "",
    showTaxBreakdown: true,
    enableDiscount: true,
  });

  // Branding settings
  const [branding, setBranding] = useState({
    primaryColor: "#0078D4",
    accentColor: "#6366f1",
    sidebarColor: "#1e293b",
    headerColor: "#ffffff",
    animations: true,
    glassmorphism: true,
    compactMode: false,
  });

  // Delete / retention settings
  const [deleteSettings, setDeleteSettings] = useState({
    doc_auto_purge_enabled: false,
    doc_auto_purge_days: 30,
    doc_require_confirmation: true,
    doc_allow_restore: true,
  });

  // Load settings on mount
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch("/api/cpanel/settings");
        if (res.ok) {
          const data = await res.json();
          const s = data.settings || {};
          if (s.country) setRegional((p) => ({ ...p, country: s.country }));
          if (s.currency) setRegional((p) => ({ ...p, currency: s.currency }));
          if (s.timezone) setTemporal((p) => ({ ...p, timezone: s.timezone }));
          if (s.dateFormat) setTemporal((p) => ({ ...p, dateFormat: s.dateFormat }));
          if (s.billing_invoicePrefix) setBilling((p) => ({ ...p, invoicePrefix: s.billing_invoicePrefix }));
          if (s.billing_paymentTerms) setBilling((p) => ({ ...p, paymentTerms: s.billing_paymentTerms }));
          if (s.primaryColor) setBranding((p) => ({ ...p, primaryColor: s.primaryColor }));
          if (s.doc_auto_purge_enabled !== undefined)
            setDeleteSettings((p) => ({ ...p, doc_auto_purge_enabled: s.doc_auto_purge_enabled === "true" }));
        }
      } catch { /* defaults */ }
    }
    loadSettings();
  }, []);

  const saveSettings = useCallback(async (settings: Record<string, string>) => {
    setSaving(true);
    try {
      const res = await fetch("/api/cpanel/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      if (res.ok) toast.success("Settings saved");
      else toast.error("Failed to save settings");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }, []);

  const COUNTRIES = ["Qatar", "United Arab Emirates", "Saudi Arabia", "Kuwait", "Bahrain", "Oman", "Egypt", "Jordan", "United States", "United Kingdom", "Germany", "France", "Singapore", "Japan", "Australia"];
  const TIMEZONES = ["UTC", "Asia/Qatar", "Asia/Dubai", "Asia/Riyadh", "Asia/Kuwait", "Africa/Cairo", "America/New_York", "Europe/London", "Europe/Berlin", "Asia/Singapore", "Asia/Tokyo"];
  const DATE_FORMATS = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];
  const TIME_FORMATS = ["12h", "24h"];
  const WEEK_START = ["Sunday", "Monday", "Saturday"];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Configuration</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Regional, temporal, notification, and security settings</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr]">
        {/* Internal tab nav */}
        <nav className="h-fit space-y-0.5 rounded-[4px] border border-border bg-card p-2">
          {CONFIG_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setConfigTab(tab.key)}
                className={`flex w-full items-center gap-2.5 rounded-[4px] px-3 py-2.5 text-sm transition-colors ${
                  configTab === tab.key
                    ? "bg-accent font-medium"
                    : "text-muted-foreground hover:bg-accent/50"
                }`}
              >
                <Icon className="h-4 w-4" />
                <div className="text-left">
                  <div>{tab.label}</div>
                  {configTab !== tab.key && (
                    <div className="mt-0.5 text-[10px] leading-tight text-muted-foreground/60">
                      {tab.description}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </nav>

        {/* Internal tab content */}
        <div className="space-y-5 rounded-[4px] border border-border bg-card p-6">
          {/* Profile */}
          {configTab === "profile" && <ProfileTab profile={profile} />}

          {/* Organization */}
          {configTab === "organization" && <WorkspaceTab profile={profile} />}

          {/* Regional */}
          {configTab === "regional" && (
            <>
              <div className="mb-1 flex items-center gap-3">
                <div className="rounded-[4px] bg-emerald-500/10 p-2">
                  <Globe className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Regional Settings</h3>
                  <p className="text-xs text-muted-foreground">Country, currency, dialing codes, and locales</p>
                </div>
              </div>
              <Separator />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Country</Label>
                  <Select value={regional.country} onValueChange={(v) => setRegional({ ...regional, country: v })}>
                    <SelectTrigger className="h-9 rounded-[4px]"><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {COUNTRIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Currency</Label>
                  <Input value={regional.currency} onChange={(e) => setRegional({ ...regional, currency: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Currency Symbol</Label>
                  <Input value={regional.currencySymbol} onChange={(e) => setRegional({ ...regional, currencySymbol: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Dialing Code</Label>
                  <Input value={regional.dialingCode} onChange={(e) => setRegional({ ...regional, dialingCode: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Locale</Label>
                  <Input value={regional.locale} onChange={(e) => setRegional({ ...regional, locale: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Language</Label>
                  <Input value={regional.language} onChange={(e) => setRegional({ ...regional, language: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Number Format</Label>
                  <Input value={regional.numberFormat} onChange={(e) => setRegional({ ...regional, numberFormat: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Measurement System</Label>
                  <Select value={regional.measurementSystem} onValueChange={(v) => setRegional({ ...regional, measurementSystem: v })}>
                    <SelectTrigger className="h-9 rounded-[4px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Metric">Metric</SelectItem>
                      <SelectItem value="Imperial">Imperial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end border-t border-border pt-3">
                <Button onClick={() => saveSettings(regional as any)} disabled={saving} className="gap-2 rounded-[4px]">
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  Save Regional Settings
                </Button>
              </div>
            </>
          )}

          {/* Temporal */}
          {configTab === "temporal" && (
            <>
              <div className="mb-1 flex items-center gap-3">
                <div className="rounded-[4px] bg-blue-500/10 p-2">
                  <Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Temporal Settings</h3>
                  <p className="text-xs text-muted-foreground">Timezones, date/time formats, and calendar configuration</p>
                </div>
              </div>
              <Separator />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Timezone</Label>
                  <Select value={temporal.timezone} onValueChange={(v) => setTemporal({ ...temporal, timezone: v })}>
                    <SelectTrigger className="h-9 rounded-[4px]"><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {TIMEZONES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Date Format</Label>
                  <Select value={temporal.dateFormat} onValueChange={(v) => setTemporal({ ...temporal, dateFormat: v })}>
                    <SelectTrigger className="h-9 rounded-[4px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DATE_FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Time Format</Label>
                  <Select value={temporal.timeFormat} onValueChange={(v) => setTemporal({ ...temporal, timeFormat: v })}>
                    <SelectTrigger className="h-9 rounded-[4px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TIME_FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Calendar Start Day</Label>
                  <Select value={temporal.calendarStartDay} onValueChange={(v) => setTemporal({ ...temporal, calendarStartDay: v })}>
                    <SelectTrigger className="h-9 rounded-[4px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {WEEK_START.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Fiscal Year Start</Label>
                  <Select value={temporal.fiscalYearStart} onValueChange={(v) => setTemporal({ ...temporal, fiscalYearStart: v })}>
                    <SelectTrigger className="h-9 rounded-[4px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["January", "April", "July", "October"].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end border-t border-border pt-3">
                <Button onClick={() => saveSettings(temporal as any)} disabled={saving} className="gap-2 rounded-[4px]">
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  Save Temporal Settings
                </Button>
              </div>
            </>
          )}

          {/* Billing */}
          {configTab === "billing" && (
            <>
              <div className="mb-1 flex items-center gap-3">
                <div className="rounded-[4px] bg-amber-500/10 p-2">
                  <FileText className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Billing & Invoice</h3>
                  <p className="text-xs text-muted-foreground">Tax rules, invoice numbering, and payment terms</p>
                </div>
              </div>
              <Separator />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Invoice Prefix</Label>
                  <Input value={billing.invoicePrefix} onChange={(e) => setBilling({ ...billing, invoicePrefix: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Next Invoice Number</Label>
                  <Input value={billing.invoiceNextNumber} onChange={(e) => setBilling({ ...billing, invoiceNextNumber: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Quotation Prefix</Label>
                  <Input value={billing.quotationPrefix} onChange={(e) => setBilling({ ...billing, quotationPrefix: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Payment Terms (days)</Label>
                  <Input value={billing.paymentTerms} onChange={(e) => setBilling({ ...billing, paymentTerms: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Default Tax Rate (%)</Label>
                  <Input value={billing.taxRate} onChange={(e) => setBilling({ ...billing, taxRate: e.target.value })} className="rounded-[4px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Late Fee (%)</Label>
                  <Input value={billing.lateFeePercent} onChange={(e) => setBilling({ ...billing, lateFeePercent: e.target.value })} className="rounded-[4px]" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Invoice Notes</Label>
                <Textarea value={billing.invoiceNotes} onChange={(e) => setBilling({ ...billing, invoiceNotes: e.target.value })} placeholder="Optional notes to display on invoices" className="min-h-[60px] rounded-[4px]" />
              </div>
              <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                <Label className="text-xs">Show tax breakdown on invoices</Label>
                <Switch checked={billing.showTaxBreakdown} onCheckedChange={(v) => setBilling({ ...billing, showTaxBreakdown: v })} />
              </div>
              <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                <Label className="text-xs">Enable discounts</Label>
                <Switch checked={billing.enableDiscount} onCheckedChange={(v) => setBilling({ ...billing, enableDiscount: v })} />
              </div>
              <div className="flex justify-end border-t border-border pt-3">
                <Button onClick={() => saveSettings({ billing_invoicePrefix: billing.invoicePrefix, billing_invoiceNextNumber: billing.invoiceNextNumber, billing_paymentTerms: billing.paymentTerms, billing_taxRate: billing.taxRate, billing_invoiceNotes: billing.invoiceNotes, billing_showTaxBreakdown: String(billing.showTaxBreakdown), billing_enableDiscount: String(billing.enableDiscount) })} disabled={saving} className="gap-2 rounded-[4px]">
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  Save Billing Settings
                </Button>
              </div>
            </>
          )}

          {/* Notifications */}
          {configTab === "notifications" && <NotificationsTab />}

          {/* Branding */}
          {configTab === "branding" && (
            <>
              <div className="mb-1 flex items-center gap-3">
                <div className="rounded-[4px] bg-violet-500/10 p-2">
                  <Palette className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Branding</h3>
                  <p className="text-xs text-muted-foreground">Brand colors and visual styling</p>
                </div>
              </div>
              <Separator />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Primary Color</Label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={branding.primaryColor} onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })} className="h-9 w-12 cursor-pointer rounded-[4px] border border-border" />
                    <Input value={branding.primaryColor} onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })} className="rounded-[4px]" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Accent Color</Label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={branding.accentColor} onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })} className="h-9 w-12 cursor-pointer rounded-[4px] border border-border" />
                    <Input value={branding.accentColor} onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })} className="rounded-[4px]" />
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                  <Label className="text-xs">Animations</Label>
                  <Switch checked={branding.animations} onCheckedChange={(v) => setBranding({ ...branding, animations: v })} />
                </div>
                <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                  <Label className="text-xs">Glassmorphism</Label>
                  <Switch checked={branding.glassmorphism} onCheckedChange={(v) => setBranding({ ...branding, glassmorphism: v })} />
                </div>
                <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                  <Label className="text-xs">Compact mode</Label>
                  <Switch checked={branding.compactMode} onCheckedChange={(v) => setBranding({ ...branding, compactMode: v })} />
                </div>
              </div>
              <div className="flex justify-end border-t border-border pt-3">
                <Button onClick={() => saveSettings({ primaryColor: branding.primaryColor, accentColor: branding.accentColor, animations: String(branding.animations), glassmorphism: String(branding.glassmorphism), compactMode: String(branding.compactMode) })} disabled={saving} className="gap-2 rounded-[4px]">
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  Save Branding
                </Button>
              </div>
            </>
          )}

          {/* Security */}
          {configTab === "security" && <SecurityTab profile={profile} />}

          {/* Delete / Retention */}
          {configTab === "delete" && (
            <>
              <div className="mb-1 flex items-center gap-3">
                <div className="rounded-[4px] bg-red-500/10 p-2">
                  <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Retention & Purge</h3>
                  <p className="text-xs text-muted-foreground">Data deletion and retention policies</p>
                </div>
              </div>
              <Separator />
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                  <div>
                    <Label className="text-xs">Auto-purge deleted documents</Label>
                    <p className="text-[10px] text-muted-foreground">Automatically delete trashed documents after N days</p>
                  </div>
                  <Switch checked={deleteSettings.doc_auto_purge_enabled} onCheckedChange={(v) => setDeleteSettings({ ...deleteSettings, doc_auto_purge_enabled: v })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Purge after (days)</Label>
                  <Input type="number" value={deleteSettings.doc_auto_purge_days} onChange={(e) => setDeleteSettings({ ...deleteSettings, doc_auto_purge_days: parseInt(e.target.value) || 30 })} className="rounded-[4px]" />
                </div>
                <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                  <div>
                    <Label className="text-xs">Require confirmation</Label>
                    <p className="text-[10px] text-muted-foreground">Ask before permanent deletion</p>
                  </div>
                  <Switch checked={deleteSettings.doc_require_confirmation} onCheckedChange={(v) => setDeleteSettings({ ...deleteSettings, doc_require_confirmation: v })} />
                </div>
                <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                  <div>
                    <Label className="text-xs">Allow restore</Label>
                    <p className="text-[10px] text-muted-foreground">Let users recover deleted items within the retention window</p>
                  </div>
                  <Switch checked={deleteSettings.doc_allow_restore} onCheckedChange={(v) => setDeleteSettings({ ...deleteSettings, doc_allow_restore: v })} />
                </div>
              </div>
              <div className="flex justify-end border-t border-border pt-3">
                <Button onClick={() => saveSettings({ doc_auto_purge_enabled: String(deleteSettings.doc_auto_purge_enabled), doc_auto_purge_days: String(deleteSettings.doc_auto_purge_days), doc_require_confirmation: String(deleteSettings.doc_require_confirmation), doc_allow_restore: String(deleteSettings.doc_allow_restore) })} disabled={saving} className="gap-2 rounded-[4px]">
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  Save Retention Policy
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}


// ============ Users Page ============
function UsersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["cpanel-users"],
    queryFn: () =>
      api.get<{
        items: any[];
        stats: { total: number; active: number; admins: number };
      }>("/api/cpanel/users"),
  });

  const users = data?.items || [];
  const stats = data?.stats || { total: 0, active: 0, admins: 0 };

  const roleBadge = (role: string) => {
    const colors: Record<string, string> = {
      owner: "#5C2D91",
      admin: "#0078D4",
      manager: "#107C10",
      member: "#605E5C",
    };
    const c = colors[role] || "#605E5C";
    return (
      <Badge
        className="rounded-[4px] capitalize"
        style={{ backgroundColor: `${c}20`, color: c }}
      >
        {role}
      </Badge>
    );
  };

  const statusBadge = (status: string) => {
    const isActive = (status || "active") === "active";
    const c = isActive ? "#107C10" : "#605E5C";
    const bg = isActive ? "#DFF6DD" : "#F3F2F1";
    return (
      <Badge
        className="rounded-[4px] capitalize"
        style={{ backgroundColor: bg, color: c }}
      >
        {status || "active"}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <StatBox icon={Users} label="Total Users" value={`${stats.total}`} />
        <StatBox icon={CheckCircle2} label="Active" value={`${stats.active}`} />
        <StatBox icon={Crown} label="Admins" value={`${stats.admins}`} />
      </div>

      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold">User Management</CardTitle>
              <p className="text-xs text-muted-foreground">
                All users in your workspace
              </p>
            </div>
            <Button
              size="sm"
              className="rounded-[4px]"
              onClick={() => toast.info("Invite user dialog (demo)")}
            >
              <UserPlus className="mr-1.5 h-3.5 w-3.5" />
              Invite user
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-[4px]" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border hover:bg-transparent">
                  <TableHead className="text-xs">User</TableHead>
                  <TableHead className="text-xs">Role</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs">Last login</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u: any) => (
                  <TableRow
                    key={u.id}
                    className="border-b border-border hover:bg-muted/40"
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8 rounded-[4px]">
                          <AvatarImage src={u.avatarUrl || undefined} />
                          <AvatarFallback
                            className="rounded-[4px] text-xs font-semibold"
                            style={{
                              backgroundColor: `${SETTINGS_ACCENT}20`,
                              color: SETTINGS_ACCENT,
                            }}
                          >
                            {initialsOf(u.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{u.name}</div>
                          <div className="truncate text-xs text-muted-foreground">
                            {u.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{roleBadge(u.role)}</TableCell>
                    <TableCell>{statusBadge(u.status)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleString()
                        : "Never"}
                    </TableCell>
                  </TableRow>
                ))}
                {users.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      No users found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============ Roles Page ============
const ROLE_DATA = [
  {
    id: "owner",
    label: "Owner",
    color: "#5C2D91",
    desc: "Full control of the workspace including billing",
    icon: Crown,
    count: 1,
  },
  {
    id: "admin",
    label: "Admin",
    color: "#0078D4",
    desc: "Manage users, settings, and all modules",
    icon: Shield,
    count: 2,
  },
  {
    id: "manager",
    label: "Manager",
    color: "#107C10",
    desc: "Manage projects, tasks, and team members",
    icon: Briefcase,
    count: 5,
  },
  {
    id: "member",
    label: "Member",
    color: "#605E5C",
    desc: "Use modules and collaborate with the team",
    icon: User,
    count: 18,
  },
];

const ROLE_MODULES = [
  "Overview",
  "HR",
  "CRM",
  "ERP",
  "Projects",
  "Collaboration",
  "Settings",
] as const;

const PERMISSION_MATRIX: Record<
  string,
  Record<string, "full" | "view" | "none">
> = {
  owner: Object.fromEntries(ROLE_MODULES.map((m) => [m, "full"])),
  admin: Object.fromEntries(ROLE_MODULES.map((m) => [m, "full"])),
  manager: Object.fromEntries(
    ROLE_MODULES.map((m) => [m, m === "Settings" ? "view" : "full"]),
  ),
  member: Object.fromEntries(
    ROLE_MODULES.map((m) => [m, m === "Settings" ? "none" : "view"]),
  ),
};

function RolesPage() {
  return (
    <div className="space-y-4">
      {/* Role cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ROLE_DATA.map((r) => {
          const Icon = r.icon;
          return (
            <Card key={r.id} className="rounded-[4px]">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-[4px]"
                    style={{ backgroundColor: `${r.color}20` }}
                  >
                    <Icon className="h-4 w-4" style={{ color: r.color }} />
                  </div>
                  <Badge variant="secondary" className="rounded-[4px]">
                    {r.count}
                  </Badge>
                </div>
                <div className="mt-3 text-sm font-semibold">{r.label}</div>
                <p className="mt-1 text-xs text-muted-foreground">{r.desc}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Permission matrix */}
      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Permission Matrix</CardTitle>
          <p className="text-xs text-muted-foreground">
            Module access per role
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border hover:bg-transparent">
                <TableHead className="text-xs">Module</TableHead>
                {ROLE_DATA.map((r) => (
                  <TableHead key={r.id} className="text-center text-xs">
                    {r.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {ROLE_MODULES.map((m) => (
                <TableRow key={m} className="border-b border-border hover:bg-muted/40">
                  <TableCell className="text-xs font-medium">{m}</TableCell>
                  {ROLE_DATA.map((r) => {
                    const perm = PERMISSION_MATRIX[r.id][m];
                    return (
                      <TableCell key={r.id} className="text-center">
                        <PermissionBadge perm={perm} />
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function PermissionBadge({
  perm,
}: {
  perm: "full" | "view" | "none";
}) {
  if (perm === "full")
    return <CheckCircle2 className="mx-auto h-4 w-4 text-[#107C10]" />;
  if (perm === "view")
    return <Eye className="mx-auto h-4 w-4 text-[#FFB900]" />;
  return <span className="text-xs text-muted-foreground">—</span>;
}

// ============ Backup Page ============
function BackupPage() {
  const [autoBackup, setAutoBackup] = useState(true);

  const MOCK_BACKUPS = [
    { id: "1", name: "Full Backup — March 2026", date: "2026-03-04 02:00 AM", size: "4.2 GB", type: "Auto", status: "Completed" },
    { id: "2", name: "Manual Backup — Pre-Upgrade", date: "2026-03-03 10:15 AM", size: "4.1 GB", type: "Manual", status: "Completed" },
    { id: "3", name: "Full Backup — February 2026", date: "2026-02-04 02:00 AM", size: "3.9 GB", type: "Auto", status: "Completed" },
    { id: "4", name: "Full Backup — January 2026", date: "2026-01-04 02:00 AM", size: "3.8 GB", type: "Auto", status: "Completed" },
    { id: "5", name: "Manual Backup — Data Export", date: "2025-12-20 03:30 PM", size: "3.7 GB", type: "Manual", status: "Completed" },
    { id: "6", name: "Full Backup — December 2025", date: "2025-12-04 02:00 AM", size: "3.6 GB", type: "Auto", status: "Failed" },
  ];

  const backupStats = [
    { label: "Total Backups", value: String(MOCK_BACKUPS.length), icon: Database, color: "text-slate-600 dark:text-slate-400", bg: "bg-slate-500/10" },
    { label: "Last Backup", value: "2 hours ago", icon: Clock, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-500/10" },
    { label: "Storage Used", value: "22.8 GB", icon: HardDrive, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-500/10" },
    { label: "Auto-Backup", value: autoBackup ? "Enabled" : "Disabled", icon: Zap, color: autoBackup ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400", bg: autoBackup ? "bg-green-500/10" : "bg-red-500/10" },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Backup</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Manage database backups and restore points
          </p>
        </div>
        <Button
          className="h-8 gap-1.5 rounded-[4px] bg-primary text-xs text-white hover:bg-primary/95"
          onClick={() => toast.success("Backup creation started. This may take a few minutes.")}
        >
          <Plus className="h-3.5 w-3.5" />
          Create backup
        </Button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {backupStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-[4px] border border-border bg-card px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <div className={`rounded-[3px] p-1 ${stat.bg}`}>
                  <Icon className={`h-3 w-3 ${stat.color}`} />
                </div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {stat.label}
                </p>
              </div>
              <p className="mt-1 text-lg font-bold">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Backup table */}
      <div className="overflow-hidden rounded-[4px] border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Size</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_BACKUPS.map((backup) => (
                <tr key={backup.id} className="border-b border-border/50 transition-colors hover:bg-accent/30">
                  <td className="px-4 py-3 font-medium">{backup.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{backup.date}</td>
                  <td className="px-4 py-3 text-muted-foreground">{backup.size}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant="outline"
                      className={`px-2 py-0 text-[10px] ${
                        backup.type === "Auto"
                          ? "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400"
                          : "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {backup.type}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant="outline"
                      className={`px-2 py-0 text-[10px] ${
                        backup.status === "Completed"
                          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : backup.status === "In Progress"
                          ? "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          : "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400"
                      }`}
                    >
                      {backup.status === "Completed" && <CheckCircle2 className="mr-1 h-3 w-3" />}
                      {backup.status === "Failed" && <AlertCircle className="mr-1 h-3 w-3" />}
                      {backup.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        className="rounded-[3px] p-1.5 transition-colors hover:bg-accent"
                        title="Restore"
                        onClick={() => toast.info(`Restoring from "${backup.name}"...`)}
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                      <button
                        className="rounded-[3px] p-1.5 transition-colors hover:bg-accent"
                        title="Download"
                        onClick={() => toast.info(`Downloading "${backup.name}"...`)}
                      >
                        <Download className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                      <button
                        className="rounded-[3px] p-1.5 transition-colors hover:bg-destructive/10"
                        title="Delete"
                        onClick={() => toast.error(`Deleted backup "${backup.name}"`)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Auto-backup toggle */}
      <div className="flex items-center justify-between rounded-[4px] border border-border bg-card p-4">
        <div>
          <Label className="text-sm font-medium">Automatic Backups</Label>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Automatically create a full backup every day at 2:00 AM
          </p>
        </div>
        <Switch
          checked={autoBackup}
          onCheckedChange={(v) => {
            setAutoBackup(v);
            toast.success(v ? "Auto-backup enabled" : "Auto-backup disabled");
          }}
        />
      </div>

      {/* Export data */}
      <div className="rounded-[4px] border border-border bg-card p-5">
        <h3 className="text-sm font-semibold">Export Data</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Download a copy of your workspace data
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button
            variant="outline"
            className="h-auto justify-start rounded-[4px] py-3"
            onClick={() => toast.success("Exporting workspace data as CSV (demo)")}
          >
            <FileDown className="mr-2 h-4 w-4" />
            <div className="text-left">
              <div className="text-sm font-medium">Export as CSV</div>
              <div className="text-xs text-muted-foreground">Spreadsheets (Excel, Sheets)</div>
            </div>
          </Button>
          <Button
            variant="outline"
            className="h-auto justify-start rounded-[4px] py-3"
            onClick={() => toast.success("Exporting workspace data as JSON (demo)")}
          >
            <Download className="mr-2 h-4 w-4" />
            <div className="text-left">
              <div className="text-sm font-medium">Export as JSON</div>
              <div className="text-xs text-muted-foreground">Developer / API format</div>
            </div>
          </Button>
        </div>
      </div>

      {/* Danger zone */}
      <div className="rounded-[4px] border border-destructive/30 bg-card p-5">
        <h3 className="text-base font-semibold text-destructive">Danger Zone</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Irreversible actions. Proceed with caution.</p>
        <div className="mt-3 flex items-center justify-between rounded-[4px] border border-destructive/30 p-3">
          <div>
            <div className="text-sm font-medium">Delete workspace</div>
            <p className="text-xs text-muted-foreground">
              Permanently delete this workspace and all of its data.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="rounded-[4px] border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
            onClick={() => toast.error("Workspace deletion requires owner verification (demo)")}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}


// ============ Upgrade Page (Module Marketplace) ============
// Adapted from the old app's upgrade-module.tsx — a module marketplace
// where tenants can add/remove modules. Fetches catalog from
// /api/cpanel/modules and activates/deactivates via /api/cpanel/tenant-modules.

interface MarketplaceModule {
  id: string;
  name: string;
  description?: string;
  color?: string;
  author?: string;
  isPopular?: boolean;
  isStackApp?: boolean;
  price: number;
  pricePeriod?: string;
  shortDescription?: string;
  module_features?: { feature_name: string }[];
  category?: string;
}

const MARKETPLACE_ICON_MAP: Record<string, React.ElementType> = {
  "CRM": Users,
  "Sales": TrendingUp,
  "Inventory": Package,
  "Procurement": ShoppingCart,
  "Law Firm": Scale,
  "HRM": UserCheck,
  "Finance": Wallet,
  "Projects": Target,
  "Project Management": Target,
  "Billing": CreditCard,
  "Expenses": Receipt,
  "Documents": FileText,
  "Document Manager": FileText,
  "Forms": Layers,
  "Assets": Wrench,
  "Tasks": CheckSquare,
  "Analytics": TrendingUp,
  "Messaging": MessageSquare,
  "Visitors": Users,
  "Visitor Registration": Users,
  "Sticky Notes": StickyNote,
  "Security Center": Shield,
  "Calendar": Calendar,
  "QuickDrop": Zap,
  "Vendor Management": Box,
  "Contacts": BookUser,
  "Pathology Lab": Activity,
};

const MARKETPLACE_COLORS: Record<string, string> = {
  "CRM": "#2563eb",
  "Sales": "#10b981",
  "Inventory": "#3b82f6",
  "Procurement": "#06b6d4",
  "Law Firm": "#1e293b",
  "HRM": "#f43f5e",
  "Finance": "#8b5cf6",
  "Projects": "#f59e0b",
  "Project Management": "#f59e0b",
  "Billing": "#6366f1",
  "Expenses": "#f59e0b",
  "Documents": "#64748b",
  "Document Manager": "#64748b",
  "Forms": "#0ea5e9",
  "Assets": "#ef4444",
  "Tasks": "#10b981",
  "Analytics": "#2dd4bf",
  "Messaging": "#7c3aed",
  "Visitors": "#8b5cf6",
  "Visitor Registration": "#8b5cf6",
  "Sticky Notes": "#eab308",
  "Security Center": "#ef4444",
  "Calendar": "#e11d48",
  "QuickDrop": "#10b981",
  "Vendor Management": "#0891b2",
  "Contacts": "#0ea5e9",
  "Pathology Lab": "#dc2626",
};

// ModuleCard — individual module button in the grid
function ModuleCard({
  module,
  isAdopted,
  onSelect,
  isSelected,
  isUpdating,
}: {
  module: MarketplaceModule;
  isAdopted: boolean;
  onSelect: () => void;
  isSelected: boolean;
  isUpdating?: boolean;
}) {
  const defaultColor = "#3276D2";
  const mainColor = module.color || MARKETPLACE_COLORS[module.name] || defaultColor;
  const IconComponent = MARKETPLACE_ICON_MAP[module.name] || Box;

  return (
    <button
      onClick={onSelect}
      className="group flex cursor-pointer flex-col items-center gap-2.5 transition-all"
    >
      <motion.div
        whileHover={isUpdating ? {} : { scale: 1.05 }}
        whileTap={isUpdating ? {} : { scale: 0.95 }}
        className={`relative flex h-16 w-16 items-center justify-center rounded-[4px] border shadow-sm transition-all duration-300 group-hover:shadow-lg group-active:shadow-sm sm:h-20 sm:w-20 ${
          isSelected ? "border-[#0078d4] ring-2 ring-[#0078d4]/20" : ""
        } ${isUpdating ? "animate-pulse ring-2 ring-amber-500/30" : ""}`}
        style={{
          backgroundColor: isUpdating ? `${mainColor}05` : `${mainColor}10`,
          borderColor: isUpdating ? "#f59e0b" : isSelected ? "#0078d4" : `${mainColor}30`,
          color: mainColor,
        }}
      >
        <IconComponent className="h-7 w-7 drop-shadow-sm" strokeWidth={1.8} />

        {isUpdating ? (
          <div className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-amber-500 text-white shadow-sm">
            <Loader2 className="h-2.5 w-2.5 animate-spin" strokeWidth={3} />
          </div>
        ) : isAdopted ? (
          <div
            className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-red-500 text-white shadow-sm"
            title="Active module"
          >
            <Check className="h-2 w-2" strokeWidth={3.5} />
          </div>
        ) : (
          <div
            className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#0078d4] text-white shadow-sm"
            title="Click to view & add"
          >
            <Plus className="h-2 w-2" strokeWidth={3.5} />
          </div>
        )}
      </motion.div>

      <span
        className={`w-20 truncate text-center text-[11px] font-bold uppercase leading-tight tracking-wider drop-shadow-sm transition-colors ${
          isSelected ? "text-[#0078d4]" : "text-foreground/80 group-hover:text-foreground"
        }`}
      >
        {module.name}
      </span>
    </button>
  );
}

function UpgradePage({ profile }: { profile?: any }) {
  const { selectedModules, setSelectedModules } = useAppStore();

  const [allModules, setAllModules] = useState<MarketplaceModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<
    "all" | "active" | "available" | "popular" | "modules" | "stack"
  >("all");

  const [selectedModule, setSelectedModule] = useState<MarketplaceModule | null>(null);
  const [updatingModule, setUpdatingModule] = useState<string | null>(null);

  // Removal confirmation dialog state
  const [confirmingModule, setConfirmingModule] = useState<MarketplaceModule | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [agreeChecked, setAgreeChecked] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  // Fetch modules catalog on mount
  useEffect(() => {
    fetch("/api/cpanel/modules")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          const modules: MarketplaceModule[] = (data.data || []).map((m: any) => ({
            id: m.id,
            name: m.name,
            description: m.description,
            color: m.color,
            author: m.author,
            isPopular: m.isPopular,
            isStackApp: m.isStackApp,
            price: m.price,
            pricePeriod: m.pricePeriod,
            shortDescription: m.shortDescription,
            module_features: Array.isArray(m.features)
              ? m.features.map((f: any) => ({ feature_name: f }))
              : Array.isArray(m.module_features)
              ? m.module_features
              : [],
          }));
          setAllModules(modules);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching modules:", err);
        setLoading(false);
      });
  }, []);

  // Also fetch the tenant's currently selected modules
  useEffect(() => {
    fetch("/api/cpanel/tenant-modules")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.selectedModules)) {
          setSelectedModules(data.selectedModules);
        }
      })
      .catch(() => { /* non-fatal */ });
  }, [setSelectedModules]);

  const isAdopted = useCallback(
    (moduleName: string) => selectedModules.includes(moduleName),
    [selectedModules],
  );

  // Write-through: persist the module list to localStorage + notify the
  // sidebar (useEnabledModules listens for this event) so added/removed
  // modules appear/disappear live without requiring a re-login.
  const syncModulesEverywhere = (names: string[]) => {
    try {
      localStorage.setItem("oryxos_enabled_modules", JSON.stringify(names));
    } catch { /* non-fatal */ }
    window.dispatchEvent(new Event("oryxos:modules-updated"));
  };

  // Handle an expired/invalid session cleanly instead of a raw
  // "Not authenticated" toast: clear the cached user and return to sign-in.
  const handleAuthExpired = () => {
    useAppStore.getState().setUser(null);
    useAppStore.getState().setView("signin");
    toast.error("Your session has expired. Please sign in again.");
  };

  // Add / Activate module — sends { add } so the server merges into the
  // tenant's existing module set (stale client state can never wipe modules).
  const handleAddModule = async (module: MarketplaceModule) => {
    setUpdatingModule(module.name);

    try {
      const res = await fetch("/api/cpanel/tenant-modules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ add: module.name }),
      });
      if (res.status === 401) {
        handleAuthExpired();
        return;
      }
      const data = await res.json();
      if (data.success) {
        setSelectedModules(data.selectedModules || [...selectedModules, module.name]);
        syncModulesEverywhere(data.selectedModules || [...selectedModules, module.name]);
        toast.success(`${module.name} module added successfully`);
      } else {
        toast.error(data.error || "Failed to add module");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setUpdatingModule(null);
    }
  };

  // Remove / Deactivate module (trigger confirm dialog)
  const handleRemoveModule = (module: MarketplaceModule) => {
    setConfirmingModule(module);
    setConfirmText("");
    setAgreeChecked(false);
  };

  // Confirm removal
  const confirmRemoval = async () => {
    if (confirmText !== "CONFIRM" || !agreeChecked || !confirmingModule) return;
    setIsRemoving(true);

    try {
      const res = await fetch("/api/cpanel/tenant-modules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remove: confirmingModule.name }),
      });
      if (res.status === 401) {
        handleAuthExpired();
        return;
      }
      const data = await res.json();
      if (data.success) {
        setSelectedModules(data.selectedModules || []);
        syncModulesEverywhere(data.selectedModules || []);
        toast.success(`${confirmingModule.name} module removed successfully`);
        setConfirmingModule(null);
        if (selectedModule?.id === confirmingModule.id) {
          setSelectedModule(null);
        }
      } else {
        toast.error(data.error || "Failed to remove module");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setIsRemoving(false);
    }
  };

  // Current monthly cost
  const currentTotal = useMemo(() => {
    return selectedModules.reduce((sum, name) => {
      const mod = allModules.find((m) => m.name === name);
      return sum + (mod?.price || 0);
    }, 0);
  }, [selectedModules, allModules]);

  // Filtered modules
  const filteredModules = useMemo(() => {
    return allModules.filter((module) => {
      const matchesSearch = module.name.toLowerCase().includes(searchQuery.toLowerCase());
      const isActive = isAdopted(module.name);

      if (!matchesSearch) return false;
      if (activeFilter === "active") return isActive;
      if (activeFilter === "available") return !isActive;
      if (activeFilter === "popular") return module.isPopular && !module.isStackApp;
      if (activeFilter === "modules") return !module.isPopular && !module.isStackApp && module.price > 0;
      if (activeFilter === "stack") return module.isStackApp || module.price === 0;
      return true;
    });
  }, [allModules, searchQuery, activeFilter, isAdopted]);

  // Group into 3 sections
  const groupedSections = useMemo(() => {
    const popular = filteredModules.filter((m) => m.isPopular && !m.isStackApp);
    const paid = filteredModules.filter((m) => !m.isPopular && !m.isStackApp && m.price > 0);
    const stack = filteredModules.filter((m) => m.isStackApp || m.price === 0);
    return { popular, paid, stack };
  }, [filteredModules]);

  if (loading) {
    return (
      <div className="flex animate-pulse flex-col items-center justify-center gap-6 py-32">
        <div className="h-10 w-10 animate-spin rounded-[4px] border-2 border-slate-100 border-t-primary" />
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
          Synchronizing Ecosystem Registry
        </p>
      </div>
    );
  }

  const activeCount = selectedModules.length;
  const availableCount = allModules.length - activeCount;

  return (
    <div className="flex h-full flex-col space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-[4px] p-2" style={{ background: `${SETTINGS_ACCENT}15` }}>
            <Crown className="h-5 w-5" style={{ color: SETTINGS_ACCENT }} />
          </div>
          <div>
            <h3 className="text-lg font-bold tracking-tight text-foreground">Upgrade Plan</h3>
            <p className="text-xs text-muted-foreground">
              Select a module below to view details and manage upgrades
            </p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            {activeCount} Active
          </div>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-muted-foreground/30" />
            {availableCount} Available
          </div>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-primary">
            <Zap className="h-3.5 w-3.5" />${currentTotal}/user/mo
          </div>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col gap-3 rounded-[4px] border border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-[4px] bg-muted/50 p-1">
          {([
            { key: "all", label: `All (${allModules.length})` },
            { key: "active", label: `Active (${activeCount})` },
            { key: "available", label: `Available (${availableCount})` },
            { key: "popular", label: "Popular" },
            { key: "modules", label: "Modules" },
            { key: "stack", label: "Stack" },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key as typeof activeFilter)}
              className={`whitespace-nowrap rounded-[4px] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-all ${
                activeFilter === tab.key
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-[240px]">
          <Users className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search modules..."
            className="w-full rounded-[4px] border border-border/50 bg-secondary/30 py-1.5 pl-8 pr-3 text-[12px] font-medium outline-none transition-all focus:border-primary"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Plan Cost Summary Card */}
      <div className="rounded-[4px] border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-[4px] bg-gradient-to-br from-primary to-primary/80 p-2.5 text-white shadow-md shadow-primary/10">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Current Workspace Monthly Cost
              </p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-foreground">${currentTotal}</span>
                <span className="text-xs font-semibold text-muted-foreground">/user/mo</span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Ecosystem Scope
            </p>
            <p className="mt-0.5 text-xs font-bold text-foreground/80">
              {activeCount} active modules selected
            </p>
          </div>
        </div>
      </div>

      {/* Main content with sliding side panel */}
      <div className="relative min-h-[400px] flex-1 pb-12">
        <div className="relative flex gap-8">
          {/* Categorized modules list */}
          <div className={`flex-1 transition-all duration-500 ${selectedModule ? "lg:mr-[390px]" : ""}`}>
            <div className="space-y-8">
              {/* Popular Modules */}
              {groupedSections.popular.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-[4px] border border-amber-500/20 bg-amber-500/10 p-1.5">
                      <Star className="h-4 w-4 text-amber-500" />
                    </div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Popular Modules
                    </h4>
                    <div className="h-px flex-1 bg-border/50" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {groupedSections.popular.filter((m) => isAdopted(m.name)).length}/
                      {groupedSections.popular.length} active
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6">
                    {groupedSections.popular.map((mod) => (
                      <ModuleCard
                        key={mod.id}
                        module={mod}
                        isAdopted={isAdopted(mod.name)}
                        onSelect={() => setSelectedModule(mod)}
                        isSelected={selectedModule?.id === mod.id}
                        isUpdating={updatingModule === mod.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Paid Modules */}
              {groupedSections.paid.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-[4px] border border-blue-500/20 bg-blue-500/10 p-1.5">
                      <Package className="h-4 w-4 text-blue-500" />
                    </div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Modules
                    </h4>
                    <div className="h-px flex-1 bg-border/50" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {groupedSections.paid.filter((m) => isAdopted(m.name)).length}/
                      {groupedSections.paid.length} active
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6">
                    {groupedSections.paid.map((mod) => (
                      <ModuleCard
                        key={mod.id}
                        module={mod}
                        isAdopted={isAdopted(mod.name)}
                        onSelect={() => setSelectedModule(mod)}
                        isSelected={selectedModule?.id === mod.id}
                        isUpdating={updatingModule === mod.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Stack Apps (Free) */}
              {groupedSections.stack.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-[4px] border border-emerald-500/20 bg-emerald-500/10 p-1.5">
                      <Layers className="h-4 w-4 text-emerald-500" />
                    </div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Stack Apps
                    </h4>
                    <Badge variant="secondary" className="px-1.5 py-0 text-[9px]">
                      FREE
                    </Badge>
                    <div className="h-px flex-1 bg-border/50" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {groupedSections.stack.filter((m) => isAdopted(m.name)).length}/
                      {groupedSections.stack.length} active
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6">
                    {groupedSections.stack.map((mod) => (
                      <ModuleCard
                        key={mod.id}
                        module={mod}
                        isAdopted={isAdopted(mod.name)}
                        onSelect={() => setSelectedModule(mod)}
                        isSelected={selectedModule?.id === mod.id}
                        isUpdating={updatingModule === mod.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {filteredModules.length === 0 && (
                <div className="py-16 text-center">
                  <p className="text-sm text-muted-foreground">
                    No modules found matching your search.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Details Right Side Panel (Sliding) */}
          <AnimatePresence>
            {selectedModule && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSelectedModule(null)}
                  className="fixed inset-0 z-[45] cursor-default bg-black/5 dark:bg-black/20"
                />
                <motion.div
                  initial={{ x: 400, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 400, opacity: 0 }}
                  transition={{ type: "spring", damping: 25, stiffness: 220 }}
                  className="fixed right-0 top-0 z-[50] h-full w-full max-w-[370px] overflow-y-auto border-l border-border bg-card/95 shadow-[-10px_0_35px_rgba(0,0,0,0.06)] backdrop-blur-xl"
                >
                  <div className="relative flex h-full flex-col justify-between space-y-6 p-6">
                    <div>
                      {/* Close button */}
                      <div className="flex justify-end">
                        <button
                          onClick={() => setSelectedModule(null)}
                          className="flex h-8 w-8 items-center justify-center rounded-[4px] text-muted-foreground transition-all hover:bg-secondary hover:text-foreground"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Module Icon and basic info */}
                      <div className="flex flex-col items-center space-y-3 pt-2 text-center">
                        <div
                          className="flex h-20 w-20 items-center justify-center rounded-[4px] border shadow-sm transition-all duration-300 hover:scale-105"
                          style={{
                            backgroundColor: `${selectedModule.color || MARKETPLACE_COLORS[selectedModule.name] || "#3276D2"}10`,
                            borderColor: `${selectedModule.color || MARKETPLACE_COLORS[selectedModule.name] || "#3276D2"}30`,
                            color: selectedModule.color || MARKETPLACE_COLORS[selectedModule.name] || "#3276D2",
                          }}
                        >
                          {React.createElement(
                            MARKETPLACE_ICON_MAP[selectedModule.name] || Box,
                            { className: "h-9 w-9", strokeWidth: 1.5 },
                          )}
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-base font-bold text-foreground">
                            {selectedModule.name}
                          </h3>
                          <div className="flex items-center justify-center gap-2">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {selectedModule.author || "OryxOS Core"}
                            </span>
                            <span className="h-1 w-1 rounded-full bg-border" />
                            <span className="text-[10px] font-bold text-primary">v2.4.0</span>
                          </div>
                        </div>
                      </div>

                      {/* Capabilities, description & price */}
                      <div className="space-y-5 pt-6">
                        <div className="space-y-1.5">
                          <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            Description
                          </h4>
                          <p className="text-xs leading-relaxed text-foreground/80">
                            {selectedModule.description ||
                              `Next-generation ${selectedModule.name} module built for enterprise-grade operations.`}
                          </p>
                        </div>

                        {selectedModule.module_features && selectedModule.module_features.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              Capabilities
                            </h4>
                            <div className="grid grid-cols-1 gap-1">
                              {selectedModule.module_features.map((f, i) => (
                                <div
                                  key={i}
                                  className="flex items-center gap-2.5 rounded-[4px] bg-secondary/30 px-2.5 py-1.5 transition-colors"
                                >
                                  <Check className="h-3 w-3 flex-shrink-0 text-emerald-500" strokeWidth={3} />
                                  <span className="text-xs font-medium text-foreground/90">
                                    {f.feature_name}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            Pricing Plan
                          </h4>
                          <div className="flex items-baseline gap-1">
                            <span className="text-xl font-bold text-foreground">
                              {selectedModule.price === 0 ? "Free" : `$${selectedModule.price}`}
                            </span>
                            {selectedModule.price > 0 && (
                              <span className="text-xs font-semibold text-muted-foreground">
                                /user/mo
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="border-t border-border/50 pt-6">
                      {selectedModule.name === "Messaging" ? (
                        <div className="rounded-[4px] border border-emerald-500/20 bg-emerald-500/10 py-2 text-center text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          Always Included
                        </div>
                      ) : isAdopted(selectedModule.name) ? (
                        <Button
                          variant="destructive"
                          onClick={() => handleRemoveModule(selectedModule)}
                          disabled={updatingModule === selectedModule.name}
                          className="h-10 w-full gap-2 rounded-[4px] text-xs font-bold uppercase tracking-wider"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove Module
                        </Button>
                      ) : (
                        <Button
                          onClick={() => handleAddModule(selectedModule)}
                          disabled={updatingModule === selectedModule.name}
                          className="h-10 w-full gap-2 rounded-[4px] bg-primary text-xs font-bold uppercase tracking-wider text-white hover:bg-primary/95"
                        >
                          {updatingModule === selectedModule.name ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Adding...
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" /> Add Module
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Confirmation Dialog for Module Removal */}
      {confirmingModule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm dark:bg-black/60">
          <div className="w-full max-w-sm space-y-5 rounded-[4px] border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center gap-2.5 border-b border-border pb-3 text-red-600">
              <Shield className="h-4 w-4" />
              <h3 className="text-sm font-bold uppercase tracking-wider">Confirm Module Removal</h3>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              You are about to remove the{" "}
              <b className="text-foreground">{confirmingModule.name}</b> module from your workspace.
              All local settings, data, and access logs will be permanently erased.
            </p>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-[4px] border border-red-100 bg-red-50 p-3 dark:border-red-500/10 dark:bg-red-500/5">
              <input
                type="checkbox"
                className="mt-0.5 h-3.5 w-3.5 cursor-pointer rounded-[2px] border-red-300 text-red-600 focus:ring-red-500"
                checked={agreeChecked}
                onChange={(e) => setAgreeChecked(e.target.checked)}
              />
              <span className="text-[11px] font-medium leading-normal text-red-700 dark:text-red-400">
                I understand this action is permanent and all associated workspace data will be deleted.
              </span>
            </label>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Type <span className="font-semibold text-red-600">CONFIRM</span> to proceed
              </label>
              <input
                type="text"
                placeholder="Type CONFIRM"
                className="w-full rounded-[4px] border border-border bg-secondary/30 px-3 py-2 font-mono text-xs tracking-wider text-foreground outline-none transition-all focus:border-red-500"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
              />
            </div>

            <div className="flex gap-3 border-t border-border/50 pt-2">
              <Button
                variant="outline"
                disabled={isRemoving}
                onClick={() => setConfirmingModule(null)}
                className="h-9 flex-1 rounded-[4px] text-[11px] font-bold uppercase tracking-wider"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={confirmText !== "CONFIRM" || !agreeChecked || isRemoving}
                onClick={confirmRemoval}
                className="h-9 flex-1 rounded-[4px] text-[11px] font-bold uppercase tracking-wider"
              >
                {isRemoving ? (
                  <>
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" /> Removing...
                  </>
                ) : (
                  "Remove"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ Profile Tab ============
function ProfileTab({ profile }: { profile?: any }) {
  const qc = useQueryClient();
  const { user, setUser } = useAppStore();
  const [form, setForm] = useState({
    name: profile?.name || user?.name || "",
    firstName: profile?.firstName || "",
    lastName: profile?.lastName || "",
    jobTitle: profile?.jobTitle || user?.jobTitle || "",
    phone: profile?.phone || "",
    email: profile?.email || user?.email || "",
    bio: "",
  });

  // Sync form when profile loads
  const [lastProfileId, setLastProfileId] = useState<string | null>(null);
  if (profile?.id && profile.id !== lastProfileId) {
    setLastProfileId(profile.id);
    setForm({
      name: profile.name || "",
      firstName: profile.firstName || "",
      lastName: profile.lastName || "",
      jobTitle: profile.jobTitle || "",
      phone: profile.phone || "",
      email: profile.email || "",
      bio: "",
    });
  }

  const mutation = useMutation({
    mutationFn: (data: any) => api.patch("/api/auth/profile", data),
    onSuccess: (res: any) => {
      toast.success("Profile updated");
      qc.invalidateQueries({ queryKey: ["auth-profile"] });
      if (res.item && user) {
        setUser({
          ...user,
          name: res.item.name,
          jobTitle: res.item.jobTitle,
          avatarUrl: res.item.avatarUrl,
        });
      }
    },
    onError: (e: any) => toast.error(e.message || "Failed to update profile"),
  });

  const initials = initialsOf(form.name);

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Profile Picture</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-4 pt-4">
          <Avatar className="h-20 w-20 rounded-[4px]">
            <AvatarImage src={profile?.avatarUrl || undefined} />
            <AvatarFallback
              className="rounded-[4px] text-xl font-semibold"
              style={{ backgroundColor: `${SETTINGS_ACCENT}20`, color: SETTINGS_ACCENT }}
            >
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="rounded-[4px]">
                <Camera className="mr-1.5 h-3.5 w-3.5" />
                Upload new
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="rounded-[4px] text-destructive hover:text-destructive"
                onClick={() => toast.info("Avatar removed (demo)")}
              >
                Remove
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              JPG, PNG or GIF. Max size 2MB.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Personal Information</CardTitle>
          <p className="text-xs text-muted-foreground">
            Update your personal details. These are visible to your teammates.
          </p>
        </CardHeader>
        <CardContent className="pt-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate(form);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">First name</Label>
                <Input
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className="rounded-[4px]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Last name</Label>
                <Input
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className="rounded-[4px]"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Display name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  disabled
                  className="rounded-[4px] bg-muted/40 text-muted-foreground"
                />
                <p className="text-[10px] text-muted-foreground">
                  Email cannot be changed. Contact your admin.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Phone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+974 5555 0100"
                  className="rounded-[4px]"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Job title</Label>
              <Input
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                placeholder="e.g. Senior Product Designer"
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Bio</Label>
              <Textarea
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Tell us about yourself…"
                className="min-h-[80px] rounded-[4px]"
              />
              <p className="text-[10px] text-muted-foreground">
                Brief description for your profile. Max 200 characters.
              </p>
            </div>
            <div className="flex justify-end border-t border-border pt-3">
              <Button
                type="submit"
                disabled={mutation.isPending}
                className="rounded-[4px]"
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5" />
                    Save changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ============ Workspace Tab ============
function WorkspaceTab({ profile }: { profile?: any }) {
  const tenant = profile?.tenant;
  const plan = PLAN_LABELS[tenant?.plan || "starter"] || PLAN_LABELS.starter;

  const [form, setForm] = useState({
    name: tenant?.name || "",
    slug: tenant?.slug || "",
    industry: tenant?.industry || "",
    country: tenant?.country || "",
    timezone: tenant?.timezone || "UTC",
  });

  const [lastTenantId, setLastTenantId] = useState<string | null>(null);
  if (tenant?.id && tenant.id !== lastTenantId) {
    setLastTenantId(tenant.id);
    setForm({
      name: tenant.name || "",
      slug: tenant.slug || "",
      industry: tenant.industry || "",
      country: tenant.country || "",
      timezone: tenant.timezone || "UTC",
    });
  }

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Workspace Overview</CardTitle>
              <p className="text-xs text-muted-foreground">
                Your organization&apos;s details
              </p>
            </div>
            <Badge
              className="rounded-[4px]"
              style={{ backgroundColor: `${plan.color}20`, color: plan.color }}
            >
              <Crown className="mr-1 h-3 w-3" />
              {plan.label} plan
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatBox icon={Users} label="Seats" value={`${tenant?.seats || 10}`} />
            <StatBox icon={Building2} label="Status" value={tenant?.status || "active"} />
            <StatBox icon={Globe} label="Country" value={tenant?.country || "—"} />
            <StatBox icon={Clock} label="Timezone" value={tenant?.timezone || "UTC"} />
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Workspace Details</CardTitle>
          <p className="text-xs text-muted-foreground">
            Update your organization information. Only workspace owners can edit these.
          </p>
        </CardHeader>
        <CardContent className="pt-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              toast.info("Workspace updates require owner permissions (demo)");
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Workspace name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="rounded-[4px]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Slug</Label>
                <div className="flex items-center">
                  <span className="rounded-l-[4px] border border-r-0 border-input bg-muted/40 px-2.5 py-2 text-xs text-muted-foreground">
                    oryxos.com/
                  </span>
                  <Input
                    value={form.slug}
                    onChange={(e) =>
                      setForm({ ...form, slug: e.target.value.toLowerCase().replace(/\s/g, "-") })
                    }
                    className="rounded-l-none rounded-r-[4px]"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Industry</Label>
              <Select
                value={form.industry}
                onValueChange={(v) => setForm({ ...form, industry: v })}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {INDUSTRIES.map((i) => (
                    <SelectItem key={i} value={i}>
                      {i}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Country</Label>
                <Select
                  value={form.country}
                  onValueChange={(v) => setForm({ ...form, country: v })}
                >
                  <SelectTrigger className="rounded-[4px]">
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    {COUNTRIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Timezone</Label>
                <Select
                  value={form.timezone}
                  onValueChange={(v) => setForm({ ...form, timezone: v })}
                >
                  <SelectTrigger className="rounded-[4px]">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent className="rounded-[4px]">
                    {TIMEZONES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end border-t border-border pt-3">
              <Button type="submit" className="rounded-[4px]">
                <Check className="mr-1.5 h-3.5 w-3.5" />
                Save workspace
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Plan & Billing</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-[4px]"
                style={{ backgroundColor: `${plan.color}20` }}
              >
                <Crown className="h-6 w-6" style={{ color: plan.color }} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{plan.label} Plan</span>
                  <Badge variant="secondary" className="rounded-[4px] text-[10px]">
                    Active
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {tenant?.seats || 10} seats · Renews on{" "}
                  {new Date(Date.now() + 30 * 86400000).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="rounded-[4px]">
                View invoices
              </Button>
              <Button size="sm" className="rounded-[4px] bg-primary">
                <Crown className="mr-1.5 h-3.5 w-3.5" />
                Upgrade plan
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatBox({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[4px] border border-border p-3">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Icon className="h-3 w-3" />
        <span className="text-[10px] font-medium uppercase tracking-wide">{label}</span>
      </div>
      <div className="mt-1 truncate text-sm font-semibold capitalize">{value}</div>
    </div>
  );
}

// ============ Notifications Tab ============
function NotificationsTab() {
  const [prefs, setPrefs] = useState({
    emailMentions: true,
    emailTasks: true,
    emailWeekly: false,
    pushMessages: true,
    pushMentions: true,
    pushDeadlines: true,
    inAppTasks: true,
    inAppMessages: true,
    inAppAnnouncements: true,
    inAppMentions: true,
    digestDaily: false,
    digestWeekly: true,
  });

  const sections = [
    {
      title: "Email notifications",
      icon: Mail,
      items: [
        { key: "emailMentions", label: "Mentions & replies", desc: "When someone @mentions you" },
        { key: "emailTasks", label: "Task assignments", desc: "When a task is assigned to you" },
        { key: "emailWeekly", label: "Weekly summary", desc: "Recap of last week's activity" },
      ],
    },
    {
      title: "Push notifications",
      icon: Smartphone,
      items: [
        { key: "pushMessages", label: "Direct messages", desc: "New DMs in collaboration" },
        { key: "pushMentions", label: "Mentions", desc: "@mentions across modules" },
        { key: "pushDeadlines", label: "Deadline reminders", desc: "24h before due dates" },
      ],
    },
    {
      title: "In-app notifications",
      icon: Bell,
      items: [
        { key: "inAppTasks", label: "Task updates", desc: "Status & assignment changes" },
        { key: "inAppMessages", label: "Channel messages", desc: "New messages in channels" },
        { key: "inAppAnnouncements", label: "Announcements", desc: "Workspace-wide announcements" },
        { key: "inAppMentions", label: "Mentions", desc: "@mentions across the workspace" },
      ],
    },
    {
      title: "Digest & summaries",
      icon: Globe,
      items: [
        { key: "digestDaily", label: "Daily digest", desc: "One email per day at 9 AM" },
        { key: "digestWeekly", label: "Weekly digest", desc: "Monday morning recap" },
      ],
    },
  ];

  return (
    <Card className="rounded-[4px]">
      <CardHeader className="border-b border-border pb-3">
        <CardTitle className="text-base font-semibold">Notification Preferences</CardTitle>
        <p className="text-xs text-muted-foreground">
          Choose how and when you want to be notified.
        </p>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-border">
          {sections.map((section) => (
            <div key={section.title} className="p-4">
              <div className="mb-3 flex items-center gap-2">
                <section.icon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold">{section.title}</span>
              </div>
              <div className="space-y-1">
                {section.items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between rounded-[4px] p-2 hover:bg-muted/40"
                  >
                    <div>
                      <div className="text-sm font-medium">{item.label}</div>
                      <div className="text-xs text-muted-foreground">{item.desc}</div>
                    </div>
                    <Switch
                      checked={(prefs as any)[item.key]}
                      onCheckedChange={(v) => {
                        setPrefs({ ...prefs, [item.key]: v });
                        toast.success(`${item.label} ${v ? "enabled" : "disabled"}`);
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============ Security Tab ============
function SecurityTab({ profile }: { profile?: any }) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    current: "",
    new: "",
    confirm: "",
  });
  const [twoFA, setTwoFA] = useState(false);

  const sessions = [
    {
      id: 1,
      device: "MacBook Pro · Chrome",
      location: "Doha, Qatar",
      lastActive: "Active now",
      current: true,
      icon: Monitor,
    },
    {
      id: 2,
      device: "iPhone 15 · Safari",
      location: "Doha, Qatar",
      lastActive: "2 hours ago",
      current: false,
      icon: Smartphone,
    },
    {
      id: 3,
      device: "Windows · Edge",
      location: "Dubai, UAE",
      lastActive: "Yesterday",
      current: false,
      icon: Monitor,
    },
  ];

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Change Password</CardTitle>
          <p className="text-xs text-muted-foreground">
            Use a strong password with at least 8 characters.
          </p>
        </CardHeader>
        <CardContent className="pt-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (passwordForm.new !== passwordForm.confirm) {
                toast.error("Passwords do not match");
                return;
              }
              if (passwordForm.new.length < 8) {
                toast.error("Password must be at least 8 characters");
                return;
              }
              toast.success("Password updated");
              setPasswordForm({ current: "", new: "", confirm: "" });
            }}
            className="space-y-3"
          >
            <div className="space-y-1.5">
              <Label className="text-xs">Current password</Label>
              <div className="relative">
                <Input
                  type={showCurrent ? "text" : "password"}
                  value={passwordForm.current}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, current: e.target.value })
                  }
                  placeholder="Enter current password"
                  className="rounded-[4px] pr-9"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrent ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">New password</Label>
                <div className="relative">
                  <Input
                    type={showNew ? "text" : "password"}
                    value={passwordForm.new}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, new: e.target.value })
                    }
                    placeholder="Min. 8 characters"
                    className="rounded-[4px] pr-9"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showNew ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Confirm new password</Label>
                <div className="relative">
                  <Input
                    type={showConfirm ? "text" : "password"}
                    value={passwordForm.confirm}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, confirm: e.target.value })
                    }
                    placeholder="Re-enter new password"
                    className="rounded-[4px] pr-9"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
            <div className="flex justify-end border-t border-border pt-3">
              <Button type="submit" className="rounded-[4px]">
                <KeyRound className="mr-1.5 h-3.5 w-3.5" />
                Update password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Two-Factor Authentication</CardTitle>
              <p className="text-xs text-muted-foreground">
                Add an extra layer of security to your account.
              </p>
            </div>
            <Switch
              checked={twoFA}
              onCheckedChange={(v) => {
                setTwoFA(v);
                toast.success(`2FA ${v ? "enabled" : "disabled"}`);
              }}
            />
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div
            className="flex items-start gap-3 rounded-[4px] border p-3"
            style={{
              borderColor: twoFA ? "#107C10" : "#EDEBE9",
              backgroundColor: twoFA ? "#DFF6DD" : "transparent",
            }}
          >
            {twoFA ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#107C10]" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 text-[#FFB900]" />
            )}
            <div>
              <div className="text-sm font-medium">
                {twoFA ? "Two-factor authentication is enabled" : "Two-factor authentication is off"}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {twoFA
                  ? "You will be prompted for a verification code on every login."
                  : "Enable 2FA to protect your account with an authenticator app."}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
          <div>
            <CardTitle className="text-base font-semibold">Active Sessions</CardTitle>
            <p className="text-xs text-muted-foreground">
              Devices currently signed into your account
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="rounded-[4px] text-destructive hover:text-destructive"
            onClick={() => toast.info("Signed out of all other devices (demo)")}
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Sign out all
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-3 p-3 hover:bg-muted/40"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-muted/60">
                  <s.icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{s.device}</span>
                    {s.current && (
                      <Badge
                        className="rounded-[4px] text-[9px]"
                        style={{ backgroundColor: "#DFF6DD", color: "#107C10" }}
                      >
                        Current
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {s.location} · {s.lastActive}
                  </div>
                </div>
                {!s.current && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-[4px] text-destructive hover:text-destructive"
                    onClick={() => toast.success(`Signed out of ${s.device}`)}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============ Appearance Tab ============
function AppearanceTab() {
  const { theme, setTheme } = useTheme();
  const [accent, setAccent] = useState("#0078D4");
  const [animations, setAnimations] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [glassmorphism, setGlassmorphism] = useState(true);
  const [compactMode, setCompactMode] = useState(false);
  const [sidebarDefault, setSidebarDefault] = useState("expanded");
  const [language, setLanguage] = useState("en");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const ACCENT_COLORS = [
    { name: "OryxOS Blue", value: "#0078D4" },
    { name: "Indigo", value: "#6366f1" },
    { name: "Emerald", value: "#10b981" },
    { name: "Amber", value: "#f59e0b" },
    { name: "Rose", value: "#f43f5e" },
    { name: "Violet", value: "#8b5cf6" },
    { name: "Cyan", value: "#06b6d4" },
    { name: "Orange", value: "#f97316" },
  ];

  // Load settings on mount
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch("/api/cpanel/settings");
        if (res.ok) {
          const data = await res.json();
          const s = data.settings || {};
          if (s.accentColor) setAccent(s.accentColor);
          if (s.animations !== undefined) setAnimations(s.animations === "true");
          if (s.reduceMotion !== undefined) setReduceMotion(s.reduceMotion === "true");
          if (s.glassmorphism !== undefined) setGlassmorphism(s.glassmorphism === "true");
          if (s.compactMode !== undefined) setCompactMode(s.compactMode === "true");
        }
      } catch { /* use defaults */ } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  // Apply accent color to CSS variables
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty("--primary", accent);
      document.documentElement.style.setProperty("--ring", accent);
    }
  }, [accent]);

  const saveAccent = useCallback(async (color: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/cpanel/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "accentColor", value: color }),
      });
      if (res.ok) toast.success("Accent color saved");
      else toast.error("Failed to save accent color");
    } catch {
      toast.error("Failed to save accent color");
    } finally {
      setSaving(false);
    }
  }, []);

  const saveAll = useCallback(async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/cpanel/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            accentColor: accent,
            animations: String(animations),
            reduceMotion: String(reduceMotion),
            glassmorphism: String(glassmorphism),
            compactMode: String(compactMode),
          },
        }),
      });
      if (res.ok) toast.success("Appearance settings saved");
      else toast.error("Failed to save settings");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }, [accent, animations, reduceMotion, glassmorphism, compactMode]);

  const themes = [
    { id: "light", label: "Light", icon: Sun, desc: "Bright background" },
    { id: "dark", label: "Dark", icon: Moon, desc: "Easy on the eyes" },
    { id: "system", label: "System", icon: Laptop, desc: "Match OS" },
  ];

  const languages = [
    { id: "en", label: "English" },
    { id: "ar", label: "العربية (Arabic)" },
    { id: "fr", label: "Français" },
    { id: "es", label: "Español" },
    { id: "de", label: "Deutsch" },
    { id: "zh", label: "中文" },
    { id: "ja", label: "日本語" },
  ];

  if (loading) {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Appearance</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Customize theme, colors, and visual preferences</p>
        </div>
        <div className="flex items-center justify-center rounded-[4px] border border-border bg-card p-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Appearance</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Customize theme, colors, and visual preferences</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Theme Mode + Visual toggles */}
        <Card className="rounded-[4px]">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="text-sm font-semibold">Theme Mode</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid grid-cols-3 gap-3">
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setTheme(t.id);
                    toast.success(`Switched to ${t.label} theme`);
                  }}
                  className={`flex flex-col items-center gap-2 rounded-[4px] border-2 p-4 text-center transition-all ${
                    theme === t.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                  }`}
                >
                  <t.icon className="h-6 w-6" style={theme === t.id ? { color: accent } : undefined} />
                  <span className="text-sm font-medium" style={theme === t.id ? { color: accent } : undefined}>
                    {t.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground">{t.desc}</span>
                </button>
              ))}
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm">Animations</Label>
                  <p className="text-[10px] text-muted-foreground">Enable smooth transitions</p>
                </div>
                <Switch checked={animations} onCheckedChange={setAnimations} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm">Reduce motion</Label>
                  <p className="text-[10px] text-muted-foreground">Minimize animations</p>
                </div>
                <Switch checked={reduceMotion} onCheckedChange={setReduceMotion} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm">Glassmorphism effects</Label>
                  <p className="text-[10px] text-muted-foreground">Frosted glass blur</p>
                </div>
                <Switch checked={glassmorphism} onCheckedChange={setGlassmorphism} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm">Compact mode</Label>
                  <p className="text-[10px] text-muted-foreground">Tighter spacing</p>
                </div>
                <Switch checked={compactMode} onCheckedChange={setCompactMode} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Accent Color + Preview */}
        <Card className="rounded-[4px]">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="text-sm font-semibold">Accent Color</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid grid-cols-4 gap-3">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => {
                    setAccent(c.value);
                    saveAccent(c.value);
                  }}
                  className={`flex flex-col items-center gap-2 rounded-[4px] border p-3 transition-all ${
                    accent === c.value ? "shadow-sm" : "border-border hover:bg-muted/50"
                  }`}
                  style={accent === c.value ? { borderColor: c.value, backgroundColor: `${c.value}08` } : undefined}
                >
                  <div className="relative h-8 w-8 rounded-[4px]" style={{ background: c.value }}>
                    {accent === c.value && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="h-3 w-3 rounded-full bg-white" />
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground">{c.name}</span>
                </button>
              ))}
            </div>

            <Separator />

            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Preview</h4>
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-3 rounded-[4px] border border-border p-3">
                  <div className="h-4 w-4 rounded-[4px]" style={{ background: accent }} />
                  <span className="text-sm">Primary button color</span>
                </div>
                <div className="flex gap-2">
                  <button
                    className="rounded-[4px] px-4 py-2 text-sm font-medium text-white"
                    style={{ background: accent }}
                  >
                    Primary
                  </button>
                  <button className="rounded-[4px] border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent/50">
                    Secondary
                  </button>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-1.5">
              <Label className="text-xs">Language</Label>
              <Select
                value={language}
                onValueChange={(v) => {
                  setLanguage(v);
                  toast.success("Language preference saved");
                }}
              >
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {languages.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">Changes will apply on next page reload.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Save button */}
      <div className="flex justify-end">
        <Button onClick={saveAll} disabled={saving} className="gap-2 rounded-[4px]">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Save All Appearance Settings
        </Button>
      </div>
    </div>
  );
}
