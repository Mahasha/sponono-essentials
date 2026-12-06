import type { Json } from "./supabase/database.types";
import type {
  CustomerOrder,
  DeliveryMethod,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "./types";

// Shape of the JSON returned by place_order() and get_order_tracking().
type RawOrder = {
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_method: DeliveryMethod;
  delivery_address: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  total_zar: number | string;
  notes: string | null;
  created_at?: string | null;
  has_proof_of_payment?: boolean;
  pop_upload_token: string | null;
  items: Array<{
    product_name: string;
    variant_label: string;
    unit_price_zar: number | string;
    quantity: number;
    line_total_zar: number | string;
  }>;
};

export function toCustomerOrder(json: Json): CustomerOrder {
  const raw = json as unknown as RawOrder;
  return {
    orderNumber: raw.order_number,
    customerName: raw.customer_name,
    customerPhone: raw.customer_phone,
    deliveryMethod: raw.delivery_method,
    deliveryAddress: raw.delivery_address,
    paymentMethod: raw.payment_method,
    paymentStatus: raw.payment_status,
    orderStatus: raw.order_status,
    totalZar: Number(raw.total_zar),
    notes: raw.notes,
    createdAt: raw.created_at ?? null,
    hasProofOfPayment: Boolean(raw.has_proof_of_payment),
    popUploadToken: raw.pop_upload_token,
    items: (raw.items ?? []).map((item) => ({
      productName: item.product_name,
      variantLabel: item.variant_label,
      unitPriceZar: Number(item.unit_price_zar),
      quantity: item.quantity,
      lineTotalZar: Number(item.line_total_zar),
    })),
  };
}

const ORDER_NUMBER_PATTERN = /^[A-Z]{1,6}-\d{4}-\d{4,}$/;

/** Upper-cases and trims what the customer typed, e.g. " se-2026-0001 " -> "SE-2026-0001". */
export function normalizeOrderNumber(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

export function isValidOrderNumber(input: string): boolean {
  return ORDER_NUMBER_PATTERN.test(normalizeOrderNumber(input));
}
