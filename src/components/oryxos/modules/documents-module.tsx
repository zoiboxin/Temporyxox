"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FileText,
  Folder,
  FolderOpen,
  Upload,
  Search,
  Plus,
  MoreHorizontal,
  Grid3x3,
  List as ListIcon,
  Download,
  Star,
  Share2,
  Trash2,
  Pencil,
  FileImage,
  FileSpreadsheet,
  FileArchive,
  FileCode,
  File,
  FileVideo,
  FileAudio,
  HardDrive,
  Clock,
  Users,
  ChevronRight,
  ChevronDown,
  X,
  Eye,
  Copy,
  Move,
  Cloud,
  CloudUpload,
} from "lucide-react";
import { ModuleHeader } from "@/components/oryxos/shared/module-primitives";
import { cn } from "@/lib/utils";

type FileType =
  | "doc"
  | "image"
  | "spreadsheet"
  | "archive"
  | "code"
  | "video"
  | "audio"
  | "pdf"
  | "other";

interface DocItem {
  id: string;
  name: string;
  type: FileType;
  folderId: string;
  size: number; // bytes
  modified: string;
  modifiedBy: string;
  starred: boolean;
  shared: boolean;
  version: number;
}

interface FolderNode {
  id: string;
  name: string;
  parentId: string | null;
  color?: string;
}

const FILE_META: Record<
  FileType,
  { icon: any; color: string; label: string }
> = {
  doc: { icon: FileText, color: "#0078D4", label: "Document" },
  image: { icon: FileImage, color: "#D83B01", label: "Image" },
  spreadsheet: { icon: FileSpreadsheet, color: "#107C10", label: "Spreadsheet" },
  archive: { icon: FileArchive, color: "#FFB900", label: "Archive" },
  code: { icon: FileCode, color: "#5C2D91", label: "Code" },
  video: { icon: FileVideo, color: "#A4262C", label: "Video" },
  audio: { icon: FileAudio, color: "#008575", label: "Audio" },
  pdf: { icon: FileText, color: "#A4262C", label: "PDF" },
  other: { icon: File, color: "#605E5C", label: "File" },
};

const STORAGE_QUOTA = 50 * 1024 * 1024 * 1024; // 50 GB

const mockFolders: FolderNode[] = [
  { id: "f1", name: "My Documents", parentId: null, color: "#0078D4" },
  { id: "f2", name: "Shared with me", parentId: null, color: "#5C2D91" },
  { id: "f3", name: "Projects", parentId: "f1" },
  { id: "f4", name: "Q4 Reports", parentId: "f3" },
  { id: "f5", name: "Contracts", parentId: "f1" },
  { id: "f6", name: "HR Files", parentId: "f1" },
  { id: "f7", name: "Marketing", parentId: null, color: "#D83B01" },
  { id: "f8", name: "Campaign Assets", parentId: "f7" },
  { id: "f9", name: "Brand Guidelines", parentId: "f7" },
  { id: "f10", name: "Trash", parentId: null, color: "#605E5C" },
];

