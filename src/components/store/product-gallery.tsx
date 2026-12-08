"use client";

import Image from "next/image";
import { cn } from "@/components/ui/cn";
import { ProductImage } from "@/components/ui/product-image";

/**
 * Main product image with thumbnails when there is more than one photo (the
 * product photo plus distinct variant photos). Products without photos show
 * the branded placeholder and no thumbnails.
 */
export function ProductGallery({
  images,
  activeUrl,
  onSelect,
  productName,
  productSlug,
}: {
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
          alt={productName}
          sizes="(max-width: 768px) 100vw, 50vw"
          preload
        />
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
                  aria-label={`Show photo ${index + 1} of ${images.length}`}
                  className={cn(
                    "relative block size-16 overflow-hidden rounded-control border bg-white sm:size-20",
                    active ? "border-spice-700 ring-2 ring-spice-700" : "border-line hover:border-spice-600",
                  )}
                >
                  <Image src={url} alt="" fill sizes="80px" className="object-contain p-1" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
