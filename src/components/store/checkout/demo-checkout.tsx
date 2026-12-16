"use client";

import { MessageCircle } from "lucide-react";
import { BankingContact } from "../banking-contact";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { useDeliveryChoice } from "@/lib/cart/delivery-choice";
import { cartTotals, useCartItems, useHydrated, type CartItem } from "@/lib/cart/store";
import { DEMO_STORE } from "@/lib/demo-mode";
import { formatZAR } from "@/lib/format";
import { deliveryMethodLabel } from "@/lib/labels";
import type { DeliveryMethod, PublicStoreSettings } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { useCartUI } from "../cart-provider";
import { CheckoutSummary } from "./checkout-summary";

function orderMessage(storeName: string, items: CartItem[], subtotal: number, delivery: DeliveryMethod, area: string) {
  return [
    `Hello ${storeName}, I'd like to order:`,
    "",
    ...items.map((item, index) =>
      `${index + 1}. ${item.productName} (${item.variantLabel}) x${item.quantity} = ${formatZAR(item.unitPrice * item.quantity)}`),
    "",
    `*Total: ${formatZAR(subtotal)}*`,
    `Delivery: ${deliveryMethodLabel(delivery, area)}`,
  ].join("\n");
}

/**
 * Checkout while online ordering is switched off (store_settings.demo_mode):
 * the cart and its total, then a WhatsApp hand-off with the order. No personal
 * details, payment options or Place order button, and nothing is written to
 * the database or reserved from stock.
 */
export function DemoCheckout({ settings }: { settings: PublicStoreSettings }) {
  const hydrated = useHydrated();
  const items = useCartItems();
  const delivery = useDeliveryChoice();
  const { openCart } = useCartUI();
  const { count, subtotal } = cartTotals(items);

  if (!hydrated) {
    return <div className="h-96 animate-pulse rounded-card bg-sand" aria-hidden="true" />;
  }

  const whatsapp = settings.whatsappNumber;

  return (
    <div className="max-w-2xl space-y-4">
      <p id="demo-checkout-heading" className="rounded-control bg-gold-50 p-3 type-secondary text-gold-900">
        {items.length
          ? <><strong>{DEMO_STORE.checkoutTitle}</strong> {DEMO_STORE.checkoutSaved}</>
          : "Your cart is empty."}
      </p>
      {items.length > 0 && (
        <CheckoutSummary
          demo
          whatsapp={whatsapp}
          items={items}
          count={count}
          subtotal={subtotal}
          delivery={delivery}
          area={settings.freeDeliveryArea}
          onEditCart={openCart}
        />
      )}
      {items.length > 0 && whatsapp && (
        <a
          className={buttonClasses({ variant: "whatsapp", size: "lg", fullWidth: true })}
          target="_blank"
          rel="noopener noreferrer"
          href={buildWhatsAppUrl(whatsapp, orderMessage(settings.storeName, items, subtotal, delivery, settings.freeDeliveryArea))}
        >
          <MessageCircle className="size-5" aria-hidden="true" />
          {DEMO_STORE.orderButton}
        </a>
      )}
      <BankingContact number={whatsapp} />
      <ButtonLink href="/#catalogue" size="lg" variant={items.length ? "secondary" : "primary"} fullWidth>
        Continue shopping
      </ButtonLink>
    </div>
  );
}
