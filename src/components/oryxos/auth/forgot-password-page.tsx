"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/stores/app-store";
import { OryxLogo } from "@/components/oryxos/shared/oryx-logo";
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from "@/components/ui/input-otp";
import { ArrowLeft, Mail, Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, LockKeyhole, ShieldCheck, Zap, Globe } from "lucide-react";

type ForgotStep = "email" | "otp" | "new-password" | "success";

export function ForgotPasswordPage() {
  const navigate = useAppStore((s) => s.navigate);
  const [step, setStep] = useState<ForgotStep>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [canResend, setCanResend] = useState(false);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown <= 0) { setCanResend(true); return; }
    setCanResend(false);
    const timer = setInterval(() => setCountdown(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  async function handleEmailSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const formEmail = (e.currentTarget.email as HTMLInputElement).value;
    if (!formEmail) { setError("Please enter your email."); return; }
    setEmail(formEmail);
    setLoading(true);
    try {
      // Simulate API call — in production this would hit /api/auth/forgot-password
      await new Promise(r => setTimeout(r, 1000));
      setStep("otp");
      setCountdown(60);
    } catch {
      setError("Network error. Please try again.");
    } finally { setLoading(false); }
  }

  async function handleResend() {
    if (!canResend || !email) return;
    setCanResend(false);
    setError("");
    try {
      await new Promise(r => setTimeout(r, 500));
      setCountdown(60);
      setOtp("");
    } catch {
      setError("Network error");
      setCanResend(true);
    }
  }

  async function handleOtpSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (otp.length < 6) { setError("Please enter the full 6-digit code."); return; }
    setLoading(true);
    try {
      await new Promise(r => setTimeout(r, 1000));
      setStep("new-password");
    } catch {
      setError("Invalid or expired verification code");
    } finally { setLoading(false); }
  }

  async function handlePasswordSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (newPassword !== confirmPassword) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      await new Promise(r => setTimeout(r, 1000));
      setStep("success");
    } catch {
      setError("Failed to reset password");
    } finally { setLoading(false); }
  }

  const stepLabels: Record<ForgotStep, string> = {
    email: "Reset your password",
    otp: "Verify your identity",
    "new-password": "Set new password",
    success: "Password updated",
  };
  const stepDescriptions: Record<ForgotStep, string> = {
    email: "Enter your email to receive a verification code",
    otp: `We sent a code to ${email.replace(/(.{2})(.*)(@.*)/, "$1***$3")}`,
    "new-password": "Create a strong password for your account",
    success: "Your password has been reset successfully",
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left: Form */}
      <div className="flex items-center justify-center p-6 sm:p-8 lg:p-12 relative bg-[#F9FAFB] dark:bg-background">
        <button onClick={() => navigate("signin")} className="absolute top-6 left-6 flex items-center gap-2 p-2 hover:bg-gray-200 dark:hover:bg-accent rounded-[4px] transition-colors group z-10">
          <ArrowLeft className="w-4 h-4 text-gray-500 group-hover:text-gray-900 dark:group-hover:text-foreground" />
          <span className="text-xs font-bold text-gray-500 group-hover:text-gray-900 dark:group-hover:text-foreground uppercase tracking-widest">Login</span>
        </button>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-[420px] space-y-6">
          <div className="space-y-2">
            <OryxLogo size={26} />
            <h1 className="text-2xl font-bold tracking-tight pt-1">{stepLabels[step]}</h1>
            <p className="text-sm text-muted-foreground">{stepDescriptions[step]}</p>
          </div>
          {error && <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-[4px] flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}

          {/* Progress bar */}
          <div className="flex items-center gap-2">
            {(["email", "otp", "new-password", "success"] as ForgotStep[]).map((s, i) => {
              const stepOrder = ["email", "otp", "new-password", "success"];
              const currentIdx = stepOrder.indexOf(step);
              return <div key={s} className="h-1.5 flex-1 rounded-full transition-colors" style={{ backgroundColor: i < currentIdx ? "#0078D4" : i === currentIdx ? "#0078D480" : "var(--muted)" }} />;
            })}
          </div>

          <AnimatePresence mode="wait">
            {step === "email" && (
              <motion.form key="email" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} onSubmit={handleEmailSubmit} className="space-y-4 bg-card p-8 rounded-[4px] shadow-sm border border-border">
                <div className="space-y-1.5">
                  <label htmlFor="reset-email" className="text-sm font-medium">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input id="reset-email" name="email" type="email" required placeholder="you@company.com" className="w-full h-11 bg-secondary/50 border border-border rounded-[4px] pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0078D4]/20 focus:border-[#0078D4] transition-colors placeholder:text-muted-foreground" />
                  </div>
                </div>
                <button type="submit" disabled={loading} className="w-full bg-[#0078D4] text-white hover:bg-[#005A9E] rounded-[4px] h-11 font-semibold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "Sending code..." : "Send Verification Code"}
                </button>
              </motion.form>
            )}

            {step === "otp" && (
              <motion.form key="otp" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} onSubmit={handleOtpSubmit} className="space-y-4 bg-card p-8 rounded-[4px] shadow-sm border border-border">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Verification Code</label>
                  <div className="flex justify-center py-2">
                    <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                      </InputOTPGroup>
                      <InputOTPSeparator />
                      <InputOTPGroup>
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  <p className="text-xs text-muted-foreground text-center pt-1">Code expires in <span className="font-semibold">15 minutes</span></p>
                  <p className="text-xs text-muted-foreground text-center pt-1">
                    Didn&apos;t receive the code?{" "}
                    {canResend ? (
                      <button type="button" onClick={handleResend} className="text-[#0078D4] hover:text-[#005A9E] font-medium transition-colors">Resend Code</button>
                    ) : (
                      <span>Resend in <span className="font-medium tabular-nums">{countdown}s</span></span>
                    )}
                  </p>
                </div>
                <button type="submit" disabled={loading || otp.length < 6} className="w-full bg-[#0078D4] text-white hover:bg-[#005A9E] rounded-[4px] h-11 font-semibold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "Verifying..." : "Verify Code"}
                </button>
              </motion.form>
            )}

            {step === "new-password" && (
              <motion.form key="new-pw" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} onSubmit={handlePasswordSubmit} className="space-y-4 bg-card p-8 rounded-[4px] shadow-sm border border-border">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input type={showNewPassword ? "text" : "password"} required minLength={8} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 8 characters" className="w-full h-11 bg-secondary/50 border border-border rounded-[4px] pl-10 pr-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0078D4]/20 focus:border-[#0078D4] transition-colors placeholder:text-muted-foreground" />
                    <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Confirm Password</label>
                  <div className="relative">
                    <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input type={showConfirmPassword ? "text" : "password"} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter password" className="w-full h-11 bg-secondary/50 border border-border rounded-[4px] pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0078D4]/20 focus:border-[#0078D4] transition-colors placeholder:text-muted-foreground" />
                    {showConfirmPassword ? <button type="button" onClick={() => setShowConfirmPassword(false)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"><EyeOff className="h-4 w-4" /></button> : null}
                  </div>
                </div>
                <button type="submit" disabled={loading} className="w-full bg-[#0078D4] text-white hover:bg-[#005A9E] rounded-[4px] h-11 font-semibold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "Resetting..." : "Reset Password"}
                </button>
              </motion.form>
            )}

            {step === "success" && (
              <motion.div key="success" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="text-center space-y-4 bg-card p-8 rounded-[4px] shadow-sm border border-border">
                <div className="w-16 h-16 mx-auto rounded-full bg-[#107C10]/10 flex items-center justify-center"><CheckCircle2 className="h-8 w-8 text-[#107C10]" /></div>
                <p className="text-sm text-muted-foreground">You can now sign in with your new password.</p>
                <button onClick={() => navigate("signin")} className="w-full bg-[#0078D4] text-white hover:bg-[#005A9E] rounded-[4px] h-11 font-semibold text-sm transition-colors">Back to Sign In</button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Right: Campaign */}
      <div className="hidden lg:flex relative overflow-hidden" style={{ background: "linear-gradient(180deg, #0d75e3 0%, #00c3f7 100%)" }}>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl" />
        </div>
        <div className="relative z-10 flex flex-col items-center justify-center p-12 w-full text-center text-white">
          <div className="space-y-8">
            <div className="w-20 h-20 mx-auto rounded-2xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner backdrop-blur-sm">
              <ShieldCheck className="w-10 h-10 text-emerald-400" />
            </div>
            <h2 className="text-3xl font-bold tracking-tight">Secure Account Recovery</h2>
            <p className="text-white/70 text-sm leading-relaxed max-w-md">We take your security seriously. Follow the steps to verify your identity and reset your password safely.</p>
            <div className="space-y-4 w-full max-w-sm">
              {[
                { icon: ShieldCheck, label: "Email Verification", value: "6-digit OTP code" },
                { icon: Zap, label: "Quick Process", value: "Under 2 minutes" },
                { icon: Globe, label: "Encrypted", value: "End-to-end secure" },
              ].map((c, i) => (
                <motion.div key={c.label} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.2 }} className="flex items-center gap-4 p-4 rounded-[4px] bg-white/10 backdrop-blur-xl border border-white/15">
                  <div className="w-10 h-10 rounded-[4px] bg-white/15 flex items-center justify-center"><c.icon className="h-5 w-5 text-white" /></div>
                  <div><p className="text-xs text-white/60 font-medium">{c.label}</p><p className="text-lg font-bold text-white">{c.value}</p></div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
