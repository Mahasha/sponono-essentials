import type { StockStatus } from "./types";

export function getStockStatus(quantity: number, threshold: number): StockStatus {
  if (quantity <= 0) return "out_of_stock";
  if (quantity <= threshold) return "low_stock";
  return "in_stock";
}

/** Customer-facing badge text: "In Stock", "Only 3 left", "Out of Stock". */
export function stockLabel(quantity: number, threshold: number): string {
  const status = getStockStatus(quantity, threshold);
  if (status === "out_of_stock") return "Out of Stock";
  if (status === "low_stock") return `Only ${quantity} left`;
  return "In Stock";
}
