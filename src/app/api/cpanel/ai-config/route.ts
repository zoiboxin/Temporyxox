import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromCookie } from "@/lib/auth";

/* ═══════════════════════════════════════════════════════════════
   CPanel AI Configuration API

   GET  /api/cpanel/ai-config   → { config: {...} }
   PUT  /api/cpanel/ai-config   → body: { config: {...} }
                                 → { success, config }

   Settings stored in PlatformSetting table (key: ai_config).
   Controls the AI microservice: enable/disable, provider, model,
   tools, rate limiting, system prompt.

   When AI is disabled, the AI assistant shows a "disabled" message
   instead of processing chat requests.
   ═══════════════════════════════════════════════════════════════ */

const AI_CONFIG_KEY = "ai_config";

const DEFAULT_CONFIG = {
  enabled: true,
  provider: "z-ai",
  model: "glm-4",
  maxTokens: 2000,
  temperature: 0.7,
  toolsEnabled: true,
  rateLimitPerMinute: 30,
  defaultLanguage: "en",
  systemPrompt: "You are OryxOS AI Assistant, an intelligent copilot for a multi-tenant SaaS platform.",
};

// ── GET: Fetch AI config ────────────────────────────────────
export async function GET() {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Only admins can view AI config
    if (!["owner", "admin"].includes(user.role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const setting = await db.cPanelSetting.findUnique({
      where: { settingKey: AI_CONFIG_KEY },
    });

    let config = DEFAULT_CONFIG;
    if (setting?.settingValue) {
      try {
        config = { ...DEFAULT_CONFIG, ...JSON.parse(setting.settingValue) };
      } catch { /* use defaults */ }
    }

    return NextResponse.json({ config });
  } catch (err: any) {
    console.error("[ai-config GET]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ── PUT: Update AI config ───────────────────────────────────
export async function PUT(req: NextRequest) {
  try {
    const { user } = await getSessionFromCookie();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Only admins can update AI config
    if (!["owner", "admin"].includes(user.role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const body = await req.json();
    const { config: newConfig } = body as { config?: Record<string, any> };

    if (!newConfig || typeof newConfig !== "object") {
      return NextResponse.json({ error: "config object is required" }, { status: 400 });
    }

    // Merge with defaults
    const mergedConfig = { ...DEFAULT_CONFIG, ...newConfig };

    // Upsert the setting
    await db.cPanelSetting.upsert({
      where: { settingKey: AI_CONFIG_KEY },
      create: {
        settingKey: AI_CONFIG_KEY,
        settingValue: JSON.stringify(mergedConfig),
        settingType: "system",
      },
      update: {
        settingValue: JSON.stringify(mergedConfig),
      },
    });

    // Also notify the AI microservice (fire-and-forget)
    try {
      await fetch("http://localhost:3021/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: mergedConfig }),
      });
    } catch {
      // Non-fatal — microservice will use last known config
    }

    return NextResponse.json({ success: true, config: mergedConfig });
  } catch (err: any) {
    console.error("[ai-config PUT]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
