// Stock status filters for the inventory list (also used in links, e.g. the
// dashboard's "Needs restock" goes to /admin/stock?status=low).
export const STOCK_FILTERS = {
  all: "All stock levels",
  low: "Low or out of stock",
  out: "Out of stock",
  lowonly: "Low stock",
  in: "In stock",
  inactive: "Inactive or hidden",
} as const;

export type StockFilter = keyof typeof STOCK_FILTERS;

export function isStockFilter(value: string): value is StockFilter {
  return Object.hasOwn(STOCK_FILTERS, value);
}
