// OryxOS Messaging Miniservice — real-time chat relay over socket.io
// Port: 3003 (CRITICAL — must match the XTransformPort in the frontend)
// Path: "/" (CRITICAL — Caddy gateway requires this)

import { createServer } from "http";
import { Server } from "socket.io";

const httpServer = createServer();
const io = new Server(httpServer, {
  // DO NOT change the path — Caddy uses it to forward to this port
  path: "/",
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// ---------------------------------------------------------------
// Types
// ---------------------------------------------------------------
interface OnlineUser {
  id: string; // user id from main app
  socketId: string;
  name: string;
  email?: string;
  tenantId: string;
  avatarUrl?: string;
  channels: Set<string>;
}

interface TypingState {
  userId: string;
  name: string;
  channelId: string;
  expiresAt: number;
}

interface InFlightMessage {
  id: string;
  channelId: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  content: string;
  type: "text" | "system" | "file";
  createdAt: string;
}

// ---------------------------------------------------------------
// In-memory state (the main app's API persists to the DB; this
// service only handles real-time fan-out)
// ---------------------------------------------------------------
const onlineBySocket = new Map<string, OnlineUser>();
const typingMap = new Map<string, TypingState>(); // key: `${channelId}:${userId}`

const TYPING_TTL_MS = 4000;
const TYPING_SWEEP_INTERVAL_MS = 2000;

const genId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function channelsKey(channelId: string) {
  return `channel:${channelId}`;
}

function listUsersInChannel(channelId: string): OnlineUser[] {
  return Array.from(onlineBySocket.values()).filter((u) =>
    u.channels.has(channelId)
  );
}

function broadcastOnlineCount(channelId: string) {
  const users = listUsersInChannel(channelId).map((u) => ({
    id: u.id,
    name: u.name,
    avatarUrl: u.avatarUrl,
  }));
  io.to(channelsKey(channelId)).emit("presence:update", {
    channelId,
    online: users.length,
    users,
  });
}

function clearTyping(channelId: string, userId: string) {
  const key = `${channelId}:${userId}`;
  const state = typingMap.get(key);
  if (!state) return;
  typingMap.delete(key);
  io.to(channelsKey(channelId)).emit("typing:update", {
    channelId,
    typing: currentTypingUsers(channelId),
  });
}

function currentTypingUsers(channelId: string) {
  const now = Date.now();
  return Array.from(typingMap.values())
    .filter((t) => t.channelId === channelId && t.expiresAt > now)
    .map((t) => ({ userId: t.userId, name: t.name }));
}

// Periodic sweep of expired typing indicators
setInterval(() => {
  const now = Date.now();
  const expiredChannels = new Set<string>();
  for (const [key, state] of typingMap.entries()) {
    if (state.expiresAt <= now) {
      typingMap.delete(key);
      expiredChannels.add(state.channelId);
    }
  }
  for (const ch of expiredChannels) {
    io.to(channelsKey(ch)).emit("typing:update", {
      channelId: ch,
      typing: currentTypingUsers(ch),
    });
  }
}, TYPING_SWEEP_INTERVAL_MS);

// ---------------------------------------------------------------
// Connection lifecycle
// ---------------------------------------------------------------
io.on("connection", (socket) => {
  console.log(`[messaging] connected: ${socket.id}`);
  onlineBySocket.set(socket.id, {
    id: "",
    socketId: socket.id,
    name: "guest",
    tenantId: "",
    channels: new Set(),
  });

  // ---- Join (associate socket with a user identity + channels) ----
  socket.on(
    "join",
    (data: {
      userId: string;
      name: string;
      email?: string;
      tenantId: string;
      avatarUrl?: string;
      channelId?: string;
      channels?: string[];
    }) => {
      const u = onlineBySocket.get(socket.id);
      if (!u) return;
      u.id = data.userId;
      u.name = data.name;
      u.email = data.email;
      u.tenantId = data.tenantId;
      u.avatarUrl = data.avatarUrl;

      const channelsToJoin = data.channels && data.channels.length
        ? data.channels
        : data.channelId
        ? [data.channelId]
        : [];

      for (const channelId of channelsToJoin) {
        u.channels.add(channelId);
        socket.join(channelsKey(channelId));
      }

      // Notify channel members that a user joined (only for the targeted channel)
      if (data.channelId) {
        io.to(channelsKey(data.channelId)).emit("user:joined", {
          channelId: data.channelId,
          user: {
            id: u.id,
            name: u.name,
            avatarUrl: u.avatarUrl,
          },
        });
        broadcastOnlineCount(data.channelId);
      }

      // Confirm to the client
      socket.emit("joined", {
        channels: Array.from(u.channels),
        onlineByChannel: Array.from(u.channels).map((c) => ({
          channelId: c,
          online: listUsersInChannel(c).length,
        })),
      });

      console.log(
        `[messaging] ${u.name} (${u.id}) joined channels: ${channelsToJoin.join(", ")}`
      );
    }
  );

  // ---- Switch active channel (used by the UI to manage presence) ----
  socket.on("channel:select", (data: { channelId: string }) => {
    const u = onlineBySocket.get(socket.id);
    if (!u || !u.id) return;
    if (!u.channels.has(data.channelId)) {
      u.channels.add(data.channelId);
      socket.join(channelsKey(data.channelId));
      broadcastOnlineCount(data.channelId);
    }
    socket.emit("channel:selected", { channelId: data.channelId });
  });

  // ---- New message (relay to channel; main app persists) ----
  socket.on(
    "message",
    (data: {
      channelId: string;
      userId: string;
      name: string;
      avatarUrl?: string;
      content: string;
      type?: "text" | "system" | "file";
      createdAt?: string;
      id?: string;
    }) => {
      const u = onlineBySocket.get(socket.id);
      if (!u) return;
      if (!data.channelId || !data.content) return;

      const msg: InFlightMessage = {
        id: data.id || genId(),
        channelId: data.channelId,
        userId: data.userId,
        name: data.name,
        avatarUrl: data.avatarUrl,
        content: data.content,
        type: data.type || "text",
        createdAt: data.createdAt || new Date().toISOString(),
      };

      // Clear this user's typing state in this channel
      clearTyping(data.channelId, data.userId);

      io.to(channelsKey(data.channelId)).emit("message:new", msg);
      console.log(
        `[messaging] message in #${data.channelId} from ${data.name}: ${data.content.slice(0, 80)}`
      );
    }
  );

  // ---- Message delete ----
  socket.on(
    "message:delete",
    (data: { channelId: string; messageId: string }) => {
      if (!data.channelId || !data.messageId) return;
      io.to(channelsKey(data.channelId)).emit("message:deleted", {
        channelId: data.channelId,
        messageId: data.messageId,
      });
      console.log(
        `[messaging] message ${data.messageId} deleted in #${data.channelId}`
      );
    }
  );

  // ---- Typing indicator ----
  socket.on(
    "typing",
    (data: { channelId: string; userId: string; name: string; isTyping: boolean }) => {
      if (!data.channelId || !data.userId) return;
      const key = `${data.channelId}:${data.userId}`;
      if (data.isTyping) {
        typingMap.set(key, {
          userId: data.userId,
          name: data.name,
          channelId: data.channelId,
          expiresAt: Date.now() + TYPING_TTL_MS,
        });
      } else {
        typingMap.delete(key);
      }
      // Throttle broadcast a bit by always emitting current state
      io.to(channelsKey(data.channelId)).emit("typing:update", {
        channelId: data.channelId,
        typing: currentTypingUsers(data.channelId),
      });
    }
  );

  // ---- Leave a channel ----
  socket.on("channel:leave", (data: { channelId: string }) => {
    const u = onlineBySocket.get(socket.id);
    if (!u) return;
    u.channels.delete(data.channelId);
    socket.leave(channelsKey(data.channelId));
    broadcastOnlineCount(data.channelId);
  });

  // ---- Disconnect ----
  socket.on("disconnect", () => {
    const u = onlineBySocket.get(socket.id);
    if (u) {
      // Clear typing in all channels the user was active in
      for (const channelId of u.channels) {
        clearTyping(channelId, u.id);
        io.to(channelsKey(channelId)).emit("user:left", {
          channelId,
          user: { id: u.id, name: u.name, avatarUrl: u.avatarUrl },
        });
        broadcastOnlineCount(channelId);
      }
      console.log(
        `[messaging] disconnected: ${u.name || "guest"} (${socket.id})`
      );
    } else {
      console.log(`[messaging] disconnected: ${socket.id}`);
    }
    onlineBySocket.delete(socket.id);
  });

  socket.on("error", (err: any) => {
    console.error(`[messaging] socket error (${socket.id}):`, err);
  });
});

// ---------------------------------------------------------------
// Boot + graceful shutdown
// ---------------------------------------------------------------
const PORT = 3003;
httpServer.listen(PORT, () => {
  console.log(`[messaging] OryxOS messaging service running on port ${PORT}`);
  console.log(`[messaging] socket.io path: /`);
});

process.on("SIGTERM", () => {
  console.log("[messaging] received SIGTERM, shutting down...");
  io.close(() => {
    httpServer.close(() => {
      console.log("[messaging] server closed");
      process.exit(0);
    });
  });
});

process.on("SIGINT", () => {
  console.log("[messaging] received SIGINT, shutting down...");
  io.close(() => {
    httpServer.close(() => {
      console.log("[messaging] server closed");
      process.exit(0);
    });
  });
});

process.on("uncaughtException", (err) => {
  console.error("[messaging] uncaughtException:", err);
});
process.on("unhandledRejection", (err) => {
  console.error("[messaging] unhandledRejection:", err);
});
