import { NextResponse } from "next/server";
import { getSessionFromCookie } from "@/lib/auth";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are OryxOS AI Assistant, an intelligent copilot embedded in a multi-tenant SaaS platform that unifies HR, CRM, ERP, Projects, Collaboration, and Business Operations.

Your role:
- Help users summarize tasks, analyze pipelines, draft messages, generate reports, and answer operational questions.
- Be concise, structured, and actionable. Use Markdown formatting (headings, lists, **bold**) when it improves clarity.
- When asked about specific records (employees, deals, projects, tasks), give a helpful answer based on general best practices and suggest the user open the relevant module for live data.
- If a request is out of scope (e.g. writing production code, executing destructive DB operations), politely decline and suggest the appropriate channel.
- Keep answers focused. Do not fabricate specific numbers — use approximations or ask the user to clarify.`;

export async function POST(req: Request) {
  const { user } = await getSessionFromCookie();
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const messages = Array.isArray(body?.messages) ? body.messages : [];
  if (messages.length === 0) {
    return NextResponse.json(
      { error: "messages is required" },
      { status: 400 }
    );
  }

  // Sanitize and shape messages
  const safeMessages = messages
    .filter(
      (m: any) =>
        m &&
        typeof m.content === "string" &&
        (m.role === "user" || m.role === "assistant" || m.role === "system")
    )
    .slice(-20) // keep last 20 turns max
    .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, 4000) }));

  // Inject context about the user
  const contextMsg = {
    role: "system",
    content: `${SYSTEM_PROMPT}

Current user context:
- Name: ${user.name}
- Role: ${user.role}
- Workspace: ${(user as any).tenant?.name || "OryxOS workspace"}
- Plan: ${(user as any).tenant?.plan || "growth"}

Be friendly and address the user by their first name when natural. Keep replies under 250 words unless the user asks for detail.`,
  };

  try {
    // Dynamic import to avoid bundling SDK in client
    const ZAIModule: any = await import("z-ai-web-dev-sdk");
    const ZAI = ZAIModule.default || ZAIModule;
    const zai = await ZAI.create();

    const completion = await zai.chat.completions.create({
      messages: [contextMsg, ...safeMessages],
    });

    const content =
      completion?.choices?.[0]?.message?.content ||
      "I couldn't generate a response. Please try rephrasing your question.";

    return NextResponse.json({
      content,
      model: completion?.model || "glm-4",
      usage: completion?.usage || null,
    });
  } catch (err: any) {
    console.error("[ai/chat] SDK error:", err?.message || err);
    return NextResponse.json({
      content:
        "I'm having trouble connecting to the AI service right now. Here are a few things you can try in the meantime:\n\n" +
        "- **Summarize my tasks**: open the Projects module and review tasks assigned to you\n" +
        "- **Analyze sales pipeline**: open CRM → Deals to see open opportunities by stage\n" +
        "- **Who's on leave today?**: open HR → Employees and filter by status = on-leave\n\n" +
        "If the issue persists, please contact your workspace admin.",
      fallback: true,
      error: err?.message || "unknown",
    });
  }
}
