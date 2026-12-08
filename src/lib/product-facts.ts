import { humanizeKey } from "./format";
import { getStockStatus } from "./stock";
import type { StockStatus, VariantAttributes } from "./types";
import { attributeValues } from "./variants";

// Facts about a product worked out from its variants (options, prices, stock),
// for catalogue cards and product pages. Nothing here is typed in by hand, so
// it never says more than the product data does.

type VariantFacts = { attributes: VariantAttributes; priceZar: number; stockQuantity: number };

function plural(word: string, count: number): string {
  if (count === 1) return word;
  return /(s|x|ch|sh)$/i.test(word) ? `${word}es` : `${word}s`;
}

/** "3 weights", "7 flavours": one entry per attribute that offers a real choice. */
export function optionSummary(keys: string[], variants: Array<{ attributes: VariantAttributes }>): string[] {
  const parts = keys
    .map((key) => ({ key, count: attributeValues(variants, key).length }))
    .filter(({ count }) => count > 1)
    .map(({ key, count }) => `${count} ${plural(humanizeKey(key).toLowerCase(), count)}`);
  if (parts.length === 0 && variants.length > 1) return [`${variants.length} options`];
  return parts;
}

export function priceRange(variants: Array<{ priceZar: number }>): { min: number; max: number } {
  const prices = variants.map((variant) => variant.priceZar);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export type PriceGroup = { price: number; values: string[] };

/**
 * When one attribute alone sets the price (e.g. weight), its values grouped by
 * price in display order: [{ price: 50, values: ["1kg"] }, ...]. Null when all
 * variants cost the same or no single attribute explains the differences.
 */
export function pricesByAttribute(
  keys: string[],
  variants: VariantFacts[],
): { key: string; groups: PriceGroup[] } | null {
  if (new Set(variants.map((variant) => variant.priceZar)).size <= 1) return null;

  for (const key of keys) {
    const priceOf = new Map<string, number>();
    const consistent = variants.every((variant) => {
      const value = variant.attributes[key];
      if (!value) return false;
      const seen = priceOf.get(value);
      if (seen === undefined) priceOf.set(value, variant.priceZar);
      return seen === undefined || seen === variant.priceZar;
    });
    if (!consistent || priceOf.size < 2) continue;

    const groups: PriceGroup[] = [];
    for (const value of attributeValues(variants, key)) {
      const price = priceOf.get(value)!;
      const group = groups.find((entry) => entry.price === price);
      if (group) group.values.push(value);
      else groups.push({ price, values: [value] });
    }
    return { key, groups };
  }
  return null;
}

export type ProductAvailability = {
  /** out_of_stock: nothing to buy; low_stock: every option still in stock is running low. */
  status: StockStatus;
  inStock: number;
  total: number;
};

export function productAvailability(variants: Array<{ stockQuantity: number; lowStockThreshold: number }>): ProductAvailability {
  const available = variants.filter((variant) => variant.stockQuantity > 0);
  const allLow =
    available.length > 0 &&
    available.every((variant) => getStockStatus(variant.stockQuantity, variant.lowStockThreshold) === "low_stock");
  return {
    status: available.length === 0 ? "out_of_stock" : allLow ? "low_stock" : "in_stock",
    inStock: available.length,
    total: variants.length,
  };
}

/** Product-level label for cards: "In Stock", "Low Stock", "Out of Stock". */
export const PRODUCT_AVAILABILITY_LABELS: Record<StockStatus, string> = {
  in_stock: "In Stock",
  low_stock: "Low Stock",
  out_of_stock: "Out of Stock",
};

/** "All 4 options in stock", "20 of 21 options in stock", "Out of stock". */
export function availabilitySummary({ inStock, total }: ProductAvailability): string {
  if (inStock === 0) return "Out of stock";
  if (total === 1) return "In stock";
  return inStock === total ? `All ${total} options in stock` : `${inStock} of ${total} options in stock`;
}
