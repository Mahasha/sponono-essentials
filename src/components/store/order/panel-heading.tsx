import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";

const TONES = {
  brand: "bg-spice-50 text-spice-700 ring-spice-200",
  whatsapp: "bg-whatsapp text-white ring-whatsapp",
  success: "bg-success-soft text-success ring-success-line",
} as const;

/** Icon, heading and intro text at the top of an order page panel. */
export function PanelHeading({
  id,
  icon,
  title,
  tone = "brand",
  children,
}: {
  id: string;
  icon: ReactNode;
  title: string;
  tone?: keyof typeof TONES;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full ring-1", TONES[tone])}>{icon}</span>
      <div className="min-w-0 pt-1">
        <h2 id={id} className="type-card text-ink">
          {title}
        </h2>
        {children ? <p className="mt-1 type-secondary text-ink-soft">{children}</p> : null}
      </div>
    </div>
  );
}
