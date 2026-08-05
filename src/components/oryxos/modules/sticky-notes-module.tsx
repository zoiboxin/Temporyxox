"use client";

import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ModuleHeader,
  OFFICE,
} from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  StickyNote,
  Plus,
  Grid3x3,
  Layout,
  Trash2,
  Pencil,
  Pin,
  X,
  Minus,
  Maximize2,
  Settings as SettingsIcon,
  Palette,
  Save,
  Clock,
  Search,
  Filter,
  Copy,
  Maximize,
  Move,
  MoreHorizontal,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────
type NoteColor = "yellow" | "blue" | "pink" | "green" | "purple" | "slate";
type NoteView = "grid" | "canvas";

interface StickyNoteData {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  pinned: boolean;
  minimized: boolean;
  // canvas position (only used in canvas view; in px relative to viewport)
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  createdAt: number;
  updatedAt: number;
}

interface StickyPrefs {
  defaultColor: NoteColor;
  defaultView: NoteView;
  autosave: boolean;
  autosaveDelayMs: number;
  showOnCanvas: boolean;
  confirmDelete: boolean;
}

// ─── Color presets ───────────────────────────────────────────
const COLOR_PRESETS: Record<NoteColor, { label: string; bg: string; bgSoft: string; border: string; text: string; dot: string }> = {
  yellow: { label: "Yellow", bg: "#FFF8B8", bgSoft: "#FEF3C7", border: "#F4D03F", text: "#713F12", dot: "#F4D03F" },
  blue: { label: "Blue", bg: "#D6EAF8", bgSoft: "#DEECF9", border: "#5DADE2", text: "#1B4F72", dot: "#5DADE2" },
  pink: { label: "Pink", bg: "#FADBD8", bgSoft: "#FDE7E9", border: "#EC7063", text: "#922B21", dot: "#EC7063" },
  green: { label: "Green", bg: "#D5F5E3", bgSoft: "#DFF6DD", border: "#52BE80", text: "#196F3D", dot: "#52BE80" },
  purple: { label: "Purple", bg: "#E8DAEF", bgSoft: "#EAE3F2", border: "#AF7AC5", text: "#5B2C6F", dot: "#AF7AC5" },
  slate: { label: "Slate", bg: "#E5E7EB", bgSoft: "#EDEBE9", border: "#94A3B8", text: "#1E293B", dot: "#94A3B8" },
};

const COLOR_KEYS: NoteColor[] = ["yellow", "blue", "pink", "green", "purple", "slate"];

// ─── localStorage keys ───────────────────────────────────────
const NOTES_KEY = "oryxos_sticky_notes";
const PREFS_KEY = "oryxos_sticky_notes_prefs";

// ─── Persistence helpers ─────────────────────────────────────
function loadNotes(): StickyNoteData[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(NOTES_KEY);
    if (!raw) return seedNotes();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return seedNotes();
    return parsed.filter((n): n is StickyNoteData =>
      n && typeof n.id === "string" && typeof n.content === "string"
    );
  } catch {
    return seedNotes();
  }
}

function loadPrefs(): StickyPrefs {
  if (typeof window === "undefined") return defaultPrefs();
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return defaultPrefs();
    return { ...defaultPrefs(), ...JSON.parse(raw) };
  } catch {
    return defaultPrefs();
  }
}

function defaultPrefs(): StickyPrefs {
  return {
    defaultColor: "yellow",
    defaultView: "grid",
    autosave: true,
    autosaveDelayMs: 1200,
    showOnCanvas: true,
    confirmDelete: true,
  };
}

