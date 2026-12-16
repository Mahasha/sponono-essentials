"use client";

import { MessageCircle, Share2 } from "lucide-react";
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
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold">
      <button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-2 text-accent hover:underline" onClick={share} aria-label="Share product"><Share2 className="size-4" aria-hidden="true" />Share</button>
      <a ref={fallback} className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-whatsapp bg-white px-3 text-whatsapp hover:underline" href={"https://wa.me/?text=" + encodeURIComponent(text + "\n\n" + url)}>
        <MessageCircle className="size-4" aria-hidden="true" />Share on WhatsApp
      </a>
    </div>
  );
}
