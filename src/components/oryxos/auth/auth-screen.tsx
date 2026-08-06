"use client";

import { useState, useEffect } from "react";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ArrowLeft,
  Lock,
  Mail,
  User,
  Building2,
  Eye,
  EyeOff,
  ShieldCheck,
  Zap,
  Globe,
  Loader2,
  AlertCircle,
  Check,
} from "lucide-react";

type Mode = "signin" | "signup";

/* ============================================================
 * 1. LogoMark — fetches /api/branding, shows logo image if available,
 *    otherwise a letter badge with gradient + app name with last 2
 *    letters in Office 365 blue.
 * ============================================================ */
type BrandingSettings = {
  app_name?: string;
  logo_url?: string;
};

function LogoMark() {
  const [branding, setBranding] = useState<BrandingSettings | null>(null);

  useEffect(() => {
    let mounted = true;
    api
      .get<{ settings?: BrandingSettings }>("/api/branding")
      .then((data) => {
        if (mounted && data?.settings) setBranding(data.settings);
      })
      .catch(() => {
        /* branding is optional, fall back to defaults */
      });
    return () => {
      mounted = false;
    };
  }, []);

  const appName = branding?.app_name || "ORYXOS";
  const logoUrl = branding?.logo_url;
  const hasLogo = Boolean(logoUrl);
  // Last 2 letters in blue, the rest in foreground
  const rest = appName.slice(0, -2) || appName;
  const lastTwo = appName.length > 2 ? appName.slice(-2) : "";

  return (
    <div className="flex items-center gap-2.5">
      {hasLogo ? (
        <img
          src={logoUrl}
          alt={appName}
          className="h-9 w-9 rounded-[4px] object-cover shadow-sm"
        />
      ) : (
        <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-gradient-to-br from-[#0078D4] to-[#005A9E] text-white shadow-md">
          <span className="text-base font-bold tracking-tight">
            {appName.charAt(0).toUpperCase()}
          </span>
        </div>
      )}
      <span className="text-[17px] font-bold tracking-tight text-foreground">
        {rest}
        {lastTwo && <span className="text-[#0078D4]">{lastTwo}</span>}
      </span>
    </div>
  );
}

/* ============================================================
 * 2. SocialLoginGrid — Google / Microsoft / Apple sign-in buttons.
 *    Each has a hover background tint matching its brand color.
 * ============================================================ */
function SocialLoginGrid() {
  const socials = [
    {
      letter: "G",
      name: "Google",
      hoverBg: "hover:bg-[#4285F4]/10",
      textColor: "text-[#4285F4]",
    },
    {
      letter: "M",
      name: "Microsoft",
      hoverBg: "hover:bg-[#0078D4]/10",
      textColor: "text-[#0078D4]",
    },
    {
      letter: "",
      name: "Apple",
      hoverBg: "hover:bg-foreground/5",
      textColor: "text-foreground",
      icon: "",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {socials.map((s) => (
        <button
          key={s.name}
          type="button"
          onClick={() => toast.info(`${s.name} sign in is not configured (demo)`)}
          aria-label={`Sign in with ${s.name}`}
          className={`flex h-11 items-center justify-center rounded-[4px] border border-border bg-background transition-colors ${s.hoverBg}`}
        >
          {s.name === "Apple" ? (
            // Apple logo glyph
            <svg
              viewBox="0 0 24 24"
              className={`h-4 w-4 ${s.textColor}`}
              fill="currentColor"
            >
              <path d="M17.05 12.04c-.03-2.6 2.13-3.85 2.22-3.91-1.21-1.77-3.1-2.01-3.77-2.04-1.6-.16-3.13.94-3.94.94-.83 0-2.07-.92-3.41-.9-1.75.03-3.37 1.02-4.27 2.59-1.83 3.17-.47 7.85 1.31 10.42.87 1.26 1.91 2.67 3.27 2.62 1.32-.05 1.82-.85 3.41-.85 1.59 0 2.04.85 3.43.82 1.42-.02 2.31-1.28 3.17-2.55 1-1.46 1.41-2.88 1.43-2.95-.03-.01-2.74-1.05-2.77-4.19zM14.6 4.59c.72-.87 1.21-2.06 1.08-3.26-1.04.04-2.31.69-3.06 1.56-.67.76-1.26 2-1.1 3.17 1.16.09 2.35-.59 3.08-1.47z" />
            </svg>
          ) : (
            <span className={`text-lg font-bold ${s.textColor}`}>{s.letter}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ============================================================
 * 3. CampaignSide — right panel of split-screen.
 *    Blue gradient background, rotating slides (ShieldCheck, Zap, Globe)
 *    with AnimatePresence, floating stat cards. For register variant,
 *    shows selected modules frosted card with pricing.
 * ============================================================ */
type CampaignVariant = "login" | "register";

const SLIDES = [
  {
    icon: ShieldCheck,
    title: "Enterprise-grade security",
    desc: "SOC 2 Type II, GDPR, and ISO 27001 compliant. Bank-grade encryption at rest and in transit.",
    stat: { value: "99.99%", label: "Uptime SLA" },
  },
  {
    icon: Zap,
    title: "AI-powered automation",
    desc: "Built-in AI copilot automates workflows across HR, CRM, ERP, projects, finance and more.",
    stat: { value: "10x", label: "Faster workflows" },
  },
  {
    icon: Globe,
    title: "One platform, every module",
    desc: "HR, ERP, CRM, Projects, Collaboration, Finance — unified in a single intelligent workspace.",
    stat: { value: "6+", label: "Modules included" },
  },
];

function CampaignSide({ variant }: { variant: CampaignVariant }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (variant !== "login") return;
    const id = setInterval(() => {
      setActive((a) => (a + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(id);
  }, [variant]);

  const slide = SLIDES[active];
  const SlideIcon = slide.icon;

  return (
    <div
      className="relative hidden overflow-hidden lg:flex lg:flex-col"
      style={{
        background: "linear-gradient(180deg, #0d75e3 0%, #00c3f7 100%)",
      }}
    >
      {/* Decorative floating blobs */}
      <motion.div
        animate={{ y: [0, -24, 0], x: [0, 12, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-32 top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl"
      />
      <motion.div
        animate={{ y: [0, 24, 0], x: [0, -12, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-32 bottom-24 h-80 w-80 rounded-full bg-[#5C2D91]/30 blur-3xl"
      />

      <div className="relative flex h-full flex-col p-12 text-white">
        {/* Top brand mark */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-white/15 backdrop-blur">
            <span className="text-base font-bold">O</span>
          </div>
          <span className="text-lg font-bold tracking-tight">
            ORYX
            <span className="text-white/70">OS</span>
          </span>
        </div>

        {/* Middle content */}
        <div className="my-auto max-w-md">
          {variant === "register" ? (
            <>
              <motion.h2
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-balance text-4xl font-bold leading-tight"
              >
                Everything you need to run your business
              </motion.h2>

              <div className="mt-6 space-y-3">
                {[
                  "All modules included",
                  "No credit card required",
                  "14-day free trial",
                  "Cancel anytime",
                ].map((text, i) => (
                  <motion.div
                    key={text}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.08 }}
                    className="flex items-center gap-3"
                  >
                    <div className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-white/20 backdrop-blur">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-sm text-white/95">{text}</span>
                  </motion.div>
                ))}
              </div>

              {/* Selected modules frosted card with pricing */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45 }}
                className="glass-card mt-8 rounded-[4px] p-5 text-foreground"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Selected modules
                    </div>
                    <div className="mt-1 text-sm font-semibold">All 6 modules</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Trial
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0078D4]">
                      FREE for 14 days
                    </div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {["HR", "ERP", "CRM", "Projects", "Collab", "Finance"].map(
                    (m) => (
                      <div
                        key={m}
                        className="rounded-[4px] bg-muted/60 px-2 py-1.5 text-center text-[11px] font-medium"
                      >
                        {m}
                      </div>
                    )
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-xs text-muted-foreground">After trial</span>
                  <div className="text-right">
                    <span className="text-sm font-bold">$49</span>
                    <span className="text-xs text-muted-foreground"> /user/mo</span>
                  </div>
                </div>
              </motion.div>
            </>
          ) : (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.45 }}
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-[4px] bg-white/15 backdrop-blur">
                    <SlideIcon className="h-7 w-7" />
                  </div>
                  <h2 className="mt-5 text-balance text-3xl font-bold leading-tight">
                    {slide.title}
                  </h2>
                  <p className="mt-3 text-white/85">{slide.desc}</p>
                </motion.div>
              </AnimatePresence>

              {/* Slide indicators */}
              <div className="mt-8 flex gap-2">
                {SLIDES.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setActive(i)}
                    className={`h-1.5 rounded-[4px] transition-all duration-300 ${
                      i === active ? "w-8 bg-white" : "w-4 bg-white/40 hover:bg-white/60"
                    }`}
                  />
                ))}
              </div>

              {/* Floating stat card */}
              <motion.div
                key={`stat-${active}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.5 }}
                className="glass-card mt-8 flex w-fit items-center gap-4 rounded-[4px] p-4 text-foreground"
              >
                <div>
                  <div className="text-2xl font-bold text-[#0078D4]">
                    {slide.stat.value}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {slide.stat.label}
                  </div>
                </div>
                <div className="h-10 w-px bg-border" />
                <div>
                  <div className="flex gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <svg
                        key={i}
                        className="h-3 w-3 fill-[#FFB900]"
                        viewBox="0 0 20 20"
                      >
                        <path d="M10 1l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L10 15.4 4.2 18.8l1.6-6.6L.6 7.8l6.8-.5L10 1z" />
                      </svg>
                    ))}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    Rated 4.9/5 by 2,400+ teams
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </div>

        {/* Bottom testimonial card */}
        <div className="relative rounded-[4px] border border-white/15 bg-white/10 p-5 backdrop-blur">
          <p className="text-sm text-white/95">
            &ldquo;OryxOS replaced six separate tools. Our team finally has one
            source of truth — onboarding took a single afternoon.&rdquo;
          </p>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
              JK
            </div>
            <div>
              <div className="text-sm font-semibold">Jamie K.</div>
              <div className="text-xs text-white/70">COO, Horizon Enterprises</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
 * 4. LoginPage — split-screen layout with form on the left and
 *    CampaignSide on the right.
 * ============================================================ */
function LoginPage() {
  const navigate = useAppStore((s) => s.navigate);
  const setUser = useAppStore((s) => s.setUser);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPwd, setShowPwd] = useState(false);
  const [email, setEmail] = useState("admin@oryxos.com");
  const [pwd, setPwd] = useState("OryxOS2025!");

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<{ user: any; enabledModules?: string[]; userPreferences?: Record<string, any> }>("/api/auth/signin", {
        email,
        password: pwd,
      });
      setUser(res.user);
      // Store enabled modules in localStorage for the dashboard to read
      if (res.enabledModules) {
        localStorage.setItem("oryxos_enabled_modules", JSON.stringify(res.enabledModules));
      }
      // Apply user preferences from server (cross-device sync)
      if (res.userPreferences) {
        const prefs = res.userPreferences;
        // QuickDrop position
        if (prefs.quickDropPos) {
          try { localStorage.setItem("oryxos_quickdrop_pos", JSON.stringify(prefs.quickDropPos)); } catch {}
        }
        // QuickDrop settings
        if (prefs.quickDropSettings) {
          try { localStorage.setItem("oryxos_quickdrop_settings", JSON.stringify(prefs.quickDropSettings)); } catch {}
        }
        // Sticky notes data
        if (prefs.stickyNotes) {
          try { localStorage.setItem("oryxos_sticky_notes", JSON.stringify(prefs.stickyNotes)); } catch {}
        }
        // Apply Zustand store preferences (dock states, sidebar, sub-tabs)
        const storeUpdates: Record<string, any> = {};
        const syncKeys = [
          "quickDropDocked", "stickyNotesDocked", "dockedNoteIds",
          "sidebarCollapsed", "sidebarHidden", "module",
          "settingsSubTab", "hrmSubTab", "crmSubTab", "erpSubTab",
          "projectsSubTab", "financeSubTab", "assetsSubTab",
          "procurementSubTab", "inventorySubTab", "vendorManagementSubTab",
          "expensesSubTab", "pathologyLabSubTab", "workspaceSubTab",
        ];
        for (const key of syncKeys) {
          if (prefs[key] !== undefined) storeUpdates[key] = prefs[key];
        }
        if (Object.keys(storeUpdates).length > 0) {
          // Use a small delay to ensure store is ready
          setTimeout(() => useAppStore.setState(storeUpdates), 100);
        }
      }
      toast.success(`Welcome back, ${res.user.name.split(" ")[0]}!`);
      navigate("dashboard");
    } catch (err: any) {
      setError(err.message || "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* ===== Left: Form panel ===== */}
      <div className="flex min-h-screen flex-col bg-[#F8F8F8] dark:bg-background">
        {/* Top bar with back to home */}
        <div className="flex items-center justify-between p-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("landing")}
            className="rounded-[4px]"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to home
          </Button>
        </div>

        {/* Form card */}
        <div className="flex flex-1 items-center justify-center px-6 pb-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="glass-card w-full max-w-md rounded-[4px] p-8"
          >
            <LogoMark />

            <div className="mt-6">
              <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Sign in to your workspace to continue.
              </p>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-4 flex items-start gap-2 rounded-[4px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            <form onSubmit={handleSignIn} className="mt-6 space-y-4">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="space-y-2"
              >
                <Label htmlFor="si-email">Email or username</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="si-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="rounded-[4px] pl-9"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="space-y-2"
              >
                <div className="flex items-center justify-between">
                  <Label htmlFor="si-pwd">Password</Label>
                  <button
                    type="button"
                    className="text-xs font-medium text-[#0078D4] hover:underline"
                    onClick={() => navigate("forgot-password")}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="si-pwd"
                    type={showPwd ? "text" : "password"}
                    required
                    value={pwd}
                    onChange={(e) => setPwd(e.target.value)}
                    placeholder="••••••••"
                    className="rounded-[4px] pl-9 pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPwd ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="flex items-center gap-2"
              >
                <Checkbox id="si-remember" defaultChecked />
                <Label htmlFor="si-remember" className="text-sm font-normal">
                  Remember me
                </Label>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E] disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </motion.div>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">
                or continue with
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <SocialLoginGrid />

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("module-selection")}
                className="font-medium text-[#0078D4] hover:underline"
              >
                Sign up
              </button>
            </p>

            {/* Demo credentials hint */}
            <div className="mt-5 rounded-[4px] border border-[#0078D4]/20 bg-[#0078D4]/5 p-3">
              <p className="text-xs font-medium text-[#0078D4]">
                Demo credentials
              </p>
              <div className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>admin@oryxos.com</span>
                  <code className="rounded-[4px] bg-background px-1.5 py-0.5">
                    OryxOS2025!
                  </code>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ===== Right: Campaign panel ===== */}
      <CampaignSide variant="login" />
    </div>
  );
}

/* ============================================================
 * 5. RegisterPage — split-screen layout for new account creation.
 * ============================================================ */
function RegisterPage() {
  const navigate = useAppStore((s) => s.navigate);
  const setUser = useAppStore((s) => s.setUser);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPwd, setShowPwd] = useState(false);
  const [terms, setTerms] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [pwd, setPwd] = useState("");

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pwd.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      // Read selected modules from localStorage (saved by ModuleSelectionPage)
      let selectedModules: string[] = [];
      try {
        const saved = localStorage.getItem("oryxos_selected_modules");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) selectedModules = parsed;
        }
      } catch { /* non-fatal */ }

      const res = await api.post<{ user: any; enabledModules?: string[] }>("/api/auth/signup", {
        name,
        email,
        password: pwd,
        companyName: company,
        selectedModules,
      });
      setUser(res.user);
      // Store enabled modules in localStorage for the dashboard to read
      if (res.enabledModules) {
        localStorage.setItem("oryxos_enabled_modules", JSON.stringify(res.enabledModules));
      }
      toast.success("Account created! Welcome to OryxOS.");
      navigate("dashboard");
    } catch (err: any) {
      setError(err.message || "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  // Password strength meter
  const strength =
    pwd.length >= 12 ? 4 : pwd.length >= 8 ? 3 : pwd.length >= 4 ? 2 : pwd.length > 0 ? 1 : 0;
  const strengthColors = ["#EDEBE9", "#D83B01", "#FFB900", "#107C10", "#107C10"];
  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* ===== Left: Form panel ===== */}
      <div className="flex min-h-screen flex-col bg-[#F8F8F8] dark:bg-background">
        {/* Top bar with back to home */}
        <div className="flex items-center justify-between p-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("module-selection")}
            className="rounded-[4px]"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to modules
          </Button>
        </div>

        {/* Form card */}
        <div className="flex flex-1 items-center justify-center px-6 pb-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="glass-card w-full max-w-md rounded-[4px] p-8"
          >
            <LogoMark />

            <div className="mt-6">
              <h1 className="text-2xl font-bold tracking-tight">
                Create your account
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Start your 14-day free trial. No credit card required.
              </p>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-4 flex items-start gap-2 rounded-[4px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            <form onSubmit={handleSignUp} className="mt-6 space-y-4">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="space-y-2"
              >
                <Label htmlFor="su-name">Full name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="su-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Sarah Al-Mansoori"
                    className="rounded-[4px] pl-9"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="space-y-2"
              >
                <Label htmlFor="su-email">Work email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="su-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="rounded-[4px] pl-9"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="space-y-2"
              >
                <Label htmlFor="su-company">Company name</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="su-company"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Acme Inc."
                    className="rounded-[4px] pl-9"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="space-y-2"
              >
                <Label htmlFor="su-pwd">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="su-pwd"
                    type={showPwd ? "text" : "password"}
                    required
                    value={pwd}
                    onChange={(e) => setPwd(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="rounded-[4px] pl-9 pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPwd ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {pwd && (
                  <div className="flex items-center gap-2 pt-1">
                    <div className="flex flex-1 gap-1">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="h-1 flex-1 rounded-[4px] transition-colors"
                          style={{
                            backgroundColor:
                              i <= strength
                                ? strengthColors[strength]
                                : "#EDEBE9",
                          }}
                        />
                      ))}
                    </div>
                    <span className="w-12 text-[11px] font-medium text-muted-foreground">
                      {strengthLabels[strength]}
                    </span>
                  </div>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="flex items-start gap-2"
              >
                <Checkbox
                  id="su-terms"
                  checked={terms}
                  onCheckedChange={(v) => setTerms(v === true)}
                  className="mt-0.5"
                />
                <Label
                  htmlFor="su-terms"
                  className="text-xs font-normal leading-relaxed"
                >
                  I agree to the{" "}
                  <a
                    href="#"
                    className="font-medium text-[#0078D4] hover:underline"
                  >
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a
                    href="#"
                    className="font-medium text-[#0078D4] hover:underline"
                  >
                    Privacy Policy
                  </a>
                </Label>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <Button
                  type="submit"
                  disabled={loading || !terms}
                  className="w-full rounded-[4px] bg-[#0078D4] text-white hover:bg-[#005A9E] disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating account…
                    </>
                  ) : (
                    <>
                      Create free account
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </motion.div>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("signin")}
                className="font-medium text-[#0078D4] hover:underline"
              >
                Sign in
              </button>
            </p>
          </motion.div>
        </div>
      </div>

      {/* ===== Right: Campaign panel ===== */}
      <CampaignSide variant="register" />
    </div>
  );
}

/* ============================================================
 * 6. AuthScreen (Main Export) — accepts `mode` prop and renders the
 *    appropriate split-screen view. Exports both LoginPage and
 *    RegisterPage for backward compatibility.
 * ============================================================ */
export function AuthScreen({ mode = "signin" }: { mode?: Mode }) {
  return mode === "signup" ? <RegisterPage /> : <LoginPage />;
}

// Backward-compatibility named exports
export { LoginPage, RegisterPage, LogoMark, SocialLoginGrid, CampaignSide };
