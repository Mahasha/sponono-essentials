"use client";

import { useRef } from "react";
import { formatZAR } from "@/lib/format";
import { optionLabel, productUrl } from "@/lib/storefront";
import type { CatalogVariant } from "@/lib/types";

export function ProductShare({ name, slug, variant }: { name: string; slug: string; variant: CatalogVariant }) {
  const fallback = useRef<HTMLAnchorElement>(null);
  const url = productUrl(slug, variant.sku);
  const text = `${name} — ${optionLabel(variant.label)}, ${formatZAR(variant.priceZar)}`;
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: name, text, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    fallback.current?.click();
  }
  return (
    <div className="mt-3 flex flex-wrap gap-x-5 type-label text-spice-800 underline underline-offset-4">
      <button type="button" className="min-h-11 cursor-pointer" onClick={share}>Share product</button>
      <a ref={fallback} className="inline-flex min-h-11 items-center" href={"https://wa.me/?text=" + encodeURIComponent(text + "\n\n" + url)}>
        Share on WhatsApp
      </a>
    </div>
  );
}
