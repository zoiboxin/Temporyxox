"use client";

import { useEffect, useState } from "react";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  User,
  Settings as SettingsIcon,
  Shield,
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Camera,
  Lock,
  KeyRound,
  Fingerprint,
  Smartphone as PhoneIcon,
  LogOut,
  Eye,
  EyeOff,
  Moon,
  Sun,
  Laptop,
  Languages,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  Upload,
} from "lucide-react";
import { ModuleHeader, ModuleSubTabs, OFFICE } from "@/components/oryxos/shared/module-primitives";
import { useAppStore } from "@/stores/app-store";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

type Tab = "personal" | "preferences" | "security" | "sessions";

const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "personal", label: "Personal", icon: User },
  { id: "preferences", label: "Preferences", icon: SettingsIcon },
  { id: "security", label: "Security", icon: Shield },
  { id: "sessions", label: "Sessions", icon: Monitor },
];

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

const mockSessions: Session[] = [
  { id: "s1", device: "desktop", browser: "Chrome 121", os: "macOS Sonoma", ip: "203.0.113.42", location: "Dubai, UAE", lastActive: "2025-12-09T09:15:00Z", current: true },
  { id: "s2", device: "mobile", browser: "Safari Mobile", os: "iOS 18.1", ip: "203.0.113.108", location: "Dubai, UAE", lastActive: "2025-12-08T22:40:00Z", current: false },
  { id: "s3", device: "desktop", browser: "Edge 121", os: "Windows 11", ip: "198.51.100.7", location: "London, UK", lastActive: "2025-12-07T14:25:00Z", current: false },
];

