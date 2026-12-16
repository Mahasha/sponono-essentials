"use client";

import { referenceNote } from "@/lib/storefront";
import { cn } from "@/components/ui/cn";
import { ProductImage } from "@/components/ui/product-image";

/**
 * Main product image with thumbnails when there is more than one photo (the
 * product photo plus distinct variant photos). Products without photos show
 * the branded placeholder and no thumbnails.
 */
export function ProductGallery({
  labels,
  images,
  activeUrl,
  onSelect,
  productName,
  productSlug,
}: {
  labels: string[];
  images: string[];
  activeUrl: string | null;
  onSelect: (url: string) => void;
  productName: string;
  productSlug: string;
}) {
  return (
    <div className="space-y-2">
      <div className={cn("relative overflow-hidden rounded-media border border-line bg-white",
        activeUrl ? "h-44 sm:h-56 md:h-auto md:aspect-square" : "h-32 sm:h-44 md:h-72")}>
        <ProductImage
          src={activeUrl}
          productSlug={productSlug}
          alt={[productName, referenceNote(activeUrl) ?? (activeUrl && labels[images.indexOf(activeUrl)])].filter(Boolean).join(" — ")}
          sizes="(max-width: 767px) calc(100vw - 32px), (min-width: 1152px) 540px, 46vw"
          pendingLabel
          preload
        />
      </div>

      {referenceNote(activeUrl) && <p className="text-center text-sm text-ink-soft">{referenceNote(activeUrl)}</p>}
      {images.length > 1 || (!activeUrl && images.length > 0) ? (
        <ul className="flex gap-1.5 overflow-x-auto p-1 md:flex-wrap" aria-label="Product photos">
          {images.map((url, index) => {
            const active = url === activeUrl;
            return (
              <li key={url} className="shrink-0">
                <button
                  type="button"
                  onClick={() => onSelect(url)}
                  aria-pressed={active}
                  aria-label={`Show ${labels[index] || "photo " + (index + 1)}`}
                  className={cn(
                    "relative block size-11 overflow-hidden rounded-control border bg-white md:size-14",
                    active ? "border-accent ring-2 ring-accent" : "border-line hover:border-spice-600",
                  )}
                >
                  <ProductImage loading="eager" src={url} alt="" sizes="(max-width: 767px) 44px, 56px" className="object-contain p-1" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
