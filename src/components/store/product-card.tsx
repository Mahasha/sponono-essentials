import { referenceNote } from "@/lib/storefront";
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
  const priceVaries = product.maxPrice !== product.fromPrice;

  return (
    <li
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-card transition-shadow hover:shadow-raised",
        "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus",
      )}
    >
      <div className={cn("relative aspect-[4/3] overflow-hidden border-b border-line bg-white", soldOut && "opacity-60")}>
        <ProductImage
          src={product.imageUrl}
          productSlug={product.slug}
          alt={product.name}
          pendingLabel
          sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
          loading={eager ? "eager" : undefined}
        />
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {referenceNote(product.imageUrl) && <p className="mb-1 text-xs text-ink-soft">{referenceNote(product.imageUrl)}</p>}
        <h3 className="type-card text-brand">
          <a
            href={`/products/${product.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent"
          >
            {product.name}
          </a>
        </h3>

        {product.fromPrice !== null && (
          <p className="mt-2 text-ink">
          {priceVaries ? <span className="type-secondary text-ink-soft">From </span> : null}
          <span className="type-price">{formatZAR(product.fromPrice)}</span>
          </p>
        )}
        {product.optionSummary.length > 0 ? (
          <p className="mt-0.5 type-secondary text-ink-soft">{product.optionSummary.join(" · ")}</p>
        ) : null}

        <div className="mt-auto pt-1.5">
          <StatusIndicator tone={STOCK_STATUS_TONES[product.availability]}>
            {product.variantCount ? PRODUCT_AVAILABILITY_LABELS[product.availability] : "Currently unavailable"}
          </StatusIndicator>
        </div>

        <span
          aria-hidden="true"
          className="mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border border-line-strong type-label text-accent transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-white"
        >
          {product.variantCount > 1 ? "Choose options" : "View product"}
          <ArrowRight className="size-4 max-sm:hidden" />
        </span>
      </div>
    </li>
  );
}
