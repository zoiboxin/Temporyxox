"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useAppStore } from "@/stores/app-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Send,
  PanelLeftClose,
  PanelLeft,
  Plus,
  MessageSquare,
  Zap,
  CheckSquare,
  TrendingUp,
  FileText,
  CalendarDays,
  Brain,
  RefreshCw,
  AlertTriangle,
  Lightbulb,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";

// =================================================================
// Types
// =================================================================
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  isFallback?: boolean;
  isError?: boolean;
}

interface Conversation {
  id: string;
  title: string;
  preview: string;
  createdAt: number;
  messages: Message[];
}

// =================================================================
// Suggested prompts
// =================================================================
const QUICK_PROMPTS = [
  {
    label: "Dashboard summary",
    icon: Zap,
    prompt: "Give me a complete dashboard summary — how many employees, customers, active projects, open tasks, and our current revenue and pipeline value?",
  },
  {
    label: "Summarize my tasks",
    icon: CheckSquare,
    prompt: "List all open tasks across my projects. Which ones are most urgent?",
  },
  {
    label: "Sales pipeline",
    icon: TrendingUp,
    prompt: "Show me the sales pipeline summary — total deals, pipeline value, win rate, and which deals are open right now.",
  },
  {
    label: "Revenue status",
    icon: FileText,
    prompt: "What's our current revenue status? Show me total revenue, overdue invoices, and pending amounts.",
  },
  {
    label: "Employee lookup",
    icon: Brain,
    prompt: "How many employees do we have? List them with their departments and job titles.",
  },
  {
    label: "Low stock alerts",
    icon: AlertTriangle,
    prompt: "Which products are running low on stock? Show me items at or below reorder level.",
  },
  {
    label: "Who's on leave?",
    icon: CalendarDays,
    prompt: "Show me the leave summary — how many pending leave requests do we have?",
  },
  {
    label: "Recent activity",
    icon: Lightbulb,
    prompt: "What's happened recently across the workspace? Show me the latest activity.",
  },
];

const CAPABILITIES = [
  {
    icon: Brain,
    title: "App-aware",
    desc: "Understands all 28 modules & live data",
  },
  {
    icon: CheckSquare,
    title: "Task summaries",
    desc: "Real tasks from your projects",
  },
  {
    icon: TrendingUp,
    title: "Pipeline analysis",
    desc: "Live deals, revenue & win rate",
  },
  {
    icon: FileText,
    title: "Report generation",
    desc: "Auto-draft from actual data",
  },
  {
    icon: CalendarDays,
    title: "Leave & attendance",
    desc: "Who's in, who's out, who's covering",
  },
  {
    icon: MessageSquare,
    title: "Draft messages",
    desc: "Emails, slack notes & customer replies",
  },
  {
    icon: Brain,
    title: "Strategy coaching",
    desc: "Actionable tips grounded in your data",
  },
];

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm your **OryxOS AI Assistant**. I can help you with HR, CRM, ERP, projects and everyday business operations.\n\nTry one of the suggestions below, or just ask me anything to get started.",
  createdAt: Date.now(),
};

