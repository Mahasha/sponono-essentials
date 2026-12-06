import { formatZAR } from "./format";
import { deliveryMethodLabel, PAYMENT_METHOD_LABELS } from "./labels";
import { formatSaPhone } from "./phone";
import type { CustomerOrder } from "./types";

/** Plain-text order summary for WhatsApp (uses WhatsApp *bold* markup). */
export function buildWhatsAppOrderMessage(
  order: CustomerOrder,
  storeName: string,
  freeDeliveryArea: string,
): string {
  const lines: string[] = [
    `Hello ${storeName}, I'd like to place this order.`,
    "",
    `*Order #: ${order.orderNumber}*`,
    `Name: ${order.customerName}`,
    `Phone: ${formatSaPhone(order.customerPhone)}`,
    "",
    "*Items*",
    ...order.items.map(
      (item, index) =>
        `${index + 1}. ${item.productName} (${item.variantLabel}) x${item.quantity} @ ${formatZAR(item.unitPriceZar)} = ${formatZAR(item.lineTotalZar)}`,
    ),
    "",
    `*Total: ${formatZAR(order.totalZar)}*`,
    `Delivery: ${deliveryMethodLabel(order.deliveryMethod, freeDeliveryArea)}`,
  ];

  if (order.deliveryAddress) lines.push(`Address: ${order.deliveryAddress}`);
  if (order.deliveryMethod === "outside_area_quote") {
    lines.push("Please send me a courier quote for delivery.");
  }
  lines.push(`Payment: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`);
  if (order.notes) lines.push(`Notes: ${order.notes}`);
  lines.push("", "Thank you!");

  return lines.join("\n");
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}
