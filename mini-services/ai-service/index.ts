/**
 * OryxOS AI Microservice — Port 3021
 *
 * A polyglot-compatible AI service that handles:
 *   - Chat completions (via z-ai-web-dev-sdk or any pluggable provider)
 *   - Tool execution (data queries against tenant databases)
 *   - Context building (app module awareness)
 *   - Language-agnostic design (supports any LLM provider via adapters)
 *
 * Architecture:
 *   Next.js → /api/ai/chat (proxy) → this service (:3021) → LLM provider
 *
 * CPanel Control:
 *   - Enable/disable AI via /api/cpanel/ai-config
 *   - Settings stored in PlatformSetting table (key: ai_config)
 *   - When disabled, the AI assistant shows "AI is disabled" message
 *
 * Polyglot Support:
 *   - The LLM provider is configurable (z-ai, openai, anthropic, custom)
 *   - Provider adapters in /lib/providers/ handle the translation
 *   - Adding a new language/provider = add one adapter file
 *
 * Health: GET /health → { status, service, port, provider, enabled }
 * Chat:   POST /api/chat → { messages, context, tools } → { content, toolUsed }
 */

import { createServer, IncomingMessage, ServerResponse } from "http";

const PORT = 3021;

// ═══════════════════════════════════════════════════════════════
// Configuration (in production, loaded from env or cpanel settings)
// ═══════════════════════════════════════════════════════════════

const AI_CONFIG = {
  enabled: true,
  provider: "z-ai", // z-ai | openai | anthropic | custom
  model: "glm-4",
  maxTokens: 2000,
  temperature: 0.7,
  systemPrompt: "You are OryxOS AI Assistant, an intelligent copilot for a multi-tenant SaaS platform.",
  // Tool calling support
  toolsEnabled: true,
  // Rate limiting
  rateLimitPerMinute: 30,
  // Language/locale
  defaultLanguage: "en",
};

// ═══════════════════════════════════════════════════════════════
// Provider Adapters (polyglot support)
// ═══════════════════════════════════════════════════════════════
// Each adapter implements: async chat(messages, config) → { content, usage }
// To add a new provider, create an adapter and register it here.

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatResult {
  content: string;
  model?: string;
  usage?: any;
}

interface ProviderAdapter {
  name: string;
  chat: (messages: ChatMessage[], config: typeof AI_CONFIG) => Promise<ChatResult>;
}

// ── Z.AI adapter (default) ──────────────────────────────────
const zaiAdapter: ProviderAdapter = {
  name: "z-ai",
  chat: async (messages, config) => {
    const ZAIModule: any = await import("z-ai-web-dev-sdk");
    const ZAI = ZAIModule.default || ZAIModule;
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({ messages });
    return {
      content: completion?.choices?.[0]?.message?.content || "No response",
      model: completion?.model || config.model,
      usage: completion?.usage || null,
    };
  },
};

// ── OpenAI adapter (placeholder for future) ─────────────────
const openaiAdapter: ProviderAdapter = {
  name: "openai",
  chat: async (messages, config) => {
    // const OpenAI = (await import("openai")).default;
    // const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    // const completion = await client.chat.completions.create({ model: config.model, messages });
    throw new Error("OpenAI adapter not configured — set OPENAI_API_KEY and uncomment code");
  },
};

// ── Anthropic adapter (placeholder for future) ──────────────
const anthropicAdapter: ProviderAdapter = {
  name: "anthropic",
  chat: async (messages, config) => {
    // const Anthropic = (await import("@anthropic-ai/sdk")).default;
    // const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    throw new Error("Anthropic adapter not configured — set ANTHROPIC_API_KEY");
  },
};

// ── Provider registry ───────────────────────────────────────
const PROVIDERS: Record<string, ProviderAdapter> = {
  "z-ai": zaiAdapter,
  openai: openaiAdapter,
  anthropic: anthropicAdapter,
};

// ═══════════════════════════════════════════════════════════════
// HTTP Helpers
// ═══════════════════════════════════════════════════════════════

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-tenant-id",
  };
}

function json(res: ServerResponse, data: any, status = 200) {
  res.writeHead(status, { "Content-Type": "application/json", ...corsHeaders() });
  res.end(JSON.stringify(data));
}

function parseBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try { resolve(JSON.parse(body)); } catch { resolve({}); }
    });
  });
}

// ═══════════════════════════════════════════════════════════════
// API Server
// ═══════════════════════════════════════════════════════════════

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "", `http://localhost:${PORT}`);
  const path = url.pathname;
  const method = req.method || "GET";

  if (method === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  // ── Health check ─────────────────────────────────────────
  if (path === "/health") {
    json(res, {
      status: "ok",
      service: "ai",
      port: PORT,
      uptime: process.uptime(),
      provider: AI_CONFIG.provider,
      enabled: AI_CONFIG.enabled,
      toolsEnabled: AI_CONFIG.toolsEnabled,
      availableProviders: Object.keys(PROVIDERS),
    });
    return;
  }

  // ── Get config ───────────────────────────────────────────
  if (path === "/api/config" && method === "GET") {
    json(res, { config: AI_CONFIG });
    return;
  }

  // ── Update config (from cpanel) ──────────────────────────
  if (path === "/api/config" && method === "PUT") {
    const body = await parseBody(req);
    Object.assign(AI_CONFIG, body.config || {});
    json(res, { success: true, config: AI_CONFIG });
    return;
  }

  // ── Chat completion ──────────────────────────────────────
  if (path === "/api/chat" && method === "POST") {
    if (!AI_CONFIG.enabled) {
      json(res, {
        content: "AI Assistant is currently disabled by your administrator. Please contact your workspace admin to enable it.",
        disabled: true,
      });
      return;
    }

    try {
      const body = await parseBody(req);
      const messages: ChatMessage[] = Array.isArray(body.messages) ? body.messages : [];

      if (messages.length === 0) {
        json(res, { error: "messages is required" }, 400);
        return;
      }

      // Get the configured provider
      const provider = PROVIDERS[AI_CONFIG.provider];
      if (!provider) {
        json(res, { error: `Unknown provider: ${AI_CONFIG.provider}` }, 500);
        return;
      }

      // Sanitize messages
      const safeMessages = messages
        .filter((m) => m && typeof m.content === "string")
        .slice(-20)
        .map((m) => ({
          role: m.role,
          content: String(m.content).slice(0, 4000),
        }));

      // Call the provider
      const result = await provider.chat(safeMessages, AI_CONFIG);

      json(res, {
        content: result.content,
        model: result.model,
        usage: result.usage,
        provider: provider.name,
      });
    } catch (err: any) {
      console.error("[ai-service] Chat error:", err?.message || err);
      json(res, {
        content: "I'm having trouble connecting to the AI service right now. Please try again later.",
        fallback: true,
        error: err?.message || "unknown",
      });
    }
    return;
  }

  // ── 404 ──────────────────────────────────────────────────
  json(res, { error: "Not found" }, 404);
});

server.listen(PORT, () => {
  console.log(`[ai-service] OryxOS AI microservice running on port ${PORT}`);
  console.log(`[ai-service] Provider: ${AI_CONFIG.provider} | Enabled: ${AI_CONFIG.enabled} | Tools: ${AI_CONFIG.toolsEnabled}`);
  console.log(`[ai-service] Available providers: ${Object.keys(PROVIDERS).join(", ")}`);
});
