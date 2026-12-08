import type { ReactNode } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badge";
import { deliveryOption } from "@/lib/delivery";
import { formatDateTime, formatZAR } from "@/lib/format";
import { PAYMENT_OPTIONS } from "@/lib/payment";
import { formatSaPhone } from "@/lib/phone";
import type { CustomerOrder } from "@/lib/types";

const CARD = "rounded-card border border-line bg-white shadow-card";

/** The items ordered (price snapshots from the order) with the totals. */
export function OrderItemsCard({ order, area }: { order: CustomerOrder; area: string }) {
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const delivery = deliveryOption(order.deliveryMethod, area);

  return (
    <section aria-labelledby="items-heading" className={CARD}>
      <h2 id="items-heading" className="border-b border-line px-5 py-4 type-card text-ink">
        Items ordered
      </h2>
      <ul className="divide-y divide-line">
        {order.items.map((item) => (
          <li key={`${item.productName}-${item.variantLabel}`} className="flex justify-between gap-4 px-5 py-3">
            <div className="min-w-0">
              <p className="type-label text-ink">{item.productName}</p>
              <p className="type-secondary text-ink-soft">{item.variantLabel}</p>
              <p className="type-secondary text-ink-soft tabular-nums">
                {item.quantity} × {formatZAR(item.unitPriceZar)}
              </p>
            </div>
            <p className="type-label whitespace-nowrap text-ink tabular-nums">{formatZAR(item.lineTotalZar)}</p>
          </li>
        ))}
      </ul>
      <dl className="space-y-1.5 border-t border-line px-5 py-4 type-secondary">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">
            Subtotal ({count} item{count === 1 ? "" : "s"})
          </dt>
          <dd className="font-semibold text-ink tabular-nums">{formatZAR(order.totalZar)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">Delivery</dt>
          <dd className="font-semibold text-ink">{delivery.totalLabel}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-2.5">
          <dt className="type-label text-ink">Total</dt>
          <dd className="text-2xl font-bold text-ink tabular-nums">{formatZAR(order.totalZar)}</dd>
        </div>
      </dl>
      {order.deliveryMethod === "outside_area_quote" ? (
        <p className="px-5 pb-4 type-secondary text-ink-soft">
          Courier fee not included. We&apos;ll send you a quote on WhatsApp.
        </p>
      ) : null}
    </section>
  );
}

/** Order number, status, delivery, contact and payment details. */
export function OrderDetailsCard({ order, area }: { order: CustomerOrder; area: string }) {
  const delivery = deliveryOption(order.deliveryMethod, area);

  return (
    <section aria-labelledby="details-heading" className={`${CARD} p-5 sm:p-6`}>
      <h2 id="details-heading" className="type-card text-ink">
        Order details
      </h2>
      <dl className="mt-4 grid grid-cols-1 gap-4 type-secondary sm:grid-cols-2">
        <Detail label="Order number">
          <span className="flex flex-wrap items-center gap-2">
            <span className="type-body font-semibold">{order.orderNumber}</span>
            <CopyButton value={order.orderNumber} label="order number" />
          </span>
        </Detail>
        <Detail label="Status">
          <span className="flex flex-wrap gap-2">
            <OrderStatusBadge status={order.orderStatus} deliveryMethod={order.deliveryMethod} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </span>
        </Detail>
        {order.createdAt ? <Detail label="Placed">{formatDateTime(order.createdAt)}</Detail> : null}
        <Detail label="Payment">{PAYMENT_OPTIONS[order.paymentMethod].title}</Detail>
        <Detail label="Delivery">
          {delivery.title}
          {order.deliveryAddress ? (
            <span className="mt-0.5 block font-normal whitespace-pre-line text-ink-soft">{order.deliveryAddress}</span>
          ) : null}
        </Detail>
        <Detail label="Contact">
          {order.customerName}
          <span className="mt-0.5 block font-normal text-ink-soft">{formatSaPhone(order.customerPhone)}</span>
        </Detail>
        {order.notes ? (
          <Detail label="Notes" wide>
            <span className="font-normal whitespace-pre-line">{order.notes}</span>
          </Detail>
        ) : null}
      </dl>
    </section>
  );
}

function Detail({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      <dt className="text-ink-soft">{label}</dt>
      <dd className="mt-1 font-medium break-words text-ink">{children}</dd>
    </div>
  );
}
