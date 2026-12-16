"use client";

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
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-media border border-line bg-white shadow-card">
        <ProductImage
          src={activeUrl}
          productSlug={productSlug}
          alt={[productName, activeUrl && labels[images.indexOf(activeUrl)]].filter(Boolean).join(" — ")}
          sizes="(max-width: 767px) calc(100vw - 32px), (min-width: 1152px) 540px, 46vw"
          preload
        />
        {!activeUrl && <p className="absolute inset-x-0 bottom-2 text-center type-secondary text-ink-soft">Photo coming soon</p>}
      </div>

      {/* Thumbnails wrap rather than scroll, so every photo is in view (atchar has one per flavour). */}
      {images.length > 1 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Product photos">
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
                    "relative block size-14 overflow-hidden rounded-control border bg-white sm:size-20",
                    active ? "border-spice-700 ring-2 ring-spice-700" : "border-line hover:border-spice-600",
                  )}
                >
                  <ProductImage loading="eager" src={url} alt="" sizes="(max-width: 639px) 56px, 80px" className="object-contain p-1" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
