"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Target,
  Plus,
  CheckCircle2,
  Clock,
  TrendingUp,
  Award,
  Flag,
  ChevronDown,
  ChevronRight,
  Trash2,
  Calendar,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PRIORITY_COLORS: Record<string, string> = {
  low: "#605E5C",
  medium: "#0078D4",
  high: "#FFB900",
  critical: "#D83B01",
};

const STATUS_COLORS: Record<string, string> = {
  active: "#0078D4",
  completed: "#107C10",
  paused: "#FFB900",
  archived: "#605E5C",
};

export function GoalsModule() {
  const { data, isLoading } = useQuery({
    queryKey: ["goals"],
    queryFn: () => api.get<{ items: any[] }>("/api/goals"),
  });

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [addOpen, setAddOpen] = useState(false);

  const allGoals = data?.items || [];
  // Only top-level objectives (no parentId)
  const objectives = allGoals.filter((g) => !g.parentId);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const stats = {
    total: allGoals.length,
    active: allGoals.filter((g) => g.status === "active").length,
    completed: allGoals.filter((g) => g.status === "completed").length,
    avgProgress: allGoals.length > 0
      ? Math.round(allGoals.reduce((s, g) => s + (g.progress || 0), 0) / allGoals.length)
      : 0,
  };

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#D83B01]">
              <Target className="h-4 w-4 text-white" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Goals & OKRs</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Track objectives, key results & team progress
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-[4px] bg-[#D83B01] hover:bg-[#D83B01]/90">
              <Plus className="mr-1.5 h-4 w-4" />
              New Goal
            </Button>
          </DialogTrigger>
          <AddGoalDialog onClose={() => setAddOpen(false)} />
        </Dialog>
      </div>

      {/* Stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Goals", value: stats.total, icon: Target, color: "#D83B01" },
          { label: "Active", value: stats.active, icon: Clock, color: "#0078D4" },
          { label: "Completed", value: stats.completed, icon: CheckCircle2, color: "#107C10" },
          { label: "Avg Progress", value: `${stats.avgProgress}%`, icon: TrendingUp, color: "#5C2D91" },
        ].map((s) => (
          <Card key={s.label} className="rounded-[4px]">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${s.color}15` }}
                >
                  <s.icon className="h-4 w-4" style={{ color: s.color }} />
                </div>
              </div>
              <div className="mt-2 text-xl font-bold">{s.value}</div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Goals list */}
      <div className="space-y-3">
        {isLoading ? (
          <Card className="rounded-[4px]">
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              Loading goals…
            </CardContent>
          </Card>
        ) : objectives.length === 0 ? (
          <Card className="rounded-[4px]">
            <CardContent className="flex flex-col items-center py-12">
              <Target className="h-12 w-12 text-muted-foreground/30" />
              <p className="mt-3 text-sm font-medium text-muted-foreground">No goals yet</p>
              <p className="text-xs text-muted-foreground/70">
                Create your first objective to start tracking progress
              </p>
            </CardContent>
          </Card>
        ) : (
          objectives.map((obj) => {
            const keyResults = allGoals.filter((g) => g.parentId === obj.id);
            const isExpanded = expanded.has(obj.id);
            return (
              <ObjectiveCard
                key={obj.id}
                objective={obj}
                keyResults={keyResults}
                isExpanded={isExpanded}
                onToggle={() => toggleExpand(obj.id)}
              />
            );
          })
        )}
      </div>
    </div>
  );
}

