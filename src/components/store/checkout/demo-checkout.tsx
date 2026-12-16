"use client";

import { Check, ShoppingBag, Store } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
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

  const notice = (
    <section
      aria-labelledby="demo-checkout-heading"
      className="rounded-card border border-gold-200 bg-white p-5 shadow-card sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold-100 text-gold-900 ring-1 ring-gold-300">
          <Store className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="type-eyebrow text-spice-700">{DEMO_STORE.label}</p>
          <h2 id="demo-checkout-heading" className="mt-1 type-section text-ink">
            {DEMO_STORE.checkoutTitle}
          </h2>
        </div>
      </div>
      <p className="mt-4 type-body text-ink">{DEMO_STORE.checkoutBody(settings.storeName)}</p>
      <ul className="mt-4 space-y-2 type-secondary text-ink">
        {DEMO_STORE.checkoutWorks.map((line) => (
          <li key={line} className="flex items-start gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
            {line}
          </li>
        ))}
      </ul>
      <p className="mt-4 type-secondary text-ink-soft">{DEMO_STORE.checkoutSaved}</p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/#catalogue" size="lg">
          <ShoppingBag className="size-5" aria-hidden="true" />
          Continue shopping
        </ButtonLink>
        {items.length > 0 ? (
          <Button variant="secondary" size="lg" onClick={openCart} aria-haspopup="dialog">
            Edit cart
          </Button>
        ) : null}
      </div>
    </section>
  );

  if (items.length === 0) {
    return <div className="max-w-2xl">{notice}</div>;
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:gap-10">
      {notice}
      <CheckoutSummary
          whatsapp={settings.whatsappNumber}
        items={items}
        count={count}
        subtotal={subtotal}
        delivery={delivery}
        area={settings.freeDeliveryArea}
        onEditCart={openCart}
      />
    </div>
  );
}
