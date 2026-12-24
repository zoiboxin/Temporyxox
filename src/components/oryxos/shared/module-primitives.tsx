"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

// Shared Office 365-themed primitives used by the rebuilt module files.

export const OFFICE = {
  primary: "#0078D4",
  text: "#323130",
  muted: "#605E5C",
  border: "#EDEBE9",
  success: "#107C10",
  danger: "#A4262C",
  warning: "#FFB900",
  purple: "#5C2D91",
  teal: "#008575",
  orange: "#D83B01",
} as const;

export function ModuleHeader({
  icon: Icon,
  accent,
  title,
  description,
  actions,
}: {
  icon: LucideIcon;
  accent: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-[4px]"
            style={{ backgroundColor: accent }}
          >
            <Icon className="h-4 w-4 text-white" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: OFFICE.text }}>
            {title}
          </h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export interface SubTabDef {
  id: string;
  label: string;
  icon?: LucideIcon;
}

/**
 * Office 365 style horizontal sub-tab bar with animated underline.
 * The underline uses framer-motion `layoutId` for smooth sliding between tabs.
 */
export function ModuleSubTabs({
  tabs,
  value,
  onChange,
  layoutId,
}: {
  tabs: SubTabDef[];
  value: string;
  onChange: (id: any) => void;
  layoutId: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-1 border-b border-[#EDEBE9]">
      {tabs.map((t) => {
        const active = t.id === value;
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={cn(
              "relative flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "text-[#0078D4]"
                : "text-[#605E5C] hover:text-[#323130]"
            )}
          >
            {Icon ? <Icon className="h-4 w-4" /> : null}
            <span>{t.label}</span>
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-x-0 -bottom-px h-[2px] rounded-full"
                style={{ backgroundColor: "#0078D4" }}
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  accent,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  /** Optional supporting line under the value — text or small JSX */
  hint?: React.ReactNode;
  accent: string;
}) {
  return (
    <div className="rounded-[4px] border border-[#EDEBE9] bg-card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <span
          className="flex h-7 w-7 items-center justify-center rounded-[4px]"
          style={{ backgroundColor: accent }}
        >
          <Icon className="h-3.5 w-3.5 text-white" />
        </span>
      </div>
      <div className="mt-2 text-2xl font-bold" style={{ color: OFFICE.text }}>
        {value}
      </div>
      {hint ? <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#EDEBE9] bg-card p-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EDEBE9]">
        <Icon className="h-6 w-6 text-[#605E5C]" />
      </span>
      <h3 className="mt-3 text-base font-semibold" style={{ color: OFFICE.text }}>
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export const PRIORITY_DOT: Record<string, string> = {
  low: "#605E5C",
  medium: "#0078D4",
  high: "#FFB900",
  critical: "#A4262C",
};

export const STATUS_BADGE: Record<string, { bg: string; text: string; label: string }> = {
  active: { bg: "#DEECF9", text: "#0078D4", label: "Active" },
  inactive: { bg: "#EDEBE9", text: "#605E5C", label: "Inactive" },
  pending: { bg: "#FFF4CE", text: "#806B00", label: "Pending" },
  approved: { bg: "#DFF6DD", text: "#107C10", label: "Approved" },
  rejected: { bg: "#FDE7E9", text: "#A4262C", label: "Rejected" },
  completed: { bg: "#DFF6DD", text: "#107C10", label: "Completed" },
  archived: { bg: "#EDEBE9", text: "#605E5C", label: "Archived" },
  draft: { bg: "#EDEBE9", text: "#605E5C", label: "Draft" },
};
