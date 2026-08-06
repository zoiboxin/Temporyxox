"use client";

import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  StickyNote,
  Pin,
  Minus,
  Maximize2,
  Move,
  Copy,
  Trash2,
  Check,
  Clock,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────
type NoteColor = "yellow" | "blue" | "pink" | "green" | "purple" | "slate";

interface StickyNoteData {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  pinned: boolean;
  minimized: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  createdAt: number;
  updatedAt: number;
}

// ─── Color presets (polished) ───────────────────────────────
const COLOR_PRESETS: Record<NoteColor, {
  label: string;
  bg: string;
  bgSoft: string;
  border: string;
  text: string;
  dot: string;
  shadow: string;
}> = {
  yellow: { label: "Yellow", bg: "#FEF9C3", bgSoft: "#FEF3C7", border: "#F4D03F", text: "#713F12", dot: "#F4D03F", shadow: "rgba(244, 208, 63, 0.25)" },
  blue: { label: "Blue", bg: "#DBEAFE", bgSoft: "#DEECF9", border: "#5DADE2", text: "#1B4F72", dot: "#5DADE2", shadow: "rgba(93, 173, 226, 0.25)" },
  pink: { label: "Pink", bg: "#FCE7F3", bgSoft: "#FDE7E9", border: "#EC7063", text: "#922B21", dot: "#EC7063", shadow: "rgba(236, 112, 99, 0.25)" },
  green: { label: "Green", bg: "#D1FAE5", bgSoft: "#DFF6DD", border: "#52BE80", text: "#196F3D", dot: "#52BE80", shadow: "rgba(82, 190, 128, 0.25)" },
  purple: { label: "Purple", bg: "#EDE9FE", bgSoft: "#EAE3F2", border: "#AF7AC5", text: "#5B2C6F", dot: "#AF7AC5", shadow: "rgba(175, 122, 197, 0.25)" },
  slate: { label: "Slate", bg: "#F1F5F9", bgSoft: "#EDEBE9", border: "#94A3B8", text: "#1E293B", dot: "#94A3B8", shadow: "rgba(148, 163, 184, 0.25)" },
};

const NOTES_KEY = "oryxos_sticky_notes";

// ─── Helpers ─────────────────────────────────────────────────
function loadNotes(): StickyNoteData[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (n): n is StickyNoteData =>
        n && typeof n.id === "string" && typeof n.content === "string",
    );
  } catch {
    return [];
  }
}

function saveNotes(notes: StickyNoteData[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    window.dispatchEvent(new CustomEvent("oryxos:sticky-notes-changed"));
  } catch {
    /* quota */
  }
}

function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n) + "…";
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

// ─── Floating Layer Component ────────────────────────────────
// Renders pinned, non-docked sticky notes as floating draggable
// cards via portal to document.body. This component lives at the
// dashboard-shell level so it PERSISTS across module switches.
// Each note remembers its position + minimized/maximized state.
export function StickyNotesFloatingLayer() {
  const [mounted, setMounted] = useState(false);
  const [notes, setNotes] = useState<StickyNoteData[]>([]);
  const { dockedNoteIds } = useAppStore();

  useEffect(() => {
    setMounted(true);
    setNotes(loadNotes());

    const syncNotes = () => setNotes(loadNotes());
    window.addEventListener("oryxos:sticky-notes-changed", syncNotes);
    window.addEventListener("storage", syncNotes);
    return () => {
      window.removeEventListener("oryxos:sticky-notes-changed", syncNotes);
      window.removeEventListener("storage", syncNotes);
    };
  }, []);

  const visibleNotes = notes.filter(
    (n) => n.pinned && !dockedNoteIds.includes(n.id),
  );

  const handleUpdate = useCallback((id: string, patch: Partial<StickyNoteData>) => {
    setNotes((prev) => {
      const updated = prev.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n,
      );
      saveNotes(updated);
      return updated;
    });
  }, []);

  const handleTogglePin = useCallback((id: string) => {
    setNotes((prev) => {
      const updated = prev.map((n) =>
        n.id === id ? { ...n, pinned: !n.pinned } : n,
      );
      saveNotes(updated);
      const note = prev.find((n) => n.id === id);
      toast.success(`"${note?.title}" ${note?.pinned ? "unpinned" : "pinned"}`);
      return updated;
    });
  }, []);

  const handleToggleMinimized = useCallback((id: string, minimized: boolean) => {
    setNotes((prev) => {
      const updated = prev.map((n) =>
        n.id === id ? { ...n, minimized, updatedAt: Date.now() } : n,
      );
      saveNotes(updated);
      return updated;
    });
  }, []);

  const handleToggleDock = useCallback((id: string) => {
    const { dockedNoteIds, setDockedNoteIds } = useAppStore.getState();
    if (dockedNoteIds.includes(id)) {
      setDockedNoteIds(dockedNoteIds.filter((d) => d !== id));
    } else {
      setDockedNoteIds([...dockedNoteIds, id]);
    }
  }, []);

  const handleDelete = useCallback((id: string) => {
    setNotes((prev) => {
      const updated = prev.filter((n) => n.id !== id);
      saveNotes(updated);
      toast.success("Note deleted");
      return updated;
    });
  }, []);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {visibleNotes.map((note) => (
        <FloatingNoteCard
          key={note.id}
          note={note}
          onUpdate={handleUpdate}
          onTogglePin={handleTogglePin}
          onToggleMinimized={handleToggleMinimized}
          onToggleDock={handleToggleDock}
          onDelete={handleDelete}
        />
      ))}
    </AnimatePresence>,
    document.body,
  );
}

