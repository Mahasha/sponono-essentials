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
        className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-white shadow-card transition-shadow hover:shadow-raised"
      >
        <div className="relative aspect-square overflow-hidden">
          <ProductImage
            src={product.imageUrl}
            productSlug={product.slug}
            alt={product.name}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
          />
          {!product.inStock ? (
            <span className="absolute top-2 left-2">
              <Badge tone="error">Out of stock</Badge>
            </span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col p-3 sm:p-4">
          <p className="type-eyebrow text-spice-700">{product.categoryName}</p>
          <h3 className="mt-1 line-clamp-2 type-card text-ink group-hover:text-spice-800">{product.name}</h3>
          <div className="mt-auto pt-3">
            <p className="text-ink">
              <span className="type-secondary text-ink-soft">From </span>
              <span className="type-price">{formatZAR(product.fromPrice)}</span>
            </p>
            <p className="type-secondary text-ink-soft">
              {product.variantCount} {product.variantCount === 1 ? "option" : "options"}
            </p>
          </div>
        </div>
      </Link>
    </li>
  );
}
