"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormMessage } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";

/**
 * Asks before an action with consequences (stock, payments, deleting).
 * The body explains exactly what will happen; errors stay in the dialog.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  tone = "primary",
  pending = false,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  tone?: "primary" | "danger" | "gold";
  pending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!pending) onCancel();
      }}
      title={title}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onCancel} disabled={pending}>
            Go back
          </Button>
          <Button variant={tone} onClick={onConfirm} disabled={pending}>
            {pending ? <Spinner label="Working" /> : null}
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="space-y-3 type-body text-ink">{children}</div>
      {error ? (
        <div className="mt-4">
          <FormMessage tone="error">{error}</FormMessage>
        </div>
      ) : null}
    </Dialog>
  );
}
