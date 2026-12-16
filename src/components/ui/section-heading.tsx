import type { ReactNode } from "react";
import { cn } from "./cn";

type Level = "page" | "section" | "card";

const LEVELS: Record<Level, string> = {
  page: "type-page",
  section: "type-section",
  card: "type-card",
};

/**
 * Heading block: optional eyebrow, the heading, an optional description and
 * optional actions (aligned right from the sm breakpoint).
 * `level` sets the visual size; `as` sets the HTML heading level.
 */
export function SectionHeading({
  title,
  as: Heading = "h2",
  level = "section",
  eyebrow,
  description,
  actions,
  id,
  className,
}: {
  title: ReactNode;
  as?: "h1" | "h2" | "h3";
  level?: Level;
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="mb-1.5 type-eyebrow text-spice-700">{eyebrow}</p> : null}
        <Heading id={id} className={cn(LEVELS[level], "text-brand")}>
          {title}
        </Heading>
        {description ? <p className="mt-1 type-secondary text-ink-soft">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
