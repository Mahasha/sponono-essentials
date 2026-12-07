import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/ui/product-image";
import { formatZAR } from "@/lib/format";
import type { ProductSummary } from "@/lib/types";

export function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <li>
      <Link
        href={`/products/${product.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="relative aspect-square bg-sand">
          <ProductImage
            src={product.imageUrl}
            alt={product.name}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="transition duration-300 group-hover:scale-[1.03]"
          />
          {!product.inStock ? (
            <Badge tone="error" className="absolute top-2 left-2">
              Out of Stock
            </Badge>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
          <p className="text-xs font-semibold tracking-wide text-spice-700 uppercase">{product.categoryName}</p>
          <h3 className="line-clamp-2 font-semibold leading-snug text-ink">{product.name}</h3>
          <div className="mt-auto pt-2">
            <p className="text-base font-bold text-ink">
              <span className="text-sm font-medium text-ink-soft">From </span>
              {formatZAR(product.fromPrice)}
            </p>
            <p className="text-xs text-ink-soft">
              {product.variantCount} {product.variantCount === 1 ? "option" : "options"}
            </p>
          </div>
        </div>
      </Link>
    </li>
  );
}
