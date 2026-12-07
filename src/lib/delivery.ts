import type { DeliveryMethod } from "./types";

// Customer-facing delivery options, shared by the cart drawer, checkout and
// the order pages. The area always comes from store settings. Admin screens
// and the WhatsApp message keep using deliveryMethodLabel() in labels.ts.

/** Display order. All three are always offered (place_order accepts each). */
export const DELIVERY_METHODS: readonly DeliveryMethod[] = ["free_local_delivery", "collection", "outside_area_quote"];

export type DeliveryOption = {
  value: DeliveryMethod;
  title: string;
  description: string;
  /** Short cost tag beside the option, e.g. "Free". */
  cost: string;
  /** What the delivery line of an order total says. */
  totalLabel: string;
};

export function deliveryOption(method: DeliveryMethod, area: string): DeliveryOption {
  switch (method) {
    case "free_local_delivery":
      return {
        value: method,
        title: `Free Delivery around ${area}`,
        description: `We deliver to your door around ${area} at no charge.`,
        cost: "Free",
        totalLabel: "Free",
      };
    case "collection":
      return {
        value: method,
        title: "Local Collection",
        description: "Collect your order from us. We'll let you know when it's ready.",
        cost: "Free",
        totalLabel: "Free",
      };
    case "outside_area_quote":
      return {
        value: method,
        title: `Outside ${area} — Courier Quote via WhatsApp`,
        description: "We'll WhatsApp you a courier quote. The courier fee isn't included in your total.",
        cost: "Quote",
        totalLabel: "Quoted separately",
      };
  }
}

export function deliveryOptions(area: string): DeliveryOption[] {
  return DELIVERY_METHODS.map((method) => deliveryOption(method, area));
}

/** Collection is the only option without a delivery address (as in place_order). */
export function needsAddress(method: DeliveryMethod): boolean {
  return method !== "collection";
}

export function isDeliveryMethod(value: unknown): value is DeliveryMethod {
  return typeof value === "string" && (DELIVERY_METHODS as readonly string[]).includes(value);
}
