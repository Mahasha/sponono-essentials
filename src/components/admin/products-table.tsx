"use client";

import Link from "next/link";
import { Pencil, Search } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { inputClass } from "@/components/ui/field";
import { ProductImage } from "@/components/ui/product-image";
import { setProductActive } from "@/lib/actions/admin-catalog";
import { formatZAR } from "@/lib/format";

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
};

export function ProductsTable({
  products,
  categories,
}: {
  products: AdminProductRow[];
  categories: Array<{ id: string; name: string }>;
}) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "hidden">("all");

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter(
      (product) =>
        (!term || product.name.toLowerCase().includes(term) || product.slug.includes(term)) &&
        (!categoryId || product.categoryId === categoryId) &&
        (status === "all" || (status === "active" ? product.isActive : !product.isActive)),
    );
  }, [products, query, categoryId, status]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_10rem]">
        <div className="relative">
          <label htmlFor="product-search" className="sr-only">
            Search products
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone-500" aria-hidden="true" />
          <input
            id="product-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products"
            className={cn(inputClass, "pl-10")}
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
          <label htmlFor="product-status" className="sr-only">
            Status
          </label>
          <select
            id="product-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
            className={inputClass}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>
      </div>

      <p className="text-sm text-ink-soft" aria-live="polite">
        Showing {visible.length} of {products.length} products
      </p>

      <ul className="space-y-3">
        {visible.map((product) => (
          <ProductRow key={product.id} product={product} />
        ))}
      </ul>
      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-ink-soft">
          No products match these filters.
        </p>
      ) : null}
    </div>
  );
}

function ProductRow({ product }: { product: AdminProductRow }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    setError(null);
    startTransition(async () => {
      const result = await setProductActive(product.id, !product.isActive);
      if (!result.ok) setError(result.error);
    });
  }

  const price =
    product.minPrice === null
      ? "No variants yet"
      : product.minPrice === product.maxPrice
        ? formatZAR(product.minPrice)
        : `${formatZAR(product.minPrice)} – ${formatZAR(product.maxPrice)}`;

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-sand">
          <ProductImage src={product.imageUrl} productSlug={product.slug} alt={product.name} sizes="64px" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/admin/products/${product.id}`} className="font-semibold hover:underline">
              {product.name}
            </Link>
            <Badge tone={product.isActive ? "success" : "neutral"}>{product.isActive ? "Active" : "Hidden"}</Badge>
          </div>
          <p className="text-sm text-ink-soft">
            {product.categoryName} · {product.activeVariantCount}/{product.variantCount} variants active · {price}
          </p>
          <p className="text-sm text-ink-soft">{product.totalStock} units in stock</p>
          {error ? <p className="text-sm font-medium text-red-700">{error}</p> : null}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-stone-300 px-3 text-sm font-semibold">
          <input
            type="checkbox"
            checked={product.isActive}
            onChange={toggle}
            disabled={pending}
            className="size-5 accent-spice-700"
          />
          Visible
          <span className="sr-only"> {product.name} in the shop</span>
        </label>
        <Link
          href={`/admin/products/${product.id}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-spice-700 px-4 text-sm font-semibold text-white hover:bg-spice-800"
        >
          <Pencil className="size-4" aria-hidden="true" />
          Edit
        </Link>
      </div>
    </li>
  );
}
