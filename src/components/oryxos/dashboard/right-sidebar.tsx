"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { MiniChatSystem } from "@/components/oryxos/dashboard/mini-chat";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  Bell,
  Zap,
  StickyNote,
  X,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  Shield,
  Server,
  Database,
  CreditCard,
  Wrench,
  HardDrive,
  ChevronRight,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────
interface SystemNotification {
  id: string;
  type: string;
  severity: "info" | "success" | "warning" | "critical";
  title: string;
  body: string;
  at: string;
  module: string;
  actionUrl?: string;
}

interface DockedStickyNote {
  id: string;
  title: string;
  color: string;
}

// ─── Severity metadata ───────────────────────────────────────
const SEVERITY_META: Record<SystemNotification["severity"], { label: string; bg: string; text: string; icon: any }> = {
  info: { label: "Info", bg: "#DEECF9", text: "#0078D4", icon: Info },
  success: { label: "Success", bg: "#DFF6DD", text: "#107C10", icon: CheckCircle2 },
  warning: { label: "Warning", bg: "#FFF4CE", text: "#806B00", icon: AlertTriangle },
  critical: { label: "Critical", bg: "#FDE7E9", text: "#A4262C", icon: AlertCircle },
};

const TYPE_ICON: Record<string, any> = {
  deployment: Server,
  incident: AlertTriangle,
  security: Shield,
  backup: Database,
  billing: CreditCard,
  maintenance: Wrench,
  quota: HardDrive,
};

// ─── Right sidebar dock ──────────────────────────────────────
export function RightSidebar() {
  const { quickDropDocked, setQuickDropDocked, dockedNoteIds, setDockedNoteIds, setModule } = useAppStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const [dockedStickies, setDockedStickies] = useState<DockedStickyNote[]>([]);

  // Load sticky note titles from localStorage whenever dockedNoteIds changes
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("oryxos_sticky_notes");
      if (!raw) {
        setDockedStickies([]);
        return;
      }
      const allNotes = JSON.parse(raw || "[]") as Array<{ id: string; title: string; color: string }>;
      const filtered = allNotes
        .filter((n) => dockedNoteIds.includes(n.id))
        .map((n) => ({ id: n.id, title: n.title || "Untitled note", color: n.color || "yellow" }));
      setDockedStickies(filtered);
    } catch {
      setDockedStickies([]);
    }
  }, [dockedNoteIds]);

  return (
    <TooltipProvider delayDuration={200}>
      {/* ─── Drop zone (overlay on the dock column) ─── */}
      {/* pointer-events-none so clicks pass through to icons beneath.
          Dock detection is done via getBoundingClientRect() overlap in
          the floating-panel drag handlers (pure rect math, no DOM events). */}
      <div
        id="right-sidebar-dock-zone"
        className="pointer-events-none absolute inset-0 z-10 transition-colors data-[dock-hover=true]:bg-[#0078D4]/15 data-[dock-hover=true]:ring-2 data-[dock-hover=true]:ring-[#0078D4]/60 data-[dock-hover=true]:ring-inset"
        aria-hidden="true"
      />
      {/* ─── Bottom drop-target indicator (shows during drag) ─── */}
      <div
        id="right-sidebar-dock-target"
        className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 flex flex-col items-center justify-center gap-1 pb-3 pt-6 transition-all duration-150 data-[dock-hover=true]:bg-[#0078D4]/10 data-[dock-hover=true]:shadow-[inset_0_2px_8px_rgba(0,120,212,0.25)]"
        aria-hidden="true"
      >
        <Zap
          className="h-4 w-4 opacity-0 transition-opacity duration-150 data-[dock-hover=true]:opacity-100"
          data-dock-hover="false"
          id="dock-target-icon"
        />
        <span className="text-[8px] font-semibold uppercase tracking-wide text-[#0078D4] opacity-0 transition-opacity duration-150 data-[dock-hover=true]:opacity-100" id="dock-target-label">
          Drop
        </span>
      </div>

      <aside className="relative flex h-full w-[40px] shrink-0 flex-col items-center border-l border-[#EDEBE9] bg-card py-2">
        {/* ─── TOP: System icons (bell + messages) ─── */}
        {/* These stay pinned at the top of the dock */}
        <div className="flex flex-col items-center gap-1.5">
          <NotificationsBell onOpen={() => setNotifOpen(true)} />
          <div className="h-px w-5 bg-[#EDEBE9]" />
          <MiniChatSystem />
        </div>

        {/* ─── Spacer that grows to push dockable tools to the bottom ─── */}
        <div className="flex-1" />

        {/* ─── BOTTOM: Dockable tools (QuickDrop + Sticky Notes) ─── */}
        {/* This group is always pinned to the bottom of the dock.
            Uses overflow-y-auto with custom scrollbar in case there
            are many docked sticky notes. */}
        <div className="flex flex-col items-center gap-1.5">
          {/* Divider between system and docked-tools zones */}
          <div className="mb-1.5 h-px w-5 bg-[#EDEBE9]" />

          {/* Docked QuickDrop icon */}
          <DockedQuickDrop
            docked={quickDropDocked}
            onUndock={() => {
              setQuickDropDocked(false);
              toast.success("QuickDrop undocked");
            }}
            onOpen={() => setModule("quickdrop")}
          />

          {/* Docked sticky note icons — scrollable if too many */}
          {dockedStickies.length > 0 && (
            <div className="flex max-h-[240px] flex-col items-center gap-1.5 overflow-y-auto scrollbar-thin">
              {dockedStickies.map((n) => (
                <DockedStickyIcon
                  key={n.id}
                  note={n}
                  onUndock={() => {
                    setDockedNoteIds(dockedNoteIds.filter((id) => id !== n.id));
                    toast.success(`Undocked "${n.title}"`);
                  }}
                  onOpen={() => setModule("sticky-notes")}
                />
              ))}
            </div>
          )}

          {/* Status dot at the very bottom */}
          <div className="mt-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex h-1.5 w-1.5 rounded-full bg-[#107C10]" />
              </TooltipTrigger>
              <TooltipContent side="left">All systems operational</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </aside>

      {/* ─── Notifications slide-in panel ─── */}
      <NotificationsPanel open={notifOpen} onOpenChange={setNotifOpen} />
    </TooltipProvider>
  );
}

