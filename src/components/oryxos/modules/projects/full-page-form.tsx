"use client";

// ============================================================
// Projects module — Full-page form shell
//
// Replaces modal dialogs for CRUD (project create/edit, task
// create/edit/detail, milestone, log time) with a FULL PAGE
// form that:
//   - renders INSIDE the module content area (absolute inset-0
//     of the module root) so it NEVER covers the left sidebar,
//     top navbar, left dock or right icon bar
//   - keeps the form centered horizontally & vertically
//   - scrolls when taller than the available area
//   - closes on Escape and on the backdrop X
// ============================================================
import * as React from "react";
const { useEffect } = React;
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

export function FullPageForm({
  open, onClose, icon: Icon, iconColor = "#5C2D91", title, subtitle,
  children, footer, width = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  icon?: any;
  iconColor?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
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
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="absolute inset-0 z-40 flex items-start justify-center overflow-y-auto bg-background/80 p-4 backdrop-blur-[2px] sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={typeof title === "string" ? title : "Form"}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={`my-auto flex max-h-full w-full flex-col overflow-hidden rounded-[4px] border border-border bg-card shadow-xl ${width}`}
          >
            {/* Form header */}
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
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
              <button
                onClick={onClose}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Close form"
                title="Close (Esc)"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form body — scrolls when tall */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>

            {/* Sticky footer */}
            {footer && (
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-3 sm:px-5">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
