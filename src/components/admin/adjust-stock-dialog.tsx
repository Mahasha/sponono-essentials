"use client";

import { ArrowRight, Minus, Plus, RefreshCcw } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceCard } from "@/components/ui/choice-card";
import { cn } from "@/components/ui/cn";
import { Dialog } from "@/components/ui/dialog";
import { FormMessage, TextAreaField, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { adjustStock } from "@/lib/actions/admin-stock";
import { STOCK_REASON_LABELS } from "@/lib/labels";
import type { FieldErrors } from "@/lib/types";
import { AdminStockStatus } from "./admin-ui";

export type AdjustableVariant = {
  variantId: string;
  productName: string;
  label: string;
  sku: string;
  stockQuantity: number;
  threshold: number;
};

export type AdjustResult = { message: string; previousQuantity: number; newQuantity: number };

type Mode = "restock" | "damaged" | "manual_adjustment";

const MODES: Array<{ value: Mode; description: string; icon: typeof Plus }> = [
  { value: "restock", description: "Add units you received", icon: Plus },
  { value: "damaged", description: "Write off broken or spoilt units", icon: Minus },
  { value: "manual_adjustment", description: "Set the total you counted", icon: RefreshCcw },
];

const QUANTITY_LABELS: Record<Mode, string> = {
  restock: "Units received",
  damaged: "Units to write off",
  manual_adjustment: "Counted stock (new total)",
};

const NOTE_PLACEHOLDERS: Record<Mode, string> = {
  restock: "e.g. Delivery from supplier, invoice 1234",
  damaged: "e.g. 2 jars broken in storage",
  manual_adjustment: "e.g. Monthly stock take",
};

/**
 * Restock, write-off or stock-take for one variant. Shows the stock before and
 * after, checks the same rules as adjust_stock(), and every change is written
 * to the stock movement log by the database.
 */
export function AdjustStockDialog({
  variant,
  onClose,
  onAdjusted,
}: {
  variant: AdjustableVariant | null;
  onClose: () => void;
  onAdjusted: (result: AdjustResult) => void;
}) {
  return (
    <Dialog
      open={variant !== null}
      onClose={onClose}
      title="Adjust stock"
      description={variant ? `${variant.productName} · ${variant.label}` : undefined}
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
  onDone: (result: AdjustResult) => void;
  onCancel: () => void;
}) {
  const [mode, setMode] = useState<Mode>("restock");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [pending, startTransition] = useTransition();

  const current = variant.stockQuantity;
  const amount = quantity.trim() === "" ? Number.NaN : Number(quantity);
  const whole = Number.isInteger(amount) && amount >= 0 && amount <= 100000;

  // The same rules adjust_stock() applies, so the admin sees them before saving.
  let problem: string | null = null;
  if (quantity.trim() !== "") {
    if (!whole) problem = "Enter a whole number between 0 and 100000.";
    else if (mode === "restock" && amount < 1) problem = "Restock at least 1 unit.";
    else if (mode === "damaged" && amount < 1) problem = "Write off at least 1 unit.";
    else if (mode === "damaged" && amount > current) problem = `You can write off at most ${current} units (current stock).`;
    else if (mode === "manual_adjustment" && amount === current) problem = `Stock is already ${current}. No adjustment needed.`;
  }
  const projected =
    !whole || problem
      ? null
      : mode === "restock"
        ? current + amount
        : mode === "damaged"
          ? current - amount
          : amount;
  const change = projected === null ? 0 : projected - current;
  const noteOk = note.trim().length >= 3;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (projected === null || !noteOk || pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await adjustStock({ variantId: variant.variantId, reason: mode, quantity: amount, note });
        if (!result.ok) {
          setError(result.error);
          setFieldErrors(result.fieldErrors ?? {});
          return;
        }
        onDone({
          message: `${variant.productName} (${variant.label}): ${result.data.previousQuantity} → ${result.data.newQuantity} units, logged as ${STOCK_REASON_LABELS[mode]}.`,
          previousQuantity: result.data.previousQuantity,
          newQuantity: result.data.newQuantity,
        });
      } catch {
        setError("We couldn't reach the server, so stock was not changed. Check your connection and try again.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex items-center justify-between gap-3 rounded-control border border-line bg-sand/60 px-4 py-3">
        <div className="min-w-0">
          <p className="type-secondary text-ink-soft">
            SKU <span className="type-code text-ink">{variant.sku}</span>
          </p>
          <div className="mt-1">
            <AdminStockStatus quantity={current} threshold={variant.threshold} />
          </div>
        </div>
        <div className="text-right">
          <p className="type-secondary text-ink-soft">In stock now</p>
          <p className="text-3xl font-bold text-ink tabular-nums">{current}</p>
        </div>
      </div>

      <fieldset>
        <legend className="mb-2 type-label text-ink">What happened?</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {MODES.map(({ value, description, icon: Icon }) => (
            <ChoiceCard
              key={value}
              id={`adjust-reason-${value}`}
              name="adjust-reason"
              value={value}
              checked={mode === value}
              onChange={() => {
                setMode(value);
                setFieldErrors({});
                setError(null);
              }}
              title={STOCK_REASON_LABELS[value]}
              description={description}
              icon={<Icon className="size-4 shrink-0 text-spice-700" aria-hidden="true" />}
              size="sm"
            />
          ))}
        </div>
      </fieldset>

      <TextField
        id="adjust-quantity"
        label={QUANTITY_LABELS[mode]}
        type="number"
        inputMode="numeric"
        min={0}
        max={100000}
        required
        value={quantity}
        onChange={(event) => setQuantity(event.target.value)}
        error={fieldErrors.quantity ?? problem ?? undefined}
        hint={mode === "manual_adjustment" ? "The new total after your count." : undefined}
      />

      <TextAreaField
        id="adjust-note"
        label="Note"
        required
        rows={2}
        placeholder={NOTE_PLACEHOLDERS[mode]}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        error={fieldErrors.note}
        hint="Saved in the stock movement history. At least 3 characters."
        maxLength={500}
      />

      {/* Expected result, shown before anything is saved. */}
      <div
        aria-live="polite"
        className={cn(
          "rounded-control border px-4 py-3",
          projected === null ? "border-dashed border-line-strong bg-white" : "border-spice-200 bg-spice-50",
        )}
      >
        {projected === null ? (
          <p className="type-secondary text-ink-soft">Enter a quantity to see the new stock level.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="type-secondary text-ink-soft">Stock after saving</p>
            <p className="flex items-center gap-2 text-xl font-bold text-ink tabular-nums">
              {current}
              <ArrowRight className="size-5 text-ink-soft" aria-hidden="true" />
              {projected}
              <span className="sr-only">units</span>
            </p>
            <p className={cn("type-label tabular-nums", change > 0 ? "text-success" : "text-error")}>
              {change > 0 ? `+${change}` : change} unit{Math.abs(change) === 1 ? "" : "s"}
            </p>
          </div>
        )}
      </div>

      {error ? <FormMessage tone="error">{error}</FormMessage> : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || projected === null || !noteOk}>
          {pending ? <Spinner label="Saving" /> : null}
          {projected === null ? "Save adjustment" : `Save: set stock to ${projected}`}
        </Button>
      </div>
    </form>
  );
}
