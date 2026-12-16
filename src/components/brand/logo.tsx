import { cn } from "@/components/ui/cn";
import { BrandEmblem, type BrandTone } from "./brand-emblem";

type Layout = "horizontal" | "stacked";
type Size = "sm" | "md" | "lg";

const LAYOUTS: Record<Layout, string> = {
  horizontal: "logo-horizontal",
  stacked: "logo-stacked",
};

// Sizes set the CSS variables the logo-* utilities read (see globals.css).
const SIZES: Record<Layout, Record<Size, string>> = {
  horizontal: { sm: "logo-sm", md: "logo-md", lg: "logo-lg" },
  stacked: { sm: "logo-stack-sm", md: "logo-stack-md", lg: "logo-stack-lg" },
};

const TONES: Record<BrandTone, { name: string; descriptor: string }> = {
  default: { name: "text-brand", descriptor: "text-ink" },
  inverse: { name: "text-cream", descriptor: "text-gold-400" },
};

/**
 * Logo lockup: the emblem plus the store name as live text, so the name stays
 * editable in Settings. The first word is set in the heading font; any remaining words
 * become the spaced descriptor line ("Sponono" / "ESSENTIALS").
 * Static SVG versions for print and social are in public/brand.
 */
export function Logo({
  name,
  layout = "horizontal",
  size = "md",
  tone = "default",
  className,
}: {
  name: string;
  layout?: Layout;
  size?: Size;
  tone?: BrandTone;
  className?: string;
}) {
  const [first, ...rest] = name.trim().split(/\s+/);
  const descriptor = rest.join(" ");
  const colours = TONES[tone];

  return (
    <span className={cn(LAYOUTS[layout], SIZES[layout][size], className)}>
      <BrandEmblem tone={tone} className="logo-emblem" />
      <span className={cn("logo-text", layout === "stacked" && "items-center")}>
        <span className={cn("logo-name truncate", colours.name)}>{first}</span>
        {descriptor ? (
          <span className={cn("logo-descriptor truncate", colours.descriptor)}>
            {/* Keeps a space between the words for screen readers and copy-paste. */}
            <span className="sr-only"> </span>
            {descriptor}
          </span>
        ) : null}
      </span>
    </span>
  );
}
