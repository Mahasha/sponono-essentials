import Image from "next/image";
import { cn } from "./cn";
import { ProductPlaceholder } from "./placeholders/product-placeholder";

/**
 * Product photo that fills its (relatively positioned, sized) parent. When no
 * photo has been uploaded yet, it shows a branded placeholder chosen by the
 * product slug. Uploading a real photo to Supabase Storage replaces it with no
 * data or code change.
 */
export function ProductImage({
  src,
  alt,
  sizes,
  preload,
  productSlug,
  className,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  preload?: boolean;
  /** Picks the placeholder motif. Ignored when `src` is set. */
  productSlug?: string;
  className?: string;
}) {
  if (src) {
    return <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className={cn("object-cover", className)} />;
  }

  return <ProductPlaceholder slug={productSlug} alt={alt} className={className} />;
}
