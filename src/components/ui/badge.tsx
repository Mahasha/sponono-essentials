import type { ReactNode } from "react";
import { cn } from "./cn";

/** Semantic status tones. Colour is never the only cue: always pair it with a label. */
export type StatusTone = "neutral" | "success" | "warning" | "error" | "info" | "accent";

// Soft is the default. Outline and solid give a colour family three distinct
// weights, e.g. Paid (outline) and Completed (solid) are both green.
const SOFT: Record<StatusTone, string> = {
  neutral: "bg-sand text-ink ring-line-strong/50",
  success: "bg-success-soft text-success ring-success-line",
  warning: "bg-warning-soft text-warning ring-warning-line",
  error: "bg-error-soft text-error ring-error-line",
  info: "bg-info-soft text-info ring-info-line",
  accent: "bg-gold-100 text-gold-900 ring-gold-300",
};

// Outline: white fill and a full-strength ring, a third weight in a colour family.
const OUTLINE: Record<StatusTone, string> = {
  neutral: "bg-white text-ink ring-ink-soft",
  success: "bg-white text-success ring-success",
  warning: "bg-white text-warning ring-warning",
  error: "bg-white text-error ring-error",
  info: "bg-white text-info ring-info",
  accent: "bg-white text-gold-900 ring-gold-500",
};

const SOLID: Record<StatusTone, string> = {
  neutral: "bg-ink text-white ring-ink",
  success: "bg-success text-white ring-success",
  warning: "bg-warning text-white ring-warning",
  error: "bg-error text-white ring-error",
  info: "bg-info text-white ring-info",
  accent: "bg-gold-400 text-ink ring-gold-500",
};

/** Pill-shaped status label. Icons inside should be aria-hidden. */
export function Badge({
  tone = "neutral",
  variant = "soft",
  children,
  className,
}: {
  tone?: StatusTone;
  variant?: "soft" | "outline" | "solid";
  children: ReactNode;
  className?: string;
}) {
  const variants = { soft: SOFT, outline: OUTLINE, solid: SOLID };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset",
        variants[variant][tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const DOT_TONES: Record<StatusTone, string> = {
  neutral: "bg-ink-soft",
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  info: "bg-info",
  accent: "bg-gold-500",
};

/** Compact status: a coloured dot and a text label, for dense lists and tables. */
export function StatusIndicator({
  tone = "neutral",
  children,
  className,
}: {
  tone?: StatusTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 type-secondary font-medium text-ink", className)}>
      <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", DOT_TONES[tone])} />
      {children}
    </span>
  );
}
