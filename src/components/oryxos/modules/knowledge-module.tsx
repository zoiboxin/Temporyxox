"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  BookOpen,
  Search,
  Plus,
  Pin,
  Eye,
  ThumbsUp,
  ThumbsDown,
  Clock,
  FileText,
  ArrowLeft,
  Tag,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CATEGORY_COLORS: Record<string, string> = {
  general: "#0078D4",
  hr: "#107C10",
  crm: "#0078D4",
  erp: "#D83B01",
  projects: "#5C2D91",
  it: "#008575",
  policy: "#605E5C",
};

export function KnowledgeModule() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedArticle, setSelectedArticle] = useState<any>(null);
  const [addOpen, setAddOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["kb-articles", search, category],
    queryFn: () =>
      api.get<{ items: any[] }>(
        `/api/knowledge/articles?q=${encodeURIComponent(search)}${category !== "all" ? `&category=${category}` : ""}`
      ),
  });

  const articles = data?.items || [];
  const pinned = articles.filter((a) => a.pinned);
  const regular = articles.filter((a) => !a.pinned);

  const categories = [
    { id: "all", label: "All", count: articles.length },
    { id: "general", label: "General", count: articles.filter((a) => a.category === "general").length },
    { id: "hr", label: "HR", count: articles.filter((a) => a.category === "hr").length },
    { id: "crm", label: "CRM", count: articles.filter((a) => a.category === "crm").length },
    { id: "erp", label: "ERP", count: articles.filter((a) => a.category === "erp").length },
    { id: "projects", label: "Projects", count: articles.filter((a) => a.category === "projects").length },
    { id: "it", label: "IT", count: articles.filter((a) => a.category === "it").length },
    { id: "policy", label: "Policy", count: articles.filter((a) => a.category === "policy").length },
  ];

  // Article detail view
  if (selectedArticle) {
    return (
      <ArticleDetail
        article={selectedArticle}
        onBack={() => setSelectedArticle(null)}
      />
    );
  }

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#107C10]">
              <BookOpen className="h-4 w-4 text-white" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Knowledge Base</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Articles, policies & team documentation
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-[4px] bg-[#107C10] hover:bg-[#107C10]/90">
              <Plus className="mr-1.5 h-4 w-4" />
              New Article
            </Button>
          </DialogTrigger>
          <AddArticleDialog onClose={() => setAddOpen(false)} />
        </Dialog>
      </div>

      {/* Search bar */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search articles, policies, guides…"
          className="h-10 rounded-[4px] pl-9"
        />
      </div>

      {/* Category filter */}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={cn(
              "flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors",
              category === c.id
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:bg-accent"
            )}
          >
            {c.label}
            <span className={cn(
              "rounded-[4px] px-1 py-0 text-[9px]",
              category === c.id ? "bg-white/20" : "bg-muted"
            )}>
              {c.count}
            </span>
          </button>
        ))}
      </div>

      {/* Pinned articles */}
      {pinned.length > 0 && (
        <div className="mb-4">
          <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Pin className="h-3 w-3" />
            Pinned
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {pinned.map((a) => (
              <ArticleCard key={a.id} article={a} onClick={() => setSelectedArticle(a)} pinned />
            ))}
          </div>
        </div>
      )}

      {/* All articles */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <FileText className="h-3 w-3" />
            All Articles ({regular.length})
          </div>
        </div>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-[4px] border border-border bg-muted/30" />
            ))}
          </div>
        ) : regular.length === 0 ? (
          <Card className="rounded-[4px]">
            <CardContent className="flex flex-col items-center py-12">
              <BookOpen className="h-12 w-12 text-muted-foreground/30" />
              <p className="mt-3 text-sm font-medium text-muted-foreground">No articles found</p>
              <p className="text-xs text-muted-foreground/70">
                {search ? "Try a different search term" : "Create your first article"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {regular.map((a) => (
              <ArticleCard key={a.id} article={a} onClick={() => setSelectedArticle(a)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ArticleCard({ article, onClick, pinned }: { article: any; onClick: () => void; pinned?: boolean }) {
  const color = CATEGORY_COLORS[article.category] || "#0078D4";
  const tags: string[] = article.tagsJson ? JSON.parse(article.tagsJson) : [];
  const updated = new Date(article.updatedAt);

  return (
    <Card
      className="group cursor-pointer overflow-hidden rounded-[4px] transition-all hover:-translate-y-0.5 hover:shadow-md"
      onClick={onClick}
    >
      <div className="h-1" style={{ backgroundColor: color }} />
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <Badge
            className="rounded-[4px] text-[10px] capitalize"
            style={{ backgroundColor: `${color}15`, color }}
          >
            {article.category}
          </Badge>
          {pinned && <Pin className="h-3.5 w-3.5 text-primary" />}
        </div>
        <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug">
          {article.title}
        </h3>
        {article.excerpt && (
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
            {article.excerpt}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-1">
          {tags.slice(0, 3).map((t) => (
            <span key={t} className="rounded-[4px] bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
              {t}
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Eye className="h-3 w-3" />
            {article.views}
          </span>
          <span className="flex items-center gap-1">
            <ThumbsUp className="h-3 w-3" />
            {article.helpfulYes}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {updated.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function ArticleDetail({ article, onBack }: { article: any; onBack: () => void }) {
  const [voted, setVoted] = useState<"yes" | "no" | null>(null);
  const color = CATEGORY_COLORS[article.category] || "#0078D4";
  const tags: string[] = article.tagsJson ? JSON.parse(article.tagsJson) : [];

  // Simple markdown-to-HTML rendering (headings, bold, lists, code, paragraphs)
  const renderMarkdown = (md: string) => {
    const lines = md.split("\n");
    const html: string[] = [];
    let inList = false;
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("# ")) {
        if (inList) { html.push("</ul>"); inList = false; }
        html.push(`<h2 class="text-xl font-bold mt-5 mb-2">${trimmed.slice(2)}</h2>`);
      } else if (trimmed.startsWith("## ")) {
        if (inList) { html.push("</ul>"); inList = false; }
        html.push(`<h3 class="text-base font-semibold mt-4 mb-2">${trimmed.slice(3)}</h3>`);
      } else if (trimmed.startsWith("- [ ] ")) {
        if (!inList) { html.push('<ul class="my-2 space-y-1">'); inList = true; }
        html.push(`<li class="flex items-center gap-2 text-sm"><span class="h-4 w-4 rounded-[2px] border border-border"></span>${trimmed.slice(6)}</li>`);
      } else if (trimmed.startsWith("- ")) {
        if (!inList) { html.push('<ul class="my-2 space-y-1">'); inList = true; }
        html.push(`<li class="flex items-start gap-2 text-sm"><span class="mt-1.5 h-1 w-1 rounded-full bg-muted-foreground"></span>${trimmed.slice(2)}</li>`);
      } else if (trimmed.startsWith("`")) {
        if (inList) { html.push("</ul>"); inList = false; }
        html.push(`<code class="rounded-[4px] bg-muted px-1.5 py-0.5 text-xs font-mono">${trimmed.replace(/`/g, "")}</code>`);
      } else if (trimmed === "") {
        if (inList) { html.push("</ul>"); inList = false; }
        html.push("<br/>");
      } else {
        if (inList) { html.push("</ul>"); inList = false; }
        const formatted = trimmed.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html.push(`<p class="text-sm leading-relaxed text-muted-foreground">${formatted}</p>`);
      }
    }
    if (inList) html.push("</ul>");
    return html.join("");
  };

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6">
      {/* Back button */}
      <Button
        variant="ghost"
        size="sm"
        className="mb-4 rounded-[4px]"
        onClick={onBack}
      >
        <ArrowLeft className="mr-1 h-4 w-4" />
        Back to Knowledge Base
      </Button>

      {/* Article header */}
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <Badge
            className="rounded-[4px] capitalize"
            style={{ backgroundColor: `${color}15`, color }}
          >
            {article.category}
          </Badge>
          {article.pinned && (
            <Badge className="rounded-[4px] bg-primary/10 text-[10px] text-primary">
              <Pin className="mr-1 h-3 w-3" />
              Pinned
            </Badge>
          )}
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{article.title}</h1>
        {article.excerpt && (
          <p className="mt-2 text-lg text-muted-foreground">{article.excerpt}</p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" />
            {article.views} views
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            Updated {new Date(article.updatedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </span>
          {tags.length > 0 && (
            <span className="flex items-center gap-1">
              <Tag className="h-3.5 w-3.5" />
              {tags.join(", ")}
            </span>
          )}
        </div>
      </div>

      {/* Article content */}
      <Card className="rounded-[4px]">
        <CardContent className="p-6">
          <div
            className="prose prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(article.content) }}
          />
        </CardContent>
      </Card>

      {/* Helpful feedback */}
      <div className="mt-6 rounded-[4px] border border-border bg-muted/20 p-4">
        <p className="text-center text-sm font-medium">Was this article helpful?</p>
        <div className="mt-3 flex justify-center gap-3">
          <Button
            variant={voted === "yes" ? "default" : "outline"}
            size="sm"
            className="rounded-[4px]"
            onClick={() => setVoted("yes")}
          >
            <ThumbsUp className="mr-1.5 h-4 w-4" />
            Yes ({article.helpfulYes + (voted === "yes" ? 1 : 0)})
          </Button>
          <Button
            variant={voted === "no" ? "default" : "outline"}
            size="sm"
            className="rounded-[4px]"
            onClick={() => setVoted("no")}
          >
            <ThumbsDown className="mr-1.5 h-4 w-4" />
            No ({article.helpfulNo + (voted === "no" ? 1 : 0)})
          </Button>
        </div>
      </div>
    </div>
  );
}

function AddArticleDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: "",
    excerpt: "",
    category: "general",
    content: "",
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.title || !form.content) {
      toast.error("Title and content are required");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/knowledge/articles", form);
      qc.invalidateQueries({ queryKey: ["kb-articles"] });
      toast.success("Article published");
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="rounded-[4px] sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>New Article</DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>Title</Label>
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. How to request leave"
            className="rounded-[4px]"
            autoFocus
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger className="rounded-[4px]"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {["general", "hr", "crm", "erp", "projects", "it", "policy"].map((c) => (
                  <SelectItem key={c} value={c} className="rounded-[4px] capitalize">{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Excerpt (optional)</Label>
            <Input
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              placeholder="Short summary"
              className="rounded-[4px]"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Content (Markdown)</Label>
          <Textarea
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="# Heading&#10;&#10;Write your article in markdown…"
            className="min-h-[200px] rounded-[4px] font-mono text-xs"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={onClose}>Cancel</Button>
          <Button size="sm" className="rounded-[4px] bg-[#107C10] hover:bg-[#107C10]/90" onClick={submit} disabled={saving}>
            {saving ? "Publishing…" : "Publish Article"}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}
