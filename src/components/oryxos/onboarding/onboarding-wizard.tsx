"use client";

import { useState } from "react";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import { OryxLogo } from "@/components/oryxos/shared/oryx-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Building2,
  Users,
  Target,
  Sparkles,
  Rocket,
  Briefcase,
  ShoppingBag,
  CheckCircle2,
} from "lucide-react";

const MODULE_OPTIONS = [
  { id: "hr", label: "Human Resources", icon: Users, color: "#107C10", desc: "Employees, attendance, payroll" },
  { id: "crm", label: "CRM", icon: Target, color: "#0078D4", desc: "Customers, leads, deals" },
  { id: "erp", label: "ERP & Inventory", icon: ShoppingBag, color: "#D83B01", desc: "Products, orders, suppliers" },
  { id: "projects", label: "Projects", icon: Briefcase, color: "#5C2D91", desc: "Tasks, kanban, milestones" },
  { id: "collaboration", label: "Collaboration", icon: Sparkles, color: "#6264A7", desc: "Channels, messaging" },
  { id: "finance", label: "Finance", icon: Target, color: "#008575", desc: "Invoices, expenses" },
];

const INDUSTRIES = [
  "Technology", "Finance", "Healthcare", "Education", "Retail",
  "Manufacturing", "Real Estate", "Consulting", "Marketing", "Other",
];

const TEAM_SIZES = ["1-10", "11-50", "51-200", "201-500", "500+"];

