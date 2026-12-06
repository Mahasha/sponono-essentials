import type { ReactNode } from "react";
import type { Tone } from "@/lib/labels";
import { cn } from "./cn";

const TONES: Record<Tone, string> = {
  neutral: "bg-stone-100 text-stone-800 ring-stone-300",
  green: "bg-emerald-50 text-emerald-800 ring-emerald-600/30",
  amber: "bg-amber-50 text-amber-900 ring-amber-600/30",
  red: "bg-red-50 text-red-800 ring-red-600/30",
  blue: "bg-sky-50 text-sky-900 ring-sky-600/30",
  gold: "bg-gold-100 text-gold-900 ring-gold-500/40",
};

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
