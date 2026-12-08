"use client";

import Link from "next/link";
import { History, Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { FormMessage, inputClasses } from "@/components/ui/field";
import { STOCK_FILTERS, type StockFilter } from "@/lib/admin/stock-filters";
import { formatZAR } from "@/lib/format";
import { AdjustStockDialog, type AdjustableVariant } from "./adjust-stock-dialog";
import { AdminStockStatus, EmptyState, TABLE } from "./admin-ui";

export type StockRow = {
  variantId: string;
  productId: string;
  productName: string;
  productIsActive: boolean;
  categoryId: string;
  categoryName: string;
  sku: string;
  label: string;
  priceZar: number;
  stockQuantity: number;
  /** Effective threshold: the variant's own or the store default. */
  threshold: number;
  /** True when the variant uses the store default threshold. */
  usesDefaultThreshold: boolean;
  status: "in_stock" | "low_stock" | "out_of_stock";
  isActive: boolean;
};

type Filters = { query: string; categoryId: string; productId: string; status: StockFilter };

function matches(row: StockRow, filters: Filters, terms: string[]): boolean {
  const live = row.isActive && row.productIsActive;
  const haystack = `${row.productName} ${row.label} ${row.sku} ${row.categoryName}`.toLowerCase();
  const statusOk =
    filters.status === "all" ||
    (filters.status === "low" && live && row.status !== "in_stock") ||
    (filters.status === "out" && live && row.status === "out_of_stock") ||
    (filters.status === "lowonly" && live && row.status === "low_stock") ||
    (filters.status === "in" && live && row.status === "in_stock") ||
    (filters.status === "inactive" && !live);
  return (
    statusOk &&
    terms.every((term) => haystack.includes(term)) &&
    (!filters.categoryId || row.categoryId === filters.categoryId) &&
    (!filters.productId || row.productId === filters.productId)
  );
}

/**
 * Inventory with search and filters (kept in the URL so links like "Needs
 * restock" from the dashboard work), a table on larger screens and cards on
 * phones, and the stock adjustment dialog.
 */
export function StockTable({
  rows,
  categories,
  initial,
}: {
  rows: StockRow[];
  categories: Array<{ id: string; name: string }>;
  initial: Filters;
}) {
  const [filters, setFilters] = useState<Filters>(initial);
  const [adjusting, setAdjusting] = useState<AdjustableVariant | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const products = useMemo(() => {
    const seen = new Map<string, { id: string; name: string; categoryId: string }>();
    for (const row of rows) seen.set(row.productId, { id: row.productId, name: row.productName, categoryId: row.categoryId });
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);
  const productOptions = products.filter((product) => !filters.categoryId || product.categoryId === filters.categoryId);

  const visible = useMemo(() => {
    const terms = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((row) => matches(row, filters, terms));
  }, [rows, filters]);
  const units = visible.reduce((sum, row) => sum + row.stockQuantity, 0);
  const value = visible.reduce((sum, row) => sum + row.stockQuantity * row.priceZar, 0);

  function update(patch: Partial<Filters>) {
    const next = { ...filters, ...patch };
    // A product from another category no longer applies.
    if (patch.categoryId !== undefined && next.productId) {
      const product = products.find((entry) => entry.id === next.productId);
      if (product && next.categoryId && product.categoryId !== next.categoryId) next.productId = "";
    }
    setFilters(next);
    const params = new URLSearchParams();
    if (next.query.trim()) params.set("q", next.query.trim());
    if (next.categoryId) params.set("category", next.categoryId);
    if (next.productId) params.set("product", next.productId);
    if (next.status !== "all") params.set("status", next.status);
    const search = params.toString();
    window.history.replaceState(null, "", search ? `/admin/stock?${search}` : "/admin/stock");
  }

  const adjust = (row: StockRow) => {
    setMessage(null);
    setAdjusting({
      variantId: row.variantId,
      productName: row.productName,
      label: row.label,
      sku: row.sku,
      stockQuantity: row.stockQuantity,
      threshold: row.threshold,
    });
  };

  return (
    <div className="space-y-4">
      {/* One row from xl; below that the sidebar leaves too little room for four controls. */}
      <div className="grid grid-cols-2 gap-2 xl:grid-cols-[minmax(0,1fr)_12rem_12rem_13rem]">
        <div className="relative col-span-2 xl:col-span-1">
          <label htmlFor="stock-search" className="sr-only">
            Search by product, variant or SKU
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <input
            id="stock-search"
            type="search"
            value={filters.query}
            onChange={(event) => update({ query: event.target.value })}
            placeholder="Search product, variant or SKU"
            className={inputClasses({ className: "pl-10" })}
          />
        </div>
        <div>
          <label htmlFor="stock-category" className="sr-only">
            Category
          </label>
          <select
            id="stock-category"
            value={filters.categoryId}
            onChange={(event) => update({ categoryId: event.target.value })}
            className={inputClasses()}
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
          <label htmlFor="stock-product" className="sr-only">
            Product
          </label>
          <select
            id="stock-product"
            value={filters.productId}
            onChange={(event) => update({ productId: event.target.value })}
            className={inputClasses()}
          >
            <option value="">All products</option>
            {productOptions.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-2 xl:col-span-1">
          <label htmlFor="stock-status" className="sr-only">
            Stock status
          </label>
          <select
            id="stock-status"
            value={filters.status}
            onChange={(event) => update({ status: event.target.value as StockFilter })}
            className={inputClasses()}
          >
            {Object.entries(STOCK_FILTERS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="type-secondary text-ink-soft" aria-live="polite">
        {visible.length} of {rows.length} variants · {units} units · {formatZAR(value)} at selling price
      </p>

      {message ? <FormMessage tone="success">Stock updated. {message}</FormMessage> : null}

      {visible.length === 0 ? (
        <EmptyState title="No variants match these filters" description="Try another search, category or status." />
      ) : (
        // The list's own width decides: the table where all its columns fit, cards otherwise.
        <div className="@container">
          <div className={cn(TABLE.wrapper, "hidden @min-[54rem]:block")}>
            <table className={TABLE.table}>
              <caption className="sr-only">Inventory</caption>
              <thead className={TABLE.head}>
                <tr>
                  <th scope="col" className={TABLE.th}>
                    Product
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Variant
                  </th>
                  <th scope="col" className={TABLE.th}>
                    SKU
                  </th>
                  <th scope="col" className={cn(TABLE.th, "text-right")}>
                    In stock
                  </th>
                  <th scope="col" className={cn(TABLE.th, "text-right")}>
                    Alert at
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Status
                  </th>
                  <th scope="col" className={TABLE.th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => {
                  const live = row.isActive && row.productIsActive;
                  return (
                    <tr
                      key={row.variantId}
                      className={cn(
                        TABLE.row,
                        !live && "bg-sand/50 text-ink-soft",
                        live && row.status === "out_of_stock" && "bg-error-soft/40",
                      )}
                    >
                      <td className={TABLE.td}>
                        <p className="font-medium text-ink">{row.productName}</p>
                        <p className="text-xs text-ink-soft">{row.categoryName}</p>
                      </td>
                      <td className={TABLE.td}>{row.label}</td>
                      <td className={cn(TABLE.td, "font-mono text-xs whitespace-nowrap")}>{row.sku}</td>
                      <td
                        className={cn(
                          TABLE.td,
                          "text-right text-base font-bold tabular-nums",
                          live && row.status === "out_of_stock" ? "text-error" : "text-ink",
                        )}
                      >
                        {row.stockQuantity}
                      </td>
                      <td className={cn(TABLE.td, "text-right tabular-nums")}>
                        {row.threshold}
                        {row.usesDefaultThreshold ? <span className="block text-xs text-ink-soft">default</span> : null}
                      </td>
                      <td className={TABLE.td}>
                        <AdminStockStatus
                          quantity={row.stockQuantity}
                          threshold={row.threshold}
                          isActive={row.isActive}
                          productIsActive={row.productIsActive}
                        />
                      </td>
                      <td className={cn(TABLE.td, "text-right")}>
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="secondary" onClick={() => adjust(row)} aria-label={`Adjust stock for ${row.productName} ${row.label}`}>
                            <SlidersHorizontal className="size-4" aria-hidden="true" />
                            Adjust
                          </Button>
                          <Link
                            href={`/admin/stock?tab=log&variant=${row.variantId}`}
                            className="inline-flex min-h-9 items-center gap-1 rounded-control px-2.5 type-secondary font-semibold text-spice-700 hover:bg-sand"
                            aria-label={`Stock history for ${row.productName} ${row.label}`}
                          >
                            <History className="size-4" aria-hidden="true" />
                            History
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Narrower: cards, two per row when there's room */}
          <ul className="grid grid-cols-1 gap-3 @min-[40rem]:grid-cols-2 @min-[54rem]:hidden">
            {visible.map((row) => {
              const live = row.isActive && row.productIsActive;
              const out = live && row.status === "out_of_stock";
              return (
                <li
                  key={row.variantId}
                  className={cn(
                    "rounded-card border border-l-4 bg-white p-4 shadow-card",
                    out ? "border-line border-l-error" : live && row.status === "low_stock" ? "border-line border-l-warning" : "border-line",
                    !live && "bg-sand/50",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="type-label text-ink">{row.productName}</p>
                      <p className="type-secondary text-ink-soft">{row.label}</p>
                      <p className="font-mono text-xs text-ink-soft">{row.sku}</p>
                    </div>
                    <div className="text-right">
                      <p className={cn("text-2xl font-bold tabular-nums", out ? "text-error" : "text-ink")}>{row.stockQuantity}</p>
                      <p className="text-xs text-ink-soft">
                        alert at {row.threshold}
                        {row.usesDefaultThreshold ? " (default)" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <AdminStockStatus
                      quantity={row.stockQuantity}
                      threshold={row.threshold}
                      isActive={row.isActive}
                      productIsActive={row.productIsActive}
                    />
                    <div className="flex gap-1">
                      <Link
                        href={`/admin/stock?tab=log&variant=${row.variantId}`}
                        className="inline-flex min-h-10 items-center gap-1 rounded-control px-2.5 type-secondary font-semibold text-spice-700 hover:bg-sand"
                        aria-label={`Stock history for ${row.productName} ${row.label}`}
                      >
                        <History className="size-4" aria-hidden="true" />
                        History
                      </Link>
                      <Button size="sm" variant="secondary" onClick={() => adjust(row)} aria-label={`Adjust stock for ${row.productName} ${row.label}`}>
                        <SlidersHorizontal className="size-4" aria-hidden="true" />
                        Adjust
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <AdjustStockDialog
        variant={adjusting}
        onClose={() => setAdjusting(null)}
        onAdjusted={(result) => {
          setAdjusting(null);
          setMessage(result.message);
        }}
      />
    </div>
  );
}
