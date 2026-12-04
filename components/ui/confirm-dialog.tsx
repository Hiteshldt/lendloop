"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "./button";

/**
 * Confirmation for consequential actions. Built on the native <dialog>
 * element, which gives focus trapping, Escape to close and an inert
 * background for free. The confirm button shows progress and the dialog
 * stays open if the action fails, so the person can read the error.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = "primary",
  onConfirm,
  onClose,
  confirmDisabled,
  children,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  tone?: "primary" | "danger";
  onConfirm: () => Promise<boolean | void>;
  onClose: () => void;
  confirmDisabled?: boolean;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const confirm = async () => {
    setPending(true);
    try {
      const keepOpen = (await onConfirm()) === false;
      if (!keepOpen) onClose();
    } finally {
      setPending(false);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onCancel={(event) => {
        if (pending) event.preventDefault();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(92vw,30rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-ink shadow-[0_24px_48px_-16px_rgb(23_23_56/0.35)]"
    >
      <div className="px-6 pt-6 pb-5">
        <h2 id={titleId} className="text-[1.25rem] leading-tight">
          {title}
        </h2>
        {description && (
          <div id={descriptionId} className="mt-2 text-[0.95rem] leading-relaxed text-ink-muted">
            {description}
          </div>
        )}
        {children && <div className="mt-4">{children}</div>}
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-line bg-sunken px-6 py-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Go back
        </Button>
        <Button
          variant={tone === "danger" ? "danger" : "primary"}
          onClick={confirm}
          pending={pending}
          disabled={confirmDisabled}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
