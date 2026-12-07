"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "./cn";
import { ProductPlaceholder } from "./placeholders/product-placeholder";

/**
 * Product photo that fills its (relatively positioned, sized) parent.
 *
 * - Photos come from Supabase Storage via next/image and are scaled with
 *   object-contain on a white frame, so packshots are never cropped and every
 *   frame keeps the same proportions.
 * - When there is no photo, or the photo fails to load (for example it was
 *   deleted from Storage), a branded placeholder chosen by the product slug is
 *   shown instead. Uploading a photo replaces it with no data change.
 */
export function ProductImage({
  src,
  alt,
  sizes,
  preload,
  loading,
  productSlug,
  className,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  preload?: boolean;
  loading?: "eager" | "lazy";
  /** Picks the placeholder motif. Ignored while a photo is shown. */
  productSlug?: string;
  className?: string;
}) {
  // The URL that failed, so a different photo (e.g. another variant) still gets a try.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && src !== failedSrc) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        preload={preload}
        loading={loading}
        onError={() => setFailedSrc(src)}
        className={cn("bg-white object-contain p-[6%]", className)}
      />
    );
  }

  return <ProductPlaceholder slug={productSlug} alt={alt} className={className} />;
}