export function OnboardingWizard({ onComplete }: { onComplete: () => void }) {
  const { user } = useAppStore();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState({
    companyName: user?.tenantName || "",
    industry: "",
    teamSize: "",
    goals: [] as string[],
    modules: ["hr", "crm", "projects"] as string[],
  });

  const steps = [
    { title: "Welcome", icon: Rocket },
    { title: "Company", icon: Building2 },
    { title: "Goals", icon: Target },
    { title: "Modules", icon: Sparkles },
    { title: "Done", icon: CheckCircle2 },
  ];

  const toggleModule = (id: string) => {
    setData((d) => ({
      ...d,
      modules: d.modules.includes(id)
        ? d.modules.filter((m) => m !== id)
        : [...d.modules, id],
    }));
  };

  const toggleGoal = (goal: string) => {
    setData((d) => ({
      ...d,
      goals: d.goals.includes(goal)
        ? d.goals.filter((g) => g !== goal)
        : [...d.goals, goal],
    }));
  };

  const finish = async () => {
    setSaving(true);
    try {
      await api.patch("/api/auth/profile", { onboarded: true }).catch(() => {});
      toast.success("Welcome to OryxOS! Your workspace is ready.");
      onComplete();
    } catch (e: any) {
      toast.error(e.message || "Failed to complete onboarding");
    } finally {
      setSaving(false);
    }
  };

  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-[4px] border border-border bg-card shadow-2xl">
        {/* Progress header */}
        <div className="border-b border-border bg-gradient-to-r from-primary/5 to-transparent px-6 py-4">
          <div className="flex items-center justify-between">
            <OryxLogo size={26} />
            <div className="flex items-center gap-1.5">
              {steps.map((s, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-[4px] text-[11px] font-semibold transition-colors ${
                      i <= step
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
                  </div>
                  {i < steps.length - 1 && (
                    <div className={`h-0.5 w-8 ${i < step ? "bg-primary" : "bg-muted"}`} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="min-h-[380px] px-6 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {/* Step 0: Welcome */}
              {step === 0 && (
                <div className="flex flex-col items-center py-6 text-center">
                  <div className="relative mb-4">
                    <div className="absolute inset-0 animate-ping rounded-[4px] bg-primary/20" />
                    <div className="relative flex h-16 w-16 items-center justify-center rounded-[4px] bg-gradient-to-br from-primary to-[#005a9e] shadow-lg">
                      <Rocket className="h-8 w-8 text-white" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight">
                    Welcome to OryxOS, {user?.name?.split(" ")[0] || "there"}! 🎉
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-muted-foreground">
                    Let's set up your workspace in a few quick steps. This helps us
                    customize OryxOS for your team's needs.
                  </p>
                  <div className="mt-6 grid grid-cols-3 gap-3">
                    {[
                      { icon: Building2, label: "Company details", color: "#0078D4" },
                      { icon: Target, label: "Your goals", color: "#107C10" },
                      { icon: Sparkles, label: "Pick modules", color: "#5C2D91" },
                    ].map((item) => (
                      <div key={item.label} className="rounded-[4px] border border-border p-3">
                        <item.icon className="mx-auto h-5 w-5" style={{ color: item.color }} />
                        <div className="mt-1.5 text-[11px] font-medium text-muted-foreground">
                          {item.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 1: Company */}
              {step === 1 && (
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Tell us about your company</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    This information helps us tailor your experience.
                  </p>
                  <div className="mt-6 space-y-4">
                    <div className="space-y-1.5">
                      <Label>Company Name</Label>
                      <Input
                        value={data.companyName}
                        onChange={(e) => setData({ ...data, companyName: e.target.value })}
                        placeholder="Acme Inc."
                        className="rounded-[4px]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>Industry</Label>
                        <Select value={data.industry} onValueChange={(v) => setData({ ...data, industry: v })}>
                          <SelectTrigger className="rounded-[4px]">
                            <SelectValue placeholder="Select industry" />
                          </SelectTrigger>
                          <SelectContent className="rounded-[4px]">
                            {INDUSTRIES.map((i) => (
                              <SelectItem key={i} value={i} className="rounded-[4px]">{i}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Team Size</Label>
                        <Select value={data.teamSize} onValueChange={(v) => setData({ ...data, teamSize: v })}>
                          <SelectTrigger className="rounded-[4px]">
                            <SelectValue placeholder="Select size" />
                          </SelectTrigger>
                          <SelectContent className="rounded-[4px]">
                            {TEAM_SIZES.map((s) => (
                              <SelectItem key={s} value={s} className="rounded-[4px]">{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Goals */}
              {step === 2 && (
                <div>
                  <h2 className="text-xl font-bold tracking-tight">What are your main goals?</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Select all that apply — we'll prioritize relevant features.
                  </p>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {[
                      "Streamline HR operations",
                      "Increase sales revenue",
                      "Manage projects efficiently",
                      "Improve team collaboration",
                      "Track finances & expenses",
                      "Automate with AI",
                      "Centralize business data",
                      "Scale operations",
                    ].map((goal) => {
                      const selected = data.goals.includes(goal);
                      return (
                        <button
                          key={goal}
                          onClick={() => toggleGoal(goal)}
                          className={`flex items-center gap-2.5 rounded-[4px] border p-3 text-left transition-all ${
                            selected
                              ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                              : "border-border hover:border-primary/40"
                          }`}
                        >
                          <div
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                              selected ? "border-primary bg-primary text-primary-foreground" : "border-border"
                            }`}
                          >
                            {selected && <Check className="h-3 w-3" />}
                          </div>
                          <span className="text-sm font-medium">{goal}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 3: Modules */}
              {step === 3 && (
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Choose your modules</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Select the modules you want to use. You can change this anytime.
                  </p>
                  <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {MODULE_OPTIONS.map((m) => {
                      const selected = data.modules.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          onClick={() => toggleModule(m.id)}
                          className="group relative overflow-hidden rounded-[4px] border p-4 text-left transition-all hover:shadow-md"
                          style={selected ? { boxShadow: `0 0 0 2px ${m.color}` } : {}}
                        >
                          <div
                            className="absolute inset-x-0 top-0 h-1"
                            style={{ backgroundColor: m.color }}
                          />
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded-[4px] transition-transform group-hover:scale-110"
                            style={{ backgroundColor: m.color }}
                          >
                            <m.icon className="h-5 w-5 text-white" />
                          </div>
                          <div className="mt-2.5 text-sm font-semibold">{m.label}</div>
                          <div className="text-[10px] text-muted-foreground">{m.desc}</div>
                          {selected && (
                            <div
                              className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-[4px]"
                              style={{ backgroundColor: m.color }}
                            >
                              <Check className="h-3 w-3 text-white" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {data.modules.length === 0 && (
                    <p className="mt-3 text-xs text-[#A4262C]">Please select at least one module</p>
                  )}
                </div>
              )}

              {/* Step 4: Done */}
              {step === 4 && (
                <div className="flex flex-col items-center py-6 text-center">
                  <div className="relative mb-4">
                    <div className="absolute inset-0 animate-ping rounded-full bg-[#107C10]/20" />
                    <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#107C10] shadow-lg">
                      <CheckCircle2 className="h-9 w-9 text-white" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight">You're all set! 🚀</h2>
                  <p className="mt-2 max-w-md text-sm text-muted-foreground">
                    Your OryxOS workspace is ready. Here's a summary of your setup:
                  </p>
                  <div className="mt-6 w-full max-w-sm space-y-2">
                    <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                      <span className="flex items-center gap-2 text-sm">
                        <Building2 className="h-4 w-4 text-[#0078D4]" />
                        Company
                      </span>
                      <span className="text-sm font-semibold">{data.companyName || "—"}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                      <span className="flex items-center gap-2 text-sm">
                        <Target className="h-4 w-4 text-[#107C10]" />
                        Goals
                      </span>
                      <span className="text-sm font-semibold">{data.goals.length} selected</span>
                    </div>
                    <div className="flex items-center justify-between rounded-[4px] border border-border p-3">
                      <span className="flex items-center gap-2 text-sm">
                        <Sparkles className="h-4 w-4 text-[#5C2D91]" />
                        Modules
                      </span>
                      <span className="text-sm font-semibold">{data.modules.length} active</span>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-[4px]"
            onClick={step === 0 ? onComplete : prev}
            disabled={saving}
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            {step === 0 ? "Skip" : "Back"}
          </Button>
          <div className="text-xs text-muted-foreground">
            Step {step + 1} of {steps.length}
          </div>
          {step < steps.length - 1 ? (
            <Button
              size="sm"
              className="rounded-[4px] bg-primary hover:bg-primary/90"
              onClick={next}
              disabled={step === 3 && data.modules.length === 0}
            >
              Continue
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          ) : (
            <Button
              size="sm"
              className="rounded-[4px] bg-[#107C10] hover:bg-[#107C10]/90"
              onClick={finish}
              disabled={saving}
            >
              {saving ? "Setting up…" : "Enter workspace"}
              <Rocket className="ml-1.5 h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