const mockDocs: DocItem[] = [
  { id: "d1", name: "Q4 Financial Report.xlsx", type: "spreadsheet", folderId: "f4", size: 245000, modified: "2025-12-08T10:00:00Z", modifiedBy: "Aisha Khan", starred: true, shared: true, version: 3 },
  { id: "d2", name: "Sales Deck 2025.pptx", type: "doc", folderId: "f3", size: 5800000, modified: "2025-12-07T14:30:00Z", modifiedBy: "Bilal Rahman", starred: false, shared: true, version: 5 },
  { id: "d3", name: "Product Roadmap.pdf", type: "pdf", folderId: "f3", size: 1850000, modified: "2025-12-06T09:15:00Z", modifiedBy: "Chen Wei", starred: true, shared: false, version: 2 },
  { id: "d4", name: "Team Photo.jpg", type: "image", folderId: "f1", size: 4200000, modified: "2025-12-05T16:45:00Z", modifiedBy: "Diego Santos", starred: false, shared: false, version: 1 },
  { id: "d5", name: "api-spec.yaml", type: "code", folderId: "f3", size: 89000, modified: "2025-12-08T11:20:00Z", modifiedBy: "Eva Müller", starred: false, shared: true, version: 12 },
  { id: "d6", name: "Brand Assets.zip", type: "archive", folderId: "f9", size: 12500000, modified: "2025-11-30T13:00:00Z", modifiedBy: "Farah Aziz", starred: false, shared: false, version: 1 },
  { id: "d7", name: "Onboarding Video.mp4", type: "video", folderId: "f6", size: 89000000, modified: "2025-11-28T08:00:00Z", modifiedBy: "Aisha Khan", starred: false, shared: false, version: 1 },
  { id: "d8", name: "Voice Memo.m4a", type: "audio", folderId: "f1", size: 3200000, modified: "2025-12-04T15:30:00Z", modifiedBy: "Bilal Rahman", starred: false, shared: false, version: 1 },
  { id: "d9", name: "Vendor Contract v3.pdf", type: "pdf", folderId: "f5", size: 950000, modified: "2025-12-02T10:30:00Z", modifiedBy: "Chen Wei", starred: true, shared: true, version: 3 },
  { id: "d10", name: "Marketing Plan.docx", type: "doc", folderId: "f7", size: 680000, modified: "2025-12-01T12:00:00Z", modifiedBy: "Diego Santos", starred: false, shared: true, version: 4 },
  { id: "d11", name: "Logo Variations.png", type: "image", folderId: "f9", size: 2100000, modified: "2025-11-25T14:00:00Z", modifiedBy: "Farah Aziz", starred: true, shared: false, version: 2 },
  { id: "d12", name: "Budget Tracker.xlsx", type: "spreadsheet", folderId: "f4", size: 320000, modified: "2025-12-09T09:00:00Z", modifiedBy: "Eva Müller", starred: false, shared: false, version: 8 },
];

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) {
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours === 0) return "Just now";
    return `${hours}h ago`;
  }
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function DocumentsModule() {
  const [folders, setFolders] = useState<FolderNode[]>(mockFolders);
  const [docs, setDocs] = useState<DocItem[]>(mockDocs);
  const [currentFolder, setCurrentFolder] = useState<string>("f1");
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(["f1", "f3", "f7"])
  );
  const [view, setView] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<FileType | "all">("all");
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderParent, setNewFolderParent] = useState<string>("f1");
  const [selected, setSelected] = useState<DocItem | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Toolbar primary action: open upload dialog
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.module === "documents") setUploadOpen(true);
    };
    window.addEventListener("oryxos:toolbar-action", handler);
    return () => window.removeEventListener("oryxos:toolbar-action", handler);
  }, []);

  const breadcrumb = useMemo(() => {
    const path: FolderNode[] = [];
    let cur: FolderNode | undefined = folders.find((f) => f.id === currentFolder);
    while (cur) {
      path.unshift(cur);
      cur = folders.find((f) => f.id === cur!.parentId);
    }
    return path;
  }, [currentFolder, folders]);

  const filteredDocs = useMemo(() => {
    return docs.filter((d) => {
      if (d.folderId !== currentFolder) return false;
      if (search && !d.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (typeFilter !== "all" && d.type !== typeFilter) return false;
      if (onlyStarred && !d.starred) return false;
      return true;
    });
  }, [docs, currentFolder, search, typeFilter, onlyStarred]);

  const subfolders = folders.filter((f) => f.parentId === currentFolder);

  const totalSize = docs.reduce((s, d) => s + d.size, 0);
  const usedPercent = (totalSize / STORAGE_QUOTA) * 100;

  const starredCount = docs.filter((d) => d.starred).length;
  const sharedCount = docs.filter((d) => d.shared).length;

  const toggleExpand = (id: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleStar = (id: string) => {
    setDocs((prev) =>
      prev.map((d) => (d.id === id ? { ...d, starred: !d.starred } : d))
    );
  };

  const handleDelete = (id: string) => {
    setDocs((prev) => prev.filter((d) => d.id !== id));
    if (selected?.id === id) {
      setSelected(null);
      setPreviewOpen(false);
    }
    toast.success("File moved to Trash");
  };

  const handleRename = (id: string) => {
    const newName = window.prompt("Enter new name", docs.find((d) => d.id === id)?.name);
    if (newName) {
      setDocs((prev) => prev.map((d) => (d.id === id ? { ...d, name: newName } : d)));
      toast.success("Renamed successfully");
    }
  };

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) {
      toast.error("Folder name is required");
      return;
    }
    const newFolder: FolderNode = {
      id: `f${Date.now()}`,
      name: newFolderName,
      parentId: newFolderParent,
    };
    setFolders((prev) => [...prev, newFolder]);
    setNewFolderName("");
    setFolderDialogOpen(false);
    toast.success("Folder created");
  };

  const handleUpload = (files: { name: string; type: FileType; size: number }[]) => {
    const newDocs: DocItem[] = files.map((f, i) => ({
      id: `d${Date.now()}_${i}`,
      name: f.name,
      type: f.type,
      folderId: currentFolder,
      size: f.size,
      modified: new Date().toISOString(),
      modifiedBy: "You",
      starred: false,
      shared: false,
      version: 1,
    }));
    setDocs((prev) => [...newDocs, ...prev]);
    setUploadOpen(false);
    toast.success(`Uploaded ${files.length} file(s)`);
  };

  return (
    <div className="p-4 sm:p-6">
      <ModuleHeader
        icon={FileText}
        accent="#0078D4"
        title="Documents"
        description="Centralized document storage with folders, sharing and version history."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => setFolderDialogOpen(true)}
              className="rounded-[4px] border-[#EDEBE9]"
            >
              <Plus className="h-4 w-4" /> New Folder
            </Button>
            <Button
              onClick={() => setUploadOpen(true)}
              className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]"
            >
              <Upload className="h-4 w-4" /> Upload
            </Button>
          </>
        }
      />

      {/* Stats row */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[4px] border border-[#EDEBE9] bg-card p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Total Files
            </span>
            <FileText className="h-3.5 w-3.5 text-[#0078D4]" />
          </div>
          <div className="mt-1 text-2xl font-bold" style={{ color: "#323130" }}>
            {docs.length}
          </div>
        </div>
        <div className="rounded-[4px] border border-[#EDEBE9] bg-card p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Folders
            </span>
            <Folder className="h-3.5 w-3.5 text-[#5C2D91]" />
          </div>
          <div className="mt-1 text-2xl font-bold" style={{ color: "#323130" }}>
            {folders.length}
          </div>
        </div>
        <div className="rounded-[4px] border border-[#EDEBE9] bg-card p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Starred
            </span>
            <Star className="h-3.5 w-3.5 text-[#FFB900]" />
          </div>
          <div className="mt-1 text-2xl font-bold" style={{ color: "#323130" }}>
            {starredCount}
          </div>
        </div>
        <div className="rounded-[4px] border border-[#EDEBE9] bg-card p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Shared
            </span>
            <Share2 className="h-3.5 w-3.5 text-[#107C10]" />
          </div>
          <div className="mt-1 text-2xl font-bold" style={{ color: "#323130" }}>
            {sharedCount}
          </div>
        </div>
      </div>

      {/* Storage quota */}
      <Card className="mb-4 rounded-[4px] border-[#EDEBE9]">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-[#0078D4]" />
              <span className="text-sm font-medium" style={{ color: "#323130" }}>
                Storage
              </span>
            </div>
            <span className="text-xs text-muted-foreground">
              {formatSize(totalSize)} of {formatSize(STORAGE_QUOTA)} used
            </span>
          </div>
          <Progress value={usedPercent} className="mt-2 h-2" />
          <div className="mt-1 text-right text-[10px] text-muted-foreground">
            {usedPercent.toFixed(1)}% used
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
        {/* Folder Tree */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardHeader className="border-b border-[#EDEBE9] p-3">
            <CardTitle className="text-sm font-semibold" style={{ color: "#323130" }}>
              Folders
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2">
            <ScrollArea className="h-[calc(100vh-440px)] min-h-[260px]">
              <FolderTree
                folders={folders}
                expanded={expandedFolders}
                onToggle={toggleExpand}
                onSelect={setCurrentFolder}
                selected={currentFolder}
              />
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Main panel */}
        <Card className="rounded-[4px] border-[#EDEBE9]">
          <CardContent className="p-3">
            {/* Breadcrumb + view toggle */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-sm">
                {breadcrumb.map((f, i) => (
                  <span key={f.id} className="flex items-center gap-1">
                    {i > 0 ? (
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                    ) : null}
                    <button
                      onClick={() => setCurrentFolder(f.id)}
                      className={cn(
                        "rounded-[3px] px-1.5 py-0.5 hover:bg-[#EDEBE9]",
                        i === breadcrumb.length - 1
                          ? "font-semibold text-[#323130]"
                          : "text-[#605E5C]"
                      )}
                    >
                      {f.name}
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-[4px] border border-[#EDEBE9] p-0.5">
                  <button
                    onClick={() => setView("grid")}
                    className={cn(
                      "rounded-[3px] p-1",
                      view === "grid"
                        ? "bg-[#0078D4] text-white"
                        : "text-[#605E5C]"
                    )}
                  >
                    <Grid3x3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setView("list")}
                    className={cn(
                      "rounded-[3px] p-1",
                      view === "list"
                        ? "bg-[#0078D4] text-white"
                        : "text-[#605E5C]"
                    )}
                  >
                    <ListIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search files..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="rounded-[4px] border-[#EDEBE9] pl-8"
                />
              </div>
              <Button
                variant={onlyStarred ? "default" : "outline"}
                size="sm"
                onClick={() => setOnlyStarred(!onlyStarred)}
                className="rounded-[4px]"
                style={
                  onlyStarred
                    ? { backgroundColor: "#FFB900", color: "#323130" }
                    : undefined
                }
              >
                <Star className={cn("h-3.5 w-3.5", onlyStarred && "fill-current")} />
                Starred
              </Button>
              {(search || typeFilter !== "all" || onlyStarred) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setTypeFilter("all");
                    setOnlyStarred(false);
                  }}
                  className="rounded-[4px]"
                >
                  <X className="h-3.5 w-3.5" /> Clear
                </Button>
              )}
            </div>

            {/* Subfolders */}
            {subfolders.length > 0 ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {subfolders.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setCurrentFolder(f.id)}
                    className="flex items-center gap-2 rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8] px-3 py-1.5 text-sm hover:bg-[#EDEBE9]"
                  >
                    <Folder className="h-4 w-4" style={{ color: f.color || "#FFB900" }} />
                    <span style={{ color: "#323130" }}>{f.name}</span>
                  </button>
                ))}
              </div>
            ) : null}

            {/* Files */}
            {view === "grid" ? (
              <GridView
                docs={filteredDocs}
                onOpen={(d) => {
                  setSelected(d);
                  setPreviewOpen(true);
                }}
                onStar={toggleStar}
                onRename={handleRename}
                onDelete={handleDelete}
              />
            ) : (
              <ListView
                docs={filteredDocs}
                onOpen={(d) => {
                  setSelected(d);
                  setPreviewOpen(true);
                }}
                onStar={toggleStar}
                onRename={handleRename}
                onDelete={handleDelete}
              />
            )}

            {filteredDocs.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#EDEBE9] p-12 text-center">
                <CloudUpload className="h-10 w-10 text-[#605E5C]" />
                <h3 className="mt-3 text-base font-semibold" style={{ color: "#323130" }}>
                  No files here yet
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Upload files to this folder to get started.
                </p>
                <Button
                  className="mt-3 rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]"
                  onClick={() => setUploadOpen(true)}
                >
                  <Upload className="h-4 w-4" /> Upload Files
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Upload Dialog */}
      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUpload={handleUpload}
      />

      {/* New Folder Dialog */}
      <Dialog open={folderDialogOpen} onOpenChange={setFolderDialogOpen}>
        <DialogContent className="rounded-[4px] sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>New Folder</DialogTitle>
            <DialogDescription>Create a new folder to organize files.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Folder Name</Label>
              <Input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="e.g. Q1 Reports"
                className="rounded-[4px]"
                autoFocus
              />
            </div>
            <div>
              <Label className="text-xs">Parent Folder</Label>
              <select
                value={newFolderParent}
                onChange={(e) => setNewFolderParent(e.target.value)}
                className="w-full rounded-[4px] border border-[#EDEBE9] bg-background px-3 py-2 text-sm"
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {"— ".repeat(getDepth(folders, f.id)) + f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setFolderDialogOpen(false)}
              className="rounded-[4px]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateFolder}
              className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]"
            >
              Create Folder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <PreviewDialog
        doc={selected}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        onStar={toggleStar}
        onDelete={handleDelete}
      />
    </div>
  );
}

