"use client";

import Link from "next/link";
import { CircleCheck, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { FormMessage } from "@/components/ui/field";
import { AdjustStockDialog, type AdjustableVariant } from "./adjust-stock-dialog";
import { AdminStockStatus } from "./admin-ui";

export type LowStockRow = AdjustableVariant;

/**
 * Dashboard alert list: every active variant at or below its low-stock level,
 * out of stock first. Quick Adjust opens the stock dialog in place.
 */
export function LowStockPanel({ rows, total }: { rows: LowStockRow[]; total: number }) {
  const [adjusting, setAdjusting] = useState<AdjustableVariant | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <section aria-labelledby="low-stock-heading" className="rounded-card border border-line bg-white shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 id="low-stock-heading" className="type-ui-heading text-ink">
            Low-stock alerts
          </h2>
          <p className="mt-0.5 type-secondary text-ink-soft">
            {total === 0 ? "Nothing to restock" : `${total} variant${total === 1 ? "" : "s"} at or below the alert level`}
          </p>
        </div>
        <Link href="/admin/stock?status=low" className="shrink-0 type-label text-spice-700 hover:text-spice-800 hover:underline">
          View all
        </Link>
      </div>

      {message ? (
        <div className="px-5 pt-4">
          <FormMessage tone="success">Stock updated. {message}</FormMessage>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <p className="flex items-center justify-center gap-2 px-5 py-10 text-center type-secondary text-ink-soft">
          <CircleCheck className="size-5 text-success" aria-hidden="true" />
          All active variants are above their low-stock level.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((row) => {
            const out = row.stockQuantity <= 0;
            return (
              <li
                key={row.variantId}
                className={cn(
                  "flex flex-col gap-3 border-l-4 px-4 py-3 sm:flex-row sm:items-center sm:justify-between",
                  out ? "border-l-error bg-error-soft/50" : "border-l-warning",
                )}
              >
                <div className="min-w-0">
                  <p className="type-label text-ink">
                    <Link
                      href={`/admin/stock?q=${encodeURIComponent(row.sku)}`}
                      className="hover:text-spice-800 hover:underline"
                    >
                      {row.productName}
                    </Link>
                  </p>
                  <p className="type-secondary text-ink-soft">{row.label}</p>
                  <p className="font-mono text-xs text-ink-soft">{row.sku}</p>
                </div>
                <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                  <div className="text-right">
                    <p className={cn("text-xl font-bold tabular-nums", out ? "text-error" : "text-ink")}>
                      {row.stockQuantity}
                      <span className="sr-only"> available</span>
                    </p>
                    <p className="text-xs text-ink-soft">alert at {row.threshold}</p>
                  </div>
                  <AdminStockStatus quantity={row.stockQuantity} threshold={row.threshold} />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setMessage(null);
                      setAdjusting(row);
                    }}
                    aria-label={`Adjust stock for ${row.productName} ${row.label}`}
                  >
                    <SlidersHorizontal className="size-4" aria-hidden="true" />
                    Adjust
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {total > rows.length ? (
        <p className="border-t border-line px-5 py-3 type-secondary text-ink-soft">
          Showing {rows.length} of {total}.{" "}
          <Link href="/admin/stock?status=low" className="font-semibold text-spice-700 hover:underline">
            See all alerts
          </Link>
        </p>
      ) : null}

      <AdjustStockDialog
        variant={adjusting}
        onClose={() => setAdjusting(null)}
        onAdjusted={(result) => {
          setAdjusting(null);
          setMessage(result.message);
        }}
      />
    </section>
  );
}