function saveNotes(notes: StickyNoteData[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch { /* quota */ }
}

function savePrefs(prefs: StickyPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch { /* quota */ }
}

function seedNotes(): StickyNoteData[] {
  const now = Date.now();
  return [
    { id: "n1", title: "Sprint goals", content: "1. Ship QuickDrop module\n2. Polish right sidebar\n3. Demo Friday 2pm", color: "yellow", pinned: true, minimized: false, x: 80, y: 100, width: 240, height: 200, zIndex: 10, createdAt: now - 86400000, updatedAt: now - 3600000 },
    { id: "n2", title: "Ideas — dark mode", content: "Try a softer off-black bg (#1F1F1F). Add subtle gradient to header.", color: "purple", pinned: false, minimized: false, x: 360, y: 140, width: 220, height: 180, zIndex: 11, createdAt: now - 43200000, updatedAt: now - 1800000 },
    { id: "n3", title: "Reminder", content: "Sync with Elena about the rate-limit rollout before Thursday.", color: "pink", pinned: true, minimized: false, x: 640, y: 100, width: 240, height: 160, zIndex: 12, createdAt: now - 7200000, updatedAt: now - 7200000 },
    { id: "n4", title: "Reading list", content: "• Refactoring UI\n• Shape Up\n• Accelerate (DORA)", color: "blue", pinned: false, minimized: false, x: 80, y: 360, width: 220, height: 200, zIndex: 13, createdAt: now - 14400000, updatedAt: now - 14400000 },
    { id: "n5", title: "Standup notes", content: "Yesterday: built ExpensesModule.\nToday: QA + docs.\nBlockers: none.", color: "green", pinned: false, minimized: false, x: 360, y: 380, width: 240, height: 180, zIndex: 14, createdAt: now - 28800000, updatedAt: now - 28800000 },
    { id: "n6", title: "Parking lot", content: "Revisit command palette shortcuts — maybe ⌘K → ⌘P conflict.", color: "slate", pinned: false, minimized: false, x: 640, y: 360, width: 240, height: 160, zIndex: 15, createdAt: now - 57600000, updatedAt: now - 57600000 },
  ];
}

// ─── Main component ──────────────────────────────────────────
export function StickyNotesModule() {
  const [mounted, setMounted] = useState(false);
  const [notes, setNotes] = useState<StickyNoteData[]>([]);
  const [prefs, setPrefs] = useState<StickyPrefs>(defaultPrefs());
  const [view, setView] = useState<NoteView>("grid");
  const [search, setSearch] = useState("");
  const [colorFilter, setColorFilter] = useState<NoteColor | "all">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<StickyNoteData | null>(null);
  const [prefsOpen, setPrefsOpen] = useState(false);

  const { dockedNoteIds, setDockedNoteIds } = useAppStore();

  // ─── Hydrate ───
  useEffect(() => {
    const n = loadNotes();
    const p = loadPrefs();
    setNotes(n);
    setPrefs(p);
    setView(p.defaultView);
    setMounted(true);
  }, []);

  // ─── Autosave (debounced 1200ms) ───
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleSave = useCallback((next: StickyNoteData[]) => {
    if (!prefs.autosave) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveNotes(next);
    }, prefs.autosaveDelayMs);
  }, [prefs.autosave, prefs.autosaveDelayMs]);

  useEffect(() => {
    if (!mounted) return;
    scheduleSave(notes);
  }, [notes, mounted, scheduleSave]);

  // Persist prefs on change
  useEffect(() => {
    if (!mounted) return;
    savePrefs(prefs);
  }, [prefs, mounted]);

  // Listen for toolbar primary action
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "sticky-notes") {
        setEditing(null);
        setDialogOpen(true);
      }
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  // ─── Helpers ───
  const filtered = useMemo(() => {
    return notes.filter((n) => {
      if (search) {
        const q = search.toLowerCase();
        if (!n.title.toLowerCase().includes(q) && !n.content.toLowerCase().includes(q)) return false;
      }
      if (colorFilter !== "all" && n.color !== colorFilter) return false;
      return true;
    }).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, search, colorFilter]);

  const stats = useMemo(() => {
    return {
      total: notes.length,
      pinned: notes.filter((n) => n.pinned).length,
      docked: dockedNoteIds.length,
      byColor: COLOR_KEYS.map((c) => ({ color: c, count: notes.filter((n) => n.color === c).length })),
    };
  }, [notes, dockedNoteIds.length]);

  // ─── Actions ───
  const handleCreate = (data: Partial<StickyNoteData>) => {
    const now = Date.now();
    const newNote: StickyNoteData = {
      id: `n_${now}_${Math.random().toString(36).slice(2, 8)}`,
      title: data.title || "Untitled note",
      content: data.content || "",
      color: data.color || prefs.defaultColor,
      pinned: data.pinned ?? false,
      minimized: false,
      x: data.x ?? 100 + Math.random() * 200,
      y: data.y ?? 120 + Math.random() * 100,
      width: 240,
      height: 180,
      zIndex: 50 + notes.length,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => [newNote, ...prev]);
    toast.success("Note created");
    setDialogOpen(false);
    setEditing(null);
  };

  const handleUpdate = (id: string, patch: Partial<StickyNoteData>) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)));
  };

  const handleDelete = (id: string) => {
    if (prefs.confirmDelete) {
      if (!window.confirm("Delete this note?")) return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== id));
    // Also remove from docked ids
    if (dockedNoteIds.includes(id)) {
      setDockedNoteIds(dockedNoteIds.filter((d) => d !== id));
    }
    toast.success("Note deleted");
  };

  const handleTogglePin = (id: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned, updatedAt: Date.now() } : n)));
  };

  const handleDuplicate = (note: StickyNoteData) => {
    const now = Date.now();
    const copy: StickyNoteData = {
      ...note,
      id: `n_${now}_${Math.random().toString(36).slice(2, 8)}`,
      title: `${note.title} (copy)`,
      pinned: false,
      x: note.x + 20,
      y: note.y + 20,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => [copy, ...prev]);
    toast.success("Note duplicated");
  };

  const handleSetColor = (id: string, color: NoteColor) => {
    handleUpdate(id, { color });
  };

  const handleBringToFront = (id: string) => {
    const maxZ = Math.max(...notes.map((n) => n.zIndex), 0);
    handleUpdate(id, { zIndex: maxZ + 1 });
  };

  // ─── Docking helpers ───
  const isDocked = (id: string) => dockedNoteIds.includes(id);

  const toggleDocked = (id: string) => {
    if (isDocked(id)) {
      setDockedNoteIds(dockedNoteIds.filter((d) => d !== id));
      handleUpdate(id, { minimized: false });
      toast.success("Undocked from sidebar");
    } else {
      setDockedNoteIds([...dockedNoteIds, id]);
      handleUpdate(id, { minimized: true });
      toast.success("Docked to sidebar");
    }
  };

  const handleSave = (data: Partial<StickyNoteData>) => {
    if (editing) {
      handleUpdate(editing.id, data);
      toast.success("Note updated");
      setDialogOpen(false);
      setEditing(null);
    } else {
      handleCreate(data);
    }
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={StickyNote}
        accent="#eab308"
        title="Sticky Notes"
        description="Floating notes, reminders & quick thoughts. Pin, dock & autosave."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-[4px]" onClick={() => setPrefsOpen(true)}>
              <SettingsIcon className="h-4 w-4" /> Preferences
            </Button>
            <Button className="rounded-[4px] bg-[#eab308] hover:bg-[#ca8a04]" onClick={() => { setEditing(null); setDialogOpen(true); }}>
              <Plus className="h-4 w-4" /> New Note
            </Button>
          </div>
        }
      />

      {/* Summary cards */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Total</span>
              <StickyNote className="h-3.5 w-3.5 text-[#eab308]" />
            </div>
            <div className="mt-1 text-2xl font-bold" style={{ color: OFFICE.text }}>{stats.total}</div>
          </CardContent>
        </Card>
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Pinned</span>
              <Pin className="h-3.5 w-3.5 text-[#0078D4]" />
            </div>
            <div className="mt-1 text-2xl font-bold" style={{ color: OFFICE.text }}>{stats.pinned}</div>
          </CardContent>
        </Card>
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Docked</span>
              <Layout className="h-3.5 w-3.5 text-[#5C2D91]" />
            </div>
            <div className="mt-1 text-2xl font-bold" style={{ color: OFFICE.text }}>{stats.docked}</div>
          </CardContent>
        </Card>
        {stats.byColor.slice(0, 3).map((c) => (
          <Card key={c.color} className="rounded-[4px] border-[#EDEBE9]">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{COLOR_PRESETS[c.color].label}</span>
                <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: COLOR_PRESETS[c.color].dot }} />
              </div>
              <div className="mt-1 text-2xl font-bold" style={{ color: OFFICE.text }}>{c.count}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <Card className="mb-4 rounded-[4px] border-[#EDEBE9]">
        <CardContent className="p-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search notes…" value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-[4px] border-[#EDEBE9] pl-8" />
            </div>
            <Select value={colorFilter} onValueChange={(v: any) => setColorFilter(v)}>
              <SelectTrigger className="w-[140px] rounded-[4px] border-[#EDEBE9]">
                <Filter className="mr-1.5 h-3.5 w-3.5" /><SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="all">All colors</SelectItem>
                {COLOR_KEYS.map((c) => <SelectItem key={c} value={c}>{COLOR_PRESETS[c].label}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex items-center rounded-[4px] border border-[#EDEBE9] p-0.5">
              <button
                type="button"
                onClick={() => setView("grid")}
                className={cn("flex h-7 items-center gap-1 rounded-[3px] px-2 text-xs font-medium transition-colors", view === "grid" ? "bg-[#eab308]/10 text-[#ca8a04]" : "text-muted-foreground hover:text-foreground")}
              >
                <Grid3x3 className="h-3.5 w-3.5" /> Grid
              </button>
              <button
                type="button"
                onClick={() => setView("canvas")}
                className={cn("flex h-7 items-center gap-1 rounded-[3px] px-2 text-xs font-medium transition-colors", view === "canvas" ? "bg-[#eab308]/10 text-[#ca8a04]" : "text-muted-foreground hover:text-foreground")}
              >
                <Layout className="h-3.5 w-3.5" /> Canvas
              </button>
            </div>
            {(search || colorFilter !== "all") && (
              <Button variant="ghost" size="sm" className="rounded-[4px]" onClick={() => { setSearch(""); setColorFilter("all"); }}>
                <X className="h-3.5 w-3.5" /> Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Notes view */}
      {view === "grid" ? (
        <NotesGrid
          notes={filtered}
          onEdit={(n) => { setEditing(n); setDialogOpen(true); }}
          onDelete={handleDelete}
          onTogglePin={handleTogglePin}
          onDuplicate={handleDuplicate}
          onSetColor={handleSetColor}
          onToggleDock={toggleDocked}
          isDocked={isDocked}
        />
      ) : (
        <NotesCanvas
          notes={filtered}
          onUpdate={handleUpdate}
          onBringToFront={handleBringToFront}
          onDelete={handleDelete}
          onTogglePin={handleTogglePin}
          onToggleDock={toggleDocked}
          isDocked={isDocked}
          onSetColor={handleSetColor}
        />
      )}

      {/* Floating pinned notes via portal (rendered when grid view) */}
      {mounted && view === "grid" && (
        <FloatingNotes
          notes={notes.filter((n) => n.pinned && !isDocked(n.id))}
          onUpdate={handleUpdate}
          onBringToFront={handleBringToFront}
          onTogglePin={handleTogglePin}
          onDelete={handleDelete}
          onToggleDock={toggleDocked}
          onSetColor={handleSetColor}
        />
      )}

      {/* Docked minimized circular icons via portal */}
      {mounted && dockedNoteIds.length > 0 && (
        <DockedNoteIcons
          notes={notes.filter((n) => dockedNoteIds.includes(n.id))}
          onRestore={(id) => toggleDocked(id)}
          onSetColor={handleSetColor}
        />
      )}

      {/* Add/Edit dialog */}
      <NoteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSave={handleSave}
        defaultColor={prefs.defaultColor}
      />

      {/* Preferences sheet */}
      <Sheet open={prefsOpen} onOpenChange={setPrefsOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[420px]">
          <SheetHeader>
            <SheetTitle>Sticky Notes preferences</SheetTitle>
            <SheetDescription>Customize default behavior and appearance.</SheetDescription>
          </SheetHeader>
          <PrefsForm prefs={prefs} setPrefs={setPrefs} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

// Need Select import here for the filter
// (Select already imported at top of file)

// ─── Grid view ───────────────────────────────────────────────
function NotesGrid({
  notes, onEdit, onDelete, onTogglePin, onDuplicate, onSetColor, onToggleDock, isDocked,
}: {
  notes: StickyNoteData[];
  onEdit: (n: StickyNoteData) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onDuplicate: (n: StickyNoteData) => void;
  onSetColor: (id: string, c: NoteColor) => void;
  onToggleDock: (id: string) => void;
  isDocked: (id: string) => boolean;
}) {
  if (notes.length === 0) {
    return (
      <Card className="rounded-[4px] border-dashed border-[#EDEBE9]">
        <CardContent className="p-12 text-center">
          <StickyNote className="mx-auto mb-3 h-10 w-12 text-[#eab308]/40" />
          <h3 className="text-base font-semibold" style={{ color: OFFICE.text }}>No notes found</h3>
          <p className="mt-1 text-sm text-muted-foreground">Create your first sticky note to get started.</p>
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <AnimatePresence mode="popLayout">
        {notes.map((n) => (
          <NoteCard
            key={n.id}
            note={n}
            onEdit={() => onEdit(n)}
            onDelete={() => onDelete(n.id)}
            onTogglePin={() => onTogglePin(n.id)}
            onDuplicate={() => onDuplicate(n)}
            onSetColor={(c) => onSetColor(n.id, c)}
            onToggleDock={() => onToggleDock(n.id)}
            docked={isDocked(n.id)}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

function NoteCard({
  note, onEdit, onDelete, onTogglePin, onDuplicate, onSetColor, onToggleDock, docked,
}: {
  note: StickyNoteData;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
  onDuplicate: () => void;
  onSetColor: (c: NoteColor) => void;
  onToggleDock: () => void;
  docked: boolean;
}) {
  const preset = COLOR_PRESETS[note.color];
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 360, damping: 30 }}
      className="group relative"
    >
      <div
        className="relative rounded-[4px] border p-3 shadow-sm transition-shadow hover:shadow-md"
        style={{ backgroundColor: preset.bg, borderColor: preset.border }}
      >
        {/* Pin + actions */}
        <div className="mb-1.5 flex items-start justify-between gap-1">
          <div className="flex items-center gap-1">
            {note.pinned ? (
              <Pin className="h-3.5 w-3.5 fill-current" style={{ color: preset.text }} />
            ) : null}
            <h3 className="text-sm font-bold leading-tight" style={{ color: preset.text }}>
              {note.title}
            </h3>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="rounded-[4px] p-1 opacity-0 transition-opacity hover:bg-black/5 group-hover:opacity-100" style={{ color: preset.text }}>
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-[4px]">
              <DropdownMenuItem onClick={onEdit}><Pencil className="mr-2 h-3.5 w-3.5" /> Edit</DropdownMenuItem>
              <DropdownMenuItem onClick={onTogglePin}><Pin className="mr-2 h-3.5 w-3.5" /> {note.pinned ? "Unpin" : "Pin"}</DropdownMenuItem>
              <DropdownMenuItem onClick={onToggleDock}>
                {docked ? <Maximize className="mr-2 h-3.5 w-3.5" /> : <Minus className="mr-2 h-3.5 w-3.5" />}
                {docked ? "Restore from dock" : "Dock to sidebar"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDuplicate}><Copy className="mr-2 h-3.5 w-3.5" /> Duplicate</DropdownMenuItem>
              <DropdownMenuItem onClick={onDelete} className="text-[#A4262C]"><Trash2 className="mr-2 h-3.5 w-3.5" /> Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Content */}
        <button
          type="button"
          onDoubleClick={onEdit}
          className="block min-h-[80px] w-full cursor-text text-left"
        >
          <p className="whitespace-pre-wrap break-words text-xs leading-relaxed" style={{ color: preset.text }}>
            {note.content || <span className="opacity-50">Empty note — double-click to edit</span>}
          </p>
        </button>

        {/* Footer */}
        <div className="mt-2 flex items-center justify-between border-t pt-1.5" style={{ borderColor: preset.border }}>
          <div className="flex items-center gap-1 text-[10px]" style={{ color: preset.text }}>
            <Clock className="h-2.5 w-2.5" />
            {timeAgo(note.updatedAt)}
          </div>
          <div className="flex items-center gap-0.5">
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={onTogglePin} className="rounded-[3px] p-1 hover:bg-black/5" style={{ color: preset.text }} aria-label="Pin">
                    <Pin className={cn("h-3 w-3", note.pinned && "fill-current")} />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{note.pinned ? "Unpin" : "Pin"}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <ColorPickerMenu color={note.color} onChange={onSetColor} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Color picker menu ───────────────────────────────────────
function ColorPickerMenu({ color, onChange }: { color: NoteColor; onChange: (c: NoteColor) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="rounded-[3px] p-1 hover:bg-black/5" aria-label="Change color">
          <Palette className="h-3 w-3" style={{ color: COLOR_PRESETS[color].text }} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="rounded-[4px]">
        <div className="grid grid-cols-3 gap-1 p-1">
          {COLOR_KEYS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onChange(c)}
              className={cn("flex h-7 w-7 items-center justify-center rounded-[4px] border-2 transition-transform hover:scale-110", color === c ? "border-[#323130]" : "border-transparent")}
              style={{ backgroundColor: COLOR_PRESETS[c].bg }}
              title={COLOR_PRESETS[c].label}
              aria-label={COLOR_PRESETS[c].label}
            >
              {color === c ? <CheckCircle2 className="h-3 w-3" style={{ color: COLOR_PRESETS[c].text }} /> : null}
            </button>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Canvas view ─────────────────────────────────────────────
function NotesCanvas({
  notes, onUpdate, onBringToFront, onDelete, onTogglePin, onToggleDock, isDocked, onSetColor,
}: {
  notes: StickyNoteData[];
  onUpdate: (id: string, patch: Partial<StickyNoteData>) => void;
  onBringToFront: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleDock: (id: string) => void;
  isDocked: (id: string) => boolean;
  onSetColor: (id: string, c: NoteColor) => void;
}) {
  return (
    <div
      className="relative h-[640px] w-full overflow-hidden rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8]"
      style={{
        backgroundImage: "radial-gradient(#EDEBE9 1px, transparent 1px)",
        backgroundSize: "16px 16px",
      }}
    >
      {notes.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          <div className="text-center">
            <Layout className="mx-auto mb-2 h-8 w-8 opacity-40" />
            No notes to display on canvas.
          </div>
        </div>
      ) : (
        notes.map((n) => (
          <CanvasNote
            key={n.id}
            note={n}
            onUpdate={onUpdate}
            onBringToFront={onBringToFront}
            onDelete={onDelete}
            onTogglePin={onTogglePin}
            onToggleDock={onToggleDock}
            docked={isDocked(n.id)}
            onSetColor={onSetColor}
          />
        ))
      )}
    </div>
  );
}

function CanvasNote({
  note, onUpdate, onBringToFront, onDelete, onTogglePin, onToggleDock, docked, onSetColor,
}: {
  note: StickyNoteData;
  onUpdate: (id: string, patch: Partial<StickyNoteData>) => void;
  onBringToFront: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleDock: (id: string) => void;
  docked: boolean;
  onSetColor: (id: string, c: NoteColor) => void;
}) {
  const preset = COLOR_PRESETS[note.color];
  const dragState = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [editingContent, setEditingContent] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (editingContent) return;
    onBringToFront(note.id);
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: note.x,
      origY: note.y,
    };
    const onMove = (ev: MouseEvent) => {
      if (!dragState.current) return;
      const dx = ev.clientX - dragState.current.startX;
      const dy = ev.clientY - dragState.current.startY;
      onUpdate(note.id, {
        x: Math.max(0, dragState.current.origX + dx),
        y: Math.max(0, dragState.current.origY + dy),
      });
    };
    const onUp = () => {
      dragState.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  return (
    <div
      className="absolute rounded-[4px] border shadow-md transition-shadow hover:shadow-lg"
      style={{
        left: note.x,
        top: note.y,
        width: note.width,
        height: note.height,
        backgroundColor: preset.bg,
        borderColor: preset.border,
        zIndex: note.zIndex,
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Drag handle */}
      <div
        className="flex cursor-move items-center justify-between border-b px-2 py-1"
        style={{ borderColor: preset.border, backgroundColor: preset.bgSoft }}
      >
        <div className="flex items-center gap-1">
          <Move className="h-3 w-3" style={{ color: preset.text }} />
          <input
            value={note.title}
            onChange={(e) => onUpdate(note.id, { title: e.target.value })}
            className="bg-transparent text-xs font-bold outline-none"
            style={{ color: preset.text, width: "100%" }}
          />
        </div>
        <div className="flex items-center gap-0.5">
          <button onClick={() => onTogglePin(note.id)} className="rounded-[3px] p-0.5 hover:bg-black/10" style={{ color: preset.text }} aria-label="Pin">
            <Pin className={cn("h-3 w-3", note.pinned && "fill-current")} />
          </button>
          <button onClick={() => onToggleDock(note.id)} className="rounded-[3px] p-0.5 hover:bg-black/10" style={{ color: preset.text }} aria-label="Dock">
            <Minus className="h-3 w-3" />
          </button>
          <button onClick={() => onDelete(note.id)} className="rounded-[3px] p-0.5 hover:bg-black/10" style={{ color: preset.text }} aria-label="Delete">
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Content */}
      <textarea
        value={note.content}
        onChange={(e) => onUpdate(note.id, { content: e.target.value })}
        onFocus={() => setEditingContent(true)}
        onBlur={() => setEditingContent(false)}
        placeholder="Type your note…"
        className="w-full resize-none bg-transparent px-2 py-1.5 text-xs leading-relaxed outline-none"
        style={{ color: preset.text, height: note.height - 50 }}
      />

      {/* Footer */}
      <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between">
        <ColorPickerMenu color={note.color} onChange={(c) => onSetColor(note.id, c)} />
        <span className="text-[9px]" style={{ color: preset.text }}>{timeAgo(note.updatedAt)}</span>
      </div>
    </div>
  );
}

// ─── Floating pinned notes (portal) ──────────────────────────
function FloatingNotes({
  notes, onUpdate, onBringToFront, onTogglePin, onDelete, onToggleDock, onSetColor,
}: {
  notes: StickyNoteData[];
  onUpdate: (id: string, patch: Partial<StickyNoteData>) => void;
  onBringToFront: (id: string) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleDock: (id: string) => void;
  onSetColor: (id: string, c: NoteColor) => void;
}) {
  return createPortal(
    <>
      {notes.map((n) => (
        <FloatingNote
          key={n.id}
          note={n}
          onUpdate={onUpdate}
          onBringToFront={onBringToFront}
          onTogglePin={onTogglePin}
          onDelete={onDelete}
          onToggleDock={onToggleDock}
          onSetColor={onSetColor}
        />
      ))}
    </>,
    document.body
  );
}

function FloatingNote({
  note, onUpdate, onBringToFront, onTogglePin, onDelete, onToggleDock, onSetColor,
}: {
  note: StickyNoteData;
  onUpdate: (id: string, patch: Partial<StickyNoteData>) => void;
  onBringToFront: (id: string) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleDock: (id: string) => void;
  onSetColor: (id: string, c: NoteColor) => void;
}) {
  const preset = COLOR_PRESETS[note.color];
  const [minimized, setMinimized] = useState(false);
  const [pos, setPos] = useState({ x: note.x, y: note.y });
  const dragState = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    if (minimized) return;
    onBringToFront(note.id);
    dragState.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
    const onMove = (ev: MouseEvent) => {
      if (!dragState.current) return;
      const dx = ev.clientX - dragState.current.startX;
      const dy = ev.clientY - dragState.current.startY;
      const newX = Math.max(0, Math.min(window.innerWidth - 200, dragState.current.origX + dx));
      const newY = Math.max(0, Math.min(window.innerHeight - 60, dragState.current.origY + dy));
      setPos({ x: newX, y: newY });

      // Drag-to-dock detection: hovering over #right-sidebar-dock-zone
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
            <button
              type="button"
              onClick={() => setMinimized(false)}
              className="fixed flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-lg transition-transform hover:scale-110"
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
            </button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <div className="max-w-[200px]">
              <div className="text-xs font-semibold">{note.title}</div>
              <div className="mt-0.5 text-[10px] opacity-80">{truncate(note.content, 80)}</div>
              <div className="mt-1 text-[10px] opacity-60">Click to expand</div>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>,
      document.body
    );
  }

  return createPortal(
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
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
          <span className="truncate text-xs font-bold" style={{ color: preset.text }}>{note.title}</span>
        </div>
        <div className="flex items-center gap-0.5">
          <button onClick={() => setMinimized(true)} className="rounded-[3px] p-0.5 hover:bg-black/10" style={{ color: preset.text }} aria-label="Minimize">
            <Minus className="h-3 w-3" />
          </button>
          <button onClick={() => onTogglePin(note.id)} className="rounded-[3px] p-0.5 hover:bg-black/10" style={{ color: preset.text }} aria-label="Unpin">
            <Pin className="h-3 w-3 fill-current" />
          </button>
          <button onClick={() => onToggleDock(note.id)} className="rounded-[3px] p-0.5 hover:bg-black/10" style={{ color: preset.text }} aria-label="Dock">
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
      <div className="flex items-center justify-between border-t px-2 py-1" style={{ borderColor: preset.border }}>
        <ColorPickerMenu color={note.color} onChange={(c) => onSetColor(note.id, c)} />
        <span className="text-[9px]" style={{ color: preset.text }}>{timeAgo(note.updatedAt)}</span>
      </div>
    </motion.div>,
    document.body
  );
}

// ─── Docked note icons (portal) ──────────────────────────────
function DockedNoteIcons({
  notes, onRestore, onSetColor,
}: {
  notes: StickyNoteData[];
  onRestore: (id: string) => void;
  onSetColor: (id: string, c: NoteColor) => void;
}) {
  return createPortal(
    <TooltipProvider delayDuration={200}>
      {notes.map((n) => {
        const preset = COLOR_PRESETS[n.color];
        return (
          <Tooltip key={n.id}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => onRestore(n.id)}
                className="relative flex h-8 w-8 items-center justify-center rounded-[4px] border transition-transform hover:scale-110"
                style={{
                  backgroundColor: preset.bg,
                  borderColor: preset.border,
                }}
                aria-label={`Restore ${n.title}`}
              >
                <StickyNote className="h-4 w-4" style={{ color: preset.text }} />
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-card" style={{ backgroundColor: preset.dot }} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="left">
              <div className="max-w-[220px]">
                <div className="text-xs font-semibold">{n.title}</div>
                <div className="mt-0.5 text-[10px] opacity-80">{truncate(n.content, 80)}</div>
                <div className="mt-1 text-[10px] opacity-60">Click to restore</div>
              </div>
            </TooltipContent>
          </Tooltip>
        );
      })}
    </TooltipProvider>,
    document.body
  );
}

// ─── Note dialog ─────────────────────────────────────────────
function NoteDialog({
  open, onOpenChange, editing, onSave, defaultColor,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: StickyNoteData | null;
  onSave: (data: Partial<StickyNoteData>) => void;
  defaultColor: NoteColor;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [color, setColor] = useState<NoteColor>("yellow");
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(editing?.title || "");
      setContent(editing?.content || "");
      setColor(editing?.color || defaultColor);
      setPinned(editing?.pinned ?? false);
    }
  }, [open, editing, defaultColor]);

  const handleSubmit = () => {
    onSave({ title: title.trim() || "Untitled note", content, color, pinned });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit note" : "New note"}</DialogTitle>
          <DialogDescription>{editing ? "Update your sticky note." : "Create a new sticky note."}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sprint goals" className="rounded-[4px]" autoFocus />
          </div>
          <div>
            <Label className="text-xs">Content</Label>
            <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Type your note…" rows={5} className="rounded-[4px]" />
          </div>
          <div>
            <Label className="text-xs">Color</Label>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_KEYS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn("flex h-8 w-8 items-center justify-center rounded-[4px] border-2 transition-transform hover:scale-110", color === c ? "border-[#323130]" : "border-transparent")}
                  style={{ backgroundColor: COLOR_PRESETS[c].bg }}
                  aria-label={COLOR_PRESETS[c].label}
                >
                  {color === c ? <CheckCircle2 className="h-3.5 w-3.5" style={{ color: COLOR_PRESETS[c].text }} /> : null}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 rounded-[4px] border border-[#EDEBE9] p-2.5">
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="h-4 w-4 accent-[#0078D4]" />
            <span className="text-xs">Pin to top (also floats on screen)</span>
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-[4px]" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="rounded-[4px] bg-[#eab308] hover:bg-[#ca8a04]" onClick={handleSubmit}>
            {editing ? "Save changes" : "Create note"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Preferences form ────────────────────────────────────────
function PrefsForm({ prefs, setPrefs }: { prefs: StickyPrefs; setPrefs: (p: StickyPrefs) => void }) {
  const [local, setLocal] = useState(prefs);
  useEffect(() => setLocal(prefs), [prefs]);
  const update = (k: keyof StickyPrefs, v: any) => setLocal((p) => ({ ...p, [k]: v }));

  return (
    <div className="space-y-4 p-4">
      <div>
        <Label className="text-xs">Default color</Label>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {COLOR_KEYS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => update("defaultColor", c)}
              className={cn("flex h-8 w-8 items-center justify-center rounded-[4px] border-2 transition-transform hover:scale-110", local.defaultColor === c ? "border-[#323130]" : "border-transparent")}
              style={{ backgroundColor: COLOR_PRESETS[c].bg }}
              aria-label={COLOR_PRESETS[c].label}
            >
              {local.defaultColor === c ? <CheckCircle2 className="h-3.5 w-3.5" style={{ color: COLOR_PRESETS[c].text }} /> : null}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-xs">Default view</Label>
        <div className="mt-1 flex items-center rounded-[4px] border border-[#EDEBE9] p-0.5">
          <button
            type="button"
            onClick={() => update("defaultView", "grid")}
            className={cn("flex h-7 flex-1 items-center justify-center gap-1 rounded-[3px] text-xs font-medium", local.defaultView === "grid" ? "bg-[#eab308]/10 text-[#ca8a04]" : "text-muted-foreground")}
          >
            <Grid3x3 className="h-3.5 w-3.5" /> Grid
          </button>
          <button
            type="button"
            onClick={() => update("defaultView", "canvas")}
            className={cn("flex h-7 flex-1 items-center justify-center gap-1 rounded-[3px] text-xs font-medium", local.defaultView === "canvas" ? "bg-[#eab308]/10 text-[#ca8a04]" : "text-muted-foreground")}
          >
            <Layout className="h-3.5 w-3.5" /> Canvas
          </button>
        </div>
      </div>

      <ToggleRow
        icon={<Save className="h-3.5 w-3.5" />}
        label="Autosave"
        description="Automatically save changes (debounced)."
        checked={local.autosave}
        onChange={(v) => update("autosave", v)}
      />

      <div>
        <Label className="text-xs">Autosave delay (ms)</Label>
        <Input
          type="number"
          value={local.autosaveDelayMs}
          onChange={(e) => update("autosaveDelayMs", Number(e.target.value))}
          className="rounded-[4px]"
          disabled={!local.autosave}
        />
        <p className="mt-1 text-[10px] text-muted-foreground">Default is 1200ms — increase if you have many notes.</p>
      </div>

      <ToggleRow
        icon={<Eye className="h-3.5 w-3.5" />}
        label="Show pinned on canvas"
        description="Display pinned notes as floating windows even in grid view."
        checked={local.showOnCanvas}
        onChange={(v) => update("showOnCanvas", v)}
      />

      <ToggleRow
        icon={<AlertCircle className="h-3.5 w-3.5" />}
        label="Confirm before delete"
        description="Show a confirmation dialog when deleting notes."
        checked={local.confirmDelete}
        onChange={(v) => update("confirmDelete", v)}
      />

      <Button
        className="w-full rounded-[4px] bg-[#eab308] hover:bg-[#ca8a04]"
        onClick={() => { setPrefs(local); toast.success("Preferences saved"); }}
      >
        <Save className="mr-1.5 h-4 w-4" /> Save preferences
      </Button>
    </div>
  );
}

function ToggleRow({ icon, label, description, checked, onChange }: { icon: React.ReactNode; label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-[4px] border border-[#EDEBE9] p-3">
      <div className="flex items-start gap-2">
        <span className="mt-0.5 text-muted-foreground">{icon}</span>
        <div>
          <div className="text-sm font-medium" style={{ color: OFFICE.text }}>{label}</div>
          <div className="text-xs text-muted-foreground">{description}</div>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-5 w-9 rounded-full transition-colors", checked ? "bg-[#eab308]" : "bg-[#EDEBE9]")}
      >
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform", checked ? "left-[18px]" : "left-0.5")} />
      </button>
    </div>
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
