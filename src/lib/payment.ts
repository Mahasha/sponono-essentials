import type { DeliveryMethod, PaymentMethod, PublicStoreSettings } from "./types";

// Customer-facing payment options for checkout and the order pages. Admin
// screens and the WhatsApp message keep PAYMENT_METHOD_LABELS in labels.ts.

export const PAYMENT_OPTIONS: Record<PaymentMethod, { title: string; description: string }> = {
  whatsapp: {
    title: "Order via WhatsApp",
    description: "Send us your order on WhatsApp. We'll confirm it and arrange payment with you.",
  },
  manual_eft: {
    title: "Manual EFT",
    description: "Request banking details via WhatsApp, then pay by EFT and upload your proof of payment.",
  },
  cash_on_delivery: {
    title: "Cash on Delivery / Collection",
    description: "Pay in cash when your order is delivered or collected.",
  },
};

/**
 * Payment methods this store can take, in display order (place_order enforces
 * the same rules): none in demo mode; otherwise WhatsApp needs a WhatsApp
 * number, EFT needs complete banking details, and cash is always offered.
 */
export function availablePaymentMethods(settings: PublicStoreSettings): PaymentMethod[] {
  if (settings.demoMode) return [];
  const methods: PaymentMethod[] = [];
  if (settings.whatsappNumber) methods.push("whatsapp");
  if (settings.eft && settings.whatsappNumber) methods.push("manual_eft");
  methods.push("cash_on_delivery");
  return methods;
}

/** Cash is only for local delivery and collection, not courier deliveries. */
export function paymentAllowed(method: PaymentMethod, delivery: DeliveryMethod): boolean {
  return !(method === "cash_on_delivery" && delivery === "outside_area_quote");
}

/** What happens after "Place order", shown beside the button. */
export function nextStepText(method: PaymentMethod, delivery: DeliveryMethod): string {
  switch (method) {
    case "whatsapp":
      return "We'll save your order and give you an order number, then open WhatsApp with your itemised order. Send the message so we can confirm it.";
    case "manual_eft":
      return "After placing your order, request banking details on WhatsApp. Pay using your order number as the reference, then upload your proof of payment.";
    case "cash_on_delivery":
      return `We'll save your order and contact you to confirm it. Pay in cash when your order is ${
        delivery === "collection" ? "collected" : "delivered"
      }.`;
  }
}
