import type { StaticImageData } from "next/image";
import foodGroceries from "@/assets/photos/categories/food-groceries.jpg";
import religiousRegalia from "@/assets/photos/categories/religious-regalia.jpg";
import schoolEverydayEssentials from "@/assets/photos/categories/school-everyday-essentials.jpg";

/**
 * Category card photos, by category slug (5:3; phones show the middle of each).
 * A category without one here keeps its illustrated card.
 */
export const CATEGORY_PHOTOS: Readonly<Record<string, StaticImageData>> = {
  "food-groceries": foodGroceries,
  "religious-regalia": religiousRegalia,
  "school-everyday-essentials": schoolEverydayEssentials,
};
