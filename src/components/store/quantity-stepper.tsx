"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/components/ui/cn";

type QuantityStepperProps = {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  size?: "sm" | "md";
};

export function QuantityStepper({ value, min = 1, max, onChange, label, size = "md" }: QuantityStepperProps) {
  const buttonClass = cn(
    "grid place-items-center text-ink hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40",
    size === "sm" ? "size-9" : "size-11",
  );

  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center overflow-hidden rounded-xl border border-stone-300 bg-white"
    >
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Decrease quantity"
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        aria-label="Quantity"
        onChange={(event) => {
          const next = Number.parseInt(event.target.value, 10);
          if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, next)));
        }}
        className={cn(
          "w-12 [appearance:textfield] border-x border-stone-200 bg-white text-center text-base font-semibold text-ink focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
          size === "sm" ? "h-9" : "h-11",
        )}
      />
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
