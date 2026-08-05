"use client";

import { create } from "zustand";

// ============================================================
// QuickDrop — Clipboard & snippets manager store
// ============================================================
// Manual localStorage sync (NOT using zustand persist middleware).
// Keys:
//   - oryxos-quickdrop-items: array of QuickDropItem
// ============================================================

export type QuickDropItemType =
  | "text"
  | "code"
  | "link"
  | "image"
  | "file"
  | "note";

export interface QuickDropItem {
  id: string;
  type: QuickDropItemType;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  copyCount: number;
  createdAt: number;
  updatedAt: number;
  color?: string;
  meta?: Record<string, string>;
}

export type QuickDropFilter = QuickDropItemType | "all";
export type QuickDropSortBy = "recent" | "oldest" | "copied" | "pinned";

interface QuickDropState {
  items: QuickDropItem[];
  filter: QuickDropFilter;
  search: string;
  sortBy: QuickDropSortBy;
  hydrated: boolean;

  // actions
  addItem: (input: Partial<QuickDropItem> & { type: QuickDropItemType; content: string }) => QuickDropItem;
  updateItem: (id: string, patch: Partial<QuickDropItem>) => void;
  deleteItem: (id: string) => void;
  togglePin: (id: string) => void;
  incrementCopy: (id: string) => void;
  setFilter: (f: QuickDropFilter) => void;
  setSearch: (s: string) => void;
  setSortBy: (s: QuickDropSortBy) => void;
  hydrate: () => void;
  clearAll: () => void;
}

export const MAX_ITEMS = 10;
const STORAGE_KEY = "oryxos-quickdrop-items";

// ─── Persistence helpers ─────────────────────────────────────
function loadFromStorage(): QuickDropItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is QuickDropItem =>
      x && typeof x.id === "string" && typeof x.content === "string"
    );
  } catch {
    return [];
  }
}

