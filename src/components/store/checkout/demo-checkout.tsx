"use client";

import { BankingContact } from "../banking-contact";
import { ButtonLink } from "@/components/ui/button";
import { useDeliveryChoice } from "@/lib/cart/delivery-choice";
import { cartTotals, useCartItems, useHydrated } from "@/lib/cart/store";
import { DEMO_STORE } from "@/lib/demo-mode";
import type { PublicStoreSettings } from "@/lib/types";
import { useCartUI } from "../cart-provider";
import { CheckoutSummary } from "./checkout-summary";

/**
 * Checkout while the store is in demo mode: the cart and its total, and a clear
 * note that ordering isn't open yet. No personal details, payment options or
 * Place order button.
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

  return (
    <div className="max-w-2xl space-y-4">
      <p id="demo-checkout-heading" className="rounded-control bg-gold-50 p-3 type-secondary text-gold-900">
        <strong>{DEMO_STORE.checkoutTitle}</strong>{" "}
        {items.length ? DEMO_STORE.checkoutSaved : "Your cart is empty."}
      </p>
      {items.length > 0 && (
        <CheckoutSummary
          demo
          whatsapp={settings.whatsappNumber}
          items={items}
          count={count}
          subtotal={subtotal}
          delivery={delivery}
          area={settings.freeDeliveryArea}
          onEditCart={openCart}
        />
      )}
      <BankingContact number={settings.whatsappNumber} demo />
      <ButtonLink href="/#catalogue" size="lg" fullWidth>Continue shopping</ButtonLink>
    </div>
  );
}
