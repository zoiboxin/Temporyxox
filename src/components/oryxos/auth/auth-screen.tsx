"use client";

import { useState } from "react";
import { useAppStore } from "@/stores/app-store";
import { api, ApiError } from "@/lib/api-client";
import { OryxLogo } from "@/components/oryxos/shared/oryx-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { toast } from "sonner";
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
  Sparkles,
  Check,
  Globe,
  Zap,
} from "lucide-react";

type Mode = "signin" | "signup";

export function AuthScreen({ mode: initialMode = "signin" }: { mode?: Mode }) {
  const navigate = useAppStore((s) => s.navigate);
  const setUser = useAppStore((s) => s.setUser);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  // signin fields
  const [siEmail, setSiEmail] = useState("admin@oryxos.com");
  const [siPwd, setSiPwd] = useState("OryxOS2025!");

  // signup fields
  const [suName, setSuName] = useState("");
  const [suEmail, setSuEmail] = useState("");
  const [suCompany, setSuCompany] = useState("");
  const [suPwd, setSuPwd] = useState("");

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post<{ user: any }>("/api/auth/signin", {
        email: siEmail,
        password: siPwd,
      });
      setUser(res.user);
      toast.success(`Welcome back, ${res.user.name.split(" ")[0]}!`);
      navigate("dashboard");
    } catch (err: any) {
      toast.error(err.message || "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (suPwd.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ user: any }>("/api/auth/signup", {
        name: suName,
        email: suEmail,
        password: suPwd,
        companyName: suCompany,
      });
      setUser(res.user);
      toast.success("Account created! Welcome to OryxOS.");
      navigate("dashboard");
    } catch (err: any) {
      toast.error(err.message || "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* ===== Left: Brand panel ===== */}
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-[#0078D4] via-[#106EBE] to-[#005a9e] lg:flex lg:flex-col">
        <div className="absolute inset-0 bg-grid-pattern opacity-10" />
        <div className="absolute -left-20 top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -right-20 bottom-20 h-72 w-72 rounded-full bg-[#5C2D91]/30 blur-3xl" />

        <div className="relative flex h-full flex-col p-10 text-white">
          {/* top logo */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-white/15 backdrop-blur">
              <OryxLogo showText={false} size={28} />
            </div>
            <span className="text-lg font-bold tracking-tight">
              Oryx<span className="opacity-80">OS</span>
            </span>
          </div>

          {/* middle content */}
          <div className="my-auto max-w-md">
            <h1 className="text-balance text-4xl font-bold leading-tight">
              Run your entire business on one intelligent platform.
            </h1>
            <p className="mt-4 text-white/80">
              HR, ERP, CRM, Projects & Collaboration — unified with AI
              automation and built on scalable microservices.
            </p>

            <div className="mt-8 space-y-3">
              {[
                { icon: Sparkles, text: "AI copilot across every module" },
                { icon: ShieldCheck, text: "SOC 2 + GDPR, bank-grade security" },
                { icon: Zap, text: "99.99% uptime, auto-scaling infra" },
                { icon: Globe, text: "Multi-tenant, multi-region ready" },
              ].map((f) => (
                <div key={f.text} className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-white/15 backdrop-blur">
                    <f.icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm text-white/90">{f.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* testimonial */}
          <div className="relative rounded-[4px] border border-white/15 bg-white/10 p-5 backdrop-blur">
            <div className="flex gap-1">
              {[...Array(5)].map((_, i) => (
                <svg key={i} className="h-4 w-4 fill-[#FFB900]" viewBox="0 0 20 20">
                  <path d="M10 1l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L10 15.4 4.2 18.8l1.6-6.6L.6 7.8l6.8-.5L10 1z" />
                </svg>
              ))}
            </div>
            <p className="mt-3 text-sm text-white/90">
              "OryxOS replaced six separate tools. Our team finally has one
              source of truth — onboarding took a single afternoon."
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

      {/* ===== Right: Form panel ===== */}
      <div className="flex w-full flex-col lg:w-1/2">
        {/* mobile logo */}
        <div className="flex items-center justify-between p-6 lg:hidden">
          <OryxLogo />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("landing")}
            className="rounded-[4px]"
          >
            <ArrowLeft className="mr-1 h-4 w-4" />
            Home
          </Button>
        </div>

        {/* desktop back */}
        <div className="hidden items-center justify-between p-6 lg:flex">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("landing")}
            className="rounded-[4px]"
          >
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back to home
          </Button>
          <span className="text-xs text-muted-foreground">
            {mode === "signin" ? "Don't have an account?" : "Already a member?"}{" "}
            <button
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="font-medium text-primary hover:underline"
            >
              {mode === "signin" ? "Sign up free" : "Sign in"}
            </button>
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 pb-10">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <h2 className="text-2xl font-bold tracking-tight">
                {mode === "signin" ? "Welcome back" : "Create your workspace"}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {mode === "signin"
                  ? "Sign in to your OryxOS workspace to continue."
                  : "Start your 14-day free trial. No credit card required."}
              </p>
            </div>

            <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
              <TabsList className="mb-6 grid w-full grid-cols-2 rounded-[4px]">
                <TabsTrigger value="signin" className="rounded-[4px]">
                  Sign in
                </TabsTrigger>
                <TabsTrigger value="signup" className="rounded-[4px]">
                  Sign up
                </TabsTrigger>
              </TabsList>

              {/* ===== Sign In ===== */}
              <TabsContent value="signin">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="si-email">Work email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="si-email"
                        type="email"
                        required
                        value={siEmail}
                        onChange={(e) => setSiEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="rounded-[4px] pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="si-pwd">Password</Label>
                      <button
                        type="button"
                        className="text-xs font-medium text-primary hover:underline"
                        onClick={() => toast.info("Password reset link sent (demo)")}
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
                        value={siPwd}
                        onChange={(e) => setSiPwd(e.target.value)}
                        placeholder="••••••••"
                        className="rounded-[4px] pl-9 pr-9"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPwd ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="remember"
                      defaultChecked
                      className="h-4 w-4 rounded-[4px] border-border accent-primary"
                    />
                    <Label htmlFor="remember" className="text-sm font-normal">
                      Keep me signed in for 7 days
                    </Label>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-[4px] bg-primary hover:bg-primary/90"
                  >
                    {loading ? "Signing in…" : "Sign in"}
                    {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
                  </Button>
                </form>

                <div className="mt-5 rounded-[4px] border border-primary/20 bg-primary/5 p-3">
                  <p className="text-xs font-medium text-primary">Demo credentials</p>
                  <div className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                    <div className="flex justify-between">
                      <span>admin@oryxos.com</span>
                      <code className="rounded-[4px] bg-background px-1.5 py-0.5">OryxOS2025!</code>
                    </div>
                    <div className="flex justify-between">
                      <span>manager@oryxos.com</span>
                      <code className="rounded-[4px] bg-background px-1.5 py-0.5">OryxOS2025!</code>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* ===== Sign Up ===== */}
              <TabsContent value="signup">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="su-name">Full name</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="su-name"
                          required
                          value={suName}
                          onChange={(e) => setSuName(e.target.value)}
                          placeholder="Sarah Al-Mansoori"
                          className="rounded-[4px] pl-9"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="su-company">Company</Label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="su-company"
                          required
                          value={suCompany}
                          onChange={(e) => setSuCompany(e.target.value)}
                          placeholder="Acme Inc."
                          className="rounded-[4px] pl-9"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="su-email">Work email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="su-email"
                        type="email"
                        required
                        value={suEmail}
                        onChange={(e) => setSuEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="rounded-[4px] pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="su-pwd">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="su-pwd"
                        type={showPwd ? "text" : "password"}
                        required
                        value={suPwd}
                        onChange={(e) => setSuPwd(e.target.value)}
                        placeholder="Min. 8 characters"
                        className="rounded-[4px] pl-9 pr-9"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPwd ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {suPwd && (
                      <div className="flex items-center gap-1.5 pt-1">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className="h-1 flex-1 rounded-[4px]"
                            style={{
                              backgroundColor:
                                suPwd.length >= 12
                                  ? "#107C10"
                                  : suPwd.length >= 8
                                  ? "#FFB900"
                                  : i === 1
                                  ? "#D83B01"
                                  : "#EDEBE9",
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      id="terms"
                      required
                      className="mt-0.5 h-4 w-4 rounded-[4px] border-border accent-primary"
                    />
                    <Label htmlFor="terms" className="text-xs font-normal leading-relaxed">
                      I agree to the{" "}
                      <a href="#" className="font-medium text-primary hover:underline">
                        Terms of Service
                      </a>{" "}
                      and{" "}
                      <a href="#" className="font-medium text-primary hover:underline">
                        Privacy Policy
                      </a>
                    </Label>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-[4px] bg-primary hover:bg-primary/90"
                  >
                    {loading ? "Creating workspace…" : "Create free account"}
                    {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
                  </Button>
                </form>

                <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: "Free 14 days", icon: Check },
                    { label: "No card", icon: Check },
                    { label: "Cancel anytime", icon: Check },
                  ].map((f) => (
                    <div
                      key={f.label}
                      className="rounded-[4px] border border-border bg-muted/40 p-2"
                    >
                      <f.icon className="mx-auto h-3.5 w-3.5 text-[#107C10]" />
                      <div className="mt-1 text-[11px] font-medium text-muted-foreground">
                        {f.label}
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>

            <div className="mt-6 text-center">
              <p className="text-xs text-muted-foreground">
                Protected by enterprise-grade security ·{" "}
                <span className="text-foreground">SOC 2 · GDPR · ISO 27001</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
