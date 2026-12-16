"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "./cn";
import { PRODUCT_FRAME_BG, ProductPlaceholder } from "./placeholders/product-placeholder";

// Use the new backgrounds for the original Storage photos only.
function backgroundPhoto(src: string) {
  if (!src.includes("/storage/v1/object/public/")) return src;
  const file = src.slice(src.lastIndexOf("/products/"));
  return /^\/products\/(church-boots\/boots|boyne-mabele-maize-meal\/fine-(2|5|10|12-5)kg)\.jpg$/.test(file)
    ? "/images" + file
    : src;
}

/**
 * Product photo that fills its (relatively positioned, sized) parent.
 *
 * - Photos are the shop's own (public/images/products) or uploads in Supabase
 *   Storage, via next/image. Frames reserve a consistent size. Each photo
 *   is scaled with object-contain on the white frame and never cropped.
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
  pendingLabel?: boolean;
  className?: string;
}) {
  // The URL that failed, so a different photo (e.g. another variant) still gets a try.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && src !== failedSrc) {
    return (
      <Image
        src={backgroundPhoto(src)}
        alt={alt}
        fill
        sizes={sizes}
        preload={preload}
        loading={loading}
        onError={() => setFailedSrc(src)}
        // The same white frame as the placeholders.
        className={cn(PRODUCT_FRAME_BG, "object-contain", className)}
      />
    );
  }

  return (
    <>
      <ProductPlaceholder slug={productSlug} alt={alt ? `Illustration: ${alt}` : ""} className={className} />
    </>
  );
}
