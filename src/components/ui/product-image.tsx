import Image from "next/image";
import { initials } from "@/lib/format";
import { cn } from "./cn";

/**
 * Product photo that fills its (relatively positioned) parent, or a warm
 * branded placeholder when no photo has been uploaded yet.
 */
export function ProductImage({
  src,
  alt,
  sizes,
  preload,
  className,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  if (src) {
    return <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className={cn("object-cover", className)} />;
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className={cn(
        "absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gold-200 via-gold-100 to-spice-200",
        className,
      )}
    >
      <span className="font-display text-4xl font-semibold text-spice-800/80" aria-hidden="true">
        {initials(alt)}
      </span>
    </div>
  );
}
