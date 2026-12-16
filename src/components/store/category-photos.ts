import type { StaticImageData } from "next/image";
import religiousRegalia from "@/assets/photos/categories/religious-regalia.jpg";

// Other categories use the existing brand illustrations pending verified stock photos.
export const CATEGORY_PHOTOS: Readonly<Record<string, StaticImageData>> = {
  "religious-regalia": religiousRegalia,
};
