"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Activity as ActivityIcon,
  Phone,
  Mail,
  Users,
  CheckSquare,
  Info,
  TrendingUp,
  MessageSquare,
  FileText,
  Receipt,
  Calendar,
  Target,
  BookOpen,
  Package,
  KanbanSquare,
  UserPlus,
  Search,
  Filter,
} from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { cn } from "@/lib/utils";

const ICONS: Record<string, any> = {
  Phone,
  Mail,
  Users,
  CheckSquare,
  Info,
  TrendingUp,
  MessageSquare,
  FileText,
  Receipt,
  Calendar,
  Target,
  BookOpen,
  Package,
  KanbanSquare,
  UserPlus,
};

const MODULE_LABELS: Record<string, string> = {
  hr: "HR",
  crm: "CRM",
  erp: "ERP",
  projects: "Projects",
  finance: "Finance",
  collaboration: "Collaboration",
  goals: "Goals",
  knowledge: "Knowledge Base",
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
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function ActivityModule() {
  const setModule = useAppStore((s) => s.setModule);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["activity-feed", filter],
    queryFn: () =>
      api.get<{ items: any[]; total: number; byModule: any }>(
        `/api/activity-feed?filter=${filter}&limit=60`
      ),
  });

  const items = (data?.items || []).filter((i) =>
    search
      ? i.title.toLowerCase().includes(search.toLowerCase()) ||
        i.description?.toLowerCase().includes(search.toLowerCase())
      : true
  );

  const byModule = data?.byModule || {};
  const filters = [
    { id: "all", label: "All", count: byModule.all || 0 },
    { id: "hr", label: "HR", count: byModule.hr || 0, color: "#107C10" },
    { id: "crm", label: "CRM", count: byModule.crm || 0, color: "#0078D4" },
    { id: "erp", label: "ERP", count: byModule.erp || 0, color: "#D83B01" },
    { id: "projects", label: "Projects", count: byModule.projects || 0, color: "#5C2D91" },
    { id: "finance", label: "Finance", count: byModule.finance || 0, color: "#008575" },
    { id: "collaboration", label: "Chat", count: byModule.collaboration || 0, color: "#6264A7" },
    { id: "goals", label: "Goals", count: byModule.goals || 0, color: "#D83B01" },
    { id: "knowledge", label: "Docs", count: byModule.knowledge || 0, color: "#107C10" },
  ];

  // Group items by day
  const grouped: Record<string, any[]> = {};
  items.forEach((item) => {
    const d = new Date(item.timestamp);
    const today = new Date();
    const yesterday = new Date(today.getTime() - 86400000);
    let label: string;
    if (d.toDateString() === today.toDateString()) label = "Today";
    else if (d.toDateString() === yesterday.toDateString()) label = "Yesterday";
    else label = d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
    if (!grouped[label]) grouped[label] = [];
    grouped[label].push(item);
  });

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#0078D4]">
              <ActivityIcon className="h-4 w-4 text-white" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Activity Feed</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time timeline of everything happening across your workspace
          </p>
        </div>
        <div className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{data?.total || 0}</span> total activities
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search activities…"
          className="h-10 rounded-[4px] pl-9"
        />
      </div>

      {/* Filter chips */}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors",
              filter === f.id
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:bg-accent"
            )}
          >
            {f.id !== "all" && (
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: f.color }}
              />
            )}
            {f.label}
            <span className={cn(
              "rounded-[4px] px-1 py-0 text-[9px]",
              filter === f.id ? "bg-white/20" : "bg-muted"
            )}>
              {f.count}
            </span>
          </button>
        ))}
      </div>

      {/* Timeline */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-[4px] border border-border bg-muted/30" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="rounded-[4px]">
          <CardContent className="flex flex-col items-center py-12">
            <ActivityIcon className="h-12 w-12 text-muted-foreground/30" />
            <p className="mt-3 text-sm font-medium text-muted-foreground">No activities found</p>
            <p className="text-xs text-muted-foreground/70">
              {search ? "Try a different search" : "Activities will appear here as your team works"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([day, dayItems]) => (
            <div key={day}>
              {/* Day header */}
              <div className="mb-3 flex items-center gap-2">
                <div className="h-px flex-1 bg-border" />
                <span className="rounded-[4px] bg-muted px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {day} · {dayItems.length} {dayItems.length === 1 ? "activity" : "activities"}
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>
              {/* Timeline items */}
              <div className="space-y-2">
                {dayItems.map((item) => {
                  const Icon = ICONS[item.icon] || Info;
                  const initials = item.actor
                    ? item.actor.split(" ").map((p: string) => p[0]).slice(0, 2).join("").toUpperCase()
                    : null;
                  return (
                    <Card
                      key={item.id}
                      className="cursor-pointer rounded-[4px] transition-all hover:shadow-md"
                      onClick={() => item.link && setModule(item.module as any)}
                    >
                      <CardContent className="flex items-start gap-3 p-3">
                        {/* Icon */}
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]"
                          style={{ backgroundColor: `${item.color}15` }}
                        >
                          <Icon className="h-4 w-4" style={{ color: item.color }} />
                        </div>
                        {/* Content */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium leading-snug">{item.title}</p>
                              {item.description && (
                                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                  {item.description}
                                </p>
                              )}
                            </div>
                            <span className="shrink-0 text-[10px] text-muted-foreground">
                              {timeAgo(item.timestamp)}
                            </span>
                          </div>
                          {/* Meta */}
                          <div className="mt-1.5 flex items-center gap-2">
                            <Badge
                              variant="secondary"
                              className="rounded-[4px] px-1.5 py-0 text-[9px]"
                              style={{ backgroundColor: `${item.color}15`, color: item.color }}
                            >
                              {MODULE_LABELS[item.module] || item.module}
                            </Badge>
                            {item.actor && (
                              <div className="flex items-center gap-1">
                                {initials && (
                                  <Avatar className="h-4 w-4 rounded-[4px]">
                                    <AvatarFallback className="rounded-[4px] bg-muted text-[8px]">
                                      {initials}
                                    </AvatarFallback>
                                  </Avatar>
                                )}
                                <span className="text-[10px] text-muted-foreground">{item.actor}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
