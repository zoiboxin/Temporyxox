"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api-client";
import { useAppStore } from "@/stores/app-store";
import { toast } from "sonner";
import { format, isToday, isYesterday, isThisYear } from "date-fns";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import {
  Hash,
  Lock,
  Users as UsersIcon,
  Plus,
  Send,
  Smile,
  Paperclip,
  Search,
  PanelRightClose,
  PanelRightOpen,
  Circle,
  Pin,
  UserCircle2,
} from "lucide-react";

// ----------------------------------------------------------------------
// Types
// ----------------------------------------------------------------------
interface ChannelItem {
  id: string;
  name: string;
  type: "public" | "private" | "direct";
  description?: string | null;
  topic?: string | null;
  createdAt: string;
  lastMessage?: {
    id: string;
    content: string;
    createdAt: string;
    userId?: string | null;
    type?: string;
    user?: { id: string; name: string; avatarUrl?: string | null };
  } | null;
  messageCount: number;
  memberCount: number;
}

interface ChatUser {
  id: string;
  name: string;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
}

interface MessageItem {
  id: string;
  channelId: string;
  userId?: string | null;
  content: string;
  type: "text" | "system" | "file";
  edited?: boolean;
  createdAt: string;
  user?: ChatUser | null;
}

interface ChannelDetail {
  item: {
    id: string;
    name: string;
    type: "public" | "private" | "direct";
    description?: string | null;
    topic?: string | null;
    createdAt: string;
    messageCount: number;
    memberCount: number;
    members: Array<{
      id: string;
      name: string;
      firstName?: string | null;
      lastName?: string | null;
      avatarUrl?: string | null;
      jobTitle?: string | null;
    }>;
    pinned: MessageItem[];
  };
}

interface TypingUser {
  userId: string;
  name: string;
}

interface PresenceUser {
  id: string;
  name: string;
  avatarUrl?: string;
}

const COLLOR_PURPLE = "#6264A7";

// ----------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------
function initials(name?: string | null) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function fmtTime(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  return format(date, "h:mm a");
}

function fmtDay(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  if (isThisYear(date)) return format(date, "MMM d");
  return format(date, "MMM d, yyyy");
}

