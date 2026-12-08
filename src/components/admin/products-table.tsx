"use client";

import Link from "next/link";
import { AlertTriangle, Pencil, Search, XCircle } from "lucide-react";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { inputClasses } from "@/components/ui/field";
import { ProductImage } from "@/components/ui/product-image";
import { Switch } from "@/components/ui/switch";
import { setProductActive } from "@/lib/actions/admin-catalog";
import { formatZAR } from "@/lib/format";
import { EmptyState, TABLE } from "./admin-ui";

export type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string | null;
  isActive: boolean;
  variantCount: number;
  activeVariantCount: number;
  minPrice: number | null;
  maxPrice: number | null;
  totalStock: number;
  /** Active variants at or below their low-stock level (excluding out of stock). */
  lowCount: number;
  /** Active variants with no stock. */
  outCount: number;
};

type StatusFilter = "all" | "active" | "hidden" | "attention";

function priceText(product: AdminProductRow): string {
  if (product.minPrice === null) return "No variants yet";
  return product.minPrice === product.maxPrice
    ? formatZAR(product.minPrice)
    : `${formatZAR(product.minPrice)} – ${formatZAR(product.maxPrice)}`;
}

export function ProductsTable({
  products,
  categories,
}: {
  products: AdminProductRow[];
  categories: Array<{ id: string; name: string }>;
}) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter(
      (product) =>
        (!term || product.name.toLowerCase().includes(term) || product.slug.includes(term)) &&
        (!categoryId || product.categoryId === categoryId) &&
        (status === "all" ||
          (status === "active" && product.isActive) ||
          (status === "hidden" && !product.isActive) ||
          (status === "attention" && (product.lowCount > 0 || product.outCount > 0))),
    );
  }, [products, query, categoryId, status]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_13rem]">
        <div className="relative col-span-2 sm:col-span-1">
          <label htmlFor="product-search" className="sr-only">
            Search products
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <input
            id="product-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products"
            className={inputClasses({ className: "pl-10" })}
          />
        </div>
        <div>
          <label htmlFor="product-category" className="sr-only">
            Category
          </label>
          <select
            id="product-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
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
          <label htmlFor="product-status" className="sr-only">
            Status
          </label>
          <select
            id="product-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
            className={inputClasses()}
          >
            <option value="all">Any status</option>
            <option value="active">Visible in the shop</option>
            <option value="hidden">Hidden</option>
            <option value="attention">Low or out of stock</option>
          </select>
        </div>
      </div>

      <p className="type-secondary text-ink-soft" aria-live="polite">
        Showing {visible.length} of {products.length} products
      </p>

      {visible.length === 0 ? (
        <EmptyState title="No products match these filters" description="Try another search, category or status." />
      ) : (
        // The list's own width decides: the table where all its columns fit, cards otherwise.
        <div className="@container">
          <div className={cn(TABLE.wrapper, "hidden @min-[48rem]:block")}>
            <table className={TABLE.table}>
              <caption className="sr-only">Products</caption>
              <thead className={TABLE.head}>
                <tr>
                  <th scope="col" className={TABLE.th}>
                    Product
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Variants
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Price
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Stock
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Visible
                  </th>
                  <th scope="col" className={TABLE.th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((product) => (
                  <tr key={product.id} className={cn(TABLE.row, !product.isActive && "bg-sand/40")}>
                    <td className={TABLE.td}>
                      <div className="flex items-center gap-3">
                        <Thumbnail product={product} />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="type-label text-ink hover:text-spice-800 hover:underline"
                          >
                            {product.name}
                          </Link>
                          <p className="text-xs text-ink-soft">{product.categoryName}</p>
                        </div>
                      </div>
                    </td>
                    <td className={cn(TABLE.td, "whitespace-nowrap tabular-nums")}>
                      {product.activeVariantCount} of {product.variantCount} active
                    </td>
                    <td className={cn(TABLE.td, "whitespace-nowrap tabular-nums")}>{priceText(product)}</td>
                    <td className={TABLE.td}>
                      <StockSummary product={product} />
                    </td>
                    <td className={TABLE.td}>
                      <VisibilityToggle product={product} />
                    </td>
                    <td className={cn(TABLE.td, "text-right")}>
                      <Link
                        href={`/admin/products/${product.id}`}
                        className={buttonClasses({ variant: "secondary", size: "sm" })}
                        aria-label={`Edit ${product.name}`}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Narrower: cards, two per row when there's room */}
          <ul className="grid grid-cols-1 gap-3 @min-[40rem]:grid-cols-2 @min-[48rem]:hidden">
            {visible.map((product) => (
              <li key={product.id} className={cn("rounded-card border border-line bg-white p-4 shadow-card", !product.isActive && "bg-sand/40")}>
                <div className="flex items-start gap-3">
                  <Thumbnail product={product} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/products/${product.id}`} className="type-label text-ink hover:underline">
                      {product.name}
                    </Link>
                    <p className="type-secondary text-ink-soft">
                      {product.categoryName} · {priceText(product)}
                    </p>
                    <p className="type-secondary text-ink-soft">
                      {product.activeVariantCount} of {product.variantCount} variants active
                    </p>
                    <div className="mt-1.5">
                      <StockSummary product={product} />
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                  <VisibilityToggle product={product} withText />
                  <Link
                    href={`/admin/products/${product.id}`}
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                    aria-label={`Edit ${product.name}`}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                    Edit
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Thumbnail({ product }: { product: AdminProductRow }) {
  return (
    <div className="relative size-12 shrink-0 overflow-hidden rounded-control border border-line bg-white">
      <ProductImage src={product.imageUrl} productSlug={product.slug} alt="" sizes="48px" />
    </div>
  );
}

function StockSummary({ product }: { product: AdminProductRow }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="type-secondary text-ink tabular-nums">{product.totalStock} units</span>
      {product.outCount > 0 ? (
        <Badge tone="error" variant="solid">
          <XCircle className="size-3.5" aria-hidden="true" />
          {product.outCount} out
        </Badge>
      ) : null}
      {product.lowCount > 0 ? (
        <Badge tone="warning">
          <AlertTriangle className="size-3.5" aria-hidden="true" />
          {product.lowCount} low
        </Badge>
      ) : null}
    </div>
  );
}

/** Shows or hides the product in the shop straight away. */
function VisibilityToggle({ product, withText = false }: { product: AdminProductRow; withText?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [active, setOptimisticActive] = useOptimistic(product.isActive);

  function toggle(next: boolean) {
    setError(null);
    startTransition(async () => {
      setOptimisticActive(next);
      try {
        const result = await setProductActive(product.id, next);
        if (!result.ok) setError(result.error);
      } catch {
        setError("Couldn't reach the server. Try again.");
      }
    });
  }

  return (
    <div>
      {/* The switch's name stays "Visible in the shop"; on/off is its checked state. */}
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5">
        <Switch checked={active} onChange={toggle} disabled={pending} />
        {withText ? (
          <span className="type-secondary font-semibold text-ink">Visible in the shop</span>
        ) : (
          <>
            <span className="sr-only">Visible in the shop</span>
            <span className="type-secondary text-ink-soft" aria-hidden="true">
              {active ? "Visible" : "Hidden"}
            </span>
          </>
        )}
        <span className="sr-only"> ({product.name})</span>
      </label>
      {error ? <p className="type-secondary font-medium text-error">{error}</p> : null}
    </div>
  );
}
