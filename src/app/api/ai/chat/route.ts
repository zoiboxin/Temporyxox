import { NextResponse } from "next/server";
import { getSessionFromCookie } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  buildSystemPrompt,
  executeTool,
  parseToolCall,
  type AIUserContext,
} from "@/lib/ai-sdk";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── Check if AI is enabled via cpanel config ───────────────
  let aiEnabled = true;
  try {
    const setting = await db.cPanelSetting.findUnique({
      where: { settingKey: "ai_config" },
    });
    if (setting?.settingValue) {
      const config = JSON.parse(setting.settingValue);
      aiEnabled = config.enabled !== false;
    }
  } catch { /* non-fatal — default to enabled */ }

  if (!aiEnabled) {
    return NextResponse.json({
      content: "AI Assistant is currently disabled by your administrator. Please contact your workspace admin to enable it.",
      disabled: true,
    });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const messages = Array.isArray(body?.messages) ? body.messages : [];
  if (messages.length === 0) {
    return NextResponse.json({ error: "messages is required" }, { status: 400 });
  }

  // Build AI user context
  const aiUser: AIUserContext = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    jobTitle: user.jobTitle || undefined,
    tenantId: user.tenantId,
    tenantName: (user as any).tenant?.name || "OryxOS workspace",
    tenantSlug: (user as any).tenant?.slug || "oryxos",
  };

  // Sanitize and shape messages
  const safeMessages = messages
    .filter(
      (m: any) =>
        m &&
        typeof m.content === "string" &&
        (m.role === "user" || m.role === "assistant" || m.role === "system"),
    )
    .slice(-20)
    .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, 4000) }));

  // Build rich system prompt with app awareness
  const systemPrompt = await buildSystemPrompt(aiUser);

  try {
    // ── Try the AI microservice first (port 3021) ─────────────
    let content: string | null = null;
    let model: string | null = null;
    let usage: any = null;

    try {
      const microserviceRes = await fetch("http://localhost:3021/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "system", content: systemPrompt },
            ...safeMessages,
          ],
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (microserviceRes.ok) {
        const data = await microserviceRes.json();
        content = data.content;
        model = data.model;
        usage = data.usage;
      }
    } catch {
      // Microservice not running — fall back to direct SDK call
    }

    // ── Fallback: direct SDK call (if microservice unavailable) ──
    if (!content) {
      const ZAIModule: any = await import("z-ai-web-dev-sdk");
      const ZAI = ZAIModule.default || ZAIModule;
      const zai = await ZAI.create();

      const completion = await zai.chat.completions.create({
        messages: [
          { role: "system", content: systemPrompt },
          ...safeMessages,
        ],
      });

      content =
        completion?.choices?.[0]?.message?.content ||
        "I couldn't generate a response. Please try rephrasing your question.";
      model = completion?.model || "glm-4";
      usage = completion?.usage || null;
    }

    // Check if the AI emitted a tool call
    const toolCall = parseToolCall(content);
    if (toolCall) {
      // Execute the tool
      const toolResult = await executeTool(toolCall.tool, toolCall.args, {
        tenantId: aiUser.tenantId,
        userId: aiUser.id,
        role: aiUser.role,
      });

      if (toolResult.success) {
        // Remove the tool call block from the content
        const cleanContent = content.replace(/```tool\s*\n[\s\S]*?\n```/, "").trim();

        // Second call — let the AI use the tool data to answer
        const ZAIModule: any = await import("z-ai-web-dev-sdk");
        const ZAI = ZAIModule.default || ZAIModule;
        const zai = await ZAI.create();

        const followUpCompletion = await zai.chat.completions.create({
          messages: [
            { role: "system", content: systemPrompt },
            ...safeMessages,
            { role: "assistant", content: cleanContent || "Let me look that up for you." },
            {
              role: "system",
              content: `Tool "${toolCall.tool}" returned the following data:\n\n${JSON.stringify(toolResult.data, null, 2)}\n\nUse this data to answer the user's question. Be concise and cite the data.`,
            },
          ],
        });

        content =
          followUpCompletion?.choices?.[0]?.message?.content ||
          `Based on the data: ${JSON.stringify(toolResult.data, null, 2)}`;
      } else {
        content = `I tried to look that up but encountered an issue: ${toolResult.error}. Please try rephrasing your question or open the relevant module directly.`;
      }
    }

    return NextResponse.json({
      content,
      model: model || "glm-4",
      usage,
      toolUsed: toolCall?.tool || null,
    });
  } catch (err: any) {
    console.error("[ai/chat] error:", err?.message || err);
    return NextResponse.json({
      content:
        "I'm having trouble connecting to the AI service right now. Here are a few things you can try:\n\n" +
        "- **Summarize my tasks**: open the Projects module\n" +
        "- **Analyze sales pipeline**: open CRM → Deals\n" +
        "- **Who's on leave?**: open HR → Employees\n\n" +
        "If the issue persists, please contact your workspace admin.",
      fallback: true,
      error: err?.message || "unknown",
    });
  }
}
