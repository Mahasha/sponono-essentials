import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StatusIndicator } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";
import { ProductImage } from "@/components/ui/product-image";
import { formatZAR } from "@/lib/format";
import { STOCK_STATUS_TONES } from "@/lib/labels";
import { PRODUCT_AVAILABILITY_LABELS } from "@/lib/product-facts";
import type { ProductSummary } from "@/lib/types";

/**
 * Catalogue card: photo, name, price, the choices on offer and availability.
 * The product name is the link; its ::after overlay makes the whole card
 * clickable, so screen readers hear one link named after the product. The
 * button at the bottom is a visual cue only.
 */
export function ProductCard({ product, eager = false }: { product: ProductSummary; eager?: boolean }) {
  const soldOut = product.availability === "out_of_stock";
  const priceVaries = product.maxPrice > product.fromPrice;

  return (
    <li
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-card transition-shadow hover:shadow-raised",
        "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus",
      )}
    >
      <div className={cn("relative aspect-square overflow-hidden border-b border-line bg-white", soldOut && "opacity-60")}>
        <ProductImage
          src={product.imageUrl}
          productSlug={product.slug}
          alt={product.name}
          sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
          loading={eager ? "eager" : undefined}
          className="transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="type-eyebrow text-ink-soft">{product.categoryName}</p>
        {/* Three lines on narrow phone cards so names like "… Mabele Maize Meal" stay readable. */}
        <h3 className="mt-1 line-clamp-3 type-card text-ink sm:line-clamp-2">
          <Link
            href={`/products/${product.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-spice-800"
          >
            {product.name}
          </Link>
        </h3>

        <p className="mt-2 text-ink">
          {priceVaries ? <span className="type-secondary text-ink-soft">From </span> : null}
          <span className="type-price">{formatZAR(product.fromPrice)}</span>
        </p>
        {product.optionSummary.length > 0 ? (
          <p className="mt-0.5 type-secondary text-ink-soft">{product.optionSummary.join(" · ")}</p>
        ) : null}

        <div className="mt-auto pt-3">
          <StatusIndicator tone={STOCK_STATUS_TONES[product.availability]}>
            {PRODUCT_AVAILABILITY_LABELS[product.availability]}
          </StatusIndicator>
        </div>

        <span
          aria-hidden="true"
          className="mt-3 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-control border border-line-strong type-label text-ink transition-colors group-hover:border-spice-700 group-hover:bg-spice-700 group-hover:text-white"
        >
          {product.variantCount > 1 ? "Choose options" : "View product"}
          <ArrowRight className="size-4" />
        </span>
      </div>
    </li>
  );
}
