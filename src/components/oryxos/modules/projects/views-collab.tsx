"use client";

// ============================================================
// Projects module — collaboration views:
//   Discussions (team chat threads), Wiki & Announcements
// ============================================================
import * as React from "react";
const { useState, useEffect, useMemo, useRef } = React;
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileText,
  Info,
  Lock,
  LockOpen,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api, apiFetch } from "@/lib/api-client";
import { useAppStore } from "@/stores/app-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  PROJECTS_PURPLE, INFO, SUCCESS, WARNING, DANGER,
  avatarColor, initials, relTime,
} from "./constants";
import { EmptyState } from "./shared";

// ─────────────────────────────────────────────────────────────
// Lightweight markdown-ish renderer (headings, bold, code,
// bullets, numbered lists, checkboxes) — no dependency needed
// ─────────────────────────────────────────────────────────────
function inlineFmt(line: string, keyPrefix: string): React.ReactNode[] {
  // Split on **bold** and `code`
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(line)) !== null) {
    if (m.index > last) out.push(line.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) {
      out.push(
        <strong key={`${keyPrefix}-b${i++}`} className="font-semibold text-foreground">
          {tok.slice(2, -2)}
        </strong>
      );
    } else {
      out.push(
        <code key={`${keyPrefix}-c${i++}`} className="rounded-[3px] bg-muted px-1 py-0.5 font-mono text-[11px]">
          {tok.slice(1, -1)}
        </code>
      );
    }
    last = m.index + tok.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

export function MiniMarkdown({ text, className = "" }: { text?: string | null; className?: string }) {
  const blocks = useMemo(() => {
    const lines = (text || "").split("\n");
    const nodes: React.ReactNode[] = [];
    let list: { type: "ul" | "ol"; items: string[] } | null = null;
    const flush = () => {
      if (!list) return;
      const items = list.items.map((it, i) => (
        <li key={i} className="ml-1">
          {inlineFmt(it, `li-${nodes.length}-${i}`)}
        </li>
      ));
      nodes.push(
        list.type === "ul" ? (
          <ul key={`ul-${nodes.length}`} className="my-1 list-disc space-y-0.5 pl-4 text-[13px] text-muted-foreground">{items}</ul>
        ) : (
          <ol key={`ol-${nodes.length}`} className="my-1 list-decimal space-y-0.5 pl-4 text-[13px] text-muted-foreground">{items}</ol>
        )
      );
      list = null;
    };
    lines.forEach((raw, idx) => {
      const line = raw.trimEnd();
      const key = `md-${idx}`;
      if (line.trim() === "") { flush(); return; }
      const h = line.match(/^(#{1,4})\s+(.*)$/);
      if (h) {
        flush();
        const lvl = h[1].length;
        const sizes = ["text-base", "text-sm", "text-[13px]", "text-[13px]"];
        nodes.push(
          <p key={key} className={`${sizes[lvl - 1]} font-semibold text-foreground ${idx === 0 ? "" : "mt-3"}`}>
            {inlineFmt(h[2], key)}
          </p>
        );
        return;
      }
      const cb = line.match(/^- \[([ xX])\]\s+(.*)$/);
      if (cb) {
        flush();
        nodes.push(
          <div key={key} className="flex items-start gap-2 my-0.5">
            <Checkbox checked={cb[1] !== " "} disabled className="mt-0.5 h-3.5 w-3.5 rounded-[3px]" />
            <span className={`text-[13px] ${cb[1] !== " " ? "text-muted-foreground line-through" : "text-foreground/90"}`}>
              {inlineFmt(cb[2], key)}
            </span>
          </div>
        );
        return;
      }
      const ul = line.match(/^[-*]\s+(.*)$/);
      if (ul) {
        if (!list || list.type !== "ul") { flush(); list = { type: "ul", items: [] }; }
        list.items.push(ul[1]);
        return;
      }
      const ol = line.match(/^\d+\.\s+(.*)$/);
      if (ol) {
        if (!list || list.type !== "ol") { flush(); list = { type: "ol", items: [] }; }
        list.items.push(ol[1]);
        return;
      }
      flush();
      nodes.push(
        <p key={key} className="my-1 text-[13px] leading-relaxed text-muted-foreground">
          {inlineFmt(line, key)}
        </p>
      );
    });
    flush();
    return nodes;
  }, [text]);

  return <div className={className}>{blocks.length > 0 ? blocks : <span className="text-xs text-muted-foreground/60">No content</span>}</div>;
}

// ─────────────────────────────────────────────────────────────
// Shared: author avatar
// ─────────────────────────────────────────────────────────────
function AuthorAvatar({ name, color, size = "h-8 w-8" }: { name?: string | null; color?: string | null; size?: string }) {
  return (
    <Avatar className={`${size} shrink-0`}>
      <AvatarFallback
        className="text-[9px] font-bold text-white"
        style={{ backgroundColor: color || avatarColor(name) }}
      >
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

/** Two-click delete — first click arms, second confirms. */
function useConfirmDelete() {
  const [armedId, setArmedId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);
  const tryDelete = (id: string, fn: () => void) => {
    if (armedId === id) {
      setArmedId(null);
      fn();
    } else {
      setArmedId(id);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setArmedId(null), 2500);
    }
  };
  return { armedId, tryDelete };
}

// ═════════════════════════════════════════════════════════════
// DISCUSSIONS — threaded team chat per topic
// ═════════════════════════════════════════════════════════════

const DISCUSSION_CATEGORIES = ["General", "Sprint", "Design", "Engineering", "Team", "Clients"];

export function DiscussionsTab({ projects }: { projects: any[] }) {
  const user = useAppStore((s) => s.user);
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [composeOpen, setComposeOpen] = useState(false);
  const [draft, setDraft] = useState({ title: "", body: "", category: "General", projectId: "none" });
  const [reply, setReply] = useState("");
  const replyBoxRef = useRef<HTMLTextAreaElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const q = useQuery({
    queryKey: ["projects-discussions"],
    queryFn: () => api.get<{ items: any[] }>("/api/ms/discussions?replies=1"),
  });
  const discussions: any[] = q.data?.items || [];

  // Auto-select first thread
  useEffect(() => {
    if (!selectedId && discussions.length > 0) setSelectedId(discussions[0].id);
  }, [discussions, selectedId]);

  const selected = discussions.find((d) => d.id === selectedId) || null;

  const filtered = useMemo(() => {
    if (filter === "pinned") return discussions.filter((d) => d.pinned);
    if (filter === "open") return discussions.filter((d) => !d.closed);
    if (filter === "closed") return discussions.filter((d) => d.closed);
    return discussions;
  }, [discussions, filter]);

  // Scroll to latest reply
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [selected?.id, selected?.replies?.length]);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["projects-discussions"] });

  const replyMut = useMutation({
    mutationFn: (body: string) =>
      api.post("/api/ms/comments", {
        targetType: "discussion",
        targetId: selected!.id,
        body,
        authorId: user?.id || null,
        authorName: user?.name || user?.email || "You",
      }),
    onSuccess: () => { setReply(""); invalidate(); },
    onError: (e: any) => toast.error(e?.message || "Failed to post reply"),
  });

  const createMut = useMutation({
    mutationFn: () =>
      api.post("/api/ms/discussions", {
        title: draft.title,
        body: draft.body,
        category: draft.category,
        projectId: draft.projectId === "none" ? null : draft.projectId,
        authorId: user?.id || null,
        authorName: user?.name || user?.email || "You",
      }),
    onSuccess: (res: any) => {
      setComposeOpen(false);
      setDraft({ title: "", body: "", category: "General", projectId: "none" });
      invalidate();
      if (res?.item?.id) setSelectedId(res.item.id);
      toast.success("Discussion started");
    },
    onError: (e: any) => toast.error(e?.message || "Failed to start discussion"),
  });

  const patchMut = useMutation({
    mutationFn: ({ id, ...patch }: any) => api.patch("/api/ms/discussions", { id, ...patch }),
    onSuccess: invalidate,
    onError: (e: any) => toast.error(e?.message || "Update failed"),
  });

  const { armedId, tryDelete } = useConfirmDelete();
  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      apiFetch("/api/ms/discussions", { method: "DELETE", body: JSON.stringify({ id }) }),
    onSuccess: (_r, id) => {
      if (selectedId === id) setSelectedId(null);
      invalidate();
      toast.success("Discussion deleted");
    },
    onError: (e: any) => toast.error(e?.message || "Delete failed"),
  });

  const sendReply = () => {
    const text = reply.trim();
    if (!text || !selected) return;
    replyMut.mutate(text);
  };

  const totalReplies = discussions.reduce((s, d) => s + (d.replies?.length || 0), 0);

  if (q.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_1fr]">
        <Skeleton className="h-[420px] rounded-[4px]" />
        <Skeleton className="hidden h-[420px] rounded-[4px] lg:block" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Discussions", value: discussions.length, icon: MessagesSquare, color: PROJECTS_PURPLE },
          { label: "Replies", value: totalReplies, icon: MessageCircle, color: INFO },
          { label: "Pinned", value: discussions.filter((d) => d.pinned).length, icon: Pin, color: WARNING },
          { label: "Open threads", value: discussions.filter((d) => !d.closed).length, icon: Sparkles, color: SUCCESS },
        ].map((k, i) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(i * 0.04, 0.2) }}
            className="glass-card flex items-center gap-3 p-4"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${k.color}15` }}>
              <k.icon className="h-4 w-4" style={{ color: k.color }} />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-bold leading-tight">{k.value}</p>
              <p className="truncate text-[11px] text-muted-foreground">{k.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_1fr]">
        {/* Thread list */}
        <div
          className={`glass-card flex flex-col overflow-hidden ${
            selected ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="border-b border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Discussions</h3>
              <Button
                size="sm"
                className="h-7 rounded-[4px] text-white"
                style={{ backgroundColor: PROJECTS_PURPLE }}
                onClick={() => setComposeOpen(true)}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                New
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {["all", "pinned", "open", "closed"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-[3px] px-2 py-0.5 text-[10px] font-medium capitalize transition-colors ${
                    filter === f ? "text-white" : "bg-muted/60 text-muted-foreground hover:bg-muted"
                  }`}
                  style={filter === f ? { backgroundColor: PROJECTS_PURPLE } : undefined}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[520px] flex-1 overflow-y-auto scrollbar-thin">
            {filtered.length === 0 && (
              <div className="p-4">
                <EmptyState icon={MessagesSquare} title="No discussions" desc="Start a thread to keep decisions out of DMs." />
              </div>
            )}
            {filtered.map((d) => {
              const on = selected?.id === d.id;
              const project = projects.find((p) => p.id === d.projectId);
              return (
                <button
                  key={d.id}
                  onClick={() => setSelectedId(d.id)}
                  className={`flex w-full flex-col gap-1 border-b border-border/60 px-3 py-2.5 text-left transition-colors ${
                    on ? "bg-muted/60" : "hover:bg-muted/30"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {d.pinned > 0 && <Pin className="mt-0.5 h-3 w-3 shrink-0" style={{ color: WARNING }} />}
                    <span className={`line-clamp-2 flex-1 text-xs font-medium ${d.closed ? "text-muted-foreground" : ""}`}>
                      {d.title}
                    </span>
                    {d.closed > 0 && <Lock className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground" />}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                    <span className="rounded-[2px] bg-muted px-1 py-0 font-medium">{d.category}</span>
                    {project && (
                      <span className="font-mono font-semibold" style={{ color: project.color }}>
                        {project.key}
                      </span>
                    )}
                    <span>{d.replies?.length || 0} replies</span>
                    <span>· {relTime(d.createdAt)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Thread view (chat style) */}
        <div className={`glass-card flex min-h-[420px] flex-col overflow-hidden ${selected ? "flex" : "hidden lg:flex"}`}>
          {!selected ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState icon={MessagesSquare} title="Pick a discussion" desc="Select a thread from the list to read and reply." />
            </div>
          ) : (
            <>
              {/* Thread header */}
              <div className="border-b border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mb-1 h-6 rounded-[4px] px-2 text-xs lg:hidden"
                      onClick={() => setSelectedId(null)}
                    >
                      <ArrowLeft className="mr-1 h-3 w-3" />
                      Back
                    </Button>
                    <h3 className={`truncate text-sm font-semibold ${selected.closed ? "text-muted-foreground" : ""}`}>
                      {selected.pinned > 0 && <Pin className="mr-1.5 mb-0.5 inline h-3 w-3" style={{ color: WARNING }} />}
                      {selected.title}
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                      <span className="rounded-[2px] bg-muted px-1 py-0 font-medium">{selected.category}</span>
                      {selected.projectKey && (
                        <span className="font-mono font-semibold" style={{ color: selected.projectColor }}>
                          {selected.projectKey}
                        </span>
                      )}
                      <span>started by {selected.authorName || "—"}</span>
                      <span>· {relTime(selected.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-[4px]"
                      title={selected.pinned ? "Unpin" : "Pin"}
                      onClick={() => patchMut.mutate({ id: selected.id, pinned: !selected.pinned })}
                    >
                      {selected.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-[4px]"
                      title={selected.closed ? "Reopen" : "Close"}
                      onClick={() => patchMut.mutate({ id: selected.id, closed: !selected.closed })}
                    >
                      {selected.closed ? <LockOpen className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`h-7 w-7 rounded-[4px] ${armedId === selected.id ? "bg-destructive/10" : ""}`}
                      title="Delete"
                      onClick={() => tryDelete(selected.id, () => deleteMut.mutate(selected.id))}
                    >
                      <Trash2 className={`h-3.5 w-3.5 ${armedId === selected.id ? "text-destructive" : ""}`} />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="max-h-[420px] flex-1 space-y-3 overflow-y-auto scrollbar-thin p-4">
                {/* Opening post */}
                <ChatMessage
                  authorName={selected.authorName}
                  color={avatarColor(selected.authorName)}
                  ts={selected.createdAt}
                  isOp
                >
                  <MiniMarkdown text={selected.body} />
                </ChatMessage>
                {/* Replies */}
                <AnimatePresence initial={false}>
                  {(selected.replies || []).map((r: any) => (
                    <motion.div
                      key={r.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChatMessage authorName={r.authorName} ts={r.createdAt}>
                        <MiniMarkdown text={r.body} />
                      </ChatMessage>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {selected.closed > 0 && (
                  <div className="flex items-center justify-center gap-1.5 rounded-[4px] bg-muted/50 py-2 text-[11px] text-muted-foreground">
                    <Lock className="h-3 w-3" />
                    This discussion is closed — replies are disabled
                  </div>
                )}
                <div ref={threadEndRef} />
              </div>

              {/* Reply box */}
              <div className="border-t border-border p-3">
                <div className="flex items-end gap-2">
                  <Textarea
                    ref={replyBoxRef}
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendReply();
                      }
                    }}
                    placeholder={selected.closed ? "Discussion is closed" : "Reply… (Enter to send, Shift+Enter for newline)"}
                    disabled={!!selected.closed}
                    rows={2}
                    className="min-h-[44px] flex-1 resize-none rounded-[4px] text-sm"
                  />
                  <Button
                    size="icon"
                    className="h-10 w-10 shrink-0 rounded-[4px] text-white"
                    style={{ backgroundColor: PROJECTS_PURPLE }}
                    disabled={!reply.trim() || !!selected.closed || replyMut.isPending}
                    onClick={sendReply}
                  >
                    {replyMut.isPending ? <Skeleton className="h-4 w-4 rounded-[3px] bg-white/40" /> : <Send className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* New discussion dialog */}
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="rounded-[4px] p-0 sm:max-w-lg">
          <DialogHeader className="border-b p-4">
            <DialogTitle className="text-base">Start a discussion</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 p-4">
            <Input
              autoFocus
              placeholder="Topic title"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="rounded-[4px]"
            />
            <Textarea
              placeholder="Say something… (**bold**, `code`, - bullets and # headings supported)"
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              rows={6}
              className="resize-none rounded-[4px]"
            />
            <div className="grid grid-cols-2 gap-2">
              <Select value={draft.category} onValueChange={(v) => setDraft({ ...draft, category: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DISCUSSION_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={draft.projectId} onValueChange={(v) => setDraft({ ...draft, projectId: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No project link</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.key} · {p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="border-t p-4">
            <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => setComposeOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className="rounded-[4px] text-white"
              style={{ backgroundColor: PROJECTS_PURPLE }}
              disabled={!draft.title.trim() || createMut.isPending}
              onClick={() => createMut.mutate()}
            >
              Start discussion
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ChatMessage({
  authorName, ts, color, children, isOp,
}: {
  authorName?: string | null;
  ts?: string | null;
  color?: string;
  children: React.ReactNode;
  isOp?: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <AuthorAvatar name={authorName} color={color} />
      <div className={`min-w-0 flex-1 rounded-[4px] border p-3 ${isOp ? "border-primary/20 bg-muted/40" : "border-border bg-background"}`}>
        <div className="mb-1 flex items-center gap-2">
          <span className="text-xs font-semibold">{authorName || "Unknown"}</span>
          {isOp && (
            <Badge variant="outline" className="h-4 rounded-[2px] border-0 px-1 py-0 text-[9px]" style={{ backgroundColor: `${PROJECTS_PURPLE}18`, color: PROJECTS_PURPLE }}>
              OP
            </Badge>
          )}
          <span className="text-[10px] text-muted-foreground">{relTime(ts)}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════
// WIKI — shared knowledge base
// ═════════════════════════════════════════════════════════════

export function WikiTab({ projects }: { projects: any[] }) {
  const user = useAppStore((s) => s.user);
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: "", content: "", category: "General", projectId: "none" });

  const q = useQuery({
    queryKey: ["projects-wiki"],
    queryFn: () => api.get<{ items: any[] }>("/api/ms/wiki"),
  });
  const pages: any[] = q.data?.items || [];

  const categories = useMemo(
    () => Array.from(new Set(pages.map((p) => p.category || "General"))),
    [pages]
  );

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return pages.filter((p) => {
      if (catFilter !== "all" && (p.category || "General") !== catFilter) return false;
      if (!s) return true;
      return (
        p.title?.toLowerCase().includes(s) ||
        p.content?.toLowerCase().includes(s)
      );
    });
  }, [pages, search, catFilter]);

  const selected = pages.find((p) => p.id === selectedId) || null;
  useEffect(() => {
    if (!selectedId && filtered.length > 0) setSelectedId(filtered[0].id);
  }, [filtered, selectedId]);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["projects-wiki"] });

  const openNew = () => {
    setDraft({ title: "", content: "", category: "General", projectId: "none" });
    setEditing(true);
    setSelectedId(null);
  };

  const openEdit = () => {
    if (!selected) return;
    setDraft({
      title: selected.title || "",
      content: selected.content || "",
      category: selected.category || "General",
      projectId: selected.projectId || "none",
    });
    setEditing(true);
  };

  const saveMut = useMutation({
    mutationFn: () => {
      const payload = {
        title: draft.title,
        content: draft.content,
        category: draft.category,
        projectId: draft.projectId === "none" ? null : draft.projectId,
        authorId: user?.id || null,
        authorName: user?.name || user?.email || "You",
      };
      return selected
        ? api.patch("/api/ms/wiki", { id: selected.id, ...payload })
        : api.post("/api/ms/wiki", payload);
    },
    onSuccess: (_r: any) => {
      invalidate();
      setEditing(false);
      toast.success(selected ? "Page updated" : "Page created");
    },
    onError: (e: any) => toast.error(e?.message || "Save failed"),
  });

  const patchMut = useMutation({
    mutationFn: ({ id, ...patch }: any) => api.patch("/api/ms/wiki", { id, ...patch }),
    onSuccess: invalidate,
    onError: (e: any) => toast.error(e?.message || "Update failed"),
  });

  const { armedId, tryDelete } = useConfirmDelete();
  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      apiFetch("/api/ms/wiki", { method: "DELETE", body: JSON.stringify({ id }) }),
    onSuccess: (_r, id) => {
      if (selectedId === id) setSelectedId(null);
      invalidate();
      toast.success("Page deleted");
    },
    onError: (e: any) => toast.error(e?.message || "Delete failed"),
  });

  if (q.isLoading) return <Skeleton className="h-[420px] rounded-[4px]" />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Pages", value: pages.length, icon: BookOpen, color: PROJECTS_PURPLE },
          { label: "Categories", value: categories.length, icon: FileText, color: INFO },
          { label: "Pinned", value: pages.filter((p) => p.pinned).length, icon: Pin, color: WARNING },
          { label: "This week", value: pages.filter((p) => Date.now() - new Date(p.updatedAt || p.createdAt).getTime() < 7 * 86400000).length, icon: Sparkles, color: SUCCESS },
        ].map((k, i) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(i * 0.04, 0.2) }}
            className="glass-card flex items-center gap-3 p-4"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${k.color}15` }}>
              <k.icon className="h-4 w-4" style={{ color: k.color }} />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-bold leading-tight">{k.value}</p>
              <p className="truncate text-[11px] text-muted-foreground">{k.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
        {/* Page list */}
        <div className={`glass-card flex flex-col overflow-hidden ${editing || selected ? "hidden lg:flex" : "flex"}`}>
          <div className="border-b border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Wiki</h3>
              <Button
                size="sm"
                className="h-7 rounded-[4px] text-white"
                style={{ backgroundColor: PROJECTS_PURPLE }}
                onClick={openNew}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                New
              </Button>
            </div>
            <div className="relative mt-2">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pages…"
                className="h-8 rounded-[4px] pl-8 text-xs"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              <button
                onClick={() => setCatFilter("all")}
                className={`rounded-[3px] px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  catFilter === "all" ? "text-white" : "bg-muted/60 text-muted-foreground hover:bg-muted"
                }`}
                style={catFilter === "all" ? { backgroundColor: PROJECTS_PURPLE } : undefined}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCatFilter(c)}
                  className={`rounded-[3px] px-2 py-0.5 text-[10px] font-medium transition-colors ${
                    catFilter === c ? "text-white" : "bg-muted/60 text-muted-foreground hover:bg-muted"
                  }`}
                  style={catFilter === c ? { backgroundColor: PROJECTS_PURPLE } : undefined}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[520px] flex-1 overflow-y-auto scrollbar-thin">
            {filtered.length === 0 && (
              <div className="p-4">
                <EmptyState icon={BookOpen} title="No pages found" desc="Create the first wiki page for your team." />
              </div>
            )}
            {filtered.map((p) => {
              const on = selected?.id === p.id;
              const project = projects.find((x) => x.id === p.projectId);
              return (
                <button
                  key={p.id}
                  onClick={() => { setSelectedId(p.id); setEditing(false); }}
                  className={`flex w-full flex-col gap-0.5 border-b border-border/60 px-3 py-2.5 text-left transition-colors ${
                    on ? "bg-muted/60" : "hover:bg-muted/30"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {p.pinned > 0 && <Pin className="h-3 w-3 shrink-0" style={{ color: WARNING }} />}
                    <span className="truncate text-xs font-medium">{p.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <span className="rounded-[2px] bg-muted px-1 py-0 font-medium">{p.category || "General"}</span>
                    {project && (
                      <span className="font-mono font-semibold" style={{ color: project.color }}>
                        {project.key}
                      </span>
                    )}
                    <span>· updated {relTime(p.updatedAt || p.createdAt)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Viewer / editor */}
        <div className={`glass-card flex min-h-[420px] flex-col overflow-hidden ${editing || selected ? "flex" : "hidden lg:flex"}`}>
          {editing ? (
            <>
              <div className="flex items-center justify-between border-b border-border p-3">
                <h3 className="text-sm font-semibold">{selected ? "Edit page" : "New page"}</h3>
                <Button variant="ghost" size="icon" className="h-7 w-7 rounded-[4px]" onClick={() => setEditing(false)}>
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto scrollbar-thin p-4">
                <Input
                  autoFocus
                  placeholder="Page title"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="rounded-[4px] font-semibold"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Category"
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="rounded-[4px]"
                  />
                  <Select value={draft.projectId} onValueChange={(v) => setDraft({ ...draft, projectId: v })}>
                    <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No project link</SelectItem>
                      {projects.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.key} · {p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Textarea
                  placeholder={"Markdown supported:\n## Heading\n**bold**  `code`\n- bullet\n1. numbered\n- [ ] checklist"}
                  value={draft.content}
                  onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                  rows={16}
                  className="resize-none rounded-[4px] font-mono text-xs"
                />
                <p className="text-[10px] text-muted-foreground">
                  Tip: use # headings, **bold**, `code`, - bullets, 1. numbered lists and - [ ] checklists.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-border p-3">
                <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  className="rounded-[4px] text-white"
                  style={{ backgroundColor: PROJECTS_PURPLE }}
                  disabled={!draft.title.trim() || saveMut.isPending}
                  onClick={() => saveMut.mutate()}
                >
                  {selected ? "Save changes" : "Create page"}
                </Button>
              </div>
            </>
          ) : !selected ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState icon={BookOpen} title="Pick a page" desc="Select a wiki page from the list, or create a new one." />
            </div>
          ) : (
            <>
              <div className="border-b border-border p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mb-1 h-6 rounded-[4px] px-2 text-xs lg:hidden"
                      onClick={() => setSelectedId(null)}
                    >
                      <ArrowLeft className="mr-1 h-3 w-3" />
                      Back
                    </Button>
                    <h3 className="flex items-center gap-2 text-base font-bold tracking-tight">
                      {selected.pinned > 0 && <Pin className="h-3.5 w-3.5" style={{ color: WARNING }} />}
                      {selected.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                      <Badge variant="outline" className="h-4 rounded-[2px] border-0 px-1 py-0 text-[9px]" style={{ backgroundColor: `${PROJECTS_PURPLE}14`, color: PROJECTS_PURPLE }}>
                        {selected.category || "General"}
                      </Badge>
                      {selected.projectKey && (
                        <span className="font-mono font-semibold" style={{ color: selected.projectColor }}>
                          {selected.projectKey}
                        </span>
                      )}
                      <span>by {selected.authorName || "—"}</span>
                      <span>· updated {relTime(selected.updatedAt || selected.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7 rounded-[4px]" title="Edit" onClick={openEdit}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-[4px]"
                      title={selected.pinned ? "Unpin" : "Pin"}
                      onClick={() => patchMut.mutate({ id: selected.id, pinned: !selected.pinned })}
                    >
                      {selected.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`h-7 w-7 rounded-[4px] ${armedId === selected.id ? "bg-destructive/10" : ""}`}
                      title="Delete"
                      onClick={() => tryDelete(selected.id, () => deleteMut.mutate(selected.id))}
                    >
                      <Trash2 className={`h-3.5 w-3.5 ${armedId === selected.id ? "text-destructive" : ""}`} />
                    </Button>
                  </div>
                </div>
              </div>
              <div className="max-h-[520px] flex-1 overflow-y-auto scrollbar-thin px-5 py-4">
                <MiniMarkdown text={selected.content} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════
// ANNOUNCEMENTS — team-wide & per-project broadcasts
// ═════════════════════════════════════════════════════════════

const ANN_TYPE_META: Record<string, { label: string; icon: any; color: string; bg: string }> = {
  info: { label: "Info", icon: Info, color: INFO, bg: "#DEECF9" },
  success: { label: "Good news", icon: CheckCircle2, color: SUCCESS, bg: "#DFF6DD" },
  warning: { label: "Heads up", icon: AlertTriangleIcon, color: WARNING, bg: "#FFF4CE" },
  urgent: { label: "Urgent", icon: AlertOctagonIcon, color: DANGER, bg: "#FDE7E9" },
};

// Local icon aliases (kept inside this file to avoid extra imports churn)
function AlertTriangleIcon(props: any) { return <WarningGlyph kind="triangle" {...props} />; }
function AlertOctagonIcon(props: any) { return <WarningGlyph kind="octagon" {...props} />; }
function WarningGlyph({ kind, ...props }: { kind: "triangle" | "octagon" } & any) {
  if (kind === "triangle") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
        <path d="M12 9v4" /><path d="M12 17h.01" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" />
    </svg>
  );
}

export function AnnouncementsTab({ projects }: { projects: any[] }) {
  const user = useAppStore((s) => s.user);
  const qc = useQueryClient();
  const [showArchived, setShowArchived] = useState(false);
  const [typeFilter, setTypeFilter] = useState("all");
  const [composeOpen, setComposeOpen] = useState(false);
  const [draft, setDraft] = useState({ title: "", body: "", type: "info", projectId: "none" });

  const q = useQuery({
    queryKey: ["projects-announcements"],
    queryFn: () => api.get<{ items: any[] }>("/api/ms/announcements"),
  });
  const items: any[] = q.data?.items || [];

  const filtered = useMemo(() => {
    return items.filter((a) => {
      if (!showArchived && a.status === "archived") return false;
      if (showArchived && a.status !== "archived") return false;
      if (typeFilter !== "all" && a.type !== typeFilter) return false;
      return true;
    });
  }, [items, showArchived, typeFilter]);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["projects-announcements"] });

  const postMut = useMutation({
    mutationFn: () =>
      api.post("/api/ms/announcements", {
        title: draft.title,
        body: draft.body,
        type: draft.type,
        projectId: draft.projectId === "none" ? null : draft.projectId,
        authorId: user?.id || null,
        authorName: user?.name || user?.email || "You",
        pinned: true,
      }),
    onSuccess: () => {
      setComposeOpen(false);
      setDraft({ title: "", body: "", type: "info", projectId: "none" });
      invalidate();
      toast.success("Announcement posted");
    },
    onError: (e: any) => toast.error(e?.message || "Failed to post announcement"),
  });

  const patchMut = useMutation({
    mutationFn: ({ id, ...patch }: any) => api.patch("/api/ms/announcements", { id, ...patch }),
    onSuccess: invalidate,
    onError: (e: any) => toast.error(e?.message || "Update failed"),
  });

  const { armedId, tryDelete } = useConfirmDelete();
  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      apiFetch("/api/ms/announcements", { method: "DELETE", body: JSON.stringify({ id }) }),
    onSuccess: invalidate,
    onError: (e: any) => toast.error(e?.message || "Delete failed"),
  });

  const activeCount = items.filter((a) => a.status !== "archived").length;
  const urgentCount = items.filter((a) => a.type === "urgent" && a.status !== "archived").length;

  if (q.isLoading) return <Skeleton className="h-[420px] rounded-[4px]" />;

  return (
    <div className="space-y-4">
      {/* KPI strip + controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            { label: "Active", value: activeCount, icon: Megaphone, color: PROJECTS_PURPLE },
            { label: "Pinned", value: items.filter((a) => a.pinned && a.status !== "archived").length, icon: Pin, color: WARNING },
            { label: "Urgent", value: urgentCount, icon: AlertOctagonIcon, color: DANGER },
          ].map((k, i) => (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: Math.min(i * 0.04, 0.2) }}
              className="glass-card flex items-center gap-3 p-4"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: `${k.color}15` }}>
                <k.icon className="h-4 w-4" style={{ color: k.color }} />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold leading-tight">{k.value}</p>
                <p className="truncate text-[11px] text-muted-foreground">{k.label}</p>
              </div>
            </motion.div>
          ))}
        </div>
        <Button
          size="sm"
          className="rounded-[4px] text-white"
          style={{ backgroundColor: PROJECTS_PURPLE }}
          onClick={() => setComposeOpen(true)}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Announcement
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {["all", "info", "success", "warning", "urgent"].map((t) => {
            const meta = ANN_TYPE_META[t];
            const on = typeFilter === t;
            return (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-medium capitalize transition-colors ${
                  on ? "text-white" : "bg-muted/60 text-muted-foreground hover:bg-muted"
                }`}
                style={on ? { backgroundColor: meta ? meta.color : PROJECTS_PURPLE } : undefined}
              >
                {meta && <meta.icon className="h-3 w-3" />}
                {t === "all" ? "All" : meta?.label || t}
              </button>
            );
          })}
        </div>
        <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
          <Checkbox checked={showArchived} onCheckedChange={(v) => setShowArchived(!!v)} className="rounded-[3px]" />
          Show archived
        </label>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {filtered.map((a, i) => {
            const meta = ANN_TYPE_META[a.type] || ANN_TYPE_META.info;
            const project = projects.find((p) => p.id === a.projectId);
            return (
              <motion.div
                key={a.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25, delay: Math.min(i * 0.03, 0.25) }}
                className="glass-card relative overflow-hidden p-4"
              >
                {/* Type accent edge */}
                <div className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: meta.color }} />
                <div className="flex items-start justify-between gap-2 pl-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]"
                      style={{ backgroundColor: meta.bg }}
                    >
                      <meta.icon className="h-4 w-4" style={{ color: meta.color }} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {a.pinned > 0 && <Pin className="h-3 w-3 shrink-0" style={{ color: WARNING }} />}
                        <h4 className="truncate text-sm font-semibold">{a.title}</h4>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                        <span
                          className="rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                          style={{ backgroundColor: meta.bg, color: meta.color }}
                        >
                          {meta.label}
                        </span>
                        {project && (
                          <span className="font-mono font-semibold" style={{ color: project.color }}>
                            {project.key}
                          </span>
                        )}
                        <span>{a.authorName || "—"}</span>
                        <span>· {relTime(a.createdAt)}</span>
                        {a.status === "archived" && (
                          <span className="rounded-[2px] bg-muted px-1 py-0 text-[9px] font-medium">Archived</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-[4px]"
                      title={a.pinned ? "Unpin" : "Pin"}
                      onClick={() => patchMut.mutate({ id: a.id, pinned: !a.pinned })}
                    >
                      {a.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                    </Button>
                    {a.status !== "archived" ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-[4px]"
                        title="Archive"
                        onClick={() => patchMut.mutate({ id: a.id, status: "archived" })}
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-[4px]"
                        title="Restore"
                        onClick={() => patchMut.mutate({ id: a.id, status: "active" })}
                      >
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`h-7 w-7 rounded-[4px] ${armedId === a.id ? "bg-destructive/10" : ""}`}
                      title="Delete"
                      onClick={() => tryDelete(a.id, () => deleteMut.mutate(a.id))}
                    >
                      <Trash2 className={`h-3.5 w-3.5 ${armedId === a.id ? "text-destructive" : ""}`} />
                    </Button>
                  </div>
                </div>
                <div className="mt-3 pl-2">
                  <MiniMarkdown text={a.body} />
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      {filtered.length === 0 && (
        <EmptyState
          icon={Megaphone}
          title={showArchived ? "Nothing archived" : "No announcements"}
          desc={showArchived ? "Archived announcements will appear here." : "Post the first announcement to keep everyone in the loop."}
          action={
            !showArchived ? (
              <Button size="sm" className="rounded-[4px] text-white" style={{ backgroundColor: PROJECTS_PURPLE }} onClick={() => setComposeOpen(true)}>
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                New Announcement
              </Button>
            ) : undefined
          }
        />
      )}

      {/* Compose dialog */}
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="rounded-[4px] p-0 sm:max-w-lg">
          <DialogHeader className="border-b p-4">
            <DialogTitle className="text-base">New announcement</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 p-4">
            <Input
              autoFocus
              placeholder="Title"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="rounded-[4px]"
            />
            <Textarea
              placeholder="Message… (markdown supported)"
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              rows={6}
              className="resize-none rounded-[4px]"
            />
            <div className="grid grid-cols-2 gap-2">
              <Select value={draft.type} onValueChange={(v) => setDraft({ ...draft, type: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ANN_TYPE_META).map(([k, m]) => (
                    <SelectItem key={k} value={k}>
                      <span className="flex items-center gap-1.5">
                        <m.icon className="h-3.5 w-3.5" style={{ color: m.color }} />
                        {m.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={draft.projectId} onValueChange={(v) => setDraft({ ...draft, projectId: v })}>
                <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Whole team</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.key} · {p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="border-t p-4">
            <Button variant="outline" size="sm" className="rounded-[4px]" onClick={() => setComposeOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className="rounded-[4px] text-white"
              style={{ backgroundColor: PROJECTS_PURPLE }}
              disabled={!draft.title.trim() || postMut.isPending}
              onClick={() => postMut.mutate()}
            >
              <Megaphone className="mr-1.5 h-3.5 w-3.5" />
              Post announcement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