// ─── Single Floating Note Card ───────────────────────────────
function FloatingNoteCard({
  note,
  onUpdate,
  onTogglePin,
  onToggleMinimized,
  onToggleDock,
  onDelete,
}: {
  note: StickyNoteData;
  onUpdate: (id: string, patch: Partial<StickyNoteData>) => void;
  onTogglePin: (id: string) => void;
  onToggleMinimized: (id: string, minimized: boolean) => void;
  onToggleDock: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const preset = COLOR_PRESETS[note.color];
  const [pos, setPos] = useState({ x: note.x, y: note.y });
  const [copied, setCopied] = useState(false);
  const posRef = useRef({ x: note.x, y: note.y });
  const elRef = useRef<HTMLDivElement | null>(null);
  const wasDraggingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragState = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    raf: number | null;
    moved: boolean;
  } | null>(null);

  // Sync pos from note prop when it changes externally (e.g. after
  // another note's onUpdate triggers a parent re-render). CRITICAL:
  // skip this sync while dragging so the drag isn't interrupted.
  useEffect(() => {
    if (isDraggingRef.current) return; // don't override during drag
    if (note.x !== posRef.current.x || note.y !== posRef.current.y) {
      posRef.current = { x: note.x, y: note.y };
      setPos({ x: note.x, y: note.y });
    }
  }, [note.x, note.y]);

  // Smooth drag: rAF + direct DOM manipulation, commits on mouseup.
  // Uses ACTUAL element dimensions for bounds so note can go anywhere.
  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    wasDraggingRef.current = false;
    isDraggingRef.current = true; // prevent pos sync during drag
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: posRef.current.x,
      origY: posRef.current.y,
      raf: null,
      moved: false,
    };

    const onMove = (ev: MouseEvent) => {
      if (!dragState.current) return;
      const ds = dragState.current;
      const dx = ev.clientX - ds.startX;
      const dy = ev.clientY - ds.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        ds.moved = true;
        wasDraggingRef.current = true;
      }

      // Actual element dimensions for correct bounds
      const elW = elRef.current?.offsetWidth || (note.minimized ? 36 : note.width || 240);
      const elH = elRef.current?.offsetHeight || (note.minimized ? 36 : 200);
      const maxX = Math.max(0, window.innerWidth - elW);
      const maxY = Math.max(0, window.innerHeight - elH);
      const newX = Math.max(0, Math.min(maxX, ds.origX + dx));
      const newY = Math.max(0, Math.min(maxY, ds.origY + dy));

      if (ds.raf) cancelAnimationFrame(ds.raf);
      ds.raf = requestAnimationFrame(() => {
        posRef.current = { x: newX, y: newY };
        if (elRef.current) {
          elRef.current.style.left = `${newX}px`;
          elRef.current.style.top = `${newY}px`;
        }
      });

      // Dock zone detection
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
      if (dragState.current?.raf) cancelAnimationFrame(dragState.current.raf);

      const dockZone = document.getElementById("right-sidebar-dock-zone");
      const dockTarget = document.getElementById("right-sidebar-dock-target");
      if (dockZone) {
        const rect = dockZone.getBoundingClientRect();
        if (
          ev.clientX >= rect.left && ev.clientX <= rect.right &&
          ev.clientY >= rect.top && ev.clientY <= rect.bottom
        ) {
          onToggleDock(note.id);
          toast.success("Note docked to sidebar");
        }
        dockZone.removeAttribute("data-dock-hover");
        dockTarget?.removeAttribute("data-dock-hover");
      }

      // Commit position to state + persist to localStorage
      setPos(posRef.current);
      onUpdate(note.id, { x: posRef.current.x, y: posRef.current.y });
      isDraggingRef.current = false; // re-enable pos sync
      dragState.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // Click vs drag detection for minimized icon
  const handleMinimizedClick = () => {
    if (wasDraggingRef.current) {
      wasDraggingRef.current = false;
      return; // was a drag, don't expand
    }
    onToggleMinimized(note.id, false);
  };

  // Copy content to clipboard
  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(note.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
      toast.success("Note content copied");
    } catch {
      toast.error("Failed to copy");
    }
  };

  // ─── Minimized view: compact floating icon ───
  if (note.minimized) {
    return createPortal(
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <motion.div
              ref={elRef}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleMinimizedClick}
              onMouseDown={handleHeaderMouseDown}
              className="fixed flex h-10 w-10 cursor-grab items-center justify-center rounded-[6px] border-2 shadow-lg active:cursor-grabbing"
              style={{
                left: pos.x,
                top: pos.y,
                backgroundColor: preset.bg,
                borderColor: preset.border,
                boxShadow: `0 4px 12px ${preset.shadow}`,
                zIndex: 9999,
              }}
              aria-label={`Restore ${note.title}`}
            >
              <StickyNote className="h-4 w-4" style={{ color: preset.text }} />
              <span
                className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white"
                style={{ backgroundColor: preset.dot }}
              />
            </motion.div>
          </TooltipTrigger>
          <TooltipContent side="left">
            <div className="max-w-[200px]">
              <div className="text-xs font-semibold">{note.title}</div>
              <div className="mt-0.5 text-[10px] opacity-80">
                {truncate(note.content, 80)}
              </div>
              <div className="mt-1 text-[10px] opacity-60">Click to expand · drag to move</div>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>,
      document.body,
    );
  }

  // ─── Expanded view: full note card ───
  return createPortal(
    <motion.div
      ref={elRef}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className="fixed flex flex-col rounded-[6px] border shadow-xl"
      style={{
        left: pos.x,
        top: pos.y,
        width: note.width || 240,
        backgroundColor: preset.bg,
        borderColor: preset.border,
        boxShadow: `0 8px 24px ${preset.shadow}`,
        zIndex: 9999,
      }}
    >
      {/* Header / drag handle */}
      <div
        onMouseDown={handleHeaderMouseDown}
        className="flex cursor-grab items-center justify-between border-b px-2.5 py-1.5 active:cursor-grabbing"
        style={{ borderColor: preset.border, backgroundColor: preset.bgSoft }}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <Move className="h-3 w-3 shrink-0" style={{ color: preset.text }} />
          <span
            className="truncate text-xs font-bold"
            style={{ color: preset.text }}
          >
            {note.title}
          </span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            onClick={(e) => { e.stopPropagation(); handleCopy(e); }}
            className="rounded-[3px] p-0.5 transition-colors hover:bg-black/10"
            style={{ color: preset.text }}
            aria-label="Copy content"
            title="Copy content"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onToggleMinimized(note.id, true); }}
            className="rounded-[3px] p-0.5 transition-colors hover:bg-black/10"
            style={{ color: preset.text }}
            aria-label="Minimize"
            title="Minimize"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onTogglePin(note.id); }}
            className="rounded-[3px] p-0.5 transition-colors hover:bg-black/10"
            style={{ color: preset.text }}
            aria-label="Unpin"
            title="Unpin"
          >
            <Pin className="h-3 w-3 fill-current" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onToggleDock(note.id); }}
            className="rounded-[3px] p-0.5 transition-colors hover:bg-black/10"
            style={{ color: preset.text }}
            aria-label="Dock to sidebar"
            title="Dock to sidebar"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(note.id); }}
            className="rounded-[3px] p-0.5 transition-colors hover:bg-red-500/20"
            style={{ color: preset.text }}
            aria-label="Delete"
            title="Delete"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Content */}
      <textarea
        value={note.content}
        onChange={(e) => onUpdate(note.id, { content: e.target.value })}
        placeholder="Type your note…"
        className="resize-none bg-transparent px-2.5 py-2 text-xs leading-relaxed outline-none"
        style={{ color: preset.text, height: 120 }}
      />

      {/* Footer */}
      <div
        className="flex items-center justify-between border-t px-2.5 py-1"
        style={{ borderColor: preset.border }}
      >
        <div className="flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full border"
            style={{ backgroundColor: preset.dot, borderColor: preset.border }}
          />
          <span className="text-[9px] font-medium uppercase tracking-wide" style={{ color: preset.text }}>
            {preset.label}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[9px]" style={{ color: preset.text }}>
          <Clock className="h-2.5 w-2.5" />
          <span>{timeAgo(note.updatedAt)}</span>
        </div>
      </div>
    </motion.div>,
    document.body,
  );
}
