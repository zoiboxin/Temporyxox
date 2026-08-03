// OryxOS Notification Miniservice — HTTP REST service for notifications
// Port: 3001 (CRITICAL — gateway routes /api?XTransformPort=3001 to this)

const PORT = 3001;
const startedAt = Date.now();

// ---------------------------------------------------------------
// In-memory store (for demo). Production would push to push/email/webhook.
// ---------------------------------------------------------------
interface NotificationRecord {
  id: string;
  userId?: string;
  tenantId?: string;
  type: string; // info | success | warning | error | message | task | system
  title: string;
  body?: string;
  link?: string;
  createdAt: string;
}

const notifications: NotificationRecord[] = [];
const counters: Record<string, number> = {
  total: 0,
  info: 0,
  success: 0,
  warning: 0,
  error: 0,
  message: 0,
  task: 0,
  system: 0,
};

const genId = () =>
  `ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

// ---------------------------------------------------------------
// CORS + JSON helpers
// ---------------------------------------------------------------
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Content-Type": "application/json",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders,
  });
}

function log(level: "info" | "warn" | "error", msg: string, meta?: any) {
  const ts = new Date().toISOString();
  const line = `[notification][${ts}][${level.toUpperCase()}] ${msg}${
    meta ? " " + JSON.stringify(meta) : ""
  }`;
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

// ---------------------------------------------------------------
// Routes
// ---------------------------------------------------------------
const server = Bun.serve({
  port: PORT,
  fetch(req) {
    const url = new URL(req.url);
    const { pathname } = url;
    const method = req.method.toUpperCase();

    // CORS preflight
    if (method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    // Health
    if (pathname === "/health" && method === "GET") {
      return json({
        status: "ok",
        service: "notification",
        uptime: Math.floor((Date.now() - startedAt) / 1000),
        version: "1.0.0",
        port: PORT,
      });
    }

    // Stats
    if (pathname === "/stats" && method === "GET") {
      return json({
        total: counters.total,
        byType: Object.fromEntries(
          Object.entries(counters).filter(([k]) => k !== "total")
        ),
        last24h: notifications.filter(
          (n) => Date.now() - new Date(n.createdAt).getTime() < 86400000
        ).length,
        uptime: Math.floor((Date.now() - startedAt) / 1000),
      });
    }

    // Notify
    if (pathname === "/notify" && method === "POST") {
      return handleNotify(req);
    }

    // Recent (debug endpoint)
    if (pathname === "/recent" && method === "GET") {
      const limit = Math.min(Number(url.searchParams.get("limit") || "50"), 200);
      return json({
        items: notifications.slice(-limit).reverse(),
        total: notifications.length,
      });
    }

    // Root
    if (pathname === "/" && method === "GET") {
      return json({
        name: "OryxOS Notification Service",
        version: "1.0.0",
        endpoints: ["/health", "/stats", "/notify", "/recent"],
      });
    }

    return json({ error: "Not Found", path: pathname }, 404);
  },
  error(err) {
    log("error", "server error", { message: err.message });
    return json({ error: "Internal Server Error" }, 500);
  },
});

async function handleNotify(req: Request): Promise<Response> {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const { userId, tenantId, type, title, body: msgBody, link } = body || {};
  if (!title || typeof title !== "string") {
    return json({ error: "title is required" }, 400);
  }

  const safeType = ["info", "success", "warning", "error", "message", "task", "system"]
    .includes(type)
    ? type
    : "info";

  const record: NotificationRecord = {
    id: genId(),
    userId: userId || undefined,
    tenantId: tenantId || undefined,
    type: safeType,
    title: String(title).slice(0, 200),
    body: msgBody ? String(msgBody).slice(0, 2000) : undefined,
    link: link ? String(link).slice(0, 500) : undefined,
    createdAt: new Date().toISOString(),
  };

  notifications.push(record);
  if (notifications.length > 5000) notifications.splice(0, 1000);
  counters.total += 1;
  counters[safeType] = (counters[safeType] || 0) + 1;

  log("info", `notification:${safeType}`, {
    id: record.id,
    userId: record.userId,
    title: record.title,
  });

  // In a production system we'd dispatch to FCM/APNS/email/webhook here.
  // For demo we just log + return success.

  return json({ ok: true, id: record.id, createdAt: record.createdAt }, 201);
}

// ---------------------------------------------------------------
// Graceful shutdown
// ---------------------------------------------------------------
process.on("SIGTERM", () => {
  log("info", "received SIGTERM, shutting down...");
  server.stop();
  setTimeout(() => process.exit(0), 200);
});

process.on("SIGINT", () => {
  log("info", "received SIGINT, shutting down...");
  server.stop();
  setTimeout(() => process.exit(0), 200);
});

process.on("uncaughtException", (err) => {
  log("error", "uncaughtException", { message: err.message });
});

process.on("unhandledRejection", (err: any) => {
  log("error", "unhandledRejection", { message: err?.message || String(err) });
});

log("info", `OryxOS notification service running on port ${PORT}`);