// =================================================================
// Main component
// =================================================================
export function AiAssistantModule() {
  const user = useAppStore((s) => s.user);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string>(() => {
    const conv: Conversation = {
      id: `conv_${Date.now()}`,
      title: "New conversation",
      preview: "",
      createdAt: Date.now(),
      messages: [WELCOME_MESSAGE],
    };
    return conv.id;
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  const activeConv =
    conversations.find((c) => c.id === activeId) ||
    (conversations.length === 0
      ? {
          id: activeId,
          title: "New conversation",
          preview: "",
          createdAt: Date.now(),
          messages: [WELCOME_MESSAGE],
        }
      : conversations[0]);

  // Persist conversations to localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("oryxos-ai-conversations");
      if (stored) {
        const parsed = JSON.parse(stored) as Conversation[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setConversations(parsed);
          setActiveId(parsed[0].id);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (conversations.length > 0) {
      try {
        localStorage.setItem(
          "oryxos-ai-conversations",
          JSON.stringify(conversations.slice(0, 20))
        );
      } catch {}
    }
  }, [conversations]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConv.messages, isThinking]);

  const updateConv = (id: string, fn: (c: Conversation) => Conversation) => {
    setConversations((prev) => {
      const existing = prev.find((c) => c.id === id);
      if (!existing) {
        // create
        const blank: Conversation = {
          id,
          title: "New conversation",
          preview: "",
          createdAt: Date.now(),
          messages: [WELCOME_MESSAGE],
        };
        const updated = fn(blank);
        return [updated, ...prev];
      }
      return prev.map((c) => (c.id === id ? fn(c) : c));
    });
  };

  const sendMessage = async (text: string) => {
    const content = text.trim();
    if (!content || isThinking) return;

    const userMsg: Message = {
      id: `msg_${Date.now()}`,
      role: "user",
      content,
      createdAt: Date.now(),
    };

    const priorMessages = activeConv.messages
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, content: m.content }));

    updateConv(activeId, (c) => ({
      ...c,
      title:
        c.title === "New conversation"
          ? content.slice(0, 40) + (content.length > 40 ? "…" : "")
          : c.title,
      preview: content.slice(0, 60),
      messages: [...c.messages, userMsg],
    }));

    setInput("");
    setIsThinking(true);

    try {
      const data = await api.post<{ content: string; fallback?: boolean }>(
        "/api/ai/chat",
        {
          messages: [...priorMessages, { role: "user", content }],
        }
      );

      const aiMsg: Message = {
        id: `msg_${Date.now()}_ai`,
        role: "assistant",
        content: data.content,
        createdAt: Date.now(),
        isFallback: data.fallback,
      };

      updateConv(activeId, (c) => ({
        ...c,
        messages: [...c.messages, aiMsg],
      }));

      if (data.fallback) {
        toast.warning("AI service unavailable — showing fallback response");
      }
    } catch (err: any) {
      const errMsg: Message = {
        id: `msg_${Date.now()}_err`,
        role: "assistant",
        content:
          "I couldn't reach the AI service. Please check your connection and try again. If the problem persists, contact your workspace admin.",
        createdAt: Date.now(),
        isError: true,
      };
      updateConv(activeId, (c) => ({
        ...c,
        messages: [...c.messages, errMsg],
      }));
      toast.error(err.message || "Failed to get AI response");
    } finally {
      setIsThinking(false);
    }
  };

  const handleNewConversation = () => {
    const conv: Conversation = {
      id: `conv_${Date.now()}`,
      title: "New conversation",
      preview: "",
      createdAt: Date.now(),
      messages: [WELCOME_MESSAGE],
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex h-full flex-col bg-[#FAFAFA] dark:bg-background">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[#EDEBE9] bg-white px-3 dark:border-border dark:bg-card">
        <button
          onClick={() => setSidebarOpen((s) => !s)}
          className="hidden rounded-[4px] p-2 text-muted-foreground hover:bg-accent lg:block"
          aria-label="Toggle sidebar"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="h-4 w-4" />
          ) : (
            <PanelLeft className="h-4 w-4" />
          )}
        </button>
        <div
          className="flex h-8 w-8 items-center justify-center rounded-[4px]"
          style={{ backgroundColor: "#0078D4" }}
        >
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight">AI Assistant</span>
            <Badge
              className="rounded-[4px] bg-[#0078D4]/10 px-1.5 py-0 text-[9px] font-medium text-[#0078D4]"
            >
              BETA
            </Badge>
          </div>
          <div className="text-[10px] text-muted-foreground">
            Powered by GLM-4 · OryxOS Copilot
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="hidden rounded-[4px] sm:inline-flex"
            onClick={handleNewConversation}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            New chat
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-[4px]"
            onClick={() => {
              updateConv(activeId, (c) => ({
                ...c,
                messages: [WELCOME_MESSAGE],
              }));
              toast.success("Conversation cleared");
            }}
            aria-label="Reset conversation"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        {sidebarOpen && (
          <aside className="hidden w-64 shrink-0 flex-col border-r border-[#EDEBE9] bg-white dark:border-border dark:bg-card lg:flex">
            <div className="p-3">
              <Button
                className="w-full rounded-[4px] bg-[#0078D4] hover:bg-[#106ebe]"
                size="sm"
                onClick={handleNewConversation}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                New conversation
              </Button>
            </div>

            <div className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Suggested prompts
            </div>
            <div className="space-y-1 px-2">
              {QUICK_PROMPTS.slice(0, 4).map((q) => (
                <button
                  key={q.label}
                  onClick={() => sendMessage(q.prompt)}
                  className="flex w-full items-center gap-2 rounded-[4px] px-2 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-[#0078D4]/5"
                >
                  <q.icon className="h-3.5 w-3.5 shrink-0 text-[#0078D4]" />
                  <span className="truncate">{q.label}</span>
                </button>
              ))}
            </div>

            <div className="mt-2 px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Recent conversations
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto scrollbar-thin px-2 pb-2">
              {conversations.length === 0 ? (
                <div className="px-2 py-4 text-center text-[11px] text-muted-foreground">
                  No conversations yet
                </div>
              ) : (
                conversations.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setActiveId(c.id)}
                    className={cn(
                      "flex w-full flex-col gap-0.5 rounded-[4px] px-2 py-2 text-left transition-colors",
                      c.id === activeId
                        ? "bg-[#0078D4]/10 text-[#0078D4]"
                        : "hover:bg-accent"
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <MessageSquare className="h-3 w-3 shrink-0" />
                      <span className="truncate text-xs font-semibold">
                        {c.title}
                      </span>
                    </div>
                    {c.preview && (
                      <span className="truncate pl-4 text-[10px] text-muted-foreground">
                        {c.preview}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>

            {/* Capabilities footer */}
            <div className="border-t border-[#EDEBE9] p-3 dark:border-border">
              <div className="rounded-[4px] bg-[#0078D4]/5 p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#0078D4]">
                  <Zap className="h-3 w-3" />
                  AI capabilities
                </div>
                <ul className="mt-1.5 space-y-0.5 text-[10px] text-muted-foreground">
                  <li>· Cross-module insights</li>
                  <li>· Natural-language search</li>
                  <li>· Drafts & summaries</li>
                  <li>· Strategy coaching</li>
                </ul>
              </div>
            </div>
          </aside>
        )}

        {/* Chat area */}
        <main className="flex min-w-0 flex-1 flex-col">
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto scrollbar-thin"
          >
            <div className="mx-auto max-w-3xl px-4 py-6">
              {activeConv.messages.length === 1 &&
                activeConv.messages[0].id === "welcome" && (
                  <WelcomePanel
                    user={user}
                    onPick={(p) => sendMessage(p)}
                  />
                )}

              {activeConv.messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  userName={user?.name}
                  initials={initials}
                />
              ))}

              {isThinking && <TypingIndicator />}
            </div>
          </div>

          {/* Input bar */}
          <div className="shrink-0 border-t border-[#EDEBE9] bg-white px-4 py-3 dark:border-border dark:bg-card">
            <div className="mx-auto max-w-3xl">
              {/* Quick chips */}
              {activeConv.messages.length <= 1 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q.label}
                      onClick={() => sendMessage(q.prompt)}
                      disabled={isThinking}
                      className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#EDEBE9] bg-white px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-[#0078D4] hover:bg-[#0078D4]/5 disabled:opacity-50 dark:border-border dark:bg-card"
                    >
                      <q.icon className="h-3 w-3 text-[#0078D4]" />
                      {q.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-end gap-2">
                <div className="relative flex-1">
                  <Textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask anything about your workspace…"
                    disabled={isThinking}
                    rows={1}
                    className="min-h-[44px] max-h-32 resize-none rounded-[4px] border-[#EDEBE9] bg-white pr-12 text-sm dark:border-border dark:bg-background"
                  />
                </div>
                <Button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || isThinking}
                  className="h-11 rounded-[4px] bg-[#0078D4] px-4 hover:bg-[#106ebe]"
                >
                  {isThinking ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="mr-1.5 h-4 w-4" />
                      Send
                    </>
                  )}
                </Button>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
                <span>
                  Press <kbd className="rounded-[4px] border border-border bg-muted px-1 py-0.5 text-[9px]">Enter</kbd> to send ·
                  Shift+Enter for new line
                </span>
                <span className="hidden sm:inline">
                  AI may produce inaccurate information
                </span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

// =================================================================
// Welcome panel
// =================================================================
function WelcomePanel({
  user,
  onPick,
}: {
  user: any;
  onPick: (prompt: string) => void;
}) {
  const firstName = (user?.name || "").split(" ")[0] || "there";
  return (
    <div className="mb-6">
      <div className="flex flex-col items-center text-center">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-[4px]"
          style={{ backgroundColor: "#0078D4" }}
        >
          <Sparkles className="h-7 w-7 text-white" />
        </div>
        <h2 className="mt-3 text-xl font-bold tracking-tight">
          Hello, {firstName}!
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          I'm your OryxOS AI Assistant. I can help you summarize work, analyze
          data, draft messages and more. What would you like to do today?
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {CAPABILITIES.map((cap) => (
          <Card
            key={cap.title}
            className="cursor-pointer rounded-[4px] border-[#EDEBE9] transition-all hover:border-[#0078D4]/40 hover:shadow-md dark:border-border"
            onClick={() =>
              onPick(
                QUICK_PROMPTS.find((q) => q.icon === cap.icon)?.prompt ||
                  `Help me with ${cap.title.toLowerCase()}`
              )
            }
          >
            <CardContent className="p-3">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-[4px]"
                style={{ backgroundColor: "#0078D415" }}
              >
                <cap.icon className="h-4 w-4 text-[#0078D4]" />
              </div>
              <div className="mt-2 text-sm font-semibold">{cap.title}</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {cap.desc}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// =================================================================
// Message bubble
// =================================================================
function MessageBubble({
  message,
  userName,
  initials,
}: {
  message: Message;
  userName?: string;
  initials: string;
}) {
  const isUser = message.role === "user";
  return (
    <div
      className={cn(
        "mb-4 flex gap-3",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-[11px] font-bold",
          isUser
            ? "bg-[#605E5C] text-white"
            : "bg-[#0078D4] text-white"
        )}
      >
        {isUser ? (
          initials
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
      </div>

      {/* Bubble */}
      <div
        className={cn(
          "flex min-w-0 max-w-[85%] flex-col",
          isUser ? "items-end" : "items-start"
        )}
      >
        <div className="mb-0.5 flex items-center gap-2">
          <span className="text-[11px] font-semibold">
            {isUser ? userName || "You" : "AI Assistant"}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {new Date(message.createdAt).toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {message.isFallback && (
            <Badge
              variant="outline"
              className="rounded-[4px] border-[#FFB900] bg-[#FFF4CE] px-1 py-0 text-[9px] text-[#D83B01]"
            >
              <AlertTriangle className="mr-0.5 h-2.5 w-2.5" />
              Fallback
            </Badge>
          )}
          {message.isError && (
            <Badge
              variant="outline"
              className="rounded-[4px] border-[#A4262C] bg-[#FDE7E9] px-1 py-0 text-[9px] text-[#A4262C]"
            >
              <AlertTriangle className="mr-0.5 h-2.5 w-2.5" />
              Error
            </Badge>
          )}
        </div>
        <div
          className={cn(
            "rounded-[4px] px-3.5 py-2.5 text-sm leading-relaxed",
            isUser
              ? "bg-[#605E5C] text-white"
              : message.isError
              ? "border border-[#A4262C]/30 bg-[#FDE7E9] text-foreground dark:bg-[#A4262C]/10"
              : message.isFallback
              ? "border border-[#FFB900]/30 bg-[#FFF4CE] text-foreground dark:bg-[#FFB900]/10"
              : "border border-[#EDEBE9] bg-white text-foreground dark:border-border dark:bg-card"
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0 prose-headings:my-2 prose-pre:rounded-[4px] prose-code:rounded-[2px] prose-code:bg-muted prose-code:px-1">
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="my-1">{children}</p>,
                  ul: ({ children }) => (
                    <ul className="my-1 list-disc pl-4">{children}</ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="my-1 list-decimal pl-4">{children}</ol>
                  ),
                  h1: ({ children }) => (
                    <h1 className="mb-2 mt-3 text-base font-bold">{children}</h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="mb-1.5 mt-2.5 text-sm font-bold">{children}</h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="mb-1 mt-2 text-sm font-semibold">{children}</h3>
                  ),
                  strong: ({ children }) => (
                    <strong className="font-semibold">{children}</strong>
                  ),
                  code: ({ children, className }) => {
                    const isBlock = className?.includes("language-");
                    if (isBlock) {
                      return (
                        <code className="block rounded-[4px] bg-muted p-2 text-xs">
                          {children}
                        </code>
                      );
                    }
                    return (
                      <code className="rounded-[2px] bg-muted px-1 py-0.5 text-xs">
                        {children}
                      </code>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// =================================================================
// Typing indicator
// =================================================================
function TypingIndicator() {
  return (
    <div className="mb-4 flex gap-3">
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-[#0078D4] text-white"
      >
        <Sparkles className="h-4 w-4" />
      </div>
      <div className="flex flex-col">
        <div className="mb-0.5 text-[11px] font-semibold">AI Assistant</div>
        <div className="flex items-center gap-1 rounded-[4px] border border-[#EDEBE9] bg-white px-3.5 py-3 dark:border-border dark:bg-card">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0078D4] [animation-delay:0ms]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0078D4] [animation-delay:150ms]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0078D4] [animation-delay:300ms]" />
          <span className="ml-1.5 text-[10px] text-muted-foreground">
            thinking…
          </span>
        </div>
      </div>
    </div>
  );
}
