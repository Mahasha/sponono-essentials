import { cn } from "@/components/ui/cn";

type Pattern = "sunrise" | "weave" | "band";
type PatternTone = "terracotta" | "gold" | "olive" | "spice" | "cream";

const PATTERNS: Record<Pattern, string> = {
  sunrise: "pattern-sunrise inset-0",
  weave: "pattern-weave inset-0",
  // A 16px strip: place it with top-0 or bottom-0.
  band: "pattern-band inset-x-0 h-4",
};

// Low-opacity token colours keep the patterns subtle.
const TONES: Record<PatternTone, string> = {
  terracotta: "text-terracotta-300/45",
  gold: "text-gold-400/20",
  olive: "text-olive-600/30",
  spice: "text-spice-700/12",
  cream: "text-cream/15",
};

/**
 * Decorative geometric pattern layer. Use sparingly: promotional banners, hero
 * backgrounds, the footer and selected brand sections, not in the admin.
 * The parent needs `relative` (and usually `overflow-hidden`).
 */
export function BrandPattern({
  pattern = "sunrise",
  tone = "terracotta",
  className,
}: {
  pattern?: Pattern;
  tone?: PatternTone;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("pointer-events-none absolute", PATTERNS[pattern], TONES[tone], className)}
    />
  );
}
