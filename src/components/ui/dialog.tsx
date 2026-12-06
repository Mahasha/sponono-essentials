"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "./cn";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** "drawer" slides in from the right; "modal" is centred. */
  variant?: "drawer" | "modal";
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * Accessible dialog built on the native <dialog> element: showModal() gives
 * focus trapping, Escape to close and an inert background for free.
 */
export function Dialog({ open, onClose, title, description, variant = "modal", footer, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Close if the component unmounts while open (e.g. navigation).
  useEffect(() => {
    const dialog = ref.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onClick={(event) => {
        // A click on the dialog element itself is a click on the backdrop.
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "bg-transparent p-0 text-ink",
        variant === "drawer"
          ? "drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-md"
          : "modal m-auto w-[calc(100%-2rem)] max-w-lg",
      )}
    >
      <div
        className={cn(
          "flex flex-col bg-white shadow-2xl",
          variant === "drawer" ? "h-full" : "max-h-[85dvh] rounded-2xl",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 px-5 py-4">
          <div>
            <h2 id={titleId} className="font-display text-xl font-semibold text-ink">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-sm text-ink-soft">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 rounded-lg p-2 text-ink-soft hover:bg-stone-100 hover:text-ink"
            aria-label="Close"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="border-t border-stone-200 px-5 py-4">{footer}</div> : null}
      </div>
    </dialog>
  );
}