function getDepth(folders: FolderNode[], id: string): number {
  let depth = 0;
  let cur = folders.find((f) => f.id === id);
  while (cur?.parentId) {
    depth++;
    cur = folders.find((f) => f.id === cur!.parentId);
  }
  return depth;
}

// ────────────────────────────────────────────────────────────────────────────
// Folder Tree
// ────────────────────────────────────────────────────────────────────────────
function FolderTree({
  folders,
  expanded,
  onToggle,
  onSelect,
  selected,
}: {
  folders: FolderNode[];
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  selected: string;
}) {
  const roots = folders.filter((f) => f.parentId === null);
  return (
    <div className="space-y-0.5">
      {roots.map((r) => (
        <FolderTreeNode
          key={r.id}
          node={r}
          folders={folders}
          expanded={expanded}
          onToggle={onToggle}
          onSelect={onSelect}
          selected={selected}
          depth={0}
        />
      ))}
    </div>
  );
}

function FolderTreeNode({
  node,
  folders,
  expanded,
  onToggle,
  onSelect,
  selected,
  depth,
}: {
  node: FolderNode;
  folders: FolderNode[];
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  selected: string;
  depth: number;
}) {
  const children = folders.filter((f) => f.parentId === node.id);
  const isOpen = expanded.has(node.id);
  const isSel = selected === node.id;
  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 rounded-[3px] py-1 pr-1 text-sm",
          isSel ? "bg-[#DEECF9] text-[#0078D4]" : "hover:bg-[#EDEBE9]"
        )}
        style={{ paddingLeft: depth * 12 + 4 }}
      >
        {children.length > 0 ? (
          <button
            onClick={() => onToggle(node.id)}
            className="p-0.5 text-muted-foreground"
          >
            {isOpen ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
          </button>
        ) : (
          <span className="w-4" />
        )}
        <button
          onClick={() => onSelect(node.id)}
          className="flex flex-1 items-center gap-1.5 text-left"
        >
          {isOpen ? (
            <FolderOpen
              className="h-3.5 w-3.5"
              style={{ color: node.color || "#FFB900" }}
            />
          ) : (
            <Folder
              className="h-3.5 w-3.5"
              style={{ color: node.color || "#FFB900" }}
            />
          )}
          <span className="truncate">{node.name}</span>
        </button>
      </div>
      <AnimatePresence>
        {isOpen && children.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.15 }}
          >
            {children.map((c) => (
              <FolderTreeNode
                key={c.id}
                node={c}
                folders={folders}
                expanded={expanded}
                onToggle={onToggle}
                onSelect={onSelect}
                selected={selected}
                depth={depth + 1}
              />
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Grid View
// ────────────────────────────────────────────────────────────────────────────
function GridView({
  docs,
  onOpen,
  onStar,
  onRename,
  onDelete,
}: {
  docs: DocItem[];
  onOpen: (d: DocItem) => void;
  onStar: (id: string) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {docs.map((d) => {
        const meta = FILE_META[d.type];
        const Icon = meta.icon;
        return (
          <motion.div
            key={d.id}
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="group relative cursor-pointer rounded-[4px] border border-[#EDEBE9] bg-card p-3 hover:border-[#0078D4] hover:shadow-md"
            onClick={() => onOpen(d)}
          >
            <div className="absolute right-2 top-2 flex items-center gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onStar(d.id);
                }}
                className={cn(
                  "rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-100",
                  d.starred && "opacity-100"
                )}
              >
                <Star
                  className={cn(
                    "h-3.5 w-3.5",
                    d.starred ? "fill-[#FFB900] text-[#FFB900]" : "text-[#605E5C]"
                  )}
                />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    onClick={(e) => e.stopPropagation()}
                    className="rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <MoreHorizontal className="h-3.5 w-3.5 text-[#605E5C]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-[4px]">
                  <DropdownMenuItem onClick={() => onOpen(d)}>
                    <Eye className="mr-2 h-3.5 w-3.5" /> Preview
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onRename(d.id)}>
                    <Pencil className="mr-2 h-3.5 w-3.5" /> Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => toast.success("Link copied to clipboard")}
                  >
                    <Copy className="mr-2 h-3.5 w-3.5" /> Copy link
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onDelete(d.id)}
                    className="text-[#A4262C]"
                  >
                    <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-[4px]"
              style={{ backgroundColor: `${meta.color}15` }}
            >
              <Icon className="h-8 w-8" style={{ color: meta.color }} />
            </div>
            <div className="mt-2 truncate text-center text-sm font-medium" style={{ color: "#323130" }}>
              {d.name}
            </div>
            <div className="mt-0.5 text-center text-[10px] text-muted-foreground">
              {formatSize(d.size)} • {timeAgo(d.modified)}
            </div>
            {d.shared ? (
              <div className="mt-1 flex items-center justify-center gap-1 text-[10px] text-[#107C10]">
                <Share2 className="h-2.5 w-2.5" /> Shared
              </div>
            ) : null}
          </motion.div>
        );
      })}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// List View
// ────────────────────────────────────────────────────────────────────────────
function ListView({
  docs,
  onOpen,
  onStar,
  onRename,
  onDelete,
}: {
  docs: DocItem[];
  onOpen: (d: DocItem) => void;
  onStar: (id: string) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-2 font-medium">Name</th>
            <th className="px-3 py-2 font-medium">Type</th>
            <th className="px-3 py-2 font-medium">Size</th>
            <th className="px-3 py-2 font-medium">Modified</th>
            <th className="px-3 py-2 font-medium">By</th>
            <th className="px-3 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {docs.map((d) => {
            const meta = FILE_META[d.type];
            const Icon = meta.icon;
            return (
              <tr
                key={d.id}
                className="cursor-pointer border-b border-[#EDEBE9] last:border-0 hover:bg-[#FAF9F8]"
                onClick={() => onOpen(d)}
              >
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onStar(d.id);
                      }}
                    >
                      <Star
                        className={cn(
                          "h-3.5 w-3.5",
                          d.starred
                            ? "fill-[#FFB900] text-[#FFB900]"
                            : "text-[#605E5C]"
                        )}
                      />
                    </button>
                    <Icon className="h-4 w-4" style={{ color: meta.color }} />
                    <span className="font-medium" style={{ color: "#323130" }}>
                      {d.name}
                    </span>
                    {d.shared ? (
                      <Share2 className="h-3 w-3 text-[#107C10]" />
                    ) : null}
                  </div>
                </td>
                <td className="px-3 py-2 text-xs text-muted-foreground">{meta.label}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {formatSize(d.size)}
                </td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {timeAgo(d.modified)}
                </td>
                <td className="px-3 py-2 text-xs">{d.modifiedBy}</td>
                <td className="px-3 py-2 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        onClick={(e) => e.stopPropagation()}
                        className="text-[#605E5C] hover:text-[#323130]"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-[4px]">
                      <DropdownMenuItem onClick={() => onOpen(d)}>
                        <Eye className="mr-2 h-3.5 w-3.5" /> Preview
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onRename(d.id)}>
                        <Pencil className="mr-2 h-3.5 w-3.5" /> Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => toast.success("Link copied")}
                      >
                        <Copy className="mr-2 h-3.5 w-3.5" /> Copy link
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => toast.success("Moving...")}
                      >
                        <Move className="mr-2 h-3.5 w-3.5" /> Move
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => onDelete(d.id)}
                        className="text-[#A4262C]"
                      >
                        <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Upload Dialog (mock)
