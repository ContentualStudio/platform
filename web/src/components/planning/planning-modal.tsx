"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

interface PlanningModalProps {
  children: React.ReactNode;
  className?: string;
  /** Accessible name; rendered by the caller as the dialog's heading. */
  labelledBy: string;
  onClose: () => void;
}

/**
 * Overlay + dialog shell shared by the idea editor, the delete confirm, and the
 * output preview. Closes on Escape and on a backdrop click, restores focus to
 * whatever opened it, and locks background scroll while open.
 */
export function PlanningModal({
  children,
  className,
  labelledBy,
  onClose,
}: PlanningModalProps) {
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, [onClose]);

  // Move focus into the dialog so Escape and Tab land inside it, not on the
  // page behind.
  React.useEffect(() => {
    if (!mounted) {
      return;
    }

    const node = dialogRef.current;

    if (!node) {
      return;
    }

    const focusable = node.querySelector<HTMLElement>(
      "input, select, textarea, button, [href], [tabindex]:not([tabindex='-1'])",
    );

    (focusable ?? node).focus({ preventScroll: true });
  }, [mounted]);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-100 flex animate-[planning-fade-in_150ms_var(--ease-contentual)] items-center justify-center bg-black/40 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      role="presentation"
    >
      <div
        aria-labelledby={labelledBy}
        aria-modal="true"
        className={cn(
          "flex w-[480px] max-w-full animate-[planning-slide-up_200ms_var(--ease-contentual)] flex-col gap-4 rounded-lg border border-border bg-background p-6 shadow-menu outline-none",
          className,
        )}
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
