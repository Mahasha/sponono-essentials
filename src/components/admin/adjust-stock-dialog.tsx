"use client";

import { Minus, Plus, RefreshCcw } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Dialog } from "@/components/ui/dialog";
import { FormMessage, TextAreaField, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { adjustStock } from "@/lib/actions/admin-stock";
import type { FieldErrors } from "@/lib/types";

export type AdjustableVariant = {
  variantId: string;
  productName: string;
  label: string;
  sku: string;
  stockQuantity: number;
};

type Mode = "restock" | "damaged" | "manual_adjustment";

const MODES: Array<{ value: Mode; title: string; hint: string; icon: typeof Plus }> = [
  { value: "restock", title: "Restock +", hint: "Add units received", icon: Plus },
  { value: "damaged", title: "Damaged −", hint: "Write off units", icon: Minus },
  { value: "manual_adjustment", title: "Manual adjustment", hint: "Set the counted total", icon: RefreshCcw },
];

export function AdjustStockDialog({
  variant,
  onClose,
  onAdjusted,
}: {
  variant: AdjustableVariant | null;
  onClose: () => void;
  onAdjusted: (message: string) => void;
}) {
  return (
    <Dialog
      open={variant !== null}
      onClose={onClose}
      title="Adjust stock"
      description={variant ? `${variant.productName} · ${variant.label} (${variant.sku})` : undefined}
    >
      {/* Re-mount per variant so the form starts clean each time. */}
      {variant ? <AdjustStockForm key={variant.variantId} variant={variant} onDone={onAdjusted} onCancel={onClose} /> : null}
    </Dialog>
  );
}

function AdjustStockForm({
  variant,
  onDone,
  onCancel,
}: {
  variant: AdjustableVariant;
  onDone: (message: string) => void;
  onCancel: () => void;
}) {
  const [mode, setMode] = useState<Mode>("restock");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [pending, startTransition] = useTransition();

  const amount = quantity.trim() === "" ? Number.NaN : Number(quantity);
  const valid = Number.isInteger(amount) && amount >= 0;
  const projected = !valid
    ? null
    : mode === "restock"
      ? variant.stockQuantity + amount
      : mode === "damaged"
        ? variant.stockQuantity - amount
        : amount;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await adjustStock({ variantId: variant.variantId, reason: mode, quantity: amount, note });
      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      onDone(
        `${variant.productName} (${variant.label}): ${result.data.previousQuantity} → ${result.data.newQuantity} units.`,
      );
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Type</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {MODES.map(({ value, title, hint, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer flex-col gap-0.5 rounded-xl border p-3 text-sm transition-colors",
                mode === value ? "border-spice-700 bg-spice-50 ring-1 ring-spice-700" : "border-stone-300 hover:border-spice-600",
              )}
            >
              <input
                type="radio"
                name="mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="sr-only"
              />
              <span className="flex items-center gap-1.5 font-semibold">
                <Icon className="size-4" aria-hidden="true" />
                {title}
              </span>
              <span className="text-ink-soft">{hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <TextField
        id="adjust-quantity"
        label={mode === "manual_adjustment" ? "Counted stock (new total)" : "Quantity"}
        type="number"
        inputMode="numeric"
        min={0}
        required
        value={quantity}
        onChange={(event) => setQuantity(event.target.value)}
        error={fieldErrors.quantity}
        hint={
          projected === null
            ? `Currently ${variant.stockQuantity} in stock.`
            : `Stock will change from ${variant.stockQuantity} to ${projected}.`
        }
      />

      <TextAreaField
        id="adjust-note"
        label="Reason / note"
        required
        rows={2}
        placeholder={
          mode === "restock"
            ? "e.g. Delivery from supplier, invoice 1234"
            : mode === "damaged"
              ? "e.g. 2 jars broken in storage"
              : "e.g. Monthly stock take"
        }
        value={note}
        onChange={(event) => setNote(event.target.value)}
        error={fieldErrors.note}
        maxLength={500}
      />

      {error ? <FormMessage tone="error">{error}</FormMessage> : null}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || !valid || note.trim().length < 3}>
          {pending ? <Spinner label="Saving" /> : null}
          Save adjustment
        </Button>
      </div>
    </form>
  );
}