// ─── Notifications bell ──────────────────────────────────────
function NotificationsBell({ onOpen }: { onOpen: () => void }) {
  const [unread, setUnread] = useState(0);

  // Fetch unread count from /api/notifications/system
  useEffect(() => {
    let cancelled = false;
    const fetchUnread = async () => {
      try {
        const res = await fetch("/api/notifications/system");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const items: SystemNotification[] = data.items || [];
        // Treat critical/warning as "unread" for the badge count
        setUnread(items.filter((i) => i.severity === "critical" || i.severity === "warning").length);
      } catch {
        // silently fail — bell still clickable
      }
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 60000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onOpen}
          className="relative flex h-8 w-8 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label="System notifications"
        >
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#A4262C] px-1 text-[9px] font-bold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </button>
      </TooltipTrigger>
      <TooltipContent side="left">
        <div>
          <div className="text-xs font-semibold">System notifications</div>
          <div className="text-[10px] opacity-80">
            {unread > 0 ? `${unread} need attention` : "All caught up"}
          </div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

// ─── Notifications panel (slide-in) ──────────────────────────
function NotificationsPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [items, setItems] = useState<SystemNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch("/api/notifications/system")
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        setItems(data.items || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Failed to load notifications");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const counts = items.reduce((acc, n) => {
    acc[n.severity] = (acc[n.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-[420px]" side="right">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EDEBE9] bg-[#0078D4] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            <div>
              <h3 className="text-sm font-semibold">System notifications</h3>
              <p className="text-[11px] opacity-80">
                {loading ? "Loading…" : `${items.length} notifications`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-[4px] p-1 transition-colors hover:bg-white/15"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Severity summary */}
        {items.length > 0 && (
          <div className="grid grid-cols-4 gap-1.5 border-b border-[#EDEBE9] bg-[#FAF9F8] p-2">
            {(["critical", "warning", "info", "success"] as const).map((sev) => {
              const meta = SEVERITY_META[sev];
              const Icon = meta.icon;
              const count = counts[sev] || 0;
              return (
                <div
                  key={sev}
                  className="flex flex-col items-center rounded-[4px] border border-[#EDEBE9] p-2"
                  style={{ backgroundColor: count > 0 ? meta.bg : "#FAF9F8" }}
                >
                  <Icon className="h-3.5 w-3.5" style={{ color: meta.text, opacity: count > 0 ? 1 : 0.4 }} />
                  <span className="mt-1 text-sm font-bold" style={{ color: meta.text }}>{count}</span>
                  <span className="text-[9px] uppercase tracking-wide text-muted-foreground">{meta.label}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Notifications list */}
        <ScrollArea className="h-[calc(100vh-180px)]">
          {loading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-[4px] border border-[#EDEBE9] p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <div className="h-8 w-8 animate-pulse rounded-[4px] bg-muted" />
                    <div className="flex-1">
                      <div className="h-3 w-24 animate-pulse rounded-[2px] bg-muted" />
                      <div className="mt-1 h-2 w-16 animate-pulse rounded-[2px] bg-muted" />
                    </div>
                  </div>
                  <div className="h-2 w-full animate-pulse rounded-[2px] bg-muted" />
                  <div className="mt-1 h-2 w-3/4 animate-pulse rounded-[2px] bg-muted" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <AlertCircle className="mx-auto mb-3 h-8 w-8 text-[#A4262C]" />
              <p className="text-sm font-medium" style={{ color: "#323130" }}>Couldn't load notifications</p>
              <p className="mt-1 text-xs text-muted-foreground">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 rounded-[4px]"
                onClick={() => onOpenChange(false)}
              >
                Try again later
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-[#107C10]" />
              <p className="text-sm font-medium" style={{ color: "#323130" }}>No notifications</p>
              <p className="mt-1 text-xs text-muted-foreground">You're all caught up.</p>
            </div>
          ) : (
            <div className="space-y-1.5 p-2">
              {items.map((n) => {
                const sev = SEVERITY_META[n.severity];
                const TypeIcon = TYPE_ICON[n.type] || Bell;
                return (
                  <motion.div
                    key={n.id}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="group flex items-start gap-2.5 rounded-[4px] border border-[#EDEBE9] p-2.5 transition-colors hover:bg-[#FAF9F8]"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px]"
                      style={{ backgroundColor: sev.bg }}
                    >
                      <TypeIcon className="h-4 w-4" style={{ color: sev.text }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="text-sm font-semibold leading-tight" style={{ color: "#323130" }}>
                          {n.title}
                        </h4>
                        <Badge
                          variant="secondary"
                          className="shrink-0 rounded-[3px] text-[9px]"
                          style={{ backgroundColor: sev.bg, color: sev.text }}
                        >
                          {sev.label}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{n.body}</p>
                      <div className="mt-1.5 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                          <span className="font-medium" style={{ color: "#605E5C" }}>{n.module}</span>
                          <span>·</span>
                          <span>{timeAgo(n.at)}</span>
                        </div>
                        {n.actionUrl ? (
                          <button
                            type="button"
                            onClick={() => {
                              toast.info(`Opening ${n.actionUrl}`);
                              onOpenChange(false);
                            }}
                            className="flex items-center gap-0.5 text-[10px] font-medium text-[#0078D4] hover:underline"
                          >
                            View <ChevronRight className="h-3 w-3" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        <div className="border-t border-[#EDEBE9] bg-[#FAF9F8] p-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full rounded-[4px] text-xs text-muted-foreground"
            onClick={() => toast.success("All notifications marked as read")}
          >
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Mark all as read
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─── Docked QuickDrop icon ───────────────────────────────────
function DockedQuickDrop({
  docked, onUndock, onOpen,
}: {
  docked: boolean;
  onUndock: () => void;
  onOpen: () => void;
}) {
  if (!docked) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[#10B981]/30">
            <Zap className="h-[18px] w-[18px]" />
          </span>
        </TooltipTrigger>
        <TooltipContent side="left">
          <div>
            <div className="text-xs font-semibold">QuickDrop</div>
            <div className="text-[10px] opacity-80">Floating — drag to dock</div>
          </div>
        </TooltipContent>
      </Tooltip>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onUndock}
          onDoubleClick={onOpen}
          className="relative flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#10B981]/10 text-[#10B981] transition-transform hover:scale-110"
          aria-label="QuickDrop docked — click to undock, double-click to open module"
        >
          <Zap className="h-[18px] w-[18px]" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="left">
        <div>
          <div className="text-xs font-semibold">QuickDrop (docked)</div>
          <div className="text-[10px] opacity-80">Click to undock · double-click to open module</div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

// ─── Docked sticky note icon ─────────────────────────────────
const STICKY_COLORS: Record<string, { bg: string; border: string; text: string; dot: string }> = {
  yellow: { bg: "#FFF8B8", border: "#F4D03F", text: "#713F12", dot: "#F4D03F" },
  blue: { bg: "#D6EAF8", border: "#5DADE2", text: "#1B4F72", dot: "#5DADE2" },
  pink: { bg: "#FADBD8", border: "#EC7063", text: "#922B21", dot: "#EC7063" },
  green: { bg: "#D5F5E3", border: "#52BE80", text: "#196F3D", dot: "#52BE80" },
  purple: { bg: "#E8DAEF", border: "#AF7AC5", text: "#5B2C6F", dot: "#AF7AC5" },
  slate: { bg: "#E5E7EB", border: "#94A3B8", text: "#1E293B", dot: "#94A3B8" },
};

function DockedStickyIcon({
  note, onUndock, onOpen,
}: {
  note: DockedStickyNote;
  onUndock: () => void;
  onOpen: () => void;
}) {
  const preset = STICKY_COLORS[note.color] || STICKY_COLORS.yellow;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onUndock}
          onDoubleClick={onOpen}
          className="relative flex h-8 w-8 items-center justify-center rounded-[4px] border transition-transform hover:scale-110"
          style={{ backgroundColor: preset.bg, borderColor: preset.border }}
          aria-label={`Sticky note: ${note.title} — click to undock, double-click to open module`}
        >
          <StickyNote className="h-4 w-4" style={{ color: preset.text }} />
          <span
            className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-card"
            style={{ backgroundColor: preset.dot }}
          />
        </button>
      </TooltipTrigger>
      <TooltipContent side="left">
        <div className="max-w-[200px]">
          <div className="truncate text-xs font-semibold">{note.title}</div>
          <div className="mt-0.5 text-[10px] opacity-80">Click to undock · double-click to open module</div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

// ─── Helpers ─────────────────────────────────────────────────
function timeAgo(iso: string): string {
  const d = new Date(iso);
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

// Silence unused import warning for AnimatePresence (re-exported for future use)
export { AnimatePresence as _AnimatePresence };
