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
  Gauge,
  Plus,
  CheckCircle2,
  Clock,
  Users,
  TrendingUp,
  Vote,
  Lock,
  Eye,
  Trash2,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TYPE_COLORS: Record<string, string> = {
  poll: "#0078D4",
  survey: "#5C2D91",
  pulse: "#6264A7",
};

const TYPE_LABELS: Record<string, string> = {
  poll: "Poll",
  survey: "Survey",
  pulse: "Pulse Check",
};

function timeAgo(date: string): string {
  const d = new Date(date);
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function timeLeft(date: string): string {
  const d = new Date(date);
  const ms = d.getTime() - Date.now();
  if (ms < 0) return "Closed";
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  if (days > 0) return `${days}d ${hours}h left`;
  return `${hours}h left`;
}

export function PulseModule() {
  const { data, isLoading } = useQuery({
    queryKey: ["polls"],
    queryFn: () => api.get<{ items: any[] }>("/api/polls"),
  });
  const [addOpen, setAddOpen] = useState(false);

  const polls = data?.items || [];
  const active = polls.filter((p) => p.status === "active");
  const closed = polls.filter((p) => p.status === "closed");

  const totalVotes = polls.reduce((s, p) => s + (p.totalVotes || 0), 0);
  const participationRate = polls.length > 0
    ? Math.round((totalVotes / (polls.length * 3)) * 100) // assuming ~3 users
    : 0;

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#6264A7]">
              <Gauge className="h-4 w-4 text-white" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Team Pulse</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Polls, surveys & employee engagement tracking
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-[4px] bg-[#6264A7] hover:bg-[#6264A7]/90">
              <Plus className="mr-1.5 h-4 w-4" />
              New Poll
            </Button>
          </DialogTrigger>
          <AddPollDialog onClose={() => setAddOpen(false)} />
        </Dialog>
      </div>

      {/* Stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Active Polls", value: active.length, icon: Vote, color: "#6264A7" },
          { label: "Total Votes", value: totalVotes, icon: CheckCircle2, color: "#107C10" },
          { label: "Participation", value: `${participationRate}%`, icon: TrendingUp, color: "#0078D4" },
          { label: "Closed", value: closed.length, icon: Clock, color: "#605E5C" },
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

      {/* Active polls */}
      <div className="mb-4">
        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <Vote className="h-3 w-3" />
          Active Polls ({active.length})
        </div>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-[4px] border border-border bg-muted/30" />
            ))}
          </div>
        ) : active.length === 0 ? (
          <Card className="rounded-[4px]">
            <CardContent className="flex flex-col items-center py-12">
              <Gauge className="h-12 w-12 text-muted-foreground/30" />
              <p className="mt-3 text-sm font-medium text-muted-foreground">No active polls</p>
              <p className="text-xs text-muted-foreground/70">Create a poll to gather team feedback</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {active.map((poll) => (
              <PollCard key={poll.id} poll={poll} />
            ))}
          </div>
        )}
      </div>

      {/* Closed polls */}
      {closed.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Clock className="h-3 w-3" />
            Closed Polls ({closed.length})
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {closed.map((poll) => (
              <PollCard key={poll.id} poll={poll} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PollCard({ poll }: { poll: any }) {
  const qc = useQueryClient();
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const voteMutation = useMutation({
    mutationFn: (optionId: string) =>
      api.patch("/api/polls", { optionId, pollId: poll.id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["polls"] });
      toast.success("Vote submitted!");
      setSelectedOption(null);
    },
    onError: (e: any) => toast.error(e.message || "Failed to vote"),
  });

  const totalVotes = poll.totalVotes || 0;
  const hasVoted = poll.userVoted;

  return (
    <Card className="overflow-hidden rounded-[4px]">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Badge
                className="rounded-[4px] text-[10px]"
                style={{
                  backgroundColor: `${TYPE_COLORS[poll.type] || "#0078D4"}15`,
                  color: TYPE_COLORS[poll.type] || "#0078D4",
                }}
              >
                {TYPE_LABELS[poll.type] || poll.type}
              </Badge>
              {poll.anonymous ? (
                <Badge variant="secondary" className="rounded-[4px] text-[10px]">
                  <Lock className="mr-1 h-2.5 w-2.5" />
                  Anonymous
                </Badge>
              ) : (
                <Badge variant="secondary" className="rounded-[4px] text-[10px]">
                  <Eye className="mr-1 h-2.5 w-2.5" />
                  Public
                </Badge>
              )}
              {poll.status === "closed" && (
                <Badge variant="secondary" className="rounded-[4px] bg-muted text-[10px]">
                  Closed
                </Badge>
              )}
            </div>
            <CardTitle className="mt-2 text-base font-semibold leading-snug">
              {poll.question}
            </CardTitle>
            {poll.description && (
              <p className="mt-1 text-xs text-muted-foreground">{poll.description}</p>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {poll.options.map((opt: any) => {
          const voteCount = opt._count?.votes || 0;
          const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const isSelected = selectedOption === opt.id;
          const isUserVote = poll.userVoteOptionId === opt.id;
          const showResults = hasVoted || poll.status === "closed";

          return (
            <button
              key={opt.id}
              onClick={() => !hasVoted && poll.status === "active" && setSelectedOption(opt.id)}
              disabled={hasVoted || poll.status === "closed"}
              className={cn(
                "relative w-full overflow-hidden rounded-[4px] border p-3 text-left transition-all",
                isSelected
                  ? "border-primary ring-1 ring-primary/30"
                  : isUserVote
                  ? "border-primary/40 bg-primary/5"
                  : "border-border hover:border-primary/30",
                (hasVoted || poll.status === "closed") && "cursor-default"
              )}
            >
              {/* Progress fill background */}
              {showResults && (
                <div
                  className="absolute inset-y-0 left-0 rounded-[4px] opacity-15"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: opt.color,
                  }}
                />
              )}
              <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {showResults && (
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: opt.color }}
                    />
                  )}
                  <span className="text-sm font-medium">{opt.text}</span>
                  {isUserVote && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                  )}
                </div>
                {showResults && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">{percentage}%</span>
                    <span className="text-[10px] text-muted-foreground">({voteCount})</span>
                  </div>
                )}
              </div>
            </button>
          );
        })}

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {timeAgo(poll.createdAt)}
            </span>
          </div>
          {poll.closesAt && poll.status === "active" && (
            <span className="font-medium text-[#FFB900]">{timeLeft(poll.closesAt)}</span>
          )}
        </div>

        {/* Vote button */}
        {!hasVoted && poll.status === "active" && (
          <Button
            size="sm"
            className="w-full rounded-[4px] bg-[#6264A7] hover:bg-[#6264A7]/90"
            disabled={!selectedOption || voteMutation.isPending}
            onClick={() => selectedOption && voteMutation.mutate(selectedOption)}
          >
            <Vote className="mr-1.5 h-4 w-4" />
            {voteMutation.isPending ? "Submitting…" : "Submit Vote"}
          </Button>
        )}
        {hasVoted && poll.status === "active" && (
          <div className="flex items-center justify-center gap-1.5 rounded-[4px] bg-[#107C10]/10 py-2 text-xs font-medium text-[#107C10]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Thanks for voting! You can change your vote anytime.
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AddPollDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    question: "",
    description: "",
    type: "poll",
    anonymous: true,
    closesIn: "7",
    options: ["", ""],
  });
  const [saving, setSaving] = useState(false);

  const updateOption = (i: number, val: string) => {
    setForm((f) => ({
      ...f,
      options: f.options.map((o, idx) => (idx === i ? val : o)),
    }));
  };

  const addOption = () => {
    if (form.options.length < 6) {
      setForm((f) => ({ ...f, options: [...f.options, ""] }));
    }
  };

  const removeOption = (i: number) => {
    if (form.options.length > 2) {
      setForm((f) => ({ ...f, options: f.options.filter((_, idx) => idx !== i) }));
    }
  };

  const submit = async () => {
    if (!form.question) {
      toast.error("Question is required");
      return;
    }
    const opts = form.options.filter((o) => o.trim());
    if (opts.length < 2) {
      toast.error("At least 2 options are required");
      return;
    }
    setSaving(true);
    try {
      const closesAt = form.closesIn
        ? new Date(Date.now() + parseInt(form.closesIn) * 86400000).toISOString()
        : null;
      await api.post("/api/polls", {
        question: form.question,
        description: form.description || undefined,
        type: form.type,
        anonymous: form.anonymous,
        closesAt,
        options: opts.map((t) => ({ text: t })),
      });
      qc.invalidateQueries({ queryKey: ["polls"] });
      toast.success("Poll created");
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
        <DialogTitle>Create Poll</DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>Question</Label>
          <Input
            value={form.question}
            onChange={(e) => setForm({ ...form, question: e.target.value })}
            placeholder="e.g. How satisfied are you with your role?"
            className="rounded-[4px]"
            autoFocus
          />
        </div>
        <div className="space-y-1.5">
          <Label>Description (optional)</Label>
          <Textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Add context for your poll"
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
                <SelectItem value="poll" className="rounded-[4px]">Poll</SelectItem>
                <SelectItem value="survey" className="rounded-[4px]">Survey</SelectItem>
                <SelectItem value="pulse" className="rounded-[4px]">Pulse Check</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Closes in (days)</Label>
            <Select value={form.closesIn} onValueChange={(v) => setForm({ ...form, closesIn: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {["1", "3", "7", "14", "30"].map((d) => (
                  <SelectItem key={d} value={d} className="rounded-[4px]">{d} days</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label>Options</Label>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 rounded-[4px] px-2 text-xs"
              onClick={addOption}
              disabled={form.options.length >= 6}
            >
              <Plus className="mr-1 h-3 w-3" />
              Add option
            </Button>
          </div>
          <div className="space-y-2">
            {form.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: ["#107C10", "#0078D4", "#D83B01", "#5C2D91", "#FFB900", "#6264A7"][i % 6] }}
                />
                <Input
                  value={opt}
                  onChange={(e) => updateOption(i, e.target.value)}
                  placeholder={`Option ${i + 1}`}
                  className="rounded-[4px]"
                />
                {form.options.length > 2 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 shrink-0 rounded-[4px] p-0 text-muted-foreground hover:text-destructive"
                    onClick={() => removeOption(i)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.anonymous}
            onChange={(e) => setForm({ ...form, anonymous: e.target.checked })}
            className="h-4 w-4 rounded-[4px] accent-primary"
          />
          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
          Anonymous voting
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={onClose}>Cancel</Button>
          <Button
            size="sm"
            className="rounded-[4px] bg-[#6264A7] hover:bg-[#6264A7]/90"
            onClick={submit}
            disabled={saving}
          >
            {saving ? "Creating…" : "Create Poll"}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}
