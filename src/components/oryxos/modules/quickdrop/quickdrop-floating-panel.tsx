"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import {
  useQuickDropStore,
  selectVisibleItems,
  type QuickDropItem,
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
  ChevronUp,
  ChevronDown,
  GripVertical,
  Type,
  Code2,
  Link as LinkIcon,
  Image as ImageIcon,
  FileText,
  StickyNote,
} from "lucide-react";

// ─── Type configuration (mirrors quickdrop-module) ───────────
const TYPE_CONFIG: Record<string, { label: string; icon: any; color: string; bg: string }> = {
  text: { label: "Text", icon: Type, color: "#605E5C", bg: "#EDEBE9" },
  code: { label: "Code", icon: Code2, color: "#0078D4", bg: "#DEECF9" },
  link: { label: "Link", icon: LinkIcon, color: "#107C10", bg: "#DFF6DD" },
  image: { label: "Image", icon: ImageIcon, color: "#5C2D91", bg: "#EAE3F2" },
  file: { label: "File", icon: FileText, color: "#D83B01", bg: "#FDE7E9" },
  note: { label: "Note", icon: StickyNote, color: "#FFB900", bg: "#FFF4CE" },
};

// ─── Floating panel component ────────────────────────────────
// Renders a draggable floating panel via createPortal.
// Returns null when quickDropDocked === true (managed by right-sidebar).
// Uses rAF + direct DOM manipulation for buttery-smooth dragging.
export function QuickDropFloatingPanel() {
  const { quickDropDocked } = useAppStore();
  const store = useQuickDropStore();
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(true);
  const [pos, setPos] = useState({ x: 24, y: 120 });
  const posRef = useRef({ x: 24, y: 120 });
  const elRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    raf: number | null;
  } | null>(null);

  useEffect(() => setMounted(true), []);

  // Hide entirely when docked to right sidebar
  if (quickDropDocked) return null;
  if (!mounted) return null;

  const recentItems = selectVisibleItems(store).slice(0, 5);

  const handleDragStart = (e: React.MouseEvent) => {
    e.preventDefault();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: posRef.current.x,
      origY: posRef.current.y,
      raf: null,
    };
    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      const ds = dragRef.current;
      const dx = ev.clientX - ds.startX;
      const dy = ev.clientY - ds.startY;
      const newX = Math.max(0, Math.min(window.innerWidth - 320, ds.origX + dx));
      const newY = Math.max(0, Math.min(window.innerHeight - 60, ds.origY + dy));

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
          const { setQuickDropDocked } = useAppStore.getState();
          setQuickDropDocked(true);
          toast.success("QuickDrop docked to sidebar");
        }
        dockZone.removeAttribute("data-dock-hover");
        dockTarget?.removeAttribute("data-dock-hover");
      }
      // Commit final position to React state
      setPos(posRef.current);
      dragRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const handleCopy = async (item: QuickDropItem) => {
    try {
      await navigator.clipboard.writeText(item.content);
      store.incrementCopy(item.id);
      toast.success("Copied", { description: truncate(item.content, 50) });
    } catch {
      toast.error("Failed to copy");
    }
  };

  // ─── Collapsed view: small emerald circle ───
  if (collapsed) {
    return createPortal(
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <motion.button
              ref={elRef as any}
              type="button"
              onClick={() => setCollapsed(false)}
              onMouseDown={handleDragStart}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              className="fixed flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[#10B981] text-white shadow-lg ring-2 ring-white"
              style={{ left: pos.x, top: pos.y, zIndex: 9998 }}
              aria-label="Expand QuickDrop"
            >
              <Zap className="h-5 w-5" />
              {store.items.length > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-[#A4262C] px-1 text-[9px] font-bold">
                  {store.items.length > 9 ? "9+" : store.items.length}
                </span>
              ) : null}
            </motion.button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <div>
              <div className="text-xs font-semibold">QuickDrop</div>
              <div className="text-[10px] opacity-80">{store.items.length} items · click to expand</div>
              <div className="mt-0.5 text-[10px] opacity-60">Drag to the right dock to pin →</div>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>,
      document.body
    );
  }

  // ─── Expanded view: 300px panel ───
  return createPortal(
    <motion.div
      ref={elRef}
      initial={{ opacity: 0, scale: 0.95, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 8 }}
      transition={{ type: "spring", stiffness: 360, damping: 30 }}
      className="fixed w-[300px] overflow-hidden rounded-[4px] border border-[#EDEBE9] bg-card shadow-xl"
      style={{ left: pos.x, top: pos.y, zIndex: 9998 }}
    >
      {/* Draggable header */}
      <div
        onMouseDown={handleDragStart}
        className="flex cursor-move items-center justify-between bg-[#10B981] px-3 py-2 text-white"
      >
        <div className="flex items-center gap-1.5">
          <GripVertical className="h-3.5 w-3.5 opacity-70" />
          <Zap className="h-4 w-4" />
          <span className="text-xs font-semibold">QuickDrop</span>
          <span className="rounded-full bg-white/20 px-1.5 text-[10px] font-medium">
            {store.items.length}
          </span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="rounded-[3px] p-1 transition-colors hover:bg-white/15"
            aria-label="Collapse"
            title="Collapse"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="rounded-[3px] p-1 transition-colors hover:bg-white/15"
            aria-label="Close"
            title="Close"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Body: last 5 items + add button */}
      <div className="max-h-[360px] overflow-y-auto p-2">
        {recentItems.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <Zap className="mx-auto mb-2 h-6 w-6 text-[#10B981]/40" />
            <p className="text-xs text-muted-foreground">No items yet</p>
            <p className="text-[10px] text-muted-foreground/70">Click + to add your first snippet</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {recentItems.map((item) => {
              const cfg = TYPE_CONFIG[item.type] || TYPE_CONFIG.text;
              const Icon = cfg.icon;
              return (
                <FloatingItem
                  key={item.id}
                  item={item}
                  Icon={Icon}
                  cfg={cfg}
                  onCopy={() => handleCopy(item)}
                  onPin={() => store.togglePin(item.id)}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Footer: add button + hint */}
      <div className="border-t border-[#EDEBE9] p-2">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") {
              window.dispatchEvent(
                new CustomEvent("oryxos:toolbar-action", { detail: { module: "quickdrop", action: "primary" } })
              );
            }
            toast.info("Open QuickDrop module to add items");
          }}
          className="flex w-full items-center justify-center gap-1 rounded-[4px] bg-[#10B981]/10 py-1.5 text-xs font-medium text-[#10B981] transition-colors hover:bg-[#10B981]/20"
        >
          <Plus className="h-3.5 w-3.5" /> Add new item
        </button>
        <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
          Drag header to the right dock →
        </p>
      </div>
    </motion.div>,
    document.body
  );
}