// ────────────────────────────────────────────────────────────────────────────
function UploadDialog({
  open,
  onOpenChange,
  onUpload,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onUpload: (files: { name: string; type: FileType; size: number }[]) => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  const [files, setFiles] = useState<{ name: string; type: FileType; size: number }[]>([]);

  const handleAddMock = () => {
    const samples: { name: string; type: FileType; size: number }[] = [
      { name: "Report.docx", type: "doc", size: 245000 },
      { name: "Photo.png", type: "image", size: 1800000 },
      { name: "Data.xlsx", type: "spreadsheet", size: 320000 },
    ];
    setFiles((prev) => [...prev, samples[prev.length % samples.length]]);
  };

  const guessType = (name: string): FileType => {
    const ext = name.split(".").pop()?.toLowerCase();
    if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext || "")) return "image";
    if (["xlsx", "xls", "csv"].includes(ext || "")) return "spreadsheet";
    if (["zip", "rar", "7z", "tar", "gz"].includes(ext || "")) return "archive";
    if (["js", "ts", "py", "java", "go", "rs", "yaml", "yml", "json"].includes(ext || "")) return "code";
    if (["mp4", "mov", "avi", "mkv"].includes(ext || "")) return "video";
    if (["mp3", "wav", "m4a", "ogg"].includes(ext || "")) return "audio";
    if (["pdf"].includes(ext || "")) return "pdf";
    if (["doc", "docx", "txt", "md"].includes(ext || "")) return "doc";
    return "other";
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fs = Array.from(e.target.files || []).map((f) => ({
      name: f.name,
      type: guessType(f.name),
      size: f.size,
    }));
    setFiles((prev) => [...prev, ...fs]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Upload Files</DialogTitle>
          <DialogDescription>
            Drag &amp; drop files or browse. Max {formatSize(STORAGE_QUOTA)} per workspace.
          </DialogDescription>
        </DialogHeader>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const fs = Array.from(e.dataTransfer.files).map((f) => ({
              name: f.name,
              type: guessType(f.name),
              size: f.size,
            }));
            setFiles((prev) => [...prev, ...fs]);
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-[4px] border-2 border-dashed p-8 text-center transition-colors",
            dragOver ? "border-[#0078D4] bg-[#DEECF9]" : "border-[#EDEBE9]"
          )}
        >
          <Cloud className="h-10 w-10 text-[#0078D4]" />
          <p className="mt-2 text-sm font-medium" style={{ color: "#323130" }}>
            Drop files here
          </p>
          <p className="text-xs text-muted-foreground">or</p>
          <label className="mt-1 cursor-pointer rounded-[4px] bg-[#0078D4] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#106EBE]">
            Browse
            <input
              type="file"
              multiple
              className="hidden"
              onChange={handleFileInput}
            />
          </label>
          <button
            onClick={handleAddMock}
            className="mt-2 text-[10px] text-[#605E5C] underline"
          >
            Add a sample file
          </button>
        </div>
        {files.length > 0 ? (
          <div className="max-h-40 space-y-1 overflow-y-auto rounded-[4px] border border-[#EDEBE9] p-2">
            {files.map((f, i) => {
              const meta = FILE_META[f.type];
              const Icon = meta.icon;
              return (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-[3px] p-1.5 hover:bg-[#FAF9F8]"
                >
                  <Icon className="h-4 w-4" style={{ color: meta.color }} />
                  <span className="flex-1 truncate text-sm">{f.name}</span>
                  <span className="text-xs text-muted-foreground">{formatSize(f.size)}</span>
                  <button
                    onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-[#605E5C]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-[4px]"
          >
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (files.length === 0) {
                toast.error("Please add at least one file");
                return;
              }
              onUpload(files);
              setFiles([]);
            }}
            className="rounded-[4px] bg-[#0078D4] hover:bg-[#106EBE]"
          >
            <Upload className="h-4 w-4" /> Upload {files.length > 0 ? `(${files.length})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Preview Dialog
// ────────────────────────────────────────────────────────────────────────────
function PreviewDialog({
  doc,
  open,
  onOpenChange,
  onStar,
  onDelete,
}: {
  doc: DocItem | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onStar: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  if (!doc) return null;
  const meta = FILE_META[doc.type];
  const Icon = meta.icon;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[4px] sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5" style={{ color: meta.color }} />
            {doc.name}
          </DialogTitle>
          <DialogDescription>
            {meta.label} • v{doc.version} • {formatSize(doc.size)}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center rounded-[4px] border border-[#EDEBE9] bg-[#FAF9F8] p-12">
          <div
            className="flex h-32 w-32 items-center justify-center rounded-[8px]"
            style={{ backgroundColor: `${meta.color}15` }}
          >
            <Icon className="h-16 w-16" style={{ color: meta.color }} />
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Preview not available</p>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Modified
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              {new Date(doc.modified).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Modified By
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
              {doc.modifiedBy}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onStar(doc.id)}
            className="rounded-[4px]"
          >
            <Star
              className={cn(
                "mr-2 h-4 w-4",
                doc.starred ? "fill-[#FFB900] text-[#FFB900]" : ""
              )}
            />
            {doc.starred ? "Unstar" : "Star"}
          </Button>
          <Button
            variant="outline"
            onClick={() => toast.success("Download started")}
            className="rounded-[4px]"
          >
            <Download className="h-4 w-4" /> Download
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              onDelete(doc.id);
              onOpenChange(false);
            }}
            className="rounded-[4px] text-[#A4262C]"
          >
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
