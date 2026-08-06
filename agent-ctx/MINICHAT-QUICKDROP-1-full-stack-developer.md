# MINICHAT-QUICKDROP-1 — full-stack-developer

## Task
Build (1) Facebook-style MiniChatSystem component that lives in the RightSidebar, and (2) a floating draggable QuickDrop panel that can be docked into the RightSidebar via HTML5 drag-and-drop.

## Work Log

### Task 1 — MiniChatSystem (`src/components/oryxos/dashboard/mini-chat.tsx`)
- Created a brand-new client component (~672 lines) using `createPortal` for floating chatboxes.
- **Icon** in the RightSidebar uses `MessageCircle` (Collab purple `#6264A7`) with an unread-badge count.
- Clicking the icon toggles a **user list modal** (fixed bottom-right, `z-[9998]`):
  - Header bar (Collab-purple) with title + close button
  - Search input filtering by name / email / role
  - Scrollable list (`scrollbar-thin`) of 12 mock users
  - Each row: avatar (initials colored by user.color), name, role, online status dot (green `#107C10` / gray `#A19F9D`), and an open-chat indicator dot
- Clicking a user opens a **mini chatbox** rendered in `ChatBoxStack`:
  - Multiple chatboxes stack horizontally at bottom-right (`z-[9999]`)
  - Each chatbox 280px wide; header (colored by user.color) shows avatar + name + "Active now/Offline" + unread badge + minimize + close
  - Messages area (240px tall, auto-scroll to bottom) — user msgs right-aligned with Office-blue bubble, others left-aligned with bordered bubble
  - Empty state: avatar + "Start a conversation with {firstName}"
  - Input row with text field + Send button; Enter sends (Shift+Enter reserved)
  - **Minimize** collapses the body via `AnimatePresence` height animation; click header to restore
  - **Mock reply** after 1–2 s with a random phrase from `REPLY_PHRASES`
- Animations via `framer-motion` (spring), avatars via shadcn `Avatar`, icons via `lucide-react`.

### Task 1 wiring — `right-sidebar.tsx`
- Removed unused `MessageSquare` import.
- Added `import { MiniChatSystem } from "@/components/oryxos/dashboard/mini-chat"`.
- Replaced the old simple "Messaging" icon block with `<MiniChatSystem />`.
- Kept existing docked QuickDrop, StickyNotes, and System Notifications icons.

### Task 2 — QuickDropFloatingPanel (`src/components/oryxos/modules/quickdrop/quickdrop-floating-panel.tsx`)
- New ~503-line client component using `createPortal(document.body)`.
- **Hidden when docked** (`quickDropDocked === true` from `useAppStore`) — the RightSidebar already renders the docked icon and handles dropping.
- **Collapsed state**: small emerald (`#10B981`) circular floating button (bottom-right, `z-[9998]`) with item-count badge → click to expand.
- **Expanded state**:
  - Emerald header that is **HTML5 draggable** (`onDragStart` sets `text/dock-type: quickdrop` in dataTransfer, drag-end clears `dragging` ring highlight)
  - Header also has minimize, dock (`PanelRight` icon → `setQuickDropDocked(true)`), and close buttons + item-count badge
  - Body lists the last 5 items with type icon, title (or content preview), pinned indicator, type tag, copy-count, optional "Open" link for `link` items, and a copy button (with `Check` confirmation for 1.5 s)
  - Empty state with emerald Zap icon
  - Footer: "Add new" emerald button → opens `AddItemDialog` (shadcn Dialog with type Select, title Input, content Textarea; calls `addItem()` on the `useQuickDropStore`)
  - Hint line: "Drag header to right sidebar → dock"
- Uses `useQuickDropStore` for data (auto-hydrates on mount), `useAppStore` for dock state.
- Position bottom-right with `z-[9998]` (just below chat boxes at 9999).

### Task 2 wiring — `dashboard-shell.tsx`
- Added `import { QuickDropFloatingPanel } from "@/components/oryxos/modules/quickdrop/quickdrop-floating-panel"`.
- Rendered `<QuickDropFloatingPanel />` immediately after `<RightSidebar />`, gated by `isModuleEnabled("quickdrop")`.

## Verification
- `bun run lint`: **0 errors, 0 warnings** ✓
- `curl http://localhost:3000/`: **HTTP 200** ✓
- Dev server stable (no compile errors in `dev.log`) ✓

## Files
- **NEW** `src/components/oryxos/dashboard/mini-chat.tsx` (672 lines)
- **NEW** `src/components/oryxos/modules/quickdrop/quickdrop-floating-panel.tsx` (503 lines)
- **EDITED** `src/components/oryxos/dashboard/right-sidebar.tsx` — replaced `MessageSquare` button with `<MiniChatSystem />`; removed unused import.
- **EDITED** `src/components/oryxos/dashboard/dashboard-shell.tsx` — imported + rendered `<QuickDropFloatingPanel />` after `<RightSidebar />`.

## Stage Summary
Mini-chat and floating QuickDrop are now first-class citizens of the RightSidebar experience. Chat supports multiple simultaneous Facebook-style chatboxes with mock replies, search, online status, and minimize/close. The QuickDrop panel is fully draggable: drop its header on the right sidebar dock zone to call `setQuickDropDocked(true)`; clicking the docked icon in the RightSidebar restores the floating panel. All animations use framer-motion, all icons come from lucide-react, and the entire UI follows the Office 365 4px-radius + emerald/`#6264A7` accent palette.
