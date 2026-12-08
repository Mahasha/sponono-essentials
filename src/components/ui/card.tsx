import type { ReactNode } from "react";
import { cn } from "./cn";

type Padding = "none" | "sm" | "md" | "lg";
type Tone = "default" | "muted" | "highlight";

const PADDINGS: Record<Padding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

const TONES: Record<Tone, string> = {
  default: "border-line bg-white",
  muted: "border-line bg-sand",
  // Mango Gold highlight for notices that deserve attention.
  highlight: "border-gold-300 bg-gold-50",
};

/**
 * Surface for grouped content. `padding="none"` when the card has its own
 * header (CardHeader) or full-bleed rows.
 */
export function Card({
  as: Tag = "div",
  padding = "md",
  tone = "default",
  className,
  children,
  ...rest
}: {
  as?: "div" | "section" | "article" | "aside" | "li";
  padding?: Padding;
  tone?: Tone;
  className?: string;
  children: ReactNode;
  "aria-labelledby"?: string;
}) {
  return (
    <Tag className={cn("rounded-card border shadow-card", TONES[tone], PADDINGS[padding], className)} {...rest}>
      {children}
    </Tag>
  );
}

/** Title row for a Card with `padding="none"`: title, optional description and actions. */
export function CardHeader({
  title,
  titleAs: Title = "h2",
  description,
  actions,
  titleId,
}: {
  title: ReactNode;
  titleAs?: "h2" | "h3";
  description?: ReactNode;
  actions?: ReactNode;
  titleId?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <Title id={titleId} className="type-ui-heading text-ink">
          {title}
        </Title>
        {description ? <p className="mt-0.5 type-secondary text-ink-soft">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