function saveToStorage(items: QuickDropItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

function makeId(): string {
  return `qd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// ─── Seed mock data (used only when no localStorage entries) ───
function seedItems(): QuickDropItem[] {
  const now = Date.now();
  return [
    {
      id: makeId(),
      type: "code",
      title: "Debounce hook (TS)",
      content:
        "function useDebounce<T>(value: T, delay = 300): T {\n  const [v, setV] = useState(value);\n  useEffect(() => {\n    const t = setTimeout(() => setV(value), delay);\n    return () => clearTimeout(t);\n  }, [value, delay]);\n  return v;\n}",
      tags: ["react", "typescript", "hook"],
      pinned: true,
      copyCount: 12,
      createdAt: now - 1000 * 60 * 60 * 24 * 2,
      updatedAt: now - 1000 * 60 * 60 * 24 * 2,
      color: "#0078D4",
    },
    {
      id: makeId(),
      type: "link",
      title: "OryxOS Docs",
      content: "https://docs.oryxos.io/getting-started",
      tags: ["docs", "internal"],
      pinned: false,
      copyCount: 5,
      createdAt: now - 1000 * 60 * 60 * 5,
      updatedAt: now - 1000 * 60 * 60 * 5,
      color: "#107C10",
    },
    {
      id: makeId(),
      type: "text",
      title: "Sprint retro notes",
      content:
        "Went well: shipping speed, design polish.\nImprove: review queue depth, on-call rotation.\nAction: ship dark mode next sprint.",
      tags: ["meeting", "retro"],
      pinned: false,
      copyCount: 2,
      createdAt: now - 1000 * 60 * 60 * 24,
      updatedAt: now - 1000 * 60 * 60 * 24,
      color: "#605E5C",
    },
    {
      id: makeId(),
      type: "note",
      title: "Idea — QuickDrop AI tags",
      content:
        "Auto-suggest tags from content using a tiny on-device model. Pin frequently-used tags to top.",
      tags: ["idea", "product"],
      pinned: true,
      copyCount: 1,
      createdAt: now - 1000 * 60 * 30,
      updatedAt: now - 1000 * 60 * 30,
      color: "#5C2D91",
    },
    {
      id: makeId(),
      type: "code",
      title: "SQL: top customers",
      content:
        "SELECT c.name, SUM(o.total) AS revenue\nFROM customers c\nJOIN orders o ON o.customer_id = c.id\nWHERE o.status = 'paid'\nGROUP BY c.name\nORDER BY revenue DESC\nLIMIT 10;",
      tags: ["sql", "analytics"],
      pinned: false,
      copyCount: 7,
      createdAt: now - 1000 * 60 * 60 * 8,
      updatedAt: now - 1000 * 60 * 60 * 8,
      color: "#D83B01",
    },
  ];
}

// ─── Store ────────────────────────────────────────────────────
export const useQuickDropStore = create<QuickDropState>((set, get) => ({
  items: [],
  filter: "all",
  search: "",
  sortBy: "recent",
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    let items = loadFromStorage();
    if (items.length === 0) {
      items = seedItems();
      saveToStorage(items);
    }
    set({ items, hydrated: true });
  },

  addItem: (input) => {
    const now = Date.now();
    const item: QuickDropItem = {
      id: makeId(),
      type: input.type,
      title: input.title?.trim() || defaultTitleForType(input.type),
      content: input.content,
      tags: input.tags && input.tags.length ? input.tags : defaultTagsForType(input.type),
      pinned: input.pinned ?? false,
      copyCount: 0,
      createdAt: now,
      updatedAt: now,
      color: input.color || defaultColorForType(input.type),
      meta: input.meta,
    };
    let next = [item, ...get().items];
    // FIFO enforcement — pinned items survive eviction
    if (next.length > MAX_ITEMS) {
      next = enforceFifo(next);
    }
    saveToStorage(next);
    set({ items: next });
    return item;
  },

  updateItem: (id, patch) => {
    const next = get().items.map((it) =>
      it.id === id ? { ...it, ...patch, updatedAt: Date.now() } : it
    );
    saveToStorage(next);
    set({ items: next });
  },

  deleteItem: (id) => {
    const next = get().items.filter((it) => it.id !== id);
    saveToStorage(next);
    set({ items: next });
  },

  togglePin: (id) => {
    const next = get().items.map((it) =>
      it.id === id ? { ...it, pinned: !it.pinned, updatedAt: Date.now() } : it
    );
    saveToStorage(next);
    set({ items: next });
  },

  incrementCopy: (id) => {
    const next = get().items.map((it) =>
      it.id === id
        ? { ...it, copyCount: it.copyCount + 1, updatedAt: Date.now() }
        : it
    );
    saveToStorage(next);
    set({ items: next });
  },

  setFilter: (filter) => set({ filter }),
  setSearch: (search) => set({ search }),
  setSortBy: (sortBy) => set({ sortBy }),

  clearAll: () => {
    saveToStorage([]);
    set({ items: [] });
  },
}));

// ─── Helpers ──────────────────────────────────────────────────
function enforceFifo(items: QuickDropItem[]): QuickDropItem[] {
  // Always keep pinned. Then keep newest non-pinned until MAX_ITEMS.
  const pinned = items.filter((i) => i.pinned);
  const nonPinned = items.filter((i) => !i.pinned);
  const keep = MAX_ITEMS - pinned.length;
  if (keep <= 0) return pinned.slice(0, MAX_ITEMS);
  return [...pinned, ...nonPinned.slice(0, keep)];
}

export function defaultTitleForType(type: QuickDropItemType): string {
  switch (type) {
    case "code": return "Untitled snippet";
    case "link": return "Untitled link";
    case "image": return "Untitled image";
    case "file": return "Untitled file";
    case "note": return "Untitled note";
    default: return "Untitled";
  }
}

export function defaultTagsForType(type: QuickDropItemType): string[] {
  switch (type) {
    case "code": return ["snippet"];
    case "link": return ["bookmark"];
    case "image": return ["image"];
    case "file": return ["file"];
    case "note": return ["note"];
    default: return [];
  }
}

export function defaultColorForType(type: QuickDropItemType): string {
  switch (type) {
    case "text": return "#605E5C";
    case "code": return "#0078D4";
    case "link": return "#107C10";
    case "image": return "#5C2D91";
    case "file": return "#D83B01";
    case "note": return "#FFB900";
    default: return "#605E5C";
  }
}

// ─── Selectors ────────────────────────────────────────────────
export function selectVisibleItems(state: QuickDropState): QuickDropItem[] {
  let list = state.items.slice();
  if (state.filter !== "all") {
    list = list.filter((i) => i.type === state.filter);
  }
  if (state.search.trim()) {
    const q = state.search.toLowerCase();
    list = list.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.content.toLowerCase().includes(q) ||
        i.tags.some((t) => t.toLowerCase().includes(q))
    );
  }
  switch (state.sortBy) {
    case "recent":
      list.sort((a, b) => b.createdAt - a.createdAt);
      break;
    case "oldest":
      list.sort((a, b) => a.createdAt - b.createdAt);
      break;
    case "copied":
      list.sort((a, b) => b.copyCount - a.copyCount);
      break;
    case "pinned":
      list.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt);
      break;
  }
  return list;
}
