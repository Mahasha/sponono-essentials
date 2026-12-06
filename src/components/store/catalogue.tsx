"use client";

import { Search, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { cn } from "@/components/ui/cn";
import type { Catalog } from "@/lib/types";
import { ProductCard } from "./product-card";

const ALL = "all";

export function Catalogue({ categories, products }: Catalog) {
  const [category, setCategory] = useState<string>(ALL);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const visible = useMemo(() => {
    const terms = deferredQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter(
      (product) =>
        (category === ALL || product.categoryId === category) &&
        terms.every((term) => product.searchText.includes(term)),
    );
  }, [products, category, deferredQuery]);

  const activeCategoryName = categories.find((entry) => entry.id === category)?.name;

  return (
    <section id="catalogue" aria-labelledby="catalogue-heading" className="page-container scroll-mt-20 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="catalogue-heading" className="font-display text-3xl font-semibold tracking-tight">
            Shop
          </h2>
          <p className="mt-1 text-ink-soft">Fresh stock, fair prices, local service.</p>
        </div>
        <div className="relative w-full sm:max-w-xs">
          <label htmlFor="catalogue-search" className="sr-only">
            Search products
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-stone-500"
            aria-hidden="true"
          />
          <input
            id="catalogue-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search e.g. atchar, garlic, size L"
            autoComplete="off"
            className="block min-h-11 w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-10 pl-11 text-base shadow-sm placeholder:text-stone-500 focus:border-spice-600 focus:ring-2 focus:ring-spice-600/25 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-ink"
              aria-label="Clear search"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {categories.length > 1 ? (
        <div
          role="group"
          aria-label="Filter by category"
          className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {[{ id: ALL, name: "All products" }, ...categories].map((entry) => {
            const active = category === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(entry.id)}
                className={cn(
                  "min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  active
                    ? "border-spice-700 bg-spice-700 text-white"
                    : "border-stone-300 bg-white text-ink hover:border-spice-600 hover:text-spice-800",
                )}
              >
                {entry.name}
              </button>
            );
          })}
        </div>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {visible.length} {visible.length === 1 ? "product" : "products"}
        {activeCategoryName ? ` in ${activeCategoryName}` : ""}
        {deferredQuery.trim() ? ` matching "${deferredQuery.trim()}"` : ""}
      </p>

      {visible.length > 0 ? (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
          <p className="font-semibold">
            {products.length === 0 ? "New stock is on its way." : "No products match your search."}
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            {products.length === 0
              ? "Please check back soon."
              : "Try a different word or choose another category."}
          </p>
          {products.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory(ALL);
              }}
              className="mt-4 text-sm font-semibold text-spice-800 underline underline-offset-4"
            >
              Show all products
            </button>
          ) : null}
        </div>
      )}
    </section>
  );
}
