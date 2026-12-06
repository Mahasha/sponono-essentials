import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/components/ui/cn";

export function KpiCard({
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
  href: string;
  icon: LucideIcon;
  tone?: "neutral" | "amber" | "red" | "gold";
}) {
  const iconTone = {
    neutral: "bg-stone-100 text-ink",
    amber: "bg-amber-100 text-amber-900",
    red: "bg-red-100 text-red-800",
    gold: "bg-gold-100 text-gold-900",
  }[tone];

  return (
    <Link
      href={href}
      className="group flex items-start justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-spice-600 hover:shadow-md"
    >
      <div>
        <p className="text-sm font-semibold text-ink-soft">{label}</p>
        <p className="mt-1 text-3xl font-bold text-ink">{value}</p>
        {detail ? <p className="mt-1 text-sm text-ink-soft">{detail}</p> : null}
      </div>
      <span className={cn("grid size-11 place-items-center rounded-xl", iconTone)}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
    </Link>
  );
}