// ─── Floating item row ───────────────────────────────────────
function FloatingItem({
  item, Icon, cfg, onCopy, onPin,
}: {
  item: QuickDropItem;
  Icon: any;
  cfg: { label: string; color: string; bg: string };
  onCopy: () => void;
  onPin: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };
  return (
    <div className="group flex items-start gap-2 rounded-[4px] border border-[#EDEBE9] p-1.5 hover:bg-[#FAF9F8]">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px]" style={{ backgroundColor: cfg.bg }}>
        <Icon className="h-3 w-3" style={{ color: cfg.color }} />
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="min-w-0 flex-1 text-left"
        title="Click to copy"
      >
        <div className="truncate text-[11px] font-semibold" style={{ color: "#323130" }}>{item.title}</div>
        <div className="truncate font-mono text-[10px] text-muted-foreground">{item.content}</div>
      </button>
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          type="button"
          onClick={onPin}
          className={cn("rounded-[3px] p-1 transition-colors", item.pinned ? "text-[#10B981]" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
          aria-label={item.pinned ? "Unpin" : "Pin"}
        >
          <Pin className={cn("h-3 w-3", item.pinned && "fill-current")} />
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className={cn("rounded-[3px] p-1 transition-colors", copied ? "text-[#107C10]" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
          aria-label="Copy"
        >
          {copied ? <CheckCircle2 className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        </button>
      </div>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────
function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n) + "…";
}

// Re-export for parent composition
export { ChevronUp };