function ObjectiveCard({
  objective,
  keyResults,
  isExpanded,
  onToggle,
}: {
  objective: any;
  keyResults: any[];
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const qc = useQueryClient();
  const [updating, setUpdating] = useState(false);

  const updateProgress = async (delta: number) => {
    setUpdating(true);
    try {
      const newProgress = Math.max(0, Math.min(100, (objective.progress || 0) + delta));
      await api.patch("/api/goals", { id: objective.id, progress: newProgress });
      qc.invalidateQueries({ queryKey: ["goals"] });
      if (newProgress === 100) toast.success("Goal completed! 🎉");
    } catch (e: any) {
      toast.error(e.message || "Failed to update");
    } finally {
      setUpdating(false);
    }
  };

  const completeGoal = async () => {
    try {
      await api.patch("/api/goals", { id: objective.id, status: "completed", progress: 100 });
      qc.invalidateQueries({ queryKey: ["goals"] });
      toast.success("Objective completed! 🎉");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const deleteGoal = async () => {
    try {
      await api.delete(`/api/goals?id=${objective.id}`);
      qc.invalidateQueries({ queryKey: ["goals"] });
      toast.success("Goal deleted");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const progress = objective.progress || 0;
  const dueDate = objective.dueDate ? new Date(objective.dueDate) : null;
  const daysLeft = dueDate ? Math.ceil((dueDate.getTime() - Date.now()) / 86400000) : null;

  return (
    <Card className="overflow-hidden rounded-[4px]">
      {/* Objective header */}
      <div
        className="cursor-pointer border-b border-border/50 p-4 transition-colors hover:bg-accent/30"
        onClick={onToggle}
      >
        <div className="flex items-start gap-3">
          <button className="mt-1 shrink-0 rounded-[4px] p-1 hover:bg-accent">
            {isExpanded ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Flag
                className="h-4 w-4 shrink-0"
                style={{ color: PRIORITY_COLORS[objective.priority] || "#605E5C" }}
              />
              <h3 className="text-base font-semibold">{objective.title}</h3>
              <Badge
                className="rounded-[4px] text-[10px] capitalize"
                style={{
                  backgroundColor: `${STATUS_COLORS[objective.status] || "#605E5C"}15`,
                  color: STATUS_COLORS[objective.status] || "#605E5C",
                }}
              >
                {objective.status}
              </Badge>
              <Badge
                variant="secondary"
                className="rounded-[4px] text-[10px] capitalize"
              >
                {objective.priority}
              </Badge>
            </div>
            {objective.description && (
              <p className="mt-1 text-sm text-muted-foreground">{objective.description}</p>
            )}
            {/* Progress bar */}
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground">Progress</span>
                <span className="font-bold">{progress}%</span>
              </div>
              <Progress
                value={progress}
                className="h-2 rounded-[4px]"
                style={{
                  background: "var(--muted)",
                }}
              />
            </div>
            {/* Meta row */}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              {keyResults.length > 0 && (
                <span className="flex items-center gap-1">
                  <Target className="h-3 w-3" />
                  {keyResults.length} key result{keyResults.length > 1 ? "s" : ""}
                </span>
              )}
              {dueDate && (
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Due {dueDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  {daysLeft !== null && daysLeft >= 0 && (
                    <span className={daysLeft < 7 ? "font-medium text-[#D83B01]" : ""}>
                      ({daysLeft}d left)
                    </span>
                  )}
                  {daysLeft !== null && daysLeft < 0 && (
                    <span className="font-medium text-[#A4262C]">(overdue)</span>
                  )}
                </span>
              )}
              {objective.targetValue && (
                <span className="flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  {objective.currentValue || 0} / {objective.targetValue} {objective.unit || ""}
                </span>
              )}
            </div>
          </div>
          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 rounded-[4px] p-0"
              onClick={(e) => { e.stopPropagation(); updateProgress(-10); }}
              disabled={updating || progress === 0}
            >
              <span className="text-xs">−10%</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 rounded-[4px] p-0"
              onClick={(e) => { e.stopPropagation(); updateProgress(10); }}
              disabled={updating || progress === 100}
            >
              <span className="text-xs">+10%</span>
            </Button>
            {objective.status !== "completed" && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 rounded-[4px] px-2 text-[#107C10]"
                onClick={(e) => { e.stopPropagation(); completeGoal(); }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 rounded-[4px] p-0 text-muted-foreground hover:text-destructive"
              onClick={(e) => { e.stopPropagation(); deleteGoal(); }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Key results (expanded) */}
      {isExpanded && (
        <div className="bg-muted/20 p-4">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Key Results
          </div>
          {keyResults.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">No key results yet</p>
          ) : (
            <div className="space-y-2">
              {keyResults.map((kr) => (
                <KeyResultRow key={kr.id} kr={kr} />
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function KeyResultRow({ kr }: { kr: any }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(kr.currentValue || 0);

  const updateValue = async () => {
    try {
      await api.patch("/api/goals", { id: kr.id, currentValue: val });
      qc.invalidateQueries({ queryKey: ["goals"] });
      setEditing(false);
      toast.success("Key result updated");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const progress = kr.targetValue
    ? Math.min(Math.round(((kr.currentValue || 0) / kr.targetValue) * 100), 100)
    : kr.progress || 0;

  return (
    <div className="flex items-center gap-3 rounded-[4px] border border-border bg-card p-3">
      <TrendingUp className="h-4 w-4 shrink-0 text-[#0078D4]" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium">{kr.title}</span>
          {kr.targetValue && (
            <span className="shrink-0 text-xs font-semibold">
              {kr.currentValue || 0} / {kr.targetValue} {kr.unit || ""}
            </span>
          )}
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <Progress value={progress} className="h-1.5 flex-1 rounded-[4px]" />
          <span className="w-9 shrink-0 text-right text-[10px] font-bold text-muted-foreground">
            {progress}%
          </span>
          {kr.targetValue && (
            <button
              onClick={() => { setVal(kr.currentValue || 0); setEditing(true); }}
              className="shrink-0 rounded-[4px] px-1.5 py-0.5 text-[10px] font-medium text-primary hover:bg-accent"
            >
              Update
            </button>
          )}
        </div>
      </div>
      {editing && (
        <div className="flex items-center gap-1">
          <Input
            type="number"
            value={val}
            onChange={(e) => setVal(parseFloat(e.target.value) || 0)}
            className="h-7 w-20 rounded-[4px] text-xs"
          />
          <Button size="sm" className="h-7 rounded-[4px] px-2 text-xs" onClick={updateValue}>
            Save
          </Button>
          <Button size="sm" variant="ghost" className="h-7 rounded-[4px] px-2 text-xs" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}

function AddGoalDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "objective",
    priority: "medium",
    targetValue: "",
    currentValue: "",
    unit: "",
    dueDate: "",
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.title) {
      toast.error("Title is required");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/goals", {
        title: form.title,
        description: form.description || undefined,
        type: form.type,
        priority: form.priority,
        targetValue: form.targetValue ? parseFloat(form.targetValue) : undefined,
        currentValue: form.currentValue ? parseFloat(form.currentValue) : 0,
        unit: form.unit || undefined,
        dueDate: form.dueDate || undefined,
      });
      qc.invalidateQueries({ queryKey: ["goals"] });
      toast.success("Goal created");
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="rounded-[4px] sm:max-w-md">
      <DialogHeader>
        <DialogTitle>New Goal</DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>Title</Label>
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Increase revenue by 20%"
            className="rounded-[4px]"
            autoFocus
          />
        </div>
        <div className="space-y-1.5">
          <Label>Description</Label>
          <Textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Optional details"
            className="rounded-[4px]"
            rows={2}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="objective" className="rounded-[4px]">Objective</SelectItem>
                <SelectItem value="key-result" className="rounded-[4px]">Key Result</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Priority</Label>
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {["low", "medium", "high", "critical"].map((p) => (
                  <SelectItem key={p} value={p} className="rounded-[4px] capitalize">{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label>Target</Label>
            <Input
              type="number"
              value={form.targetValue}
              onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
              placeholder="100"
              className="rounded-[4px]"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Current</Label>
            <Input
              type="number"
              value={form.currentValue}
              onChange={(e) => setForm({ ...form, currentValue: e.target.value })}
              placeholder="0"
              className="rounded-[4px]"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Unit</Label>
            <Input
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              placeholder="%"
              className="rounded-[4px]"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Due Date</Label>
          <Input
            type="date"
            value={form.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            className="rounded-[4px]"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={onClose}>Cancel</Button>
          <Button size="sm" className="rounded-[4px] bg-[#D83B01] hover:bg-[#D83B01]/90" onClick={submit} disabled={saving}>
            {saving ? "Creating…" : "Create Goal"}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}
