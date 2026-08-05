"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ModuleHeader,
  OFFICE,
} from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";
import {
  useQuickDropStore,
  selectVisibleItems,
  MAX_ITEMS,
  type QuickDropItem,
  type QuickDropItemType,
  type QuickDropFilter,
  type QuickDropSortBy,
  defaultColorForType,
} from "@/stores/quickdrop-store";
import {
  Zap,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  Pin,
  Copy,
  CheckCircle2,
  Type,
  Code2,
  Link as LinkIcon,
  Image as ImageIcon,
  FileText,
  StickyNote,
  Filter,
  X,
  Clock,
  Hash,
  ArrowUpDown,
  Sparkles,
  Layers,
} from "lucide-react";

// ─── Type configuration ──────────────────────────────────────
interface TypeConfig {
  label: string;
  icon: any;
  color: string;
  bg: string;
  description: string;
}

const TYPE_CONFIG: Record<QuickDropItemType, TypeConfig> = {
  text: { label: "Text", icon: Type, color: "#605E5C", bg: "#EDEBE9", description: "Plain text snippet" },
  code: { label: "Code", icon: Code2, color: "#0078D4", bg: "#DEECF9", description: "Code snippet" },
  link: { label: "Link", icon: LinkIcon, color: "#107C10", bg: "#DFF6DD", description: "URL bookmark" },
  image: { label: "Image", icon: ImageIcon, color: "#5C2D91", bg: "#EAE3F2", description: "Image reference" },
  file: { label: "File", icon: FileText, color: "#D83B01", bg: "#FDE7E9", description: "File path or ref" },
  note: { label: "Note", icon: StickyNote, color: "#FFB900", bg: "#FFF4CE", description: "Quick note" },
};

const FILTER_OPTIONS: { id: QuickDropFilter; label: string; icon?: any }[] = [
  { id: "all", label: "All" },
  { id: "text", label: "Text", icon: Type },
  { id: "code", label: "Code", icon: Code2 },
  { id: "link", label: "Link", icon: LinkIcon },
  { id: "image", label: "Image", icon: ImageIcon },
  { id: "file", label: "File", icon: FileText },
  { id: "note", label: "Note", icon: StickyNote },
];

const SORT_OPTIONS: { id: QuickDropSortBy; label: string }[] = [
  { id: "recent", label: "Most recent" },
  { id: "oldest", label: "Oldest first" },
  { id: "copied", label: "Most copied" },
  { id: "pinned", label: "Pinned first" },
];

