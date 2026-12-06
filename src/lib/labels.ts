import type {
  DeliveryMethod,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  StockMovementReason,
  StockStatus,
} from "./types";

export type Tone = "neutral" | "green" | "amber" | "red" | "blue" | "gold";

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
  pop_uploaded: "amber",
  paid: "green",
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
  pending: "amber",
  confirmed: "blue",
  ready_or_out_for_delivery: "gold",
  completed: "green",
  cancelled: "red",
};

/** The happy path an order moves through (cancelled sits outside it). */
export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "pending",
  "confirmed",
  "ready_or_out_for_delivery",
  "completed",
];

export const STOCK_REASON_LABELS: Record<StockMovementReason, string> = {
  restock: "Restock",
  order_confirmed: "Order confirmed",
  order_cancelled: "Order cancelled",
  damaged: "Damaged",
  manual_adjustment: "Manual adjustment",
};

export const STOCK_STATUS_TONES: Record<StockStatus, Tone> = {
  in_stock: "green",
  low_stock: "amber",
  out_of_stock: "red",
};
