import Link from "next/link";
import { cn } from "@/components/ui/cn";

export type FilterPillItem = { href: string; label: string; count?: number; active: boolean };

/** A row of link pills for list filters. Scrolls sideways on phones, wraps from sm. */
export function FilterPills({ label, items }: { label: string; items: FilterPillItem[] }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-gutter flex gap-2 overflow-x-auto px-gutter pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {items.map((item) => (
        <Link
          key={item.href + item.label}
          href={item.href}
          aria-current={item.active ? "true" : undefined}
          className={cn(
            "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 type-secondary font-semibold whitespace-nowrap transition-colors",
            item.active
              ? "border-spice-700 bg-spice-700 text-white"
              : "border-line-strong bg-white text-ink hover:border-spice-700",
          )}
        >
          {item.label}
          {item.count === undefined ? null : (
            <span
              className={cn(
                "min-w-6 rounded-full px-1.5 text-center text-xs tabular-nums",
                item.active ? "bg-white/20" : "bg-sand text-ink-soft",
              )}
            >
              {item.count}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}
