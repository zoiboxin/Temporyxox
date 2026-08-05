"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useAppStore } from "@/stores/app-store";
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
  const [tab, setTab] = useState("profile");

  const { data, isLoading } = useQuery({
    queryKey: ["auth-profile"],
    queryFn: () => api.get<{ item: any }>("/api/auth/profile"),
  });

  const profile = data?.item;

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

      <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-4 lg:flex-row">
        <TabsList
          className="flex h-auto w-full shrink-0 flex-col items-stretch gap-1 rounded-[4px] p-1 lg:w-56"
        >
          <TabsTrigger
            value="profile"
            className="justify-start rounded-[4px] px-3 py-2 text-sm"
          >
            <User className="mr-2 h-4 w-4" />
            Profile
          </TabsTrigger>
          <TabsTrigger
            value="workspace"
            className="justify-start rounded-[4px] px-3 py-2 text-sm"
          >
            <Building2 className="mr-2 h-4 w-4" />
            Workspace
          </TabsTrigger>
          <TabsTrigger
            value="notifications"
            className="justify-start rounded-[4px] px-3 py-2 text-sm"
          >
            <Bell className="mr-2 h-4 w-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger
            value="security"
            className="justify-start rounded-[4px] px-3 py-2 text-sm"
          >
            <Shield className="mr-2 h-4 w-4" />
            Security
          </TabsTrigger>
          <TabsTrigger
            value="appearance"
            className="justify-start rounded-[4px] px-3 py-2 text-sm"
          >
            <Palette className="mr-2 h-4 w-4" />
            Appearance
          </TabsTrigger>
        </TabsList>

        <div className="flex-1">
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
              <TabsContent value="profile" className="mt-0">
                <ProfileTab profile={profile} />
              </TabsContent>
              <TabsContent value="workspace" className="mt-0">
                <WorkspaceTab profile={profile} />
              </TabsContent>
              <TabsContent value="notifications" className="mt-0">
                <NotificationsTab />
              </TabsContent>
              <TabsContent value="security" className="mt-0">
                <SecurityTab profile={profile} />
              </TabsContent>
              <TabsContent value="appearance" className="mt-0">
                <AppearanceTab />
              </TabsContent>
            </>
          )}
        </div>
      </Tabs>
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
  const [density, setDensity] = useState("comfortable");
  const [sidebarDefault, setSidebarDefault] = useState("expanded");
  const [language, setLanguage] = useState("en");

  const themes = [
    { id: "light", label: "Light", icon: Sun, desc: "Bright background" },
    { id: "dark", label: "Dark", icon: Moon, desc: "Easy on the eyes" },
    { id: "system", label: "System", icon: Laptop, desc: "Match OS" },
  ];

  const densities = [
    { id: "compact", label: "Compact", desc: "More content per screen" },
    { id: "comfortable", label: "Comfortable", desc: "Balanced spacing" },
    { id: "spacious", label: "Spacious", desc: "Maximum breathing room" },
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

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Theme</CardTitle>
          <p className="text-xs text-muted-foreground">
            Choose how OryxOS looks to you.
          </p>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {themes.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setTheme(t.id);
                  toast.success(`Switched to ${t.label} theme`);
                }}
                className={`rounded-[4px] border-2 p-3 text-left transition-all ${
                  theme === t.id
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-muted-foreground/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-[4px] ${
                      t.id === "light"
                        ? "bg-white text-[#605E5C] border border-border"
                        : t.id === "dark"
                        ? "bg-slate-900 text-white"
                        : "bg-gradient-to-br from-white to-slate-900 text-[#605E5C]"
                    }`}
                  >
                    <t.icon className="h-4 w-4" />
                  </div>
                  {theme === t.id && (
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div className="mt-2 text-sm font-semibold">{t.label}</div>
                <div className="text-xs text-muted-foreground">{t.desc}</div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Display Density</CardTitle>
          <p className="text-xs text-muted-foreground">
            Adjust spacing and sizing of interface elements.
          </p>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {densities.map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  setDensity(d.id);
                  toast.success(`Density set to ${d.label}`);
                }}
                className={`rounded-[4px] border-2 p-3 text-left transition-all ${
                  density === d.id
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-muted-foreground/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Palette className="h-4 w-4 text-muted-foreground" />
                  {density === d.id && (
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div className="mt-2 text-sm font-semibold">{d.label}</div>
                <div className="text-xs text-muted-foreground">{d.desc}</div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="text-base font-semibold">Layout & Language</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Sidebar default state</Label>
            <Select
              value={sidebarDefault}
              onValueChange={(v) => {
                setSidebarDefault(v);
                toast.success(`Sidebar will default to ${v}`);
              }}
            >
              <SelectTrigger className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="expanded">Expanded</SelectItem>
                <SelectItem value="collapsed">Collapsed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1.5">
              <Languages className="h-3 w-3" />
              Language
            </Label>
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
            <p className="text-[10px] text-muted-foreground">
              Changes will apply on next page reload.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
