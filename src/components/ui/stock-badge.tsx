import { STOCK_STATUS_TONES } from "@/lib/labels";
import { getStockStatus, stockLabel } from "@/lib/stock";
import { Badge } from "./badge";

export function StockBadge({ quantity, threshold }: { quantity: number; threshold: number }) {
  return <Badge tone={STOCK_STATUS_TONES[getStockStatus(quantity, threshold)]}>{stockLabel(quantity, threshold)}</Badge>;
}
