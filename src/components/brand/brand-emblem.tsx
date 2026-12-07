import { cn } from "@/components/ui/cn";
import {
  EMBLEM_ART_TRANSFORM,
  EMBLEM_PATHS,
  EMBLEM_RING,
  EMBLEM_STROKES,
  EMBLEM_VIEWBOX,
  type EmblemPart,
} from "./emblem-geometry";

export type BrandTone = "default" | "inverse";

// Token colours per part. "default" is for light backgrounds (Warm Cream,
// White); "inverse" is for dark ones (Spice Brown, Deep Charcoal).
const TONES: Record<BrandTone, Record<EmblemPart, string>> = {
  default: {
    ring: "stroke-spice-700",
    sun: "fill-gold-400",
    rays: "stroke-gold-400",
    basket: "fill-spice-700",
    weave: "stroke-cream",
    leaves: "fill-olive-600",
  },
  inverse: {
    ring: "stroke-cream",
    sun: "fill-gold-400",
    rays: "stroke-gold-400",
    basket: "fill-cream",
    weave: "stroke-spice-700",
    leaves: "fill-olive-300",
  },
};

/**
 * The Sponono Essentials emblem (provisional artwork pending brand approval).
 * Decorative by default; pass `label` when it is the only content of a link.
 * Size it from outside, e.g. `className="size-10"`.
 */
export function BrandEmblem({
  tone = "default",
  label,
  className,
}: {
  tone?: BrandTone;
  label?: string;
  className?: string;
}) {
  const colours = TONES[tone];
  return (
    <svg
      viewBox={EMBLEM_VIEWBOX}
      className={cn("shrink-0", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <circle
        cx={EMBLEM_RING.cx}
        cy={EMBLEM_RING.cy}
        r={EMBLEM_RING.r}
        fill="none"
        strokeWidth={EMBLEM_RING.strokeWidth}
        className={colours.ring}
      />
      <g transform={EMBLEM_ART_TRANSFORM}>
        <path
          d={EMBLEM_PATHS.rays}
          fill="none"
          strokeWidth={EMBLEM_STROKES.rays}
          strokeLinecap="round"
          className={colours.rays}
        />
        <path d={EMBLEM_PATHS.sun} className={colours.sun} />
        <path d={EMBLEM_PATHS.leaves} className={colours.leaves} />
        <path d={EMBLEM_PATHS.basket} className={colours.basket} />
        <path
          d={EMBLEM_PATHS.weave}
          fill="none"
          strokeWidth={EMBLEM_STROKES.weave}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={colours.weave}
        />
      </g>
    </svg>
  );
}
