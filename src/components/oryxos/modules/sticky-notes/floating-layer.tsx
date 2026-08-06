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
  X,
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

// ─── Color presets (mirrors sticky-notes-module) ────────────
const COLOR_PRESETS: Record<NoteColor, { label: string; bg: string; bgSoft: string; border: string; text: string; dot: string }> = {
  yellow: { label: "Yellow", bg: "#FFF8B8", bgSoft: "#FEF3C7", border: "#F4D03F", text: "#713F12", dot: "#F4D03F" },
  blue: { label: "Blue", bg: "#D6EAF8", bgSoft: "#DEECF9", border: "#5DADE2", text: "#1B4F72", dot: "#5DADE2" },
  pink: { label: "Pink", bg: "#FADBD8", bgSoft: "#FDE7E9", border: "#EC7063", text: "#922B21", dot: "#EC7063" },
  green: { label: "Green", bg: "#D5F5E3", bgSoft: "#DFF6DD", border: "#52BE80", text: "#196F3D", dot: "#52BE80" },
  purple: { label: "Purple", bg: "#E8DAEF", bgSoft: "#EAE3F2", border: "#AF7AC5", text: "#5B2C6F", dot: "#AF7AC5" },
  slate: { label: "Slate", bg: "#E5E7EB", bgSoft: "#EDEBE9", border: "#94A3B8", text: "#1E293B", dot: "#94A3B8" },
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
    // Notify other components (sticky-notes-module, right-sidebar) that notes changed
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
export function StickyNotesFloatingLayer() {
  const [mounted, setMounted] = useState(false);
  const [notes, setNotes] = useState<StickyNoteData[]>([]);
  const { dockedNoteIds } = useAppStore();

  // Load notes from localStorage on mount + listen for changes
  useEffect(() => {
    setMounted(true);
    setNotes(loadNotes());

    const syncNotes = () => setNotes(loadNotes());
    // Listen for changes from the sticky-notes-module or right-sidebar
    window.addEventListener("oryxos:sticky-notes-changed", syncNotes);
    window.addEventListener("storage", syncNotes);
    return () => {
      window.removeEventListener("oryxos:sticky-notes-changed", syncNotes);
      window.removeEventListener("storage", syncNotes);
    };
  }, []);

  // Update which notes to show when dockedNoteIds changes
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

  const handleToggleDock = useCallback((id: string) => {
    const { dockedNoteIds, setDockedNoteIds } = useAppStore.getState();
    if (dockedNoteIds.includes(id)) {
      setDockedNoteIds(dockedNoteIds.filter((d) => d !== id));
    } else {
      setDockedNoteIds([...dockedNoteIds, id]);
    }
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
          onToggleDock={handleToggleDock}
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
  onToggleDock,
}: {
  note: StickyNoteData;
  onUpdate: (id: string, patch: Partial<StickyNoteData>) => void;
  onTogglePin: (id: string) => void;
  onToggleDock: (id: string) => void;
}) {
  const preset = COLOR_PRESETS[note.color];
  const [minimized, setMinimized] = useState(note.minimized);
  const [pos, setPos] = useState({ x: note.x, y: note.y });
  const posRef = useRef({ x: note.x, y: note.y });
  const elRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    raf: number | null;
  } | null>(null);

  // Smooth drag: directly manipulate DOM via ref during drag,
  // commit to state only on mouseup. Uses requestAnimationFrame
  // to coalesce position updates for buttery-smooth movement.
  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    if (minimized) return;
    e.preventDefault();

    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: posRef.current.x,
      origY: posRef.current.y,
      raf: null,
    };

    const onMove = (ev: MouseEvent) => {
      if (!dragState.current) return;
      const ds = dragState.current;
      const dx = ev.clientX - ds.startX;
      const dy = ev.clientY - ds.startY;
      const newX = Math.max(
        0,
        Math.min(window.innerWidth - 250, ds.origX + dx),
      );
      const newY = Math.max(
        0,
        Math.min(window.innerHeight - 60, ds.origY + dy),
      );

      // Coalesce via rAF — update DOM directly, no React re-render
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
          ev.clientX >= rect.left &&
          ev.clientX <= rect.right &&
          ev.clientY >= rect.top &&
          ev.clientY <= rect.bottom;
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

      // Check dock zone drop
      const dockZone = document.getElementById("right-sidebar-dock-zone");
      const dockTarget = document.getElementById("right-sidebar-dock-target");
      if (dockZone) {
        const rect = dockZone.getBoundingClientRect();
        if (
          ev.clientX >= rect.left &&
          ev.clientX <= rect.right &&
          ev.clientY >= rect.top &&
          ev.clientY <= rect.bottom
        ) {
          onToggleDock(note.id);
          toast.success("Note docked to sidebar");
        }
        dockZone.removeAttribute("data-dock-hover");
        dockTarget?.removeAttribute("data-dock-hover");
      }

      // Commit position to state (persists to localStorage + re-renders)
      setPos(posRef.current);
      onUpdate(note.id, { x: posRef.current.x, y: posRef.current.y });
      dragState.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  if (minimized) {
    return createPortal(
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <motion.button
              type="button"
              onClick={() => setMinimized(false)}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="fixed flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-lg"
              style={{
                left: pos.x,
                top: pos.y,
                backgroundColor: preset.bg,
                borderColor: preset.border,
                zIndex: 9999,
              }}
              aria-label={`Restore ${note.title}`}
            >
              <StickyNote className="h-4 w-4" style={{ color: preset.text }} />
            </motion.button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <div className="max-w-[200px]">
              <div className="text-xs font-semibold">{note.title}</div>
              <div className="mt-0.5 text-[10px] opacity-80">
                {truncate(note.content, 80)}
              </div>
              <div className="mt-1 text-[10px] opacity-60">Click to expand</div>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>,
      document.body,
    );
  }

  return createPortal(
    <motion.div
      ref={elRef}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className="fixed flex flex-col rounded-[4px] border shadow-xl"
      style={{
        left: pos.x,
        top: pos.y,
        width: note.width,
        backgroundColor: preset.bg,
        borderColor: preset.border,
        zIndex: 9999,
      }}
    >
      {/* Header / drag handle */}
      <div
        onMouseDown={handleHeaderMouseDown}
        className="flex cursor-move items-center justify-between border-b px-2 py-1.5"
        style={{ borderColor: preset.border, backgroundColor: preset.bgSoft }}
      >
        <div className="flex min-w-0 items-center gap-1">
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
            onClick={() => {
              setMinimized(true);
              onUpdate(note.id, { minimized: true });
            }}
            className="rounded-[3px] p-0.5 hover:bg-black/10"
            style={{ color: preset.text }}
            aria-label="Minimize"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            onClick={() => onTogglePin(note.id)}
            className="rounded-[3px] p-0.5 hover:bg-black/10"
            style={{ color: preset.text }}
            aria-label="Unpin"
          >
            <Pin className="h-3 w-3 fill-current" />
          </button>
          <button
            onClick={() => onToggleDock(note.id)}
            className="rounded-[3px] p-0.5 hover:bg-black/10"
            style={{ color: preset.text }}
            aria-label="Dock"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Content */}
      <textarea
        value={note.content}
        onChange={(e) => onUpdate(note.id, { content: e.target.value })}
        placeholder="Type your note…"
        className="resize-none bg-transparent px-2 py-1.5 text-xs leading-relaxed outline-none"
        style={{ color: preset.text, height: 120 }}
      />

      {/* Footer */}
      <div
        className="flex items-center justify-between border-t px-2 py-1"
        style={{ borderColor: preset.border }}
      >
        <span
          className="h-3 w-3 rounded-full border"
          style={{
            backgroundColor: preset.dot,
            borderColor: preset.border,
          }}
        />
        <span className="text-[9px]" style={{ color: preset.text }}>
          {timeAgo(note.updatedAt)}
        </span>
      </div>
    </motion.div>,
    document.body,
  );
}
