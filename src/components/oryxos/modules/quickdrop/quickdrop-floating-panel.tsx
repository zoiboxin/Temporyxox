"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import {
  useQuickDropStore,
  selectVisibleItems,
  type QuickDropItem,
  type QuickDropItemType,
} from "@/stores/quickdrop-store";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Zap,
  Plus,
  X,
  Copy,
  CheckCircle2,
  Pin,
  ChevronDown,
  GripVertical,
  Type,
  Code2,
  Link as LinkIcon,
  Image as ImageIcon,
  FileText,
  StickyNote,
  Search,
  Settings2,
  Clock,
  Trash2,
  Globe,
  Paperclip,
  Loader2,
} from "lucide-react";

// ─── Type configuration ──────────────────────────────────────
const TYPE_CONFIG: Record<string, { label: string; icon: any; color: string; bg: string }> = {
  text: { label: "Text", icon: Type, color: "#605E5C", bg: "#EDEBE9" },
  code: { label: "Code", icon: Code2, color: "#0078D4", bg: "#DEECF9" },
  link: { label: "Link", icon: Globe, color: "#107C10", bg: "#DFF6DD" },
  image: { label: "Image", icon: ImageIcon, color: "#5C2D91", bg: "#EAE3F2" },
  file: { label: "File", icon: Paperclip, color: "#D83B01", bg: "#FDE7E9" },
  note: { label: "Note", icon: StickyNote, color: "#FFB900", bg: "#FFF4CE" },
};

const TYPE_ICON_MAP: Record<string, any> = {
  text: Type,
  code: Code2,
  link: Globe,
  image: ImageIcon,
  file: Paperclip,
  note: StickyNote,
};

// ─── Helpers ─────────────────────────────────────────────────
function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n) + "…";
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60000) return "now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
  return `${Math.floor(diff / 86400000)}d`;
}

function detectType(content: string): QuickDropItemType {
  if (/^https?:\/\//i.test(content.trim())) return "link";
  if (/[{}();]/.test(content) && /=>|function |const |import |export /.test(content)) return "code";
  return "text";
}

// ─── QuickDrop Settings (localStorage) ───────────────────────
interface QDSettings {
  maxItems: number;
  retentionDays: number;
  showQuickPasteIcon: boolean;
  showQuickDropIcon: boolean;
  autoDockMinutes: number;
}

const DEFAULT_SETTINGS: QDSettings = {
  maxItems: 50,
  retentionDays: 30,
  showQuickPasteIcon: true,
  showQuickDropIcon: true,
  autoDockMinutes: 0,
};

function loadSettings(): QDSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem("oryxos_quickdrop_settings");
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch { /* */ }
  return DEFAULT_SETTINGS;
}

function saveSettings(s: QDSettings) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("oryxos_quickdrop_settings", JSON.stringify(s));
  } catch { /* */ }
}

// ─── Mini Item Card ──────────────────────────────────────────
function MiniItemCard({ item, onCopy, onPin, onDelete }: {
  item: QuickDropItem;
  onCopy: () => void;
  onPin: () => void;
  onDelete: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const Icon = TYPE_ICON_MAP[item.type] || Type;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const handlePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    onPin();
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0 }}
      className="group relative rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8] p-2.5 transition-colors hover:bg-white hover:shadow-sm"
      style={{ borderLeft: item.color ? `2px solid ${item.color}` : undefined }}
    >
      <div className="flex items-start gap-2">
        <div className="mt-0.5 shrink-0">
          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-0.5 flex items-center gap-1.5">
            <span className="flex-1 truncate text-xs font-medium">
              {item.title || item.type.charAt(0).toUpperCase() + item.type.slice(1)}
            </span>
            {item.pinned && <Pin className="h-2.5 w-2.5 shrink-0 fill-amber-500 text-amber-500" />}
          </div>
          <p className="truncate text-[11px] leading-tight text-muted-foreground">
            {item.type === "code" ? item.content.split("\n")[0] : item.content.slice(0, 60)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <button onClick={handleCopy} className="rounded-[3px] p-1 hover:bg-black/5">
            {copied ? <CheckCircle2 className="h-3 w-3 text-[#107C10]" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
          </button>
          <button onClick={handlePin} className="rounded-[3px] p-1 hover:bg-black/5">
            <Pin className={cn("h-3 w-3", item.pinned ? "text-amber-500" : "text-muted-foreground")} />
          </button>
          <button onClick={handleDelete} className="rounded-[3px] p-1 hover:bg-red-50">
            <Trash2 className="h-3 w-3 text-red-400" />
          </button>
        </div>
      </div>
      <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <Clock className="h-2 w-2" />
        <span>{timeAgo(item.createdAt)}</span>
        {item.copyCount > 0 && <span>· {item.copyCount}×</span>}
      </div>
    </motion.div>
  );
}

