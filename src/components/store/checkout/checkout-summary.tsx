"use client";

import type { ReactNode } from "react";
import { CourierNote } from "../courier-note";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import { cartPhoto, lineTotal, type CartItem } from "@/lib/cart/store";
import { deliveryOption } from "@/lib/delivery";
import { formatZAR } from "@/lib/format";
import { formatSaPhone, normalizeSaPhone } from "@/lib/phone";
import { PAYMENT_OPTIONS } from "@/lib/payment";
import type { DeliveryMethod, PaymentMethod } from "@/lib/types";

type ReviewDetails = { customerName: string; customerPhone: string; deliveryAddress: string };

/**
 * Order summary and review beside (desktop) or below (phone) the checkout
 * form: items, totals, the details entered so far, and the submit button.
 * Without `review` (demo store) it shows the items and totals only.
 */
export function CheckoutSummary({
  items,
  count,
  subtotal,
  delivery,
  area,
  whatsapp,
  review,
  demo = false,
  onEditCart,
  children,
}: {
  demo?: boolean;
  items: CartItem[];
  count: number;
  subtotal: number;
  delivery: DeliveryMethod;
  area: string;
  whatsapp: string | null;
  /** The details entered so far and the chosen payment method. */
  review?: { payment: PaymentMethod | null; details: ReviewDetails };
  onEditCart: () => void;
  children?: ReactNode;
}) {
  const option = deliveryOption(delivery, area);

  return (
    <aside aria-labelledby="summary-heading" className={review ? "lg:sticky lg:top-[calc(var(--spacing-header)+1.5rem)]" : undefined}>
      <div className="rounded-card border border-line bg-white shadow-card">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 id="summary-heading" className="type-card text-brand">
            Order summary
          </h2>
          <Button variant="ghost" size="sm" onClick={onEditCart} aria-haspopup="dialog">
            Edit cart
          </Button>
        </div>

        <ul aria-label="Items in your order" className="max-h-72 divide-y divide-line overflow-y-auto">
          {items.map((item) => (
            <li key={item.variantId} className="flex flex-wrap gap-3 px-4 py-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-control border border-line bg-white">
                <ProductImage src={cartPhoto(item, demo)} productSlug={item.productSlug} alt="" sizes="56px" />
              </div>
              <div className="min-w-24 flex-1">
                <p className="type-label text-ink">{item.productName}</p>
                <p className="type-secondary text-ink-soft">{item.variantLabel}</p>
                <p className="type-secondary text-ink-soft tabular-nums">
                  {item.quantity === 1 ? "Quantity: 1" : `${item.quantity} × ${formatZAR(item.unitPrice)}`}
                </p>
              </div>
              <p className="type-label whitespace-nowrap text-ink tabular-nums">{formatZAR(lineTotal(item))}</p>
            </li>
          ))}
        </ul>

        <div className="border-t border-line px-5 py-4">
          <dl className="space-y-1.5 type-secondary">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">
                Subtotal ({count} item{count === 1 ? "" : "s"})
              </dt>
              <dd className="font-semibold text-ink tabular-nums">{formatZAR(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Delivery</dt>
              <dd className="font-semibold text-ink">{option.totalLabel}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-line pt-2.5">
              <dt className="type-label text-ink">Total</dt>
              <dd className="text-2xl font-bold text-ink tabular-nums">{formatZAR(subtotal)}</dd>
            </div>
          </dl>
          {delivery === "outside_area_quote" ? (
            <CourierNote whatsapp={whatsapp} />
          ) : null}
        </div>

        {review ? <ReviewSection review={review} delivery={delivery} title={option.title} /> : null}

        {children ? <div className="border-t border-line px-5 py-4">{children}</div> : null}
      </div>
    </aside>
  );
}

function ReviewSection({
  review,
  delivery,
  title,
}: {
  review: { payment: PaymentMethod | null; details: ReviewDetails };
  delivery: DeliveryMethod;
  title: string;
}) {
  const { payment, details } = review;
  const name = details.customerName.trim();
  const phone = normalizeSaPhone(details.customerPhone);
  const address = delivery === "collection" ? "" : details.deliveryAddress.trim();

  return (
    <div className="border-t border-line px-5 py-4">
      <h3 className="type-label text-brand">Your details</h3>
      <ul className="mt-2 space-y-2 type-secondary">
        <ReviewRow label="Contact" href="#checkout-details" empty="Add your name and phone number">
          {name && phone ? `${name} · ${formatSaPhone(phone)}` : null}
        </ReviewRow>
        <ReviewRow label="Delivery" href="#checkout-delivery">
          {title}
          {address ? <span className="block font-normal text-ink-soft">{address}</span> : null}
        </ReviewRow>
        <ReviewRow label="Payment" href="#checkout-payment" empty="Choose a payment option">
          {payment ? PAYMENT_OPTIONS[payment].title : null}
        </ReviewRow>
      </ul>
    </div>
  );
}

function ReviewRow({
  label,
  href,
  empty,
  children,
}: {
  label: string;
  href: string;
  empty?: string;
  children: ReactNode;
}) {
  const missing = children === null || children === undefined || children === "";
  return (
    <li className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-ink-soft">{label}</p>
        <p className={missing ? "text-ink-soft italic" : "font-medium break-words text-ink"}>{missing ? empty : children}</p>
      </div>
      <a
        href={href}
        className="inline-flex min-h-9 shrink-0 items-center font-semibold text-accent underline-offset-4 hover:text-accent hover:underline"
        aria-label={`Change ${label.toLowerCase()}`}
      >
        Change
      </a>
    </li>
  );
}
