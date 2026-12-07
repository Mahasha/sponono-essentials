"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/components/ui/cn";

type QuantityStepperProps = {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  size?: "sm" | "md";
};

/**
 * Quantity control: minus, a typeable field and plus. The value always stays
 * between `min` (default 1) and `max` (the stock still available). The field
 * can be cleared while typing; leaving it empty restores the last valid value.
 */
export function QuantityStepper({ value, min = 1, max, onChange, label, size = "md" }: QuantityStepperProps) {
  // What the shopper is typing; null shows the current value.
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (next: number) => Math.min(max, Math.max(min, next));

  const buttonClass = cn(
    "grid shrink-0 place-items-center text-ink transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent",
    size === "sm" ? "size-9" : "size-11",
  );

  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center overflow-hidden rounded-control border border-line-strong bg-white shadow-control"
    >
      <button
        type="button"
        className={buttonClass}
        onClick={() => {
          setDraft(null);
          onChange(clamp(value - 1));
        }}
        disabled={value <= min}
        aria-label="Decrease quantity"
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        value={draft ?? String(value)}
        role="spinbutton"
        aria-label="Quantity"
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            setDraft(null);
            onChange(clamp(value + (event.key === "ArrowUp" ? 1 : -1)));
          }
        }}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
          if (digits === "") {
            setDraft("");
            return;
          }
          const typed = Number.parseInt(digits, 10);
          const next = clamp(typed);
          // Show the cap straight away when the shopper types more than is available.
          setDraft(typed > max ? String(next) : digits);
          onChange(next);
        }}
        onBlur={() => setDraft(null)}
        className={cn(
          "w-12 border-x border-line bg-white text-center text-base font-semibold text-ink tabular-nums focus-visible:-outline-offset-2",
          size === "sm" ? "h-9" : "h-11",
        )}
      />
      <button
        type="button"
        className={buttonClass}
        onClick={() => {
          setDraft(null);
          onChange(clamp(value + 1));
        }}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
