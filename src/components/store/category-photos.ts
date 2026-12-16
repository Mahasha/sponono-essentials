import type { StaticImageData } from "next/image";
// The original category artwork includes a fixed price. Use a price-free shop photo.
import foodGroceries from "../../../public/images/products/boyne-mabele-maize-meal/fine-2kg.jpg";
import religiousRegalia from "@/assets/photos/categories/religious-regalia.jpg";
import schoolEverydayEssentials from "@/assets/photos/categories/school-everyday-essentials.jpg";

/**
 * Category card photos, by category slug.
 * A category without one here keeps its illustrated card.
 */
export const CATEGORY_PHOTOS: Readonly<Record<string, StaticImageData>> = {
  "food-groceries": foodGroceries,
  "religious-regalia": religiousRegalia,
  "school-everyday-essentials": schoolEverydayEssentials,
};
