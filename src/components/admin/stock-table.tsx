"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { FormMessage, inputClass } from "@/components/ui/field";
import { StockBadge } from "@/components/ui/stock-badge";
import { formatZAR } from "@/lib/format";
import { AdjustStockDialog, type AdjustableVariant } from "./adjust-stock-dialog";

export type StockRow = {
  variantId: string;
  productName: string;
  productIsActive: boolean;
  categoryId: string;
  categoryName: string;
  sku: string;
  label: string;
  priceZar: number;
  stockQuantity: number;
  threshold: number;
  status: "in_stock" | "low_stock" | "out_of_stock";
  isActive: boolean;
};

type StatusFilter = "all" | "low" | "out" | "inactive";

export function StockTable({
  rows,
  categories,
  initialQuery,
  initialStatus,
}: {
  rows: StockRow[];
  categories: Array<{ id: string; name: string }>;
  initialQuery: string;
  initialStatus: StatusFilter;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<StatusFilter>(initialStatus);
  const [adjusting, setAdjusting] = useState<AdjustableVariant | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const visible = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((row) => {
      const haystack = `${row.productName} ${row.label} ${row.sku} ${row.categoryName}`.toLowerCase();
      const live = row.isActive && row.productIsActive;
      return (
        terms.every((term) => haystack.includes(term)) &&
        (!categoryId || row.categoryId === categoryId) &&
        (status === "all" ||
          (status === "low" && live && row.status !== "in_stock") ||
          (status === "out" && live && row.status === "out_of_stock") ||
          (status === "inactive" && !live))
      );
    });
  }, [rows, query, categoryId, status]);

  const totals = useMemo(
    () => ({
      units: visible.reduce((sum, row) => sum + row.stockQuantity, 0),
      value: visible.reduce((sum, row) => sum + row.stockQuantity * row.priceZar, 0),
    }),
    [visible],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <div className="relative">
          <label htmlFor="stock-search" className="sr-only">
            Search by product, variant or SKU
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone-500" aria-hidden="true" />
          <input
            id="stock-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search product, variant or SKU"
            className={cn(inputClass, "pl-10")}
          />
        </div>
        <div>
          <label htmlFor="stock-category" className="sr-only">
            Category
          </label>
          <select
            id="stock-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className={inputClass}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="stock-status" className="sr-only">
            Stock status
          </label>
          <select
            id="stock-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
            className={inputClass}
          >
            <option value="all">All variants</option>
            <option value="low">Low &amp; out of stock</option>
            <option value="out">Out of stock</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <p className="text-sm text-ink-soft" aria-live="polite">
        {visible.length} of {rows.length} variants · {totals.units} units · stock value {formatZAR(totals.value)} at
        selling price
      </p>

      {message ? <FormMessage tone="success">Stock updated. {message}</FormMessage> : null}

      {/* Table on larger screens */}
      <div className="hidden overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 text-xs tracking-wide text-ink-soft uppercase">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Product / variant
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                SKU
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Price
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                In stock
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Status
              </th>
              <th scope="col" className="px-4 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {visible.map((row) => (
              <tr key={row.variantId} className={cn(!(row.isActive && row.productIsActive) && "bg-stone-50 text-ink-soft")}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-ink">{row.productName}</p>
                  <p className="text-ink-soft">
                    {row.label} · {row.categoryName}
                  </p>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{row.sku}</td>
                <td className="px-4 py-3 text-right">{formatZAR(row.priceZar)}</td>
                <td className="px-4 py-3 text-right">
                  <span className="text-base font-bold text-ink">{row.stockQuantity}</span>
                  <span className="block text-xs text-ink-soft">alert at {row.threshold}</span>
                </td>
                <td className="px-4 py-3">
                  <RowStatus row={row} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Button size="sm" variant="secondary" onClick={() => setAdjusting(toAdjustable(row))}>
                    <SlidersHorizontal className="size-4" aria-hidden="true" />
                    Adjust
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cards on phones */}
      <ul className="space-y-3 md:hidden">
        {visible.map((row) => (
          <li key={row.variantId} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{row.productName}</p>
                <p className="text-sm text-ink-soft">{row.label}</p>
                <p className="font-mono text-xs text-ink-soft">{row.sku}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">{row.stockQuantity}</p>
                <p className="text-xs text-ink-soft">alert at {row.threshold}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <RowStatus row={row} />
              <Button size="sm" variant="secondary" onClick={() => setAdjusting(toAdjustable(row))}>
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                Adjust
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-ink-soft">
          No variants match these filters.
        </p>
      ) : null}

      <AdjustStockDialog
        variant={adjusting}
        onClose={() => setAdjusting(null)}
        onAdjusted={(text) => {
          setAdjusting(null);
          setMessage(text);
        }}
      />
    </div>
  );
}

function toAdjustable(row: StockRow): AdjustableVariant {
  return {
    variantId: row.variantId,
    productName: row.productName,
    label: row.label,
    sku: row.sku,
    stockQuantity: row.stockQuantity,
  };
}

function RowStatus({ row }: { row: StockRow }) {
  if (!row.productIsActive) return <Badge tone="neutral">Product hidden</Badge>;
  if (!row.isActive) return <Badge tone="neutral">Inactive</Badge>;
  return <StockBadge quantity={row.stockQuantity} threshold={row.threshold} />;
}