export function ProfileModule() {
  const { user } = useAppStore();
  const [tab, setTab] = useState<Tab>("personal");
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(user?.name || "Aisha Khan");
  const [email, setEmail] = useState(user?.email || "aisha@oryxos.io");
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || "CEO");
  const [phone, setPhone] = useState("+971 50 123 4567");
  const [location, setLocation] = useState("Dubai, UAE");
  const [bio, setBio] = useState("Building the future of work at OryxOS. Passionate about product, design and people.");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [language, setLanguage] = useState("en");
  const [timezone, setTimezone] = useState("Asia/Dubai");
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);
  const [autoSave, setAutoSave] = useState(true);
  const [compactMode, setCompactMode] = useState(false);

  // 2FA state
  const [twoFAOpen, setTwoFAOpen] = useState(false);
  const [twoFAEnabled, setTwoFAEnabled] = useState(true);
  const [step, setStep] = useState<"intro" | "qr" | "verify" | "backup">("intro");
  const [verifyCode, setVerifyCode] = useState("");

  // Password change
  const [pwOpen, setPwOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw] = useState(false);

  // Sessions
  const [sessions, setSessions] = useState<Session[]>(mockSessions);

  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setAvatarUrl(ev.target?.result as string);
      toast.success("Avatar updated");
    };
    reader.readAsDataURL(file);
  };

  const handleSavePersonal = () => {
    toast.success("Profile saved");
  };

  const handleChangePassword = () => {
    if (!currentPw || !newPw || !confirmPw) {
      toast.error("All fields are required");
      return;
    }
    if (newPw !== confirmPw) {
      toast.error("Passwords don't match");
      return;
    }
    if (newPw.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    toast.success("Password changed successfully");
    setPwOpen(false);
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
  };

  const handle2FASetup = () => {
    if (step === "intro") {
      setStep("qr");
    } else if (step === "qr") {
      setStep("verify");
    } else if (step === "verify") {
      if (verifyCode.length !== 6) {
        toast.error("Enter the 6-digit code");
        return;
      }
      setStep("backup");
    } else if (step === "backup") {
      setTwoFAEnabled(true);
      toast.success("Two-factor authentication enabled");
      setTwoFAOpen(false);
      setStep("intro");
      setVerifyCode("");
    }
  };

  const handleDisable2FA = () => {
    setTwoFAEnabled(false);
    toast.success("Two-factor authentication disabled");
  };

  const revokeSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    toast.success("Session revoked");
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={User}
        accent={OFFICE.primary}
        title="Profile"
        description="Manage your personal info, preferences, security and active sessions."
      />

      {/* Profile header */}
      <Card className="mb-4 rounded-[4px] border-[#EDEBE9]">
        <CardContent className="p-4">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <div className="relative">
              <Avatar className="h-24 w-24 border-4 border-[#EDEBE9]">
                {avatarUrl ? <AvatarImage src={avatarUrl} alt={name} /> : null}
                <AvatarFallback className="rounded-full text-2xl font-bold text-white" style={{ backgroundColor: OFFICE.primary }}>
                  {initials}
                </AvatarFallback>
              </Avatar>
              <label className="absolute bottom-0 right-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#0078D4] text-white hover:bg-[#106EBE]">
                <Camera className="h-3.5 w-3.5" />
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              </label>
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-xl font-bold" style={{ color: OFFICE.text }}>{name}</h2>
              <p className="text-sm text-muted-foreground">{jobTitle}</p>
              <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs text-muted-foreground sm:justify-start">
                <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {email}</span>
                <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {phone}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {location}</span>
              </div>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Badge variant="secondary" className="rounded-[3px] bg-[#DEECF9] text-[10px] text-[#0078D4]">
                {twoFAEnabled ? "2FA On" : "2FA Off"}
              </Badge>
              <Badge variant="secondary" className="rounded-[3px] bg-[#DFF6DD] text-[10px] text-[#107C10]">
                Active
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <ModuleSubTabs tabs={TABS} value={tab} onChange={(t: Tab) => setTab(t)} layoutId="profile-tab-active" />

      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {tab === "personal" && (
          <Card className="rounded-[4px] border-[#EDEBE9]">
            <CardHeader className="p-4"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Personal Information</CardTitle></CardHeader>
            <CardContent className="space-y-3 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs">Full Name</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} className="rounded-[4px]" />
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-[4px]" />
                </div>
                <div>
                  <Label className="text-xs">Job Title</Label>
                  <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className="rounded-[4px]" />
                </div>
                <div>
                  <Label className="text-xs">Phone</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-[4px]" />
                </div>
                <div>
                  <Label className="text-xs">Location</Label>
                  <Input value={location} onChange={(e) => setLocation(e.target.value)} className="rounded-[4px]" />
                </div>
              </div>
              <div>
                <Label className="text-xs">Bio</Label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full rounded-[4px] border border-[#EDEBE9] bg-background px-3 py-2 text-sm"
                />
              </div>
              <Button onClick={handleSavePersonal} className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]">
                Save Changes
              </Button>
            </CardContent>
          </Card>
        )}

        {tab === "preferences" && (
          <div className="space-y-4">
            <Card className="rounded-[4px] border-[#EDEBE9]">
              <CardHeader className="p-4"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Appearance</CardTitle></CardHeader>
              <CardContent className="space-y-3 p-4">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "light", label: "Light", icon: Sun },
                    { id: "dark", label: "Dark", icon: Moon },
                    { id: "system", label: "System", icon: Laptop },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setTheme(opt.id)}
                      className={cn(
                        "flex flex-col items-center gap-2 rounded-[4px] border-2 p-3 transition-colors",
                        theme === opt.id ? "border-[#0078D4] bg-[#DEECF9]" : "border-[#EDEBE9]"
                      )}
                    >
                      <opt.icon className="h-4 w-4" style={{ color: theme === opt.id ? "#0078D4" : "#605E5C" }} />
                      <span className="text-xs font-medium" style={{ color: OFFICE.text }}>{opt.label}</span>
                    </button>
                  ))}
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Compact mode</div>
                    <div className="text-xs text-muted-foreground">Reduce padding and font sizes</div>
                  </div>
                  <Switch checked={compactMode} onCheckedChange={setCompactMode} />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[4px] border-[#EDEBE9]">
              <CardHeader className="p-4"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Localization</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
                <div>
                  <Label className="text-xs">Language</Label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger className="rounded-[4px]"><Languages className="mr-1 h-3.5 w-3.5" /><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="ar">العربية</SelectItem>
                      <SelectItem value="fr">Français</SelectItem>
                      <SelectItem value="es">Español</SelectItem>
                      <SelectItem value="de">Deutsch</SelectItem>
                      <SelectItem value="zh">中文</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger className="rounded-[4px]"><Clock className="mr-1 h-3.5 w-3.5" /><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Asia/Dubai">Dubai (GMT+4)</SelectItem>
                      <SelectItem value="America/New_York">New York (GMT-5)</SelectItem>
                      <SelectItem value="Europe/London">London (GMT+0)</SelectItem>
                      <SelectItem value="Asia/Tokyo">Tokyo (GMT+9)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[4px] border-[#EDEBE9]">
              <CardHeader className="p-4"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Notifications</CardTitle></CardHeader>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Email notifications</div>
                    <div className="text-xs text-muted-foreground">Receive emails for important updates</div>
                  </div>
                  <Switch checked={emailNotif} onCheckedChange={setEmailNotif} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Push notifications</div>
                    <div className="text-xs text-muted-foreground">Browser push alerts</div>
                  </div>
                  <Switch checked={pushNotif} onCheckedChange={setPushNotif} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Weekly digest</div>
                    <div className="text-xs text-muted-foreground">Summary every Monday morning</div>
                  </div>
                  <Switch checked={weeklyDigest} onCheckedChange={setWeeklyDigest} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Auto-save drafts</div>
                    <div className="text-xs text-muted-foreground">Save form changes automatically</div>
                  </div>
                  <Switch checked={autoSave} onCheckedChange={setAutoSave} />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {tab === "security" && (
          <div className="space-y-4">
            <Card className="rounded-[4px] border-[#EDEBE9]">
              <CardHeader className="p-4"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Password</CardTitle></CardHeader>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Last changed 3 months ago</div>
                  <div className="text-xs text-muted-foreground">We recommend changing your password every 90 days</div>
                </div>
                <Button variant="outline" className="rounded-[4px]" onClick={() => setPwOpen(true)}>
                  <KeyRound className="h-4 w-4" /> Change
                </Button>
              </CardContent>
            </Card>

            <Card className="rounded-[4px] border-[#EDEBE9]">
              <CardHeader className="p-4"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Two-Factor Authentication</CardTitle></CardHeader>
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <span className={cn("flex h-10 w-10 items-center justify-center rounded-[4px]", twoFAEnabled ? "bg-[#DFF6DD]" : "bg-[#FDE7E9]")}>
                    <Fingerprint className={cn("h-5 w-5", twoFAEnabled ? "text-[#107C10]" : "text-[#A4262C]")} />
                  </span>
                  <div>
                    <div className="text-sm font-medium" style={{ color: OFFICE.text }}>
                      {twoFAEnabled ? "Enabled" : "Disabled"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {twoFAEnabled ? "Extra layer of security active" : "Add an extra layer of security"}
                    </div>
                  </div>
                </div>
                {twoFAEnabled ? (
                  <Button variant="outline" className="rounded-[4px] text-[#A4262C]" onClick={handleDisable2FA}>
                    Disable
                  </Button>
                ) : (
                  <Button className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]" onClick={() => setTwoFAOpen(true)}>
                    Enable
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-[4px] border-[#EDEBE9]">
              <CardHeader className="p-4"><CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Security Checklist</CardTitle></CardHeader>
              <CardContent className="space-y-2 p-4">
                {[
                  { label: "Strong password", done: true },
                  { label: "Two-factor authentication", done: twoFAEnabled },
                  { label: "Verified email", done: true },
                  { label: "Verified phone", done: true },
                  { label: "Backup codes generated", done: twoFAEnabled },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2 text-sm">
                    {item.done ? (
                      <CheckCircle2 className="h-4 w-4 text-[#107C10]" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-[#FFB900]" />
                    )}
                    <span style={{ color: OFFICE.text }}>{item.label}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {tab === "sessions" && (
          <Card className="rounded-[4px] border-[#EDEBE9]">
            <CardHeader className="flex flex-row items-center justify-between p-4">
              <CardTitle className="text-sm font-semibold" style={{ color: OFFICE.text }}>Active Sessions</CardTitle>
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
            <CardContent className="space-y-2 p-4">
              {sessions.map((s) => {
                const DeviceIcon = s.device === "desktop" ? Monitor : s.device === "mobile" ? Smartphone : Tablet;
                return (
                  <div key={s.id} className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-[#EDEBE9]">
                      <DeviceIcon className="h-4 w-4 text-[#605E5C]" />
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium" style={{ color: OFFICE.text }}>{s.os} • {s.browser}</span>
                        {s.current ? (
                          <Badge variant="secondary" className="rounded-[3px] bg-[#DFF6DD] text-[10px] text-[#107C10]">Current</Badge>
                        ) : null}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Globe className="h-3 w-3" /> {s.location}</span>
                        <span>{s.ip} • Last active {new Date(s.lastActive).toLocaleString()}</span>
                      </div>
                    </div>
                    {s.current ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : (
                      <Button size="sm" variant="ghost" className="rounded-[4px] text-[#A4262C]" onClick={() => revokeSession(s.id)}>
                        <Trash2 className="h-3.5 w-3.5" /> Revoke
                      </Button>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </motion.div>

      {/* Password change dialog */}
      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent className="rounded-[4px] sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>Enter your current password and a new one.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Current Password</Label>
              <div className="relative">
                <Input type={showPw ? "text" : "password"} value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} className="rounded-[4px] pr-9" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label className="text-xs">New Password</Label>
              <Input type={showPw ? "text" : "password"} value={newPw} onChange={(e) => setNewPw(e.target.value)} className="rounded-[4px]" />
            </div>
            <div>
              <Label className="text-xs">Confirm New Password</Label>
              <Input type={showPw ? "text" : "password"} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} className="rounded-[4px]" />
            </div>
            {newPw ? (
              <div className="rounded-[4px] border border-[#EDEBE9] p-2 text-xs">
                <div className="flex items-center gap-1.5">
                  {newPw.length >= 8 ? <CheckCircle2 className="h-3 w-3 text-[#107C10]" /> : <AlertCircle className="h-3 w-3 text-[#A4262C]" />}
                  At least 8 characters
                </div>
                <div className="flex items-center gap-1.5">
                  {/[A-Z]/.test(newPw) ? <CheckCircle2 className="h-3 w-3 text-[#107C10]" /> : <AlertCircle className="h-3 w-3 text-[#A4262C]" />}
                  At least one uppercase letter
                </div>
                <div className="flex items-center gap-1.5">
                  {/[0-9]/.test(newPw) ? <CheckCircle2 className="h-3 w-3 text-[#107C10]" /> : <AlertCircle className="h-3 w-3 text-[#A4262C]" />}
                  At least one number
                </div>
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPwOpen(false)} className="rounded-[4px]">Cancel</Button>
            <Button onClick={handleChangePassword} className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]">
              Change Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2FA setup dialog */}
      <Dialog open={twoFAOpen} onOpenChange={(o) => { setTwoFAOpen(o); if (!o) setStep("intro"); }}>
        <DialogContent className="rounded-[4px] sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Fingerprint className="h-5 w-5 text-[#0078D4]" /> Enable Two-Factor Authentication
            </DialogTitle>
            <DialogDescription>
              {step === "intro" && "Protect your account with an extra layer of security."}
              {step === "qr" && "Scan this QR code with your authenticator app."}
              {step === "verify" && "Enter the 6-digit code from your app."}
              {step === "backup" && "Save these backup codes in a safe place."}
            </DialogDescription>
          </DialogHeader>

          {step === "intro" && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-[4px] border border-[#EDEBE9] p-3">
                <PhoneIcon className="h-5 w-5 text-[#0078D4]" />
                <div>
                  <div className="text-sm font-medium" style={{ color: OFFICE.text }}>Authenticator App</div>
                  <div className="text-xs text-muted-foreground">Use Google Authenticator, Authy, or 1Password</div>
                </div>
              </div>
              <ol className="ml-4 list-decimal space-y-1 text-sm text-muted-foreground">
                <li>Install an authenticator app</li>
                <li>Scan the QR code</li>
                <li>Enter the 6-digit code</li>
                <li>Save your backup codes</li>
              </ol>
            </div>
          )}

          {step === "qr" && (
            <div className="flex flex-col items-center">
              <div className="rounded-[4px] border-2 border-[#0078D4] bg-white p-3">
                <div className="grid grid-cols-12 gap-px">
                  {Array.from({ length: 144 }).map((_, i) => (
                    <div key={i} className="h-3 w-3" style={{ backgroundColor: (i * 7 + 13) % 3 === 0 ? "black" : "white" }} />
                  ))}
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Or enter this code manually:</p>
              <code className="mt-1 rounded-[4px] bg-[#EDEBE9] px-2 py-1 font-mono text-xs">JBSWY3DPEHPK3PXP</code>
            </div>
          )}

          {step === "verify" && (
            <div className="space-y-2">
              <Label className="text-xs">6-digit code</Label>
              <Input
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className="rounded-[4px] text-center font-mono text-2xl tracking-widest"
                maxLength={6}
                autoFocus
              />
            </div>
          )}

          {step === "backup" && (
            <div className="space-y-2">
              <Label className="text-xs">Backup codes (save these!)</Label>
              <div className="grid grid-cols-2 gap-1 rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8] p-3 font-mono text-xs">
                {["ABCDEF12", "GHIJKL34", "MNOPQR56", "STUVWX78", "YZABCD90", "EFGHIJ12", "KLMNOP34", "QRSTUV56"].map((c) => (
                  <div key={c}>{c}</div>
                ))}
              </div>
              <Button variant="outline" size="sm" className="w-full rounded-[4px]" onClick={() => toast.success("Codes downloaded")}>
                <Upload className="h-3.5 w-3.5" /> Download
              </Button>
            </div>
          )}

          <DialogFooter>
            {step !== "intro" ? (
              <Button variant="ghost" onClick={() => setStep(step === "qr" ? "intro" : step === "verify" ? "qr" : "verify")} className="rounded-[4px]">
                Back
              </Button>
            ) : null}
            <Button onClick={handle2FASetup} className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]">
              {step === "intro" && "Get Started"}
              {step === "qr" && "Next"}
              {step === "verify" && "Verify"}
              {step === "backup" && "I've saved them"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