// ─── Position persistence (localStorage) ─────────────────────
const POS_KEY = "oryxos_quickdrop_pos";

function loadPos(): { x: number; y: number } {
  if (typeof window === "undefined") return { x: 24, y: 120 };
  try {
    const raw = localStorage.getItem(POS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p.x === "number" && typeof p.y === "number") {
        // Clamp to viewport in case the window was resized
        return {
          x: Math.max(0, Math.min(window.innerWidth - 48, p.x)),
          y: Math.max(0, Math.min(window.innerHeight - 48, p.y)),
        };
      }
    }
  } catch { /* */ }
  // Default: right-bottom corner (24px from edges)
  return {
    x: Math.max(0, (typeof window !== "undefined" ? window.innerWidth : 1200) - 72),
    y: Math.max(0, (typeof window !== "undefined" ? window.innerHeight : 800) - 72),
  };
}

function savePos(p: { x: number; y: number }) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(POS_KEY, JSON.stringify(p));
  } catch { /* */ }
}

// ─── Floating panel component ────────────────────────────────
// Renders a draggable floating panel via createPortal.
// Returns null when quickDropDocked === true (managed by right-sidebar).
// Uses rAF + direct DOM manipulation for buttery-smooth dragging.
// Drag bounds use the ACTUAL element width so the icon can move
// anywhere on screen — including the full right side.
// Default position: right-bottom corner. Position persists to
// localStorage so it's remembered across sessions.
export function QuickDropFloatingPanel() {
  const { quickDropDocked, setQuickDropDocked } = useAppStore();
  const store = useQuickDropStore();
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(true);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [quickInput, setQuickInput] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [qdSettings, setQdSettings] = useState<QDSettings>(DEFAULT_SETTINGS);
  const [isDragging, setIsDragging] = useState(false);

  const posRef = useRef({ x: 0, y: 0 });
  const elRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    raf: number | null;
    moved: boolean;
  } | null>(null);
  // Persists the "was a drag" flag past onUp cleanup so handleClick
  // can suppress the expand. Without this, onClick fires after onUp
  // has already nullified dragRef.current — causing expand after drag.
  const wasDraggingRef = useRef(false);

  // Load settings + persisted position on mount
  useEffect(() => {
    setMounted(true);
    setQdSettings(loadSettings());
    const savedPos = loadPos();
    setPos(savedPos);
    posRef.current = savedPos;
  }, []);

  // ─── Quick paste from clipboard (defined early for use in keyboard shortcut) ───
  const handleQuickPaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        const type = detectType(text);
        store.addItem({ type, content: text, title: null as any });
        toast.success("Pasted from clipboard");
        return;
      }
    } catch {
      // Clipboard API not available
    }
    setCollapsed(false);
  }, [store]);

  // ─── Keyboard shortcuts ───
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ctrl+Shift+V to toggle panel
      if (e.ctrlKey && e.shiftKey && e.key === "V") {
        e.preventDefault();
        setCollapsed((prev) => !prev);
      }
      // Ctrl+Shift+C to quick paste
      if (e.ctrlKey && e.shiftKey && e.key === "C") {
        e.preventDefault();
        handleQuickPaste();
      }
      // Escape to close
      if (e.key === "Escape" && !collapsed) {
        setCollapsed(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [collapsed, handleQuickPaste]);

  // Hide entirely when docked to right sidebar
  if (quickDropDocked) return null;
  if (!mounted) return null;

  // Filtered items
  const filteredItems = searchQuery.trim()
    ? store.items.filter(
        (i) =>
          (i.title && i.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
          i.content.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : selectVisibleItems(store);

  const pinnedItems = filteredItems.filter((i) => i.pinned);
  const recentItems = filteredItems.filter((i) => !i.pinned).slice(0, 8);
  const itemCount = store.items.length;

  // ─── Drag handler (smooth rAF + direct DOM, correct bounds) ───
  // The key fix: use the ACTUAL element width for the right bound,
  // not a hardcoded 320px. This lets the 48px collapsed button
  // reach the full right side of the screen.
  const handleDragStart = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    wasDraggingRef.current = false; // reset at drag start
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: posRef.current.x,
      origY: posRef.current.y,
      raf: null,
      moved: false,
    };

    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      const ds = dragRef.current;
      const dx = ev.clientX - ds.startX;
      const dy = ev.clientY - ds.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        ds.moved = true;
        wasDraggingRef.current = true; // persist past onUp cleanup
      }

      // Get actual element width — use 48px as fallback for collapsed,
      // 300px for expanded panel
      const elW = elRef.current?.offsetWidth || (collapsed ? 48 : 300);
      const elH = elRef.current?.offsetHeight || 48;

      // Allow full screen movement: 0 to (innerWidth - elW), 0 to (innerHeight - elH)
      const maxX = Math.max(0, window.innerWidth - elW);
      const maxY = Math.max(0, window.innerHeight - elH);
      const newX = Math.max(0, Math.min(maxX, ds.origX + dx));
      const newY = Math.max(0, Math.min(maxY, ds.origY + dy));

      // Coalesce via rAF — update DOM directly, no React re-render during drag
      if (ds.raf) cancelAnimationFrame(ds.raf);
      ds.raf = requestAnimationFrame(() => {
        posRef.current = { x: newX, y: newY };
        if (elRef.current) {
          elRef.current.style.left = `${newX}px`;
          elRef.current.style.top = `${newY}px`;
        }
      });

      // Detect drop over #right-sidebar-dock-zone (the full dock column)
      const dockZone = document.getElementById("right-sidebar-dock-zone");
      const dockTarget = document.getElementById("right-sidebar-dock-target");
      if (dockZone) {
        const rect = dockZone.getBoundingClientRect();
        const hovering =
          ev.clientX >= rect.left && ev.clientX <= rect.right &&
          ev.clientY >= rect.top && ev.clientY <= rect.bottom;
        if (hovering) {
          dockZone.setAttribute("data-dock-hover", "true");
          dockTarget?.setAttribute("data-dock-hover", "true");
        } else {
          dockZone.removeAttribute("data-dock-hover");
          dockTarget?.removeAttribute("data-dock-hover");
        }
      }
    };

    const onUp = (ev: MouseEvent) => {
      if (dragRef.current?.raf) cancelAnimationFrame(dragRef.current.raf);

      const dockZone = document.getElementById("right-sidebar-dock-zone");
      const dockTarget = document.getElementById("right-sidebar-dock-target");
      if (dockZone) {
        const rect = dockZone.getBoundingClientRect();
        if (
          ev.clientX >= rect.left && ev.clientX <= rect.right &&
          ev.clientY >= rect.top && ev.clientY <= rect.bottom
        ) {
          // Dock the panel
          setQuickDropDocked(true);
          toast.success("QuickDrop docked to sidebar");
        }
        dockZone.removeAttribute("data-dock-hover");
        dockTarget?.removeAttribute("data-dock-hover");
      }
      // Commit final position to React state + persist to localStorage
      setPos(posRef.current);
      savePos(posRef.current);
      setIsDragging(false);
      dragRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // ─── Click handler: only expand if NOT dragging ───
  // Uses wasDraggingRef (persists past onUp) to reliably suppress
  // the expand after a drag. Resets the flag so the next genuine
  // click expands normally.
  const handleClick = () => {
    if (wasDraggingRef.current) {
      wasDraggingRef.current = false; // consume the flag
      return; // was a drag — stay minimized
    }
    setCollapsed(false);
  };

  // ─── Copy handler ───
  const handleCopy = async (item: QuickDropItem) => {
    try {
      await navigator.clipboard.writeText(item.content);
      store.incrementCopy(item.id);
      toast.success("Copied", { description: truncate(item.content, 50) });
    } catch {
      toast.error("Failed to copy");
    }
  };

  // ─── Quick add from input ───
  const handleQuickAdd = () => {
    if (!quickInput.trim()) return;
    const type = detectType(quickInput);
    store.addItem({ type, content: quickInput, title: null as any });
    setQuickInput("");
    toast.success("Item added");
  };

  // ─── Save settings ───
  const saveQdSettings = (updates: Partial<QDSettings>) => {
    const updated = { ...qdSettings, ...updates };
    setQdSettings(updated);
    saveSettings(updated);
    toast.success("Settings saved");
  };

  // ─── Collapsed view: floating button + quick paste ───
  if (collapsed) {
    return createPortal(
      <>
        {/* Quick Paste button */}
        {qdSettings.showQuickPasteIcon && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleQuickPaste}
            title="Quick paste from clipboard (Ctrl+Shift+C)"
            className="fixed flex h-10 w-10 items-center justify-center rounded-full border border-[#EDEBE9] bg-card text-[#10B981] shadow-md transition-shadow hover:shadow-lg"
            style={{ left: pos.x - 48, top: pos.y + 4, zIndex: 9997 }}
          >
            <Copy className="h-4 w-4" />
          </motion.button>
        )}

        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.button
                ref={elRef as any}
                type="button"
                onClick={handleClick}
                onMouseDown={handleDragStart}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                className="fixed flex h-12 w-12 cursor-grab items-center justify-center rounded-full bg-gradient-to-br from-[#10B981] to-[#0d9668] text-white shadow-lg ring-2 ring-white active:cursor-grabbing"
                style={{ left: pos.x, top: pos.y, zIndex: 9998 }}
                aria-label="QuickDrop — click to expand, drag to move"
              >
                <Zap className="h-5 w-5" />
                {itemCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#A4262C] px-1 text-[10px] font-bold text-white"
                  >
                    {itemCount > 9 ? "9+" : itemCount}
                  </motion.span>
                )}
              </motion.button>
            </TooltipTrigger>
            <TooltipContent side="left">
              <div>
                <div className="text-xs font-semibold">QuickDrop</div>
                <div className="text-[10px] opacity-80">{itemCount} items · click to expand</div>
                <div className="mt-0.5 text-[10px] opacity-60">Drag anywhere · Ctrl+Shift+V</div>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </>,
      document.body,
    );
  }

  // ─── Expanded view: full panel ───
  return createPortal(
    <>
      <motion.div
        ref={elRef}
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ type: "spring", stiffness: 360, damping: 30 }}
        className="fixed flex w-[300px] flex-col overflow-hidden rounded-[4px] border border-[#EDEBE9] bg-card shadow-xl"
        style={{ left: pos.x, top: pos.y, zIndex: 9998, maxHeight: "70vh" }}
      >
        {/* Draggable header */}
        <div
          onMouseDown={handleDragStart}
          className="flex cursor-grab items-center justify-between bg-gradient-to-r from-[#10B981] to-[#0d9668] px-3 py-2 text-white active:cursor-grabbing"
        >
          <div className="flex items-center gap-1.5">
            <GripVertical className="h-3.5 w-3.5 opacity-70" />
            <Zap className="h-4 w-4" />
            <span className="text-xs font-semibold">QuickDrop</span>
            {itemCount > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 text-[10px] font-medium">
                {itemCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setSearchMode(!searchMode)}
              className="rounded-[3px] p-1 transition-colors hover:bg-white/15"
              aria-label="Search"
              title="Search items"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="rounded-[3px] p-1 transition-colors hover:bg-white/15"
              aria-label="Settings"
              title="Settings"
            >
              <Settings2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="rounded-[3px] p-1 transition-colors hover:bg-white/15"
              aria-label="Collapse"
              title="Collapse"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Search bar (toggle) */}
        <AnimatePresence>
          {searchMode && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search items..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8] py-1.5 pl-8 pr-8 text-xs outline-none focus:border-[#10B981]/40"
                    autoFocus
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2"
                    >
                      <X className="h-3 w-3 text-muted-foreground" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Drop zone */}
        <div
          className="mx-2 mb-1 cursor-default rounded-[4px] border border-dashed border-[#EDEBE9] bg-[#FAF9F8]/50 px-3 py-2 text-center text-[10px] text-muted-foreground transition-colors hover:border-[#10B981]/50 hover:bg-[#10B981]/5"
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.add("border-[#10B981]", "bg-[#10B981]/10"); }}
          onDragLeave={(e) => { e.currentTarget.classList.remove("border-[#10B981]", "bg-[#10B981]/10"); }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.classList.remove("border-[#10B981]", "bg-[#10B981]/10");
            const files = Array.from(e.dataTransfer.files);
            if (files.length > 0) {
              const file = files[0];
              const isImage = file.type.startsWith("image/");
              store.addItem({ type: isImage ? "image" : "file", title: file.name, content: file.name });
              toast.success(`${isImage ? "Image" : "File"} added: ${file.name}`);
              return;
            }
            const text = e.dataTransfer.getData("text/plain") || e.dataTransfer.getData("text/uri-list");
            if (text?.trim()) {
              const type = detectType(text);
              store.addItem({ type, content: text, title: null as any });
              toast.success("Dropped content added");
            }
          }}
        >
          Drop files or URLs here
        </div>

        {/* Quick add input */}
        <div className="px-2 pb-1">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              placeholder="Quick add... (Enter to save)"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleQuickAdd(); }}
              className="flex-1 rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8] px-2.5 py-1.5 text-xs outline-none focus:border-[#10B981]/40"
            />
            <button
              onClick={handleQuickAdd}
              disabled={!quickInput.trim()}
              className="rounded-[4px] bg-[#10B981] p-1.5 text-white transition-colors hover:bg-[#0d9668] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Items list */}
        <div className="flex-1 space-y-1.5 overflow-y-auto p-2 scrollbar-thin" style={{ maxHeight: "40vh" }}>
          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <Zap className="mb-2 h-6 w-6 text-[#10B981]/30" />
              <p className="text-xs text-muted-foreground">
                {searchQuery ? "No matches" : "No items yet"}
              </p>
              {!searchQuery && (
                <p className="mt-1 text-[10px] text-muted-foreground/60">
                  Paste or type above to add
                </p>
              )}
            </div>
          ) : (
            <>
              {pinnedItems.length > 0 && (
                <>
                  <div className="flex items-center gap-1.5 py-1">
                    <Pin className="h-2.5 w-2.5 text-amber-500" />
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Pinned</span>
                  </div>
                  <AnimatePresence mode="popLayout">
                    {pinnedItems.map((item) => (
                      <MiniItemCard
                        key={item.id}
                        item={item}
                        onCopy={() => handleCopy(item)}
                        onPin={() => store.togglePin(item.id)}
                        onDelete={() => store.deleteItem(item.id)}
                      />
                    ))}
                  </AnimatePresence>
                </>
              )}
              {recentItems.length > 0 && (
                <>
                  <div className={cn("flex items-center gap-1.5 py-1", pinnedItems.length > 0 && "mt-1")}>
                    <Clock className="h-2.5 w-2.5 text-muted-foreground" />
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Recent</span>
                  </div>
                  <AnimatePresence mode="popLayout">
                    {recentItems.map((item) => (
                      <MiniItemCard
                        key={item.id}
                        item={item}
                        onCopy={() => handleCopy(item)}
                        onPin={() => store.togglePin(item.id)}
                        onDelete={() => store.deleteItem(item.id)}
                      />
                    ))}
                  </AnimatePresence>
                </>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#EDEBE9] bg-[#FAF9F8]/50 px-3 py-1.5">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span>Ctrl+Shift+V · Ctrl+Shift+C</span>
            <div className="flex items-center gap-2">
              {store.items.filter((i) => i.pinned).length > 0 && (
                <span className="text-amber-600">{store.items.filter((i) => i.pinned).length} pinned</span>
              )}
              <span>{itemCount}/10 items</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Settings Panel (overlay) */}
      <AnimatePresence>
        {settingsOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSettingsOpen(false)}
              className="fixed inset-0 z-[99999] bg-black/30"
            />
            <motion.div
              initial={{ x: 320 }}
              animate={{ x: 0 }}
              exit={{ x: 320 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 z-[100000] flex h-full w-80 flex-col border-l border-border bg-card shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div className="flex items-center gap-2">
                  <Settings2 className="h-4 w-4 text-[#10B981]" />
                  <span className="text-sm font-semibold">QuickDrop Settings</span>
                </div>
                <button onClick={() => setSettingsOpen(false)} className="rounded-[3px] p-1 hover:bg-accent">
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                {/* Storage */}
                <div className="space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Storage</p>
                  <div className="space-y-2">
                    <label className="text-xs text-muted-foreground">Max Items</label>
                    <select
                      value={qdSettings.maxItems}
                      onChange={(e) => saveQdSettings({ maxItems: parseInt(e.target.value) })}
                      className="h-9 w-full rounded-[4px] border border-border bg-background px-3 text-sm"
                    >
                      <option value={10}>10 items</option>
                      <option value={25}>25 items</option>
                      <option value={50}>50 items</option>
                      <option value={100}>100 items</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-muted-foreground">Retention Period</label>
                    <select
                      value={qdSettings.retentionDays}
                      onChange={(e) => saveQdSettings({ retentionDays: parseInt(e.target.value) })}
                      className="h-9 w-full rounded-[4px] border border-border bg-background px-3 text-sm"
                    >
                      <option value={7}>7 days</option>
                      <option value={14}>14 days</option>
                      <option value={30}>30 days</option>
                      <option value={60}>60 days</option>
                      <option value={0}>Never expire</option>
                    </select>
                    <p className="text-[10px] text-muted-foreground">Unpinned items older than this are auto-deleted.</p>
                  </div>
                </div>

                {/* Interface */}
                <div className="space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Interface</p>
                  <label className="flex cursor-pointer items-center justify-between">
                    <div>
                      <p className="text-xs font-medium">Show QuickDrop icon</p>
                      <p className="text-[10px] text-muted-foreground">Floating action button</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={qdSettings.showQuickDropIcon}
                      onChange={(e) => saveQdSettings({ showQuickDropIcon: e.target.checked })}
                      className="h-4 w-4 rounded-[2px]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <div>
                      <p className="text-xs font-medium">Show Quick Paste icon</p>
                      <p className="text-[10px] text-muted-foreground">Clipboard paste button</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={qdSettings.showQuickPasteIcon}
                      onChange={(e) => saveQdSettings({ showQuickPasteIcon: e.target.checked })}
                      className="h-4 w-4 rounded-[2px]"
                    />
                  </label>
                  <div className="space-y-2 pt-2">
                    <label className="text-xs font-medium">Auto-dock after idle</label>
                    <select
                      value={qdSettings.autoDockMinutes}
                      onChange={(e) => saveQdSettings({ autoDockMinutes: parseInt(e.target.value) })}
                      className="h-9 w-full rounded-[4px] border border-border bg-background px-3 text-sm"
                    >
                      <option value={0}>Never auto-dock</option>
                      <option value={1}>1 minute</option>
                      <option value={2}>2 minutes</option>
                      <option value={5}>5 minutes</option>
                      <option value={10}>10 minutes</option>
                    </select>
                    <p className="text-[10px] text-muted-foreground">Floating icon moves to right sidebar after this idle time.</p>
                  </div>
                </div>

                {/* Danger Zone */}
                <div className="space-y-3 border-t border-border pt-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-red-500">Danger Zone</p>
                  <button
                    onClick={() => { store.items.filter((i) => !i.pinned).forEach((i) => store.deleteItem(i.id)); toast.success("Unpinned items cleared"); }}
                    className="h-8 w-full rounded-[4px] border border-border text-xs text-muted-foreground transition-colors hover:border-red-500/30 hover:bg-red-500/5 hover:text-red-600"
                  >
                    Clear All Unpinned Items
                  </button>
                  <button
                    onClick={() => { store.clearAll(); toast.success("All items cleared"); }}
                    className="h-8 w-full rounded-[4px] border border-red-500/30 bg-red-500/5 text-xs text-red-600 transition-colors hover:bg-red-500/10"
                  >
                    Clear Everything
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>,
    document.body,
  );
}