// ─── Main component ──────────────────────────────────────────
export function QuickDropModule() {
  const store = useQuickDropStore();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<QuickDropItem | null>(null);

  // Hydrate from localStorage on mount
  useEffect(() => {
    store.hydrate();
  }, []);

  // Listen for toolbar primary action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "quickdrop") {
        setEditing(null);
        setDialogOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const visible = selectVisibleItems(store);
  const pinnedCount = store.items.filter((i) => i.pinned).length;

  const summary = useMemo(() => {
    const total = store.items.length;
    const byType = (Object.keys(TYPE_CONFIG) as QuickDropItemType[]).map((t) => ({
      type: t,
      count: store.items.filter((i) => i.type === t).length,
    }));
    const totalCopies = store.items.reduce((s, i) => s + i.copyCount, 0);
    return { total, byType, totalCopies, pinned: pinnedCount, capacity: MAX_ITEMS };
  }, [store.items, pinnedCount]);

  const handleSave = (data: Partial<QuickDropItem> & { type: QuickDropItemType; content: string }) => {
    if (editing) {
      store.updateItem(editing.id, {
        title: data.title,
        content: data.content,
        type: data.type,
        tags: data.tags,
        color: data.color,
      });
      toast.success("Item updated");
    } else {
      store.addItem(data);
      toast.success("Item added to QuickDrop");
    }
    setDialogOpen(false);
    setEditing(null);
  };

  const handleCopy = async (item: QuickDropItem) => {
    try {
      await navigator.clipboard.writeText(item.content);
      store.incrementCopy(item.id);
      toast.success("Copied to clipboard", { description: truncate(item.content, 60) });
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleDelete = (id: string) => {
    store.deleteItem(id);
    toast.success("Item deleted");
  };

  const handleTogglePin = (id: string) => {
    store.togglePin(id);
    toast.success("Pin toggled");
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={Zap}
        accent="#10B981"
        title="QuickDrop"
        description="Your clipboard & snippets manager — text, code, links, images, files & notes."
        actions={
          <Button
            onClick={() => { setEditing(null); setDialogOpen(true); }}
            className="rounded-[4px] bg-[#10B981] hover:bg-[#10B981]/90"
          >
            <Plus className="h-4 w-4" /> Add Item
          </Button>
        }
      />

      {/* Capacity banner */}
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[4px] border border-[#EDEBE9] bg-card p-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-[#10B981]">
          <Sparkles className="h-4 w-4 text-white" />
        </span>
        <div className="flex-1">
          <div className="text-sm font-semibold" style={{ color: OFFICE.text }}>
            QuickDrop capacity: {summary.total} / {summary.capacity} items
          </div>
          <div className="text-xs text-muted-foreground">
            {summary.pinned} pinned · {summary.totalCopies} total copies · FIFO eviction when full
          </div>
        </div>
        <div className="h-2 w-32 overflow-hidden rounded-full bg-[#EDEBE9]">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${(summary.total / summary.capacity) * 100}%`,
              backgroundColor: summary.total >= summary.capacity ? "#A4262C" : "#10B981",
            }}
          />
        </div>
      </div>

      {/* Summary stat cards */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(Object.keys(TYPE_CONFIG) as QuickDropItemType[]).map((t) => {
          const cfg = TYPE_CONFIG[t];
          const count = store.items.filter((i) => i.type === t).length;
          const Icon = cfg.icon;
          return (
            <Card key={t} className="rounded-[4px] border-[#EDEBE9]">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-[4px]" style={{ backgroundColor: cfg.bg }}>
                    <Icon className="h-3.5 w-3.5" style={{ color: cfg.color }} />
                  </span>
                  <span className="text-lg font-bold" style={{ color: OFFICE.text }}>{count}</span>
                </div>
                <div className="mt-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {cfg.label}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Search + filter + sort toolbar */}
      <Card className="mb-4 rounded-[4px] border-[#EDEBE9]">
        <CardContent className="p-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by title, content or tag…"
                value={store.search}
                onChange={(e) => store.setSearch(e.target.value)}
                className="rounded-[4px] border-[#EDEBE9] pl-8"
              />
            </div>
            <Select value={store.sortBy} onValueChange={(v: any) => store.setSortBy(v)}>
              <SelectTrigger className="w-[150px] rounded-[4px] border-[#EDEBE9]">
                <ArrowUpDown className="mr-1.5 h-3.5 w-3.5" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {SORT_OPTIONS.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
            {(store.search || store.filter !== "all") && (
              <Button variant="ghost" size="sm" className="rounded-[4px]" onClick={() => { store.setSearch(""); store.setFilter("all"); }}>
                <X className="h-3.5 w-3.5" /> Clear
              </Button>
            )}
          </div>

          {/* Filter chips */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 flex items-center gap-1 text-[11px] font-medium uppercase text-muted-foreground">
              <Filter className="h-3 w-3" /> Type:
            </span>
            {FILTER_OPTIONS.map((opt) => {
              const active = store.filter === opt.id;
              const Icon = opt.icon;
              const count = opt.id === "all"
                ? store.items.length
                : store.items.filter((i) => i.type === opt.id).length;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => store.setFilter(opt.id)}
                  className={cn(
                    "flex items-center gap-1 rounded-[4px] border px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-[#10B981] bg-[#10B981]/10 text-[#10B981]"
                      : "border-[#EDEBE9] bg-card text-muted-foreground hover:bg-[#FAF9F8]"
                  )}
                >
                  {Icon ? <Icon className="h-3 w-3" /> : null}
                  {opt.label}
                  <span className={cn("ml-0.5 rounded-full px-1 text-[9px]", active ? "bg-[#10B981] text-white" : "bg-[#EDEBE9] text-[#605E5C]")}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Items grid */}
      {visible.length === 0 ? (
        <Card className="rounded-[4px] border-dashed border-[#EDEBE9]">
          <CardContent className="p-12 text-center">
            <Zap className="mx-auto mb-3 h-10 w-10 text-[#10B981]/40" />
            <h3 className="text-base font-semibold" style={{ color: OFFICE.text }}>No items match</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Try adjusting your filters or add a new QuickDrop item.
            </p>
            <Button className="mt-4 rounded-[4px] bg-[#10B981] hover:bg-[#10B981]/90" onClick={() => { setEditing(null); setDialogOpen(true); }}>
              <Plus className="h-4 w-4" /> Add your first item
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {visible.map((item) => (
              <QuickDropCard
                key={item.id}
                item={item}
                onCopy={() => handleCopy(item)}
                onPin={() => handleTogglePin(item.id)}
                onDelete={() => handleDelete(item.id)}
                onEdit={() => { setEditing(item); setDialogOpen(true); }}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <QuickDropDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSave={handleSave}
      />
    </div>
  );
}

// ─── Item card ───────────────────────────────────────────────
function QuickDropCard({
  item,
  onCopy,
  onPin,
  onDelete,
  onEdit,
}: {
  item: QuickDropItem;
  onCopy: () => void;
  onPin: () => void;
  onDelete: () => void;
  onEdit: () => void;
}) {
  const cfg = TYPE_CONFIG[item.type];
  const Icon = cfg.icon;
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 360, damping: 30 }}
    >
      <Card className={cn("group relative overflow-hidden rounded-[4px] border-[#EDEBE9] transition-shadow hover:shadow-md", item.pinned && "ring-1 ring-[#10B981]/40")}>
        {/* Color accent bar */}
        <div className="h-1 w-full" style={{ backgroundColor: item.color || cfg.color }} />

        <CardContent className="p-3">
          {/* Header */}
          <div className="flex items-start gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px]" style={{ backgroundColor: cfg.bg }}>
              <Icon className="h-4 w-4" style={{ color: cfg.color }} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-semibold" style={{ color: OFFICE.text }}>{item.title}</h3>
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Clock className="h-2.5 w-2.5" />
                {timeAgo(item.createdAt)}
                {item.copyCount > 0 ? (
                  <>
                    <span>·</span>
                    <Copy className="h-2.5 w-2.5" />
                    {item.copyCount}×
                  </>
                ) : null}
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-[4px] p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground group-hover:opacity-100">
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-[4px]">
                <DropdownMenuItem onClick={onEdit}><Pencil className="mr-2 h-3.5 w-3.5" /> Edit</DropdownMenuItem>
                <DropdownMenuItem onClick={onPin}>
                  <Pin className="mr-2 h-3.5 w-3.5" /> {item.pinned ? "Unpin" : "Pin"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onDelete} className="text-[#A4262C]">
                  <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Content preview */}
          <button
            type="button"
            onClick={handleCopy}
            className="mt-2 block w-full rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8] p-2 text-left transition-colors hover:border-[#10B981]/40 hover:bg-[#10B981]/5"
            title="Click to copy"
          >
            <pre className="max-h-24 overflow-hidden whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed" style={{ color: OFFICE.text }}>
              {truncate(item.content, 240)}
            </pre>
          </button>

          {/* Tags + actions */}
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {(item.tags || []).slice(0, 3).map((t) => (
                <Badge key={t} variant="secondary" className="rounded-[3px] bg-[#EDEBE9] px-1.5 text-[9px] text-[#605E5C]">
                  <Hash className="mr-0.5 h-2 w-2" />{t}
                </Badge>
              ))}
              {(item.tags || []).length > 3 ? (
                <span className="text-[9px] text-muted-foreground">+{(item.tags || []).length - 3}</span>
              ) : null}
            </div>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={onPin}
                className={cn("rounded-[4px] p-1 transition-colors", item.pinned ? "text-[#10B981]" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
                title={item.pinned ? "Unpin" : "Pin"}
                aria-label={item.pinned ? "Unpin" : "Pin"}
              >
                <Pin className={cn("h-3.5 w-3.5", item.pinned && "fill-current")} />
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className={cn(
                  "rounded-[4px] p-1 transition-colors",
                  copied ? "text-[#107C10]" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
                title="Copy"
                aria-label="Copy"
              >
                {copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Add/Edit dialog ─────────────────────────────────────────
function QuickDropDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: QuickDropItem | null;
  onSave: (data: Partial<QuickDropItem> & { type: QuickDropItemType; content: string }) => void;
}) {
  const [type, setType] = useState<QuickDropItemType>("text");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [color, setColor] = useState<string>("#605E5C");

  useEffect(() => {
    if (open) {
      setType(editing?.type || "text");
      setTitle(editing?.title || "");
      setContent(editing?.content || "");
      setTags(editing?.tags.join(", ") || "");
      setColor(editing?.color || defaultColorForType(editing?.type || "text"));
    }
  }, [open, editing]);

  const handleSubmit = () => {
    if (!content.trim()) {
      toast.error("Content is required");
      return;
    }
    onSave({
      type,
      title: title.trim() || defaultTitle(type),
      content: content.trim(),
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      color,
    });
  };

  const COLORS = ["#605E5C", "#0078D4", "#107C10", "#5C2D91", "#D83B01", "#008575", "#FFB900", "#A4262C", "#10B981"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit QuickDrop item" : "New QuickDrop item"}</DialogTitle>
          <DialogDescription>
            {editing ? "Update your snippet, link or note." : "Save a snippet, link or note for quick access."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* Type selector */}
          <div>
            <Label className="text-xs">Type</Label>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {(Object.keys(TYPE_CONFIG) as QuickDropItemType[]).map((t) => {
                const cfg = TYPE_CONFIG[t];
                const Icon = cfg.icon;
                const active = type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => { setType(t); setColor(defaultColorForType(t)); }}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-[4px] border px-2 py-2 text-[10px] font-medium transition-colors",
                      active ? "border-[#10B981] bg-[#10B981]/10 text-[#10B981]" : "border-[#EDEBE9] text-muted-foreground hover:bg-[#FAF9F8]"
                    )}
                  >
                    <Icon className="h-4 w-4" style={{ color: active ? "#10B981" : cfg.color }} />
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label className="text-xs">Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`e.g. ${defaultTitle(type)}`} className="rounded-[4px]" />
          </div>

          <div>
            <Label className="text-xs">Content *</Label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={placeholderFor(type)}
              rows={type === "code" ? 8 : 4}
              className={cn("rounded-[4px]", type === "code" && "font-mono text-xs")}
            />
          </div>

          <div>
            <Label className="text-xs">Tags (comma-separated)</Label>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. react, hook, snippet" className="rounded-[4px]" />
          </div>

          <div>
            <Label className="text-xs">Accent color</Label>
            <div className="flex flex-wrap gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn("h-7 w-7 rounded-[4px] transition-transform", color === c && "ring-2 ring-offset-2 ring-offset-card")}
                  style={{ backgroundColor: c, boxShadow: color === c ? `0 0 0 2px ${c}` : undefined }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="rounded-[4px] bg-[#10B981] hover:bg-[#10B981]/90" onClick={handleSubmit}>
            {editing ? "Save changes" : "Add to QuickDrop"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Helpers ─────────────────────────────────────────────────
function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n) + "…";
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function defaultTitle(type: QuickDropItemType): string {
  const map: Record<QuickDropItemType, string> = {
    text: "Untitled text",
    code: "Untitled snippet",
    link: "Untitled link",
    image: "Untitled image",
    file: "Untitled file",
    note: "Untitled note",
  };
  return map[type];
}

function placeholderFor(type: QuickDropItemType): string {
  const map: Record<QuickDropItemType, string> = {
    text: "Type or paste any text here…",
    code: "function example() {\n  // paste your code\n}",
    link: "https://example.com/resource",
    image: "Image URL or description (e.g. logo-v3.png)",
    file: "File path or reference (e.g. /docs/spec.md)",
    note: "Jot down a quick note or reminder…",
  };
  return map[type];
}
