import type {
  DeliveryMethod,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  StockMovementReason,
  StockStatus,
} from "./types";

// Semantic status tones (see components/ui/badge.tsx). Colour is never the only cue:
// every status also has a label and, in StatusBadge, an icon.
export type Tone = "neutral" | "success" | "warning" | "error" | "info" | "accent";

export function deliveryMethodLabel(method: DeliveryMethod, freeDeliveryArea: string): string {
  switch (method) {
    case "free_local_delivery":
      return `Free delivery (${freeDeliveryArea})`;
    case "collection":
      return "Local collection";
    case "outside_area_quote":
      return `Outside ${freeDeliveryArea} (courier quote via WhatsApp)`;
  }
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  whatsapp: "Order via WhatsApp",
  manual_eft: "EFT (bank transfer)",
  cash_on_delivery: "Cash on delivery / collection",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  pop_uploaded: "Proof of payment received",
  paid: "Paid",
};

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, Tone> = {
  unpaid: "neutral",
  pop_uploaded: "accent",
  paid: "success",
};

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  ready_or_out_for_delivery: "Ready / out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

/** Status label, worded for the order's delivery method when it matters. */
export function orderStatusLabel(status: OrderStatus, deliveryMethod?: DeliveryMethod): string {
  if (status === "ready_or_out_for_delivery" && deliveryMethod) {
    return deliveryMethod === "collection" ? "Ready for collection" : "Out for delivery";
  }
  return ORDER_STATUS_LABELS[status];
}

export const ORDER_STATUS_TONES: Record<OrderStatus, Tone> = {
  pending: "warning",
  confirmed: "info",
  ready_or_out_for_delivery: "accent",
  completed: "success",
  // Neutral, not red: red is reserved for errors and failures.
  cancelled: "neutral",
};

/** The happy path an order moves through (cancelled sits outside it). */
export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "pending",
  "confirmed",
  "ready_or_out_for_delivery",
  "completed",
];

/** Short labels for admin tables and filters. */
export const DELIVERY_METHOD_SHORT_LABELS: Record<DeliveryMethod, string> = {
  free_local_delivery: "Local delivery",
  collection: "Collection",
  outside_area_quote: "Courier",
};

export const PAYMENT_METHOD_SHORT_LABELS: Record<PaymentMethod, string> = {
  whatsapp: "WhatsApp",
  manual_eft: "EFT",
  cash_on_delivery: "Cash",
};

export const STOCK_REASON_LABELS: Record<StockMovementReason, string> = {
  restock: "Restock",
  order_confirmed: "Order confirmed",
  order_cancelled: "Order cancelled",
  damaged: "Damaged",
  manual_adjustment: "Manual adjustment",
};

export const STOCK_STATUS_TONES: Record<StockStatus, Tone> = {
  in_stock: "success",
  low_stock: "warning",
  out_of_stock: "error",
};
