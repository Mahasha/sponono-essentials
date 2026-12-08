import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/components/ui/cn";

export type StatTone = "neutral" | "attention" | "alert" | "brand" | "success";

const ICON_TONES: Record<StatTone, string> = {
  neutral: "bg-sand text-ink",
  attention: "bg-warning-soft text-warning ring-1 ring-warning-line",
  alert: "bg-error-soft text-error ring-1 ring-error-line",
  brand: "bg-gold-100 text-gold-900 ring-1 ring-gold-300",
  success: "bg-success-soft text-success ring-1 ring-success-line",
};

/** A key figure for the dashboard. With `href` the whole card links to the matching list. */
export function StatCard({
  label,
  value,
  detail,
  href,
  icon: Icon,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  detail?: string;
  href?: string;
  icon: LucideIcon;
  tone?: StatTone;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3 sm:min-h-10">
        <p className="type-label text-ink-soft">{label}</p>
        {/* Decorative; dropped on phones so the label gets the full card width. */}
        <span className={cn("hidden size-10 shrink-0 place-items-center rounded-control sm:grid", ICON_TONES[tone])}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
      {/* The figure has the full width and never breaks across lines (e.g. "R" and the amount). */}
      <p
        className={cn(
          "mt-1 font-bold whitespace-nowrap text-ink tabular-nums",
          typeof value === "number" ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl",
        )}
      >
        {value}
      </p>
      {detail ? <p className="mt-1 type-secondary text-ink-soft">{detail}</p> : null}
    </>
  );
  const classes = "flex h-full flex-col rounded-card border border-line bg-white p-4 shadow-card sm:p-5";

  return href ? (
    <Link href={href} className={cn(classes, "transition-[border-color,box-shadow] hover:border-spice-600 hover:shadow-raised")}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}