const AVATAR_COLORS = [
  "#6264A7",
  "#0078D4",
  "#107C10",
  "#D83B01",
  "#5C2D91",
  "#008575",
  "#C239B3",
  "#CA5010",
];
function stringToColor(s: string): string {
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = s.charCodeAt(i) + ((hash << 5) - hash);
    hash |= 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// ----------------------------------------------------------------------
// Component
// ----------------------------------------------------------------------
export function CollaborationModule() {
  const user = useAppStore((s) => s.user);
  const queryClient = useQueryClient();

  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [extraMessages, setExtraMessages] = useState<MessageItem[]>([]);
  const [draft, setDraft] = useState("");
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [presence, setPresence] = useState<PresenceUser[]>([]);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [unreadMap, setUnreadMap] = useState<Record<string, number>>({});

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastTypingEmitRef = useRef<number>(0);

  // ------------------------------------------------------------------
  // Data: channels
  // ------------------------------------------------------------------
  const channelsQuery = useQuery({
    queryKey: ["collaboration", "channels"],
    queryFn: () =>
      api.get<{ items: ChannelItem[] }>("/api/collaboration/channels"),
    staleTime: 30_000,
  });

  const channels = channelsQuery.data?.items || [];

  // Derived active channel id: explicit selection OR first channel when none selected
  const activeChannelId =
    selectedChannelId ||
    (channels.length > 0 ? channels[0].id : null);

  // ------------------------------------------------------------------
  // Data: messages (server-persisted)
  // ------------------------------------------------------------------
  const messagesQuery = useQuery({
    queryKey: ["collaboration", "messages", activeChannelId],
    queryFn: () =>
      api.get<{ items: MessageItem[]; channel: any }>(
        `/api/collaboration/messages?channelId=${activeChannelId}&limit=50`
      ),
    enabled: !!activeChannelId,
    staleTime: 0,
  });

  // ------------------------------------------------------------------
  // Data: channel detail (right panel)
  // ------------------------------------------------------------------
  const detailQuery = useQuery({
    queryKey: ["collaboration", "channel", activeChannelId],
    queryFn: () =>
      api.get<ChannelDetail>(`/api/collaboration/channels/${activeChannelId}`),
    enabled: !!activeChannelId && rightPanelOpen,
    staleTime: 30_000,
  });

  // ------------------------------------------------------------------
  // Reset extra messages when active channel changes — handled inside
  // handleSelectChannel (see below) to avoid setState-in-effect.
  // ------------------------------------------------------------------

  // ------------------------------------------------------------------
  // Socket lifecycle (no setState synchronously in body — only in callbacks)
  // ------------------------------------------------------------------
  useEffect(() => {
    if (!user) return;
    const sock = io("/?XTransformPort=3003", {
      path: "/",
      transports: ["polling", "websocket"],
      upgrade: true,
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000,
    });
    socketRef.current = sock;

    sock.on("connect", () => setIsConnected(true));
    sock.on("disconnect", () => setIsConnected(false));
    sock.on("connect_error", () => setIsConnected(false));

    return () => {
      sock.removeAllListeners();
      sock.disconnect();
      socketRef.current = null;
    };
  }, [user]);

  // ------------------------------------------------------------------
  // Real-time message + presence handlers (re-bind on active channel)
  // ------------------------------------------------------------------
  useEffect(() => {
    const sock = socketRef.current;
    if (!sock || !user || !activeChannelId) return;

    const joinPayload = {
      userId: user.id,
      name: user.name,
      email: user.email,
      tenantId: user.tenantId,
      avatarUrl: user.avatarUrl,
      channelId: activeChannelId,
    };

    if (isConnected) {
      sock.emit("join", joinPayload);
      sock.emit("channel:select", { channelId: activeChannelId });
    }

    const onJoined = (data: { channelId: string }) => {
      if (data.channelId === activeChannelId) {
        queryClient.invalidateQueries({
          queryKey: ["collaboration", "channel", activeChannelId],
        });
      }
    };
    const onLeft = (data: { channelId: string; user: PresenceUser }) => {
      setPresence((prev) => prev.filter((u) => u.id !== data.user.id));
    };
    const onPresence = (data: {
      channelId: string;
      online: number;
      users: PresenceUser[];
    }) => {
      if (data.channelId === activeChannelId) {
        setPresence(data.users);
      }
    };

    const onNewMessage = (msg: MessageItem) => {
      if (msg.channelId === activeChannelId) {
        setExtraMessages((prev) =>
          prev.find((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
      } else {
        setUnreadMap((prev) => ({
          ...prev,
          [msg.channelId]: (prev[msg.channelId] || 0) + 1,
        }));
      }
      queryClient.invalidateQueries({
        queryKey: ["collaboration", "channels"],
      });
    };

    const onTyping = (data: {
      channelId: string;
      typing: TypingUser[];
    }) => {
      if (data.channelId === activeChannelId) {
        setTypingUsers(data.typing.filter((t) => t.userId !== user.id));
      }
    };

    const onDeleted = (data: { channelId: string; messageId: string }) => {
      if (data.channelId === activeChannelId) {
        setExtraMessages((prev) =>
          prev.filter((m) => m.id !== data.messageId)
        );
      }
    };

    sock.on("user:joined", onJoined);
    sock.on("user:left", onLeft);
    sock.on("presence:update", onPresence);
    sock.on("message:new", onNewMessage);
    sock.on("typing:update", onTyping);
    sock.on("message:deleted", onDeleted);

    return () => {
      sock.off("user:joined", onJoined);
      sock.off("user:left", onLeft);
      sock.off("presence:update", onPresence);
      sock.off("message:new", onNewMessage);
      sock.off("typing:update", onTyping);
      sock.off("message:deleted", onDeleted);
    };
  }, [isConnected, user, activeChannelId, queryClient]);

  // ------------------------------------------------------------------
  // Clear unread for active channel + reset extra messages when switching
  // ------------------------------------------------------------------
  const handleSelectChannel = useCallback((id: string) => {
    setSelectedChannelId(id);
    setExtraMessages([]);
    setTypingUsers([]);
    setPresence([]);
    setUnreadMap((prev) => (prev[id] ? { ...prev, [id]: 0 } : prev));
  }, []);

  // ------------------------------------------------------------------
  // Merge server messages with extras (real-time), dedupe, sort.
  // No setState-in-effect needed: extras accumulate but are deduped
  // here by id, and extras are cleared on channel switch.
  // ------------------------------------------------------------------
  const messages = useMemo(() => {
    const server = messagesQuery.data?.items || [];
    const merged = [...server, ...extraMessages];
    const seen = new Set<string>();
    const unique = merged.filter((m) => {
      if (seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    });
    unique.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    return unique;
  }, [messagesQuery.data, extraMessages]);

  // ------------------------------------------------------------------
  // Auto-scroll to bottom on new message
  // ------------------------------------------------------------------
  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "auto",
      block: "end",
    });
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      const t = setTimeout(() => scrollToBottom(false), 30);
      return () => clearTimeout(t);
    }
  }, [messages.length, scrollToBottom]);

  // ------------------------------------------------------------------
  // Send message mutation
  // ------------------------------------------------------------------
  const sendMessageMutation = useMutation({
    mutationFn: (vars: { channelId: string; content: string }) =>
      api.post<{ item: MessageItem }>("/api/collaboration/messages", vars),
    onSuccess: (res) => {
      const msg = res.item;
      // Append to extras immediately for snappy UI (server will refresh
      // it via query too; dedupe keeps it tidy).
      setExtraMessages((prev) =>
        prev.find((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
      const sock = socketRef.current;
      if (sock && user) {
        sock.emit("message", {
          channelId: msg.channelId,
          userId: msg.user?.id || user.id,
          name: msg.user?.name || user.name,
          avatarUrl: msg.user?.avatarUrl || user.avatarUrl,
          content: msg.content,
          type: msg.type,
          id: msg.id,
          createdAt: msg.createdAt,
        });
        sock.emit("typing", {
          channelId: msg.channelId,
          userId: user.id,
          name: user.name,
          isTyping: false,
        });
      }
      queryClient.invalidateQueries({
        queryKey: ["collaboration", "channels"],
      });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to send message");
    },
  });

  // ------------------------------------------------------------------
  // Create channel mutation
  // ------------------------------------------------------------------
  const createChannelMutation = useMutation({
    mutationFn: (vars: {
      name: string;
      type?: string;
      description?: string;
      topic?: string;
    }) =>
      api.post<{ item: ChannelItem }>("/api/collaboration/channels", vars),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["collaboration", "channels"],
      });
      toast.success(`Channel #${res.item.name} created`);
      handleSelectChannel(res.item.id);
      setCreateOpen(false);
    },
    onError: (err: ApiError | any) => {
      toast.error(err?.message || "Failed to create channel");
    },
  });

  // ------------------------------------------------------------------
  // Send message
  // ------------------------------------------------------------------
  const handleSend = useCallback(() => {
    const content = draft.trim();
    if (!content || !activeChannelId) return;
    setDraft("");
    sendMessageMutation.mutate({
      channelId: activeChannelId,
      content,
    });
  }, [draft, activeChannelId, sendMessageMutation]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    } else {
      const now = Date.now();
      const sock = socketRef.current;
      if (
        now - lastTypingEmitRef.current > 1500 &&
        sock &&
        user &&
        activeChannelId
      ) {
        sock.emit("typing", {
          channelId: activeChannelId,
          userId: user.id,
          name: user.name,
          isTyping: true,
        });
        lastTypingEmitRef.current = now;
      }
    }
  };

  // ------------------------------------------------------------------
  // Derived values
  // ------------------------------------------------------------------
  const filteredChannels = useMemo(() => {
    if (!search.trim()) return channels;
    const q = search.toLowerCase();
    return channels.filter((c) => c.name.toLowerCase().includes(q));
  }, [channels, search]);

  const activeChannel = channels.find((c) => c.id === activeChannelId) || null;
  const channelDetail = detailQuery.data?.item || null;

  // Group messages by day for date separators
  const groupedMessages = useMemo(() => {
    const groups: Array<{ day: string; items: MessageItem[] }> = [];
    for (const m of messages) {
      const dayKey = fmtDay(m.createdAt);
      const last = groups[groups.length - 1];
      if (last && last.day === dayKey) last.items.push(m);
      else groups.push({ day: dayKey, items: [m] });
    }
    return groups;
  }, [messages]);

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------
  return (
    <div className="flex h-full flex-col bg-background">
      {/* Module header bar */}
      <div
        className="flex h-10 shrink-0 items-center justify-between border-b px-4"
        style={{
          borderColor: "rgba(98,100,167,0.18)",
          backgroundColor: "rgba(98,100,167,0.06)",
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="flex h-5 w-5 items-center justify-center rounded-[4px]"
            style={{ backgroundColor: COLLOR_PURPLE }}
          >
            <Hash className="h-3 w-3 text-white" />
          </span>
          <span className="text-sm font-semibold">Collaboration</span>
          <Badge
            className="rounded-[4px] px-1.5 py-0 text-[9px]"
            style={{
              backgroundColor: `${COLLOR_PURPLE}1a`,
              color: COLLOR_PURPLE,
            }}
          >
            Live
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <ConnectionBadge connected={isConnected} />
          <Button
            variant="ghost"
            size="sm"
            className="h-7 rounded-[4px] px-2 text-xs"
            onClick={() => setRightPanelOpen((v) => !v)}
          >
            {rightPanelOpen ? (
              <PanelRightClose className="mr-1 h-3.5 w-3.5" />
            ) : (
              <PanelRightOpen className="mr-1 h-3.5 w-3.5" />
            )}
            {rightPanelOpen ? "Hide" : "Info"}
          </Button>
        </div>
      </div>

      {/* Body: 3 columns */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* ---------- Left sidebar ---------- */}
        <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-card sm:flex">
          <div className="border-b border-border p-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search channels"
                className="h-8 rounded-[4px] pl-8 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-3 pb-1 pt-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Channels
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 rounded-[4px]"
              onClick={() => setCreateOpen(true)}
              title="Create channel"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-2 pb-3">
            {channelsQuery.isLoading ? (
              <div className="space-y-1.5 p-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 rounded-[4px]" />
                ))}
              </div>
            ) : filteredChannels.length === 0 ? (
              <div className="px-2 py-8 text-center text-xs text-muted-foreground">
                No channels found
              </div>
            ) : (
              filteredChannels.map((c) => {
                const active = c.id === activeChannelId;
                const unread = unreadMap[c.id] || 0;
                const ChannelIcon =
                  c.type === "private"
                    ? Lock
                    : c.type === "direct"
                    ? UserCircle2
                    : Hash;
                return (
                  <button
                    key={c.id}
                    onClick={() => handleSelectChannel(c.id)}
                    className={`group mb-0.5 flex w-full items-center gap-2 rounded-[4px] px-2 py-1.5 text-left text-sm transition-colors ${
                      active
                        ? "bg-[#6264A7]/15 text-foreground"
                        : "text-foreground/80 hover:bg-accent"
                    }`}
                  >
                    <ChannelIcon
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      style={active ? { color: COLLOR_PURPLE } : undefined}
                    />
                    <span className={`truncate ${active ? "font-semibold" : ""}`}>
                      {c.name}
                    </span>
                    {unread > 0 && (
                      <Badge
                        className="ml-auto rounded-[4px] px-1.5 py-0 text-[9px] font-bold"
                        style={{
                          backgroundColor: COLLOR_PURPLE,
                          color: "white",
                        }}
                      >
                        {unread > 99 ? "99+" : unread}
                      </Badge>
                    )}
                    {!unread && c.lastMessage && !active && (
                      <span className="ml-auto text-[10px] text-muted-foreground">
                        {fmtTime(c.lastMessage.createdAt)}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Create button bottom */}
          <div className="border-t border-border p-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start rounded-[4px] text-xs"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="mr-2 h-3.5 w-3.5" />
              Create channel
            </Button>
          </div>
        </aside>

        {/* ---------- Main chat area ---------- */}
        <section className="flex min-w-0 flex-1 flex-col bg-background">
          {/* Channel header */}
          <header className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
            <div className="flex min-w-0 items-center gap-2">
              {activeChannel ? (
                <>
                  {activeChannel.type === "private" ? (
                    <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                  ) : activeChannel.type === "direct" ? (
                    <UserCircle2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <Hash className="h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className="truncate text-sm font-semibold">
                    {activeChannel.name}
                  </span>
                  {activeChannel.topic && (
                    <>
                      <span className="mx-1 hidden text-muted-foreground sm:inline">
                        |
                      </span>
                      <span className="hidden truncate text-xs text-muted-foreground sm:inline">
                        {activeChannel.topic}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <span className="text-sm text-muted-foreground">
                  Select a channel
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {activeChannel && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <UsersIcon className="h-3.5 w-3.5" />
                  <span>{activeChannel.memberCount || 0}</span>
                  {presence.length > 0 && (
                    <span
                      className="ml-1 flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[10px]"
                      style={{
                        backgroundColor: "rgba(16,124,16,0.1)",
                        color: "#107C10",
                      }}
                    >
                      <Circle className="h-2 w-2 fill-current" />
                      {presence.length} online
                    </span>
                  )}
                </div>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-[4px] sm:hidden"
                onClick={() => setRightPanelOpen((v) => !v)}
              >
                {rightPanelOpen ? (
                  <PanelRightClose className="h-4 w-4" />
                ) : (
                  <PanelRightOpen className="h-4 w-4" />
                )}
              </Button>
            </div>
          </header>

          {/* Messages */}
          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-2 py-2 sm:px-4">
            {messagesQuery.isLoading ? (
              <div className="space-y-3 p-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-32 rounded-[4px]" />
                      <Skeleton className="h-4 w-3/4 rounded-[4px]" />
                      <Skeleton className="h-4 w-1/2 rounded-[4px]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : messagesQuery.isError ? (
              <div className="flex h-full items-center justify-center p-8">
                <div className="text-center">
                  <p className="text-sm font-medium text-destructive">
                    Failed to load messages
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 rounded-[4px]"
                    onClick={() => messagesQuery.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              </div>
            ) : messages.length === 0 ? (
              <EmptyChannelState
                channelName={activeChannel?.name || ""}
                topic={activeChannel?.topic || null}
              />
            ) : (
              <div className="space-y-1">
                {groupedMessages.map((group) => (
                  <div key={group.day}>
                    <DayDivider label={group.day} />
                    {group.items.map((m, idx) => {
                      const prev = group.items[idx - 1];
                      const isGrouped =
                        prev &&
                        prev.userId === m.userId &&
                        prev.type !== "system" &&
                        m.type !== "system" &&
                        new Date(m.createdAt).getTime() -
                          new Date(prev.createdAt).getTime() <
                          5 * 60 * 1000;
                      return (
                        <MessageRow
                          key={m.id}
                          message={m}
                          isOwn={!!m.user && m.user.id === user?.id}
                          grouped={!!isGrouped}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Typing indicator */}
          <div className="h-5 shrink-0 px-4">
            {typingUsers.length > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-0.5">
                  <TypingDot delay="0ms" />
                  <TypingDot delay="150ms" />
                  <TypingDot delay="300ms" />
                </span>
                <span>
                  {typingUsers.length === 1
                    ? `${typingUsers[0].name} is typing…`
                    : `${typingUsers
                        .slice(0, 2)
                        .map((t) => t.name)
                        .join(", ")} are typing…`}
                </span>
              </div>
            )}
          </div>

          {/* Message input */}
          <div className="shrink-0 border-t border-border p-3">
            {activeChannel ? (
              <div className="rounded-[4px] border border-border bg-card focus-within:ring-1 focus-within:ring-ring">
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`Message #${activeChannel.name}`}
                  className="min-h-[44px] max-h-32 resize-none border-0 bg-transparent px-3 py-2.5 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                  rows={1}
                />
                <div className="flex items-center justify-between border-t border-border px-2 py-1.5">
                  <div className="flex items-center gap-0.5">
                    <TooltipProvider delayDuration={300}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-[4px]"
                            type="button"
                            onClick={() => toast.info("Emoji picker coming soon")}
                          >
                            <Smile className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top">Emoji</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <TooltipProvider delayDuration={300}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-[4px]"
                            type="button"
                            onClick={() => toast.info("File uploads coming soon")}
                          >
                            <Paperclip className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top">Attach file</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="hidden text-[10px] text-muted-foreground sm:inline">
                      <kbd className="rounded-[4px] border border-border bg-muted px-1 py-0.5">
                        Enter
                      </kbd>{" "}
                      to send ·{" "}
                      <kbd className="rounded-[4px] border border-border bg-muted px-1 py-0.5">
                        Shift+Enter
                      </kbd>{" "}
                      for newline
                    </span>
                    <Button
                      size="sm"
                      className="h-7 rounded-[4px] px-3 text-xs"
                      style={{ backgroundColor: COLLOR_PURPLE }}
                      disabled={
                        !draft.trim() || sendMessageMutation.isPending
                      }
                      onClick={handleSend}
                    >
                      <Send className="mr-1 h-3.5 w-3.5" />
                      Send
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-[4px] border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                Select or create a channel to start chatting
              </div>
            )}
          </div>
        </section>

        {/* ---------- Right panel ---------- */}
        {rightPanelOpen && activeChannelId && (
          <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto scrollbar-thin border-l border-border bg-card xl:flex">
            {detailQuery.isLoading ? (
              <div className="space-y-3 p-4">
                <Skeleton className="h-6 w-24 rounded-[4px]" />
                <Skeleton className="h-16 w-full rounded-[4px]" />
                <Skeleton className="h-6 w-20 rounded-[4px]" />
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-[4px]" />
                ))}
              </div>
            ) : detailQuery.isError ? (
              <div className="p-4 text-xs text-muted-foreground">
                Failed to load channel info
              </div>
            ) : channelDetail ? (
              <RightPanel detail={channelDetail} />
            ) : null}
          </aside>
        )}
      </div>

      {/* Create channel dialog (remount on open to reset form state) */}
      <CreateChannelDialog
        key={createOpen ? "open" : "closed"}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreate={(vals) => createChannelMutation.mutate(vals)}
        isPending={createChannelMutation.isPending}
      />
    </div>
  );
}

// ----------------------------------------------------------------------
// Subcomponents
// ----------------------------------------------------------------------
function ConnectionBadge({ connected }: { connected: boolean }) {
  return (
    <span
      className="flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-[10px] font-medium"
      style={{
        backgroundColor: connected
          ? "rgba(16,124,16,0.1)"
          : "rgba(216,59,1,0.1)",
        color: connected ? "#107C10" : "#D83B01",
      }}
    >
      <Circle className="h-2 w-2 fill-current" />
      {connected ? "Connected" : "Disconnected"}
    </span>
  );
}

function TypingDot({ delay }: { delay: string }) {
  return (
    <span
      className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground"
      style={{ animationDelay: delay }}
    />
  );
}

function DayDivider({ label }: { label: string }) {
  return (
    <div className="my-2 flex items-center gap-2">
      <div className="h-px flex-1 bg-border" />
      <span className="rounded-[4px] bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
        {label}
      </span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}

function MessageRow({
  message,
  isOwn,
  grouped,
}: {
  message: MessageItem;
  isOwn: boolean;
  grouped: boolean;
}) {
  if (message.type === "system") {
    return (
      <div className="my-1.5 flex justify-center">
        <span className="rounded-[4px] bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
          {message.content}
        </span>
      </div>
    );
  }

  const u = message.user;
  const displayName = u?.name || "Unknown";

  return (
    <div
      className={`group relative flex gap-2.5 rounded-[4px] px-2 py-1 hover:bg-accent/40 ${
        grouped ? "py-0.5" : "mt-1.5"
      }`}
    >
      <div className="w-9 shrink-0">
        {grouped ? (
          <span className="hidden pt-1 text-[9px] text-muted-foreground group-hover:block">
            {fmtTime(message.createdAt)}
          </span>
        ) : (
          <Avatar className="h-9 w-9 rounded-full">
            {u?.avatarUrl ? (
              <AvatarImage src={u.avatarUrl} alt={displayName} />
            ) : null}
            <AvatarFallback
              className="rounded-full text-[11px] font-semibold"
              style={{
                backgroundColor: stringToColor(displayName),
                color: "#fff",
              }}
            >
              {initials(displayName)}
            </AvatarFallback>
          </Avatar>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {!grouped && (
          <div className="flex items-baseline gap-2">
            <span
              className="text-sm font-semibold"
              style={isOwn ? { color: COLLOR_PURPLE } : undefined}
            >
              {displayName}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {fmtTime(message.createdAt)}
            </span>
          </div>
        )}
        <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
          {message.content}
          {message.edited && (
            <span className="ml-1 text-[10px] text-muted-foreground">
              (edited)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyChannelState({
  channelName,
  topic,
}: {
  channelName: string;
  topic: string | null;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
      <div
        className="flex h-14 w-14 items-center justify-center rounded-[4px]"
        style={{ backgroundColor: `${COLLOR_PURPLE}1a` }}
      >
        <Hash className="h-7 w-7" style={{ color: COLLOR_PURPLE }} />
      </div>
      <h3 className="mt-4 text-base font-semibold">
        Welcome to #{channelName}
      </h3>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">
        {topic
          ? `This channel is for: ${topic}.`
          : "This is the beginning of the conversation. Say hi to start the discussion!"}
      </p>
    </div>
  );
}

function RightPanel({ detail }: { detail: ChannelDetail["item"] }) {
  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Header */}
      <div>
        <div className="flex items-center gap-1.5">
          {detail.type === "private" ? (
            <Lock className="h-4 w-4 text-muted-foreground" />
          ) : detail.type === "direct" ? (
            <UserCircle2 className="h-4 w-4 text-muted-foreground" />
          ) : (
            <Hash className="h-4 w-4 text-muted-foreground" />
          )}
          <span className="text-sm font-semibold">{detail.name}</span>
        </div>
        {detail.topic && (
          <p className="mt-1.5 text-xs text-muted-foreground">{detail.topic}</p>
        )}
        {detail.description && (
          <p className="mt-1 text-xs text-muted-foreground">
            {detail.description}
          </p>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-[4px] border border-border bg-background p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Members
          </div>
          <div className="mt-0.5 text-base font-semibold">
            {detail.memberCount}
          </div>
        </div>
        <div className="rounded-[4px] border border-border bg-background p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Messages
          </div>
          <div className="mt-0.5 text-base font-semibold">
            {detail.messageCount}
          </div>
        </div>
      </div>

      {/* Pinned messages */}
      {detail.pinned.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Pin className="h-3 w-3" />
            Pinned
          </div>
          <div className="space-y-1.5">
            {detail.pinned.map((p) => (
              <div
                key={p.id}
                className="rounded-[4px] border border-border bg-background p-2"
              >
                <div className="text-[10px] text-muted-foreground">
                  {p.user?.name || "System"}
                </div>
                <div className="text-xs text-foreground">{p.content}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Members */}
      <div>
        <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <UsersIcon className="h-3 w-3" />
          Members ({detail.members.length})
        </div>
        <div className="space-y-1">
          {detail.members.slice(0, 12).map((m) => (
            <div
              key={m.id}
              className="flex items-center gap-2 rounded-[4px] px-1.5 py-1.5 hover:bg-accent/40"
            >
              <Avatar className="h-7 w-7 rounded-full">
                {m.avatarUrl ? (
                  <AvatarImage src={m.avatarUrl} alt={m.name} />
                ) : null}
                <AvatarFallback
                  className="rounded-full text-[10px] font-semibold text-white"
                  style={{ backgroundColor: stringToColor(m.name) }}
                >
                  {initials(m.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium">{m.name}</div>
                {m.jobTitle && (
                  <div className="truncate text-[10px] text-muted-foreground">
                    {m.jobTitle}
                  </div>
                )}
              </div>
            </div>
          ))}
          {detail.members.length > 12 && (
            <div className="px-1.5 pt-1 text-[10px] text-muted-foreground">
              +{detail.members.length - 12} more
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CreateChannelDialog({
  open,
  onOpenChange,
  onCreate,
  isPending,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreate: (vals: {
    name: string;
    type: string;
    description?: string;
    topic?: string;
  }) => void;
  isPending: boolean;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState("public");
  const [description, setDescription] = useState("");
  const [topic, setTopic] = useState("");

  const submit = () => {
    if (!name.trim()) {
      toast.error("Channel name is required");
      return;
    }
    onCreate({
      name: name.trim(),
      type,
      description: description.trim() || undefined,
      topic: topic.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Create a channel</DialogTitle>
          <DialogDescription className="text-xs">
            Channels are where your team communicates. They're best organized
            around a topic — e.g. #marketing.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="space-y-1.5">
            <Label className="text-xs">Name</Label>
            <div className="flex items-center gap-1.5">
              <Hash className="h-4 w-4 text-muted-foreground" />
              <Input
                value={name}
                onChange={(e) =>
                  setName(
                    e.target.value
                      .toLowerCase()
                      .replace(/\s+/g, "-")
                      .replace(/[^a-z0-9-_]/g, "")
                  )
                }
                placeholder="e.g. marketing"
                className="rounded-[4px]"
                autoFocus
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                <SelectItem value="public">
                  <span className="flex items-center gap-2">
                    <Hash className="h-3.5 w-3.5" /> Public — anyone in workspace
                  </span>
                </SelectItem>
                <SelectItem value="private">
                  <span className="flex items-center gap-2">
                    <Lock className="h-3.5 w-3.5" /> Private — invite only
                  </span>
                </SelectItem>
                <SelectItem value="direct">
                  <span className="flex items-center gap-2">
                    <UserCircle2 className="h-3.5 w-3.5" /> Direct message
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Topic (optional)</Label>
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="What is this channel about?"
              className="rounded-[4px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Description (optional)</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a longer description…"
              className="min-h-[60px] rounded-[4px]"
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-[4px]"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="rounded-[4px]"
            style={{ backgroundColor: COLLOR_PURPLE }}
            disabled={isPending || !name.trim()}
            onClick={submit}
          >
            {isPending ? "Creating…" : "Create channel"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
