import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, CircleCheck, EyeOff, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { getStockStatus } from "@/lib/stock";

// Small shared pieces for admin screens.

/** Class names for admin data tables, so every table reads the same. */
export const TABLE = {
  wrapper: "overflow-x-auto rounded-card border border-line bg-white shadow-card",
  table: "w-full border-collapse text-left type-secondary",
  head: "border-b border-line bg-sand/70",
  // Tighter between columns, the usual 1rem at the card's edges.
  th: "px-3 py-3 first:pl-4 last:pr-4 type-label whitespace-nowrap text-ink-soft",
  /** A header that may wrap onto two lines when the table is short of room. */
  thWrap: "px-3 py-3 first:pl-4 last:pr-4 type-label text-ink-soft",
  row: "border-b border-line last:border-b-0",
  td: "px-3 py-3 first:pl-4 last:pr-4 align-middle",
} as const;

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-line-strong bg-white px-6 py-12 text-center">
      {icon ? <span className="grid size-12 place-items-center rounded-full bg-sand text-spice-700">{icon}</span> : null}
      <p className={cn("type-ui-heading text-ink", icon ? "mt-3" : null)}>{title}</p>
      {description ? <p className="mt-1 max-w-md type-secondary text-ink-soft">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/**
 * Stock status for admin screens: "Out of stock" (strong red), "Low stock"
 * (amber) or "In stock", each with its own icon. Hidden or inactive items
 * say so instead, since they aren't on sale.
 */
export function AdminStockStatus({
  quantity,
  threshold,
  isActive = true,
  productIsActive = true,
}: {
  quantity: number;
  threshold: number;
  isActive?: boolean;
  productIsActive?: boolean;
}) {
  if (!productIsActive || !isActive) {
    return (
      <Badge tone="neutral">
        <EyeOff className="size-3.5" aria-hidden="true" />
        {productIsActive ? "Inactive" : "Product hidden"}
      </Badge>
    );
  }
  const status = getStockStatus(quantity, threshold);
  if (status === "out_of_stock") {
    return (
      <Badge tone="error" variant="solid">
        <XCircle className="size-3.5" aria-hidden="true" />
        Out of stock
      </Badge>
    );
  }
  if (status === "low_stock") {
    return (
      <Badge tone="warning">
        <AlertTriangle className="size-3.5" aria-hidden="true" />
        Low stock
      </Badge>
    );
  }
  return (
    <Badge tone="success">
      <CircleCheck className="size-3.5" aria-hidden="true" />
      In stock
    </Badge>
  );
}

/** Previous / next links with a "Page X of Y" summary. */
export function Pagination({
  page,
  totalPages,
  hrefFor,
  summary,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
  summary?: ReactNode;
}) {
  if (totalPages <= 1) return summary ? <p className="type-secondary text-ink-soft">{summary}</p> : null;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
      <p className="type-secondary text-ink-soft">{summary ?? `Page ${page} of ${totalPages}`}</p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={buttonClasses({ variant: "secondary", size: "sm" })}>
            <ChevronLeft className="size-4" aria-hidden="true" />
            Previous
          </Link>
        ) : null}
        {page < totalPages ? (
          <Link href={hrefFor(page + 1)} className={buttonClasses({ variant: "secondary", size: "sm" })}>
            Next
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

/** Label + value pair inside a <dl>. */
export function DetailItem({
  label,
  children,
  wide = false,
  className,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
  className?: string;
}) {
  return (
    // `wide` spans both columns of a two-column list (see the order page's customer panel).
    <div className={cn("min-w-0", wide && "@min-[28rem]:col-span-2", className)}>
      <dt className="type-secondary text-ink-soft">{label}</dt>
      <dd className="mt-0.5 type-secondary font-medium break-words text-ink">{children}</dd>
    </div>
  );
}
