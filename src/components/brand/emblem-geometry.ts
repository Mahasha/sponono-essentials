// Sponono Essentials emblem: a woven basket under a rising sun, with two
// leaves, inside a heritage-style ring. PROVISIONAL artwork pending final brand
// approval. This file is the single source of the shapes: the <BrandEmblem>
// component and the SVG files in public/brand are both built from it.

export const EMBLEM_VIEWBOX = "0 0 64 64";

export type EmblemPart = "ring" | "sun" | "rays" | "basket" | "weave" | "leaves";

export const EMBLEM_RING = { cx: 32, cy: 32, r: 30.6, strokeWidth: 2.6 } as const;

export const EMBLEM_PATHS: Record<Exclude<EmblemPart, "ring">, string> = {
  // Half sun rising from the basket rim.
  sun: "M22 33.5a10 10 0 0 1 20 0z",
  // Three short rays (stroked).
  rays: "M32 20.4V15.6M40.4 23.5l3.1-3.7M23.6 23.5l-3.1-3.7",
  // Rim and tapered basket body.
  basket: "M15.6 33.5h32.8a2.1 2.1 0 0 1 0 4.2H15.6a2.1 2.1 0 0 1 0-4.2zM16.8 38.9h30.4l-3.3 10.6a2.6 2.6 0 0 1-2.5 1.8H22.6a2.6 2.6 0 0 1-2.5-1.8z",
  // Zigzag weave band across the basket (stroked).
  weave: "M20.6 45.9l2.9-3.4 2.9 3.4 2.9-3.4 2.9 3.4 2.9-3.4 2.9 3.4 2.9-3.4 2.9 3.4",
  // Two leaves growing out of the rim.
  leaves: "M15.2 32.6c-4.6-1-7-4.4-6.9-9.3 4.4.6 6.9 4.1 6.9 9.3zM48.8 32.6c4.6-1 7-4.4 6.9-9.3-4.4.6-6.9 4.1-6.9 9.3z",
};

export const EMBLEM_STROKES = { rays: 2.3, weave: 1.7 } as const;

// Enlarges the artwork inside the ring (scale 1.1, centred) so it stays
// legible at small sizes.
export const EMBLEM_ART_TRANSFORM = "matrix(1.1 0 0 1.1 -3.2 -4.74)";
