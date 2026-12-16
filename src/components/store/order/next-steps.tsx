import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";

export type NextStep = { text: ReactNode; state?: "done" | "current" | "upcoming" };

/** Numbered "what happens next" list. Done steps show a tick (with screen-reader text). */
export function NextSteps({ steps, label = "Next steps", className }: { steps: NextStep[]; label?: string; className?: string }) {
  return (
    <ol aria-label={label} className={cn("space-y-3", className)}>
      {steps.map((step, index) => {
        const state = step.state ?? "upcoming";
        return (
          <li key={index} className="flex items-start gap-3" aria-current={state === "current" ? "step" : undefined}>
            <span
              aria-hidden="true"
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full border text-sm font-bold",
                state === "done" && "border-accent bg-accent text-white ring-1 ring-accent",
                state === "current" && "border-gold-500 bg-gold-400 text-ink",
                state === "upcoming" && "border-line-strong bg-white text-ink-soft",
              )}
            >
              {state === "done" ? <Check className="size-4" /> : index + 1}
            </span>
            <span className={cn("pt-0.5 type-secondary", state === "done" ? "text-ink-soft" : "text-ink")}>
              {step.text}
              {state === "done" ? <span className="sr-only"> (done)</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
