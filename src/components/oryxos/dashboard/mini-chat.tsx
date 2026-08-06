"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  MessageCircle,
  X,
  Minus,
  Search,
  Send,
  Smile,
  Paperclip,
  Phone,
  Video,
  Circle,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────
interface MockUser {
  id: string;
  name: string;
  role: string;
  online: boolean;
  lastActive: string;
  unread: number;
}

interface ChatMessage {
  id: string;
  fromMe: boolean;
  text: string;
  at: number;
}

interface OpenChat {
  userId: string;
  messages: ChatMessage[];
  minimized: boolean;
}

// ─── Mock data ────────────────────────────────────────────────
const MOCK_USERS: MockUser[] = [
  { id: "u1", name: "Aisha Khan", role: "Product Manager", online: true, lastActive: "now", unread: 2 },
  { id: "u2", name: "Bilal Rahman", role: "Backend Engineer", online: true, lastActive: "now", unread: 0 },
  { id: "u3", name: "Chen Wei", role: "UX Designer", online: true, lastActive: "now", unread: 5 },
  { id: "u4", name: "Diego Santos", role: "QA Lead", online: false, lastActive: "12m ago", unread: 0 },
  { id: "u5", name: "Elena Petrova", role: "DevOps", online: true, lastActive: "now", unread: 0 },
  { id: "u6", name: "Farouk Idris", role: "Frontend Engineer", online: false, lastActive: "1h ago", unread: 0 },
  { id: "u7", name: "Grace Mwangi", role: "Data Analyst", online: true, lastActive: "now", unread: 0 },
  { id: "u8", name: "Hiroshi Tanaka", role: "Mobile Dev", online: false, lastActive: "3h ago", unread: 0 },
  { id: "u9", name: "Ivan Sokolov", role: "Security", online: true, lastActive: "now", unread: 0 },
  { id: "u10", name: "Jamal Edwards", role: "Sales", online: true, lastActive: "now", unread: 1 },
  { id: "u11", name: "Kavya Nair", role: "HR", online: false, lastActive: "yesterday", unread: 0 },
  { id: "u12", name: "Liam O'Connor", role: "Support", online: true, lastActive: "now", unread: 0 },
];

const AUTO_REPLIES = [
  "Got it, thanks!",
  "Sure, I'll take a look shortly.",
  "Sounds good — let me check with the team.",
  "👍 on it.",
  "Can we sync after standup?",
  "I'll send the file over in a sec.",
  "Hmm, let me think about that.",
  "Yes, that works for me.",
  "Could you share the link again?",
  "Thanks for the heads up!",
];

const initialMessagesFor = (userId: string): ChatMessage[] => {
  const u = MOCK_USERS.find((x) => x.id === userId);
  if (!u) return [];
  return [
    {
      id: `m_${userId}_1`,
      fromMe: false,
      text: `Hey — quick question on the ${u.role.split(" ")[0].toLowerCase()} side.`,
      at: Date.now() - 1000 * 60 * 12,
    },
    {
      id: `m_${userId}_2`,
      fromMe: true,
      text: "Sure, what's up?",
      at: Date.now() - 1000 * 60 * 11,
    },
    {
      id: `m_${userId}_3`,
      fromMe: false,
      text: "Are you free for a 10-min sync later today?",
      at: Date.now() - 1000 * 60 * 10,
    },
  ];
};

