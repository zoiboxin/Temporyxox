"use client";

// ============================================================
// Projects module — Settings view (custom workflows per project)
// ============================================================
import * as React from "react";
const { useState, useEffect } = React;
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Plus,
  RotateCcw,
  Save,
  Workflow,
  X,
} from "lucide-react";
import {
  DEFAULT_STAGES,
  NEUTRAL,
  PROJECTS_PURPLE,
  PROJECT_COLORS,
  SUCCESS,
  WARNING,
  getStages,
  newId,
  stageIcon,
  WORKFLOW_PRESETS,
  type Stage,
} from "./constants";
import { EmptyState } from "./shared";

// ============================================================
// Settings view (custom workflows per project)
//
// Saving a workflow PATCHes the project's metadata.workflowStages
// and invalidates the projects queries — the Board section reads
// the same data, so its kanban columns change IMMEDIATELY after
// saving. The selected project lives in the app store, so the
// Board ↔ Settings round-trip keeps context (Board's "Edit
// workflow" button preselects this project, and "View on board"
// jumps back with the workflow applied).
// ============================================================
export function SettingsTab({ projects, loading, onViewBoard }: {
  projects: any[];
  loading: boolean;
  /** Jump to the Board section with this project selected */
  onViewBoard?: (projectId: string) => void;
}) {
  const qc = useQueryClient();
  // Store-driven selection — survives section switches (Board → Settings)
  const projectId = useAppStore((s) => s.projectsSettingsProject);
  const setProjectId = useAppStore((s) => s.setProjectsSettingsProject);
  const project = projects.find((p) => p.id === projectId);
  const [stages, setStages] = useState<Stage[]>([]);
  const [dirty, setDirty] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // If the stored selection points to a deleted project, fall back to none
  // so the picker never renders an empty/invalid value.
  useEffect(() => {
    if (
      projectId &&
      projects.length > 0 &&
      !projects.some((p) => p.id === projectId)
    ) {
      setProjectId("");
    }
  }, [projects, projectId, setProjectId]);

  useEffect(() => {
    if (project) {
      setStages(getStages(project));
      setDirty(false);
    }
  }, [projectId, project]);

  const saveMut = useMutation({
    mutationFn: (body: any) => api.patch(`/api/ms/projects/${projectId}`, body),
    onSuccess: () => {
      toast.success("Workflow saved — the board columns for this project now follow these stages");
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
      setDirty(false);
      setSavedAt(Date.now());
    },
    onError: (e: any) => toast.error(e.message || "Failed to save"),
  });

  const moveStage = (idx: number, dir: -1 | 1) => {
    const next = [...stages];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setStages(next);
    setDirty(true);
  };

  const addStage = () => {
    const label = newLabel.trim();
    if (!label) return;
    setStages([
      ...stages,
      {
        id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || newId(),
        label,
        color: PROJECTS_PURPLE,
      },
    ]);
    setNewLabel("");
    setDirty(true);
  };

  const removeStage = (idx: number) => {
    setStages(stages.filter((_, i) => i !== idx));
    setDirty(true);
  };

  const updateStage = (idx: number, patch: Partial<Stage>) => {
    const next = [...stages];
    next[idx] = { ...next[idx], ...patch };
    setStages(next);
    setDirty(true);
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-[4px]">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-1.5 text-base font-semibold">
            <Workflow className="h-4 w-4" style={{ color: PROJECTS_PURPLE }} />
            Custom Workflows
          </CardTitle>
          <CardDescription className="text-xs">
            Define the stages each project moves work through — Kanban board columns follow these
            stages automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Project</Label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger className="rounded-[4px] sm:max-w-sm">
                <SelectValue placeholder="Select a project to configure its workflow" />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    <span className="mr-2 inline-block h-2 w-2 rounded-[1px]" style={{ backgroundColor: p.color }} />
                    {p.name} ({p.key})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <Skeleton className="h-40 w-full rounded-[4px]" />
          ) : !projectId || !project ? (
            <EmptyState
              icon={Workflow}
              title="Select a project"
              desc="Choose a project above to edit its workflow stages."
            />
          ) : (
            <>
              <div className="space-y-2">
                {stages.map((s, idx) => {
                  const Icon = stageIcon(s.id);
                  return (
                    <div
                      key={`${s.id}-${idx}`}
                      className="flex flex-wrap items-center gap-2 rounded-[4px] border border-border bg-muted/20 p-2"
                    >
                      <div className="flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 rounded-[4px] p-0"
                          onClick={() => moveStage(idx, -1)}
                          disabled={idx === 0}
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 rounded-[4px] p-0"
                          onClick={() => moveStage(idx, 1)}
                          disabled={idx === stages.length - 1}
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: s.color }} />
                      <Input
                        value={s.label}
                        onChange={(e) => updateStage(idx, { label: e.target.value })}
                        className="h-7 w-40 rounded-[4px] text-xs"
                      />
                      <span className="font-mono text-[9px] text-muted-foreground">{s.id}</span>
                      <span className="flex-1" />
                      <div className="flex items-center gap-1">
                        {PROJECT_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => updateStage(idx, { color: c })}
                            className="h-4 w-4 rounded-[3px] transition-transform hover:scale-110"
                            style={{
                              backgroundColor: c,
                              outline: s.color === c ? `1.5px solid ${c}` : "none",
                              outlineOffset: 1,
                            }}
                          />
                        ))}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 rounded-[4px] p-0 hover:text-destructive"
                        onClick={() => removeStage(idx)}
                        disabled={stages.length <= 2}
                        title={stages.length <= 2 ? "A workflow needs at least 2 stages" : "Remove stage"}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Input
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="New stage name…"
                  className="h-8 w-48 rounded-[4px] text-xs"
                  onKeyDown={(e) => e.key === "Enter" && addStage()}
                />
                <Button variant="outline" size="sm" className="h-8 rounded-[4px]" onClick={addStage}>
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add Stage
                </Button>
                <span className="flex-1" />
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-[4px]"
                  onClick={() => {
                    setStages(DEFAULT_STAGES);
                    setDirty(true);
                  }}
                >
                  <RotateCcw className="mr-1 h-3.5 w-3.5" />
                  Reset to Default
                </Button>
                <Button
                  size="sm"
                  className="h-8 rounded-[4px] text-white"
                  style={{ backgroundColor: PROJECTS_PURPLE }}
                  disabled={!dirty || saveMut.isPending || stages.length < 2}
                  onClick={() =>
                    saveMut.mutate({ metadata: { ...project.metadata, workflowStages: stages } })
                  }
                >
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  {saveMut.isPending ? "Saving…" : "Save Workflow"}
                </Button>
                {onViewBoard && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-[4px]"
                    title="Open the Board section for this project — columns follow this workflow"
                    onClick={() => onViewBoard(projectId)}
                  >
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" style={{ color: PROJECTS_PURPLE }} />
                    View on Board
                  </Button>
                )}
              </div>
              {dirty && (
                <p className="text-[10px] font-medium" style={{ color: WARNING }}>
                  Unsaved changes — tasks keep their current status; unknown statuses appear in an
                  “Other” column on the board.
                </p>
              )}
              {!dirty && savedAt != null && (
                <p className="text-[10px] font-medium" style={{ color: SUCCESS }}>
                  Saved — open the Board section (or press “View on Board”) to see the updated columns.
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-[4px]">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Workflow Presets</CardTitle>
          <CardDescription className="text-xs">
            Quickly apply a proven flow from project detail pages, or build a custom one here.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {WORKFLOW_PRESETS.map((p) => (
            <div key={p.name} className="rounded-[4px] border border-border p-2.5">
              <div className="text-xs font-semibold">{p.name}</div>
              <div className="mt-0.5 text-[10px] text-muted-foreground">{p.desc}</div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {p.stages.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-[2px] px-1 py-0 text-[9px] font-semibold"
                    style={{ backgroundColor: `${s.color || NEUTRAL}14`, color: s.color || NEUTRAL }}
                  >
                    {s.label}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
