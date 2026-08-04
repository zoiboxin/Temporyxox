"use client";

import * as React from "react";
import { useAppStore, type DashboardModule } from "@/stores/app-store";
import { MODULES } from "@/lib/modules";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  LayoutDashboard,
  Users,
  Contact,
  Package,
  KanbanSquare,
  MessagesSquare,
  Sparkles,
  Wallet,
  CalendarDays,
  BarChart3,
  Target,
  BookOpen,
  Activity,
  Gauge,
  Workflow,
  Settings,
  Shield,
  LogOut,
  Sun,
  Moon,
  Search,
  Plus,
  ArrowRight,
  CornerDownLeft,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ICONS: Record<string, any> = {
  LayoutDashboard,
  Users,
  Contact,
  Package,
  KanbanSquare,
  MessagesSquare,
  Sparkles,
  Wallet,
  CalendarDays,
  BarChart3,
  Target,
  BookOpen,
  Activity,
  Gauge,
  Workflow,
};

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon: any;
  color: string;
  group: string;
  action: () => void;
  keywords?: string;
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { setModule, navigate, setUser } = useAppStore();
  const { theme, setTheme } = useTheme();
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  const items: CommandItem[] = React.useMemo(() => {
    const list: CommandItem[] = [];
    // Navigate to modules
    MODULES.forEach((m) => {
      const Icon = ICONS[m.icon] || LayoutDashboard;
      list.push({
        id: `nav-${m.id}`,
        label: m.label,
        description: m.description,
        icon: Icon,
        color: m.color,
        group: "Navigate",
        keywords: m.shortLabel + " " + m.label + " " + m.description,
        action: () => {
          setModule(m.id as DashboardModule);
          onOpenChange(false);
        },
      });
    });
    // Quick actions
    list.push({
      id: "action-cpanel",
      label: "Open Control Panel",
      description: "Platform administration",
      icon: Shield,
      color: "#605E5C",
      group: "Actions",
      action: () => {
        navigate("cpanel");
        onOpenChange(false);
      },
    });
    list.push({
      id: "action-settings",
      label: "Settings",
      description: "Profile, workspace, preferences",
      icon: Settings,
      color: "#605E5C",
      group: "Actions",
      action: () => {
        setModule("settings");
        onOpenChange(false);
      },
    });
    list.push({
      id: "action-theme",
      label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
      description: "Toggle appearance",
      icon: theme === "dark" ? Sun : Moon,
      color: "#0078D4",
      group: "Actions",
      action: () => {
        setTheme(theme === "dark" ? "light" : "dark");
        onOpenChange(false);
      },
    });
    list.push({
      id: "action-logout",
      label: "Sign out",
      description: "End your session",
      icon: LogOut,
      color: "#A4262C",
      group: "Actions",
      action: async () => {
        try {
          await fetch("/api/auth/signout", { method: "POST" });
        } catch {}
        setUser(null);
        navigate("landing");
        onOpenChange(false);
        toast.success("Signed out");
      },
    });
    return list;
  }, [setModule, navigate, setUser, onOpenChange, theme, setTheme]);

  const filtered = React.useMemo(() => {
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.description?.toLowerCase().includes(q) ||
        it.keywords?.toLowerCase().includes(q) ||
        it.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  // Group filtered items
  const grouped = React.useMemo(() => {
    const g: Record<string, CommandItem[]> = {};
    filtered.forEach((it) => {
      if (!g[it.group]) g[it.group] = [];
      g[it.group].push(it);
    });
    return g;
  }, [filtered]);

  // Flat list for keyboard navigation
  const flat = filtered;

  React.useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = flat[activeIndex];
      if (item) item.action();
    } else if (e.key === "Escape") {
      onOpenChange(false);
    }
  };

  // Scroll active item into view
  React.useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${activeIndex}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  let runningIdx = -1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden rounded-[4px] border-border bg-card p-0 shadow-2xl sm:max-w-xl">
        <DialogTitle className="sr-only">Command Palette</DialogTitle>
        {/* Search input */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command or search…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded-[4px] border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            ESC
          </kbd>
        </div>
        {/* Results */}
        <div ref={listRef} className="max-h-[360px] overflow-y-auto scrollbar-thin p-2">
          {flat.length === 0 ? (
            <div className="px-3 py-10 text-center">
              <Search className="mx-auto h-8 w-8 text-muted-foreground/40" />
              <p className="mt-2 text-sm font-medium text-muted-foreground">
                No results for "{query}"
              </p>
              <p className="text-xs text-muted-foreground/70">
                Try a different keyword
              </p>
            </div>
          ) : (
            Object.entries(grouped).map(([group, groupItems]) => (
              <div key={group} className="mb-2">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group}
                </div>
                {groupItems.map((it) => {
                  runningIdx++;
                  const idx = runningIdx;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={it.id}
                      data-idx={idx}
                      onClick={() => it.action()}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-[4px] px-2.5 py-2 text-left transition-colors",
                        active ? "bg-primary text-primary-foreground" : "hover:bg-accent"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px]",
                          active ? "bg-white/20" : ""
                        )}
                        style={!active ? { backgroundColor: `${it.color}15` } : {}}
                      >
                        <it.icon
                          className="h-4 w-4"
                          style={!active ? { color: it.color } : {}}
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{it.label}</div>
                        {it.description && (
                          <div
                            className={cn(
                              "truncate text-xs",
                              active ? "text-primary-foreground/70" : "text-muted-foreground"
                            )}
                          >
                            {it.description}
                          </div>
                        )}
                      </div>
                      {active && (
                        <CornerDownLeft className="h-3.5 w-3.5 shrink-0 opacity-70" />
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border px-4 py-2 text-[10px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="rounded-[4px] border border-border bg-muted px-1 py-0.5">↑↓</kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded-[4px] border border-border bg-muted px-1 py-0.5">↵</kbd>
              select
            </span>
          </div>
          <span className="flex items-center gap-1">
            <Plus className="h-3 w-3" />
            OryxOS Command
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
