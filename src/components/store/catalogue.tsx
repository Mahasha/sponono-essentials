"use client";

import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Container } from "@/components/ui/container";
import { inputClasses } from "@/components/ui/field";
import { SectionHeading } from "@/components/ui/section-heading";
import type { CatalogCategory, ProductSummary } from "@/lib/types";
import { ProductCard } from "./product-card";

const ALL = "all";

/**
 * Searchable, filterable product grid. `categories` is every active category
 * (so links to a category without products still resolve); the filter chips
 * only show categories that have products.
 *
 * The grid renders on the server. Category and search links (header, category
 * cards, mobile search) arrive as ?category=slug and ?q=term, and are applied
 * after hydration by <UrlFilterSync>, which is the only part that reads
 * useSearchParams, so it alone sits in a Suspense boundary.
 */
export function Catalogue({ categories, products }: { categories: CatalogCategory[]; products: ProductSummary[] }) {
  const [category, setCategory] = useState(ALL);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  // The query string we last wrote ourselves, so our own replaceState echo is ignored.
  const lastWritten = useRef<string | null>(null);

  const applyUrl = useCallback((params: URLSearchParams) => {
    const key = params.toString();
    if (key === lastWritten.current) return;
    lastWritten.current = key;
    setCategory(params.get("category") ?? ALL);
    setQuery(params.get("q") ?? "");
  }, []);

  function writeUrl(nextCategory: string, nextQuery: string) {
    const params = new URLSearchParams();
    if (nextCategory !== ALL) params.set("category", nextCategory);
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    const key = params.toString();
    lastWritten.current = key;
    window.history.replaceState(null, "", key ? `${window.location.pathname}?${key}` : window.location.pathname);
  }

  const withProducts = useMemo(
    () => categories.filter((entry) => products.some((product) => product.categoryId === entry.id)),
    [categories, products],
  );

  const selected = category === ALL ? null : (categories.find((entry) => entry.slug === category) ?? null);
  const selectedId = selected?.id ?? null;

  const visible = useMemo(() => {
    const terms = deferredQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter(
      (product) =>
        (selectedId === null || product.categoryId === selectedId) &&
        terms.every((term) => product.searchText.includes(term)),
    );
  }, [products, selectedId, deferredQuery]);

  function chooseCategory(next: string) {
    setCategory(next);
    writeUrl(next, query);
  }

  function clearQuery() {
    setQuery("");
    writeUrl(category, "");
  }

  function reset() {
    setCategory(ALL);
    setQuery("");
    writeUrl(ALL, "");
  }

  const activeName = selected?.name;
  const trimmed = deferredQuery.trim();
  // A category reached from the nav that has no products yet (e.g. School & Everyday Essentials).
  const emptyCategory = selected !== null && !products.some((product) => product.categoryId === selected.id);

  return (
    <section id="catalogue" aria-labelledby="catalogue-heading" className="scroll-mt-24 py-section">
      <Suspense fallback={null}>
        <UrlFilterSync onChange={applyUrl} />
      </Suspense>
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          {/* A chosen category (from the nav, a category card or a chip) titles the shelf. */}
          <SectionHeading
            id="catalogue-heading"
            eyebrow="Our shelves"
            title={selected ? selected.name : "Shop the range"}
            description={selected?.description ?? "Fresh stock, fair prices and friendly local service."}
          />
          <div className="relative w-full sm:max-w-xs">
            <label htmlFor="catalogue-search" className="sr-only">
              Search products
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-soft"
              aria-hidden="true"
            />
            <input
              id="catalogue-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search e.g. atchar, maize, boots"
              autoComplete="off"
              className={inputClasses({ className: "pr-10 pl-11 [&::-webkit-search-cancel-button]:hidden" })}
            />
            {query ? (
              <button
                type="button"
                onClick={clearQuery}
                className="absolute top-1/2 right-1 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-control text-ink-soft hover:bg-sand hover:text-ink"
                aria-label="Clear search"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {withProducts.length > 1 ? (
          <div
            role="group"
            aria-label="Filter by category"
            className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
          >
            <FilterChip active={category === ALL} onClick={() => chooseCategory(ALL)}>
              All products
            </FilterChip>
            {withProducts.map((entry) => (
              <FilterChip key={entry.id} active={category === entry.slug} onClick={() => chooseCategory(entry.slug)}>
                {entry.name}
              </FilterChip>
            ))}
          </div>
        ) : null}

        <p className="mt-4 type-secondary text-ink-soft" aria-live="polite">
          {visible.length} {visible.length === 1 ? "product" : "products"}
          {activeName ? ` in ${activeName}` : ""}
          {trimmed ? ` matching "${trimmed}"` : ""}
        </p>

        {visible.length > 0 ? (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {visible.map((product, index) => (
              // The first row is often on screen (category links land on #catalogue), so load it eagerly.
              <ProductCard key={product.id} product={product} eager={index < 4} />
            ))}
          </ul>
        ) : (
          <div className="mt-4 rounded-card border border-dashed border-line-strong bg-white px-6 py-16 text-center">
            <p className="type-card text-ink">
              {emptyCategory
                ? `${activeName} is coming soon.`
                : products.length === 0
                  ? "New stock is on its way."
                  : "No products match your search."}
            </p>
            <p className="mt-1 type-secondary text-ink-soft">
              {emptyCategory
                ? "We're stocking this category now. Please check back soon."
                : products.length === 0
                  ? "Please check back soon."
                  : "Try a different word or choose another category."}
            </p>
            {products.length > 0 && (trimmed || category !== ALL) ? (
              <Button variant="secondary" onClick={reset} className="mt-5">
                Show all products
              </Button>
            ) : null}
          </div>
        )}
      </Container>
    </section>
  );
}

/** Reads ?category and ?q and hands them to the catalogue. Renders nothing. */
function UrlFilterSync({ onChange }: { onChange: (params: URLSearchParams) => void }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    onChange(new URLSearchParams(searchParams.toString()));
  }, [searchParams, onChange]);
  return null;
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
        active
          ? "border-spice-700 bg-spice-700 text-white"
          : "border-line-strong bg-white text-ink hover:border-spice-600 hover:text-spice-800",
      )}
    >
      {children}
    </button>
  );
}
