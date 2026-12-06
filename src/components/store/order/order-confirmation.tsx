"use client";

import Link from "next/link";
import { PartyPopper } from "lucide-react";
import { useState } from "react";
import { useRememberedOrder, type RememberedOrder } from "@/lib/cart/order-session";
import type { PublicStoreSettings } from "@/lib/types";
import { OrderLookupForm } from "./order-lookup-form";
import { OrderView } from "./order-view";

const NEXT_STEP: Record<string, string> = {
  whatsapp: "Your order is saved. Send it to us on WhatsApp so we can confirm it.",
  manual_eft: "Please pay by EFT using your order number as the reference, then upload your proof of payment.",
  cash_on_delivery: "We've received your order and will contact you to confirm.",
};

export function OrderConfirmation({ orderNumber, settings }: { orderNumber: string; settings: PublicStoreSettings }) {
  const remembered = useRememberedOrder(orderNumber);
  const [unlocked, setUnlocked] = useState<RememberedOrder | null>(null);
  const active = unlocked ?? remembered ?? null;

  if (remembered === undefined) {
    return <div className="h-96 animate-pulse rounded-2xl bg-sand" aria-hidden="true" />;
  }

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-spice-800 p-6 text-white">
        <PartyPopper className="size-8 text-gold-300" aria-hidden="true" />
        <h1 className="mt-3 font-display text-3xl font-semibold">Thank you!</h1>
        <p className="mt-1 text-lg">
          Order <strong className="text-gold-300">{orderNumber}</strong>
        </p>
        <p className="mt-2 text-spice-50/90">
          {active ? NEXT_STEP[active.order.paymentMethod] : "Enter your phone number to see your order details."}
        </p>
      </header>

      {active ? (
        <OrderView
          order={active.order}
          phone={active.phone}
          settings={settings}
          onOrderChange={(order) => setUnlocked({ order, phone: active.phone })}
        />
      ) : (
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <OrderLookupForm
            orderNumber={orderNumber}
            submitLabel="Show my order"
            onFound={(order, phone) => setUnlocked({ order, phone })}
          />
        </div>
      )}

      <p className="text-center text-sm text-ink-soft">
        Save your order number. You can check progress any time on the{" "}
        <Link href="/track" className="font-semibold text-spice-800 underline underline-offset-4">
          order tracking page
        </Link>
        .
      </p>
    </div>
  );
}
