"use client";

// ============================================================
// Projects module — Full-page form shell (v2)
//
// Replaces modal dialogs for CRUD (project create/edit, task
// create/edit/detail, milestone, log time) with a TRUE FULL
// PAGE form. The shell renders INSIDE the module content area
// (absolute inset-0 of the module root) so it NEVER covers the
// left sidebar, top navbar, left dock or right icon bar.
//
// v2 behaviour:
//   - opaque background — the underlying section is fully
//     replaced, so it reads as a dedicated page (not a modal)
//   - page header bar (icon, title, subtitle, actions, close)
//   - optional toolbar row (search + filters for the gallery)
//   - body scrolls; "center" variant keeps form fields centered
//     (mx-auto) while "page" variant uses the full width
//     (template gallery grid)
//   - closes on Escape and on the header X
// ============================================================
import * as React from "react";
const { useEffect } = React;
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, X } from "lucide-react";

export function FullPageForm({
  open, onClose, backLabel, onBack, icon: Icon, iconColor = "#5C2D91", title, subtitle,
  children, footer, width = "max-w-2xl",
  variant = "center", toolbar, headerActions,
}: {
  open: boolean;
  onClose: () => void;
  /** Optional "← Back to …" affordance shown in the header (reads as page navigation) */
  backLabel?: string;
  onBack?: () => void;
  icon?: any;
  iconColor?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Centered column width for the "center" variant */
  width?: string;
  /** "center" = centered form column · "page" = full-width content (galleries) */
  variant?: "center" | "page";
  /** Optional toolbar row under the header (search input, filters…) */
  toolbar?: React.ReactNode;
  /** Optional buttons rendered next to the close X */
  headerActions?: React.ReactNode;
}) {
  // Escape closes the form
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="fullpage-form"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="absolute inset-0 z-40 flex flex-col bg-background"
          role="dialog"
          aria-modal="true"
          aria-label={typeof title === "string" ? title : "Form"}
        >
          {/* Page header */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              {backLabel && onBack && (
                <button
                  onClick={onBack}
                  className="flex h-7 shrink-0 items-center gap-1 rounded-[4px] px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  aria-label={backLabel}
                  title={backLabel}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{backLabel}</span>
                </button>
              )}
              {Icon && (
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]"
                  style={{ backgroundColor: `${iconColor}15` }}
                >
                  <Icon className="h-4.5 w-4.5" style={{ color: iconColor }} />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold leading-tight tracking-tight sm:text-lg">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{subtitle}</p>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {headerActions}
              <button
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Close form"
                title="Close (Esc)"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Toolbar — search & filters */}
          {toolbar && (
            <div className="shrink-0 border-b border-border bg-muted/20 px-4 py-2.5 sm:px-6">
              {toolbar}
            </div>
          )}

          {/* Body — scrolls when tall */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
            {variant === "page" ? (
              children
            ) : (
              <div className={`mx-auto w-full ${width}`}>{children}</div>
            )}
          </div>

          {/* Sticky footer */}
          {footer && (
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-3 sm:px-6">
              {footer}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
