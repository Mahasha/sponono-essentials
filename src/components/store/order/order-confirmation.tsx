"use client";

import Link from "next/link";
import { Ban, CheckCircle2, PackageCheck, PackageSearch } from "lucide-react";
import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { CopyButton } from "@/components/ui/copy-button";
import { FormMessage } from "@/components/ui/field";
import { rememberOrder, useRememberedOrder, type RememberedOrder } from "@/lib/cart/order-session";
import { DEMO_STORE, isDemoStore } from "@/lib/demo-mode";
import { isValidOrderNumber } from "@/lib/orders";
import type { CustomerOrder, PublicStoreSettings } from "@/lib/types";
import { OrderLookupForm } from "./order-lookup-form";
import { OrderView } from "./order-view";

const NEXT_STEP: Record<CustomerOrder["paymentMethod"], string> = {
  whatsapp: "Your order is saved. Send it to us on WhatsApp so we can confirm it.",
  manual_eft: "Please pay by EFT using your order number as the reference, then upload your proof of payment.",
  cash_on_delivery: "We've received your order and will contact you to confirm.",
};

export function OrderConfirmation({ orderNumber, settings }: { orderNumber: string; settings: PublicStoreSettings }) {
  const remembered = useRememberedOrder(orderNumber);
  const [unlocked, setUnlocked] = useState<RememberedOrder | null>(null);
  const active = unlocked ?? remembered ?? null;

  if (remembered === undefined) {
    return <div className="h-96 animate-pulse rounded-card bg-sand" aria-hidden="true" />;
  }

  if (!active) {
    return <LockedOrder orderNumber={orderNumber} onFound={(order, phone) => setUnlocked({ order, phone })} />;
  }

  function handleChange(order: CustomerOrder) {
    if (!active) return;
    setUnlocked({ order, phone: active.phone });
    // Keep this tab's copy current, so a reload still shows e.g. "Proof of payment received".
    rememberOrder(order, active.phone);
  }

  const { order } = active;

  return (
    <div className="space-y-6">
      <ConfirmationHeader order={order} demo={isDemoStore(settings)} />
      <OrderView order={order} phone={active.phone} settings={settings} variant="confirmation" onOrderChange={handleChange} />
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <ButtonLink href={`/track?order=${encodeURIComponent(order.orderNumber)}`} variant="secondary" size="lg">
          <PackageSearch className="size-5" aria-hidden="true" />
          Track this order
        </ButtonLink>
        <ButtonLink href="/#catalogue" variant="ghost" size="lg">
          Continue shopping
        </ButtonLink>
      </div>
      <p className="text-center type-secondary text-ink-soft">
        Keep your order number. To track your order you&apos;ll need it and the phone number you used at checkout.
      </p>
    </div>
  );
}

function ConfirmationHeader({ order, demo }: { order: CustomerOrder; demo: boolean }) {
  const firstName = order.customerName.trim().split(/\s+/)[0];
  const cancelled = order.orderStatus === "cancelled";
  const completed = order.orderStatus === "completed";
  const Icon = cancelled ? Ban : completed ? PackageCheck : CheckCircle2;

  return (
    <header className="rounded-card border border-line bg-white px-6 py-8 text-center shadow-card sm:px-10">
      <span
        className={cn(
          "mx-auto grid size-14 place-items-center rounded-full ring-1",
          cancelled ? "bg-sand text-ink-soft ring-line-strong" : "bg-success-soft text-success ring-success-line",
        )}
      >
        <Icon className="size-8" aria-hidden="true" />
      </span>
      <p className="mt-4 type-eyebrow text-spice-700">
        {cancelled
          ? "Order cancelled"
          : completed
            ? "Order complete"
            : order.paymentMethod === "whatsapp"
              ? "Order saved"
              : "Order placed"}
      </p>
      <h1 className="mt-2 type-page text-ink">{cancelled ? "This order was cancelled" : `Thank you, ${firstName}!`}</h1>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
        <p className="type-body text-ink">
          Order number <strong className="font-bold tracking-wide">{order.orderNumber}</strong>
        </p>
        <CopyButton value={order.orderNumber} label="order number" />
      </div>
      {cancelled || completed ? null : (
        <p className="mx-auto mt-3 max-w-xl type-body text-ink-soft">
          {demo ? DEMO_STORE.paymentNotice : NEXT_STEP[order.paymentMethod]}
        </p>
      )}
    </header>
  );
}

/** No order in this tab (new tab, other device): ask for the phone number first. */
function LockedOrder({
  orderNumber,
  onFound,
}: {
  orderNumber: string;
  onFound: (order: CustomerOrder, phone: string) => void;
}) {
  const valid = isValidOrderNumber(orderNumber);

  return (
    <div className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
      <span className="grid size-12 place-items-center rounded-full bg-spice-50 text-spice-700 ring-1 ring-spice-200">
        <PackageSearch className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 type-page text-ink">View your order</h1>
      {valid ? (
        <>
          <p className="mt-2 type-body text-ink-soft">
            To keep your details private, enter the phone number you used for order{" "}
            <strong className="text-ink">{orderNumber}</strong>.
          </p>
          <div className="mt-6">
            <OrderLookupForm orderNumber={orderNumber} submitLabel="Show my order" onFound={onFound} />
          </div>
        </>
      ) : (
        <div className="mt-4 space-y-4">
          <FormMessage tone="error">This link doesn&apos;t contain a valid order number.</FormMessage>
          <ButtonLink href="/track">Track an order</ButtonLink>
        </div>
      )}
      {valid ? (
        <p className="mt-6 type-secondary text-ink-soft">
          Looking for another order?{" "}
          <Link href="/track" className="font-semibold text-spice-700 underline underline-offset-4 hover:text-spice-800">
            Track an order
          </Link>
        </p>
      ) : null}
    </div>
  );
}