// ─── Component ────────────────────────────────────────────────
export function MiniChatSystem() {
  const [mounted, setMounted] = useState(false);
  const [userListOpen, setUserListOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [openChats, setOpenChats] = useState<OpenChat[]>([]);

  useEffect(() => setMounted(true), []);

  const totalUnread = MOCK_USERS.reduce((s, u) => s + u.unread, 0);

  const filteredUsers = MOCK_USERS.filter((u) =>
    !search ||
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  const openChat = (user: MockUser) => {
    setUserListOpen(false);
    setSearch("");
    setOpenChats((prev) => {
      if (prev.some((c) => c.userId === user.id)) return prev;
      const next = [...prev, { userId: user.id, messages: initialMessagesFor(user.id), minimized: false }];
      return next.slice(-3); // limit to 3 open chatboxes side-by-side
    });
  };

  const closeChat = (userId: string) => {
    setOpenChats((prev) => prev.filter((c) => c.userId !== userId));
  };

  const toggleMinimize = (userId: string) => {
    setOpenChats((prev) =>
      prev.map((c) => (c.userId === userId ? { ...c, minimized: !c.minimized } : c))
    );
  };

  const sendMessage = (userId: string, text: string) => {
    if (!text.trim()) return;
    const msg: ChatMessage = {
      id: `m_${Date.now()}`,
      fromMe: true,
      text: text.trim(),
      at: Date.now(),
    };
    setOpenChats((prev) =>
      prev.map((c) =>
        c.userId === userId
          ? { ...c, messages: [...c.messages, msg], minimized: false }
          : c
      )
    );
    // Mock auto-reply
    const delay = 1000 + Math.random() * 1000;
    setTimeout(() => {
      const reply: ChatMessage = {
        id: `r_${Date.now()}`,
        fromMe: false,
        text: AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)],
        at: Date.now(),
      };
      setOpenChats((prev) =>
        prev.map((c) =>
          c.userId === userId ? { ...c, messages: [...c.messages, reply] } : c
        )
      );
    }, delay);
  };

  if (!mounted) return null;

  return (
    <>
      {/* Trigger button — rendered by parent right-sidebar */}
      <button
        type="button"
        onClick={() => setUserListOpen((v) => !v)}
        title="Messages"
        aria-label="Messages"
        className="relative flex h-8 w-8 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <MessageCircle className="h-[18px] w-[18px]" />
        {totalUnread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#A4262C] px-1 text-[9px] font-bold text-white">
            {totalUnread > 9 ? "9+" : totalUnread}
          </span>
        ) : null}
      </button>

      {/* User list modal */}
      <AnimatePresence>
        {userListOpen && (
          <UserListModal
            search={search}
            setSearch={setSearch}
            users={filteredUsers}
            onPick={openChat}
            onClose={() => setUserListOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Floating chatboxes via portal */}
      {mounted && (
        <ChatboxStack
          openChats={openChats}
          onSend={sendMessage}
          onClose={closeChat}
          onToggleMin={toggleMinimize}
        />
      )}
    </>
  );
}

// ─── User list modal ──────────────────────────────────────────
function UserListModal({
  search,
  setSearch,
  users,
  onPick,
  onClose,
}: {
  search: string;
  setSearch: (s: string) => void;
  users: MockUser[];
  onPick: (u: MockUser) => void;
  onClose: () => void;
}) {
  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] flex items-end justify-end p-4 sm:p-6"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/20" />
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 360, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-[400px] overflow-hidden rounded-[4px] border border-[#EDEBE9] bg-card shadow-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EDEBE9] bg-[#0078D4] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            <h3 className="text-sm font-semibold">Messages</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[4px] p-1 transition-colors hover:bg-white/15"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <div className="border-b border-[#EDEBE9] p-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              placeholder="Search people…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-[4px] border-[#EDEBE9] pl-8"
            />
          </div>
        </div>

        {/* User list */}
        <div className="max-h-[420px] overflow-y-auto p-1.5">
          {users.length === 0 ? (
            <div className="px-3 py-8 text-center text-sm text-muted-foreground">
              No people found.
            </div>
          ) : (
            users.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onPick(u)}
                className="flex w-full items-center gap-3 rounded-[4px] px-2.5 py-2 text-left transition-colors hover:bg-[#FAF9F8]"
              >
                <div className="relative">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback
                      className="rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundColor: avatarColor(u.id) }}
                    >
                      {initials(u.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card",
                      u.online ? "bg-[#107C10]" : "bg-[#605E5C]"
                    )}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium" style={{ color: "#323130" }}>
                      {u.name}
                    </span>
                    {u.unread > 0 ? (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#A4262C] px-1 text-[10px] font-bold text-white">
                        {u.unread}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <span className="truncate">{u.role}</span>
                    <span>·</span>
                    <span className="shrink-0">{u.online ? "online" : u.lastActive}</span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="border-t border-[#EDEBE9] bg-[#FAF9F8] px-3 py-2 text-[11px] text-muted-foreground">
          {MOCK_USERS.filter((u) => u.online).length} online · {MOCK_USERS.length} total
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}

// ─── Chatbox stack ────────────────────────────────────────────
function ChatboxStack({
  openChats,
  onSend,
  onClose,
  onToggleMin,
}: {
  openChats: OpenChat[];
  onSend: (userId: string, text: string) => void;
  onClose: (userId: string) => void;
  onToggleMin: (userId: string) => void;
}) {
  return createPortal(
    <div className="fixed bottom-0 right-12 z-[110] flex items-end gap-3">
      {openChats.map((c) => {
        const user = MOCK_USERS.find((u) => u.id === c.userId);
        if (!user) return null;
        return (
          <Chatbox
            key={c.userId}
            user={user}
            chat={c}
            onSend={(text) => onSend(c.userId, text)}
            onClose={() => onClose(c.userId)}
            onToggleMin={() => onToggleMin(c.userId)}
          />
        );
      })}
    </div>,
    document.body
  );
}

function Chatbox({
  user,
  chat,
  onSend,
  onClose,
  onToggleMin,
}: {
  user: MockUser;
  chat: OpenChat;
  onSend: (text: string) => void;
  onClose: () => void;
  onToggleMin: () => void;
}) {
  const [text, setText] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bodyRef.current && !chat.minimized) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [chat.messages, chat.minimized]);

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text);
    setText("");
  };

  if (chat.minimized) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        className="flex w-64 items-center gap-2 rounded-t-[4px] border border-[#EDEBE9] border-b-0 bg-card px-3 py-2 shadow-lg"
      >
        <button
          type="button"
          onClick={onToggleMin}
          className="flex flex-1 items-center gap-2 text-left"
        >
          <div className="relative">
            <Avatar className="h-7 w-7">
              <AvatarFallback
                className="rounded-full text-[10px] font-bold text-white"
                style={{ backgroundColor: avatarColor(user.id) }}
              >
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <span
              className={cn(
                "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card",
                user.online ? "bg-[#107C10]" : "bg-[#605E5C]"
              )}
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold" style={{ color: "#323130" }}>
              {user.name}
            </div>
            <div className="truncate text-[10px] text-muted-foreground">
              {user.online ? "Active now" : user.lastActive}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-[4px] p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label="Close chat"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 360, damping: 30 }}
      className="flex w-72 flex-col rounded-t-[4px] border border-[#EDEBE9] border-b-0 bg-card shadow-xl"
      style={{ height: 380 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#EDEBE9] bg-[#0078D4] px-3 py-2 text-white">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="relative">
            <Avatar className="h-7 w-7">
              <AvatarFallback
                className="rounded-full text-[10px] font-bold"
                style={{ backgroundColor: "rgba(255,255,255,0.25)" }}
              >
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <span
              className={cn(
                "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0078D4]",
                user.online ? "bg-[#107C10]" : "bg-[#605E5C]"
              )}
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold">{user.name}</div>
            <div className="truncate text-[10px] opacity-80">{user.role}</div>
          </div>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            className="rounded-[4px] p-1 transition-colors hover:bg-white/15"
            title="Voice call"
            aria-label="Voice call"
          >
            <Phone className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className="rounded-[4px] p-1 transition-colors hover:bg-white/15"
            title="Video call"
            aria-label="Video call"
          >
            <Video className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMin}
            className="rounded-[4px] p-1 transition-colors hover:bg-white/15"
            title="Minimize"
            aria-label="Minimize"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[4px] p-1 transition-colors hover:bg-white/15"
            title="Close"
            aria-label="Close"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={bodyRef}
        className="flex-1 space-y-2 overflow-y-auto bg-[#FAF9F8] p-3"
      >
        {chat.messages.map((m) => (
          <div
            key={m.id}
            className={cn("flex", m.fromMe ? "justify-end" : "justify-start")}
          >
            <div
              className={cn(
                "max-w-[80%] rounded-[4px] px-2.5 py-1.5 text-xs",
                m.fromMe
                  ? "bg-[#0078D4] text-white"
                  : "border border-[#EDEBE9] bg-card text-[#323130]"
              )}
            >
              <div className="whitespace-pre-wrap break-words">{m.text}</div>
              <div
                className={cn(
                  "mt-0.5 text-[9px]",
                  m.fromMe ? "text-white/70" : "text-muted-foreground"
                )}
              >
                {new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Composer */}
      <div className="border-t border-[#EDEBE9] p-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toast.info("Attachments coming soon")}
            className="rounded-[4px] p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Attach"
          >
            <Paperclip className="h-4 w-4" />
          </button>
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type a message…"
            className="h-8 rounded-[4px] border-[#EDEBE9] text-xs"
          />
          <button
            type="button"
            onClick={() => toast.info("Emoji picker coming soon")}
            className="rounded-[4px] p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Emoji"
          >
            <Smile className="h-4 w-4" />
          </button>
          <Button
            type="button"
            size="sm"
            onClick={handleSend}
            disabled={!text.trim()}
            className="h-8 shrink-0 rounded-[4px] bg-[#0078D4] px-2 hover:bg-[#0078D4]/90"
            aria-label="Send"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────
function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const AVATAR_COLORS = ["#0078D4", "#107C10", "#5C2D91", "#D83B01", "#008575", "#6264A7", "#A4262C", "#FFB900"];
function avatarColor(id: string): string {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

// Re-export for callers that want to compose their own trigger UI
export { Circle as MiniChatDot };
