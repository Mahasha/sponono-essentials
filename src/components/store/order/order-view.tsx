"use client";

import { Banknote, CheckCircle2, Clock, MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { formatDateTime, formatZAR } from "@/lib/format";
import {
  deliveryMethodLabel,
  ORDER_STATUS_TONES,
  orderStatusLabel,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
} from "@/lib/labels";
import { formatSaPhone } from "@/lib/phone";
import type { CustomerOrder, PublicStoreSettings } from "@/lib/types";
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { EftPaymentPanel } from "./eft-payment-panel";
import { OrderStatusTimeline } from "./order-status-timeline";

type OrderViewProps = {
  order: CustomerOrder;
  phone: string;
  settings: PublicStoreSettings;
  onOrderChange: (order: CustomerOrder) => void;
};

export function OrderView({ order, phone, settings, onOrderChange }: OrderViewProps) {
  const isActive = order.orderStatus !== "cancelled" && order.orderStatus !== "completed";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={ORDER_STATUS_TONES[order.orderStatus]}>
          {orderStatusLabel(order.orderStatus, order.deliveryMethod)}
        </Badge>
        <Badge tone={PAYMENT_STATUS_TONES[order.paymentStatus]}>{PAYMENT_STATUS_LABELS[order.paymentStatus]}</Badge>
        {order.createdAt ? <span className="text-sm text-ink-soft">Placed {formatDateTime(order.createdAt)}</span> : null}
      </div>

      <OrderStatusTimeline status={order.orderStatus} deliveryMethod={order.deliveryMethod} />

      {isActive && order.paymentMethod === "whatsapp" && order.orderStatus === "pending" && settings.whatsappNumber ? (
        <WhatsAppPanel order={order} settings={settings} />
      ) : null}

      {isActive && order.paymentMethod === "manual_eft" && order.paymentStatus !== "paid" ? (
        <EftPaymentPanel
          eft={settings.eft}
          order={order}
          phone={phone}
          onProofUploaded={() => onOrderChange({ ...order, paymentStatus: "pop_uploaded", hasProofOfPayment: true })}
        />
      ) : null}

      {isActive && order.paymentMethod === "cash_on_delivery" && order.paymentStatus !== "paid" ? (
        <p className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-5">
          <Banknote className="mt-0.5 size-5 shrink-0 text-spice-700" aria-hidden="true" />
          <span>
            Please have <strong>{formatZAR(order.totalZar)}</strong> ready in cash when your order is{" "}
            {order.deliveryMethod === "collection" ? "collected" : "delivered"}. We&apos;ll be in touch on{" "}
            {formatSaPhone(order.customerPhone)} to confirm.
          </span>
        </p>
      ) : null}

      {order.paymentStatus === "paid" ? (
        <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 font-semibold text-emerald-900 ring-1 ring-emerald-200">
          <CheckCircle2 className="size-5" aria-hidden="true" />
          Payment received. Thank you!
        </p>
      ) : null}

      <section aria-labelledby="items-heading" className="rounded-2xl border border-stone-200 bg-white">
        <h2 id="items-heading" className="border-b border-stone-200 px-5 py-4 font-semibold">
          Items
        </h2>
        <ul className="divide-y divide-stone-100">
          {order.items.map((item) => (
            <li key={`${item.productName}-${item.variantLabel}`} className="flex justify-between gap-4 px-5 py-3">
              <div>
                <p className="font-medium">{item.productName}</p>
                <p className="text-sm text-ink-soft">
                  {item.variantLabel} · {item.quantity} × {formatZAR(item.unitPriceZar)}
                </p>
              </div>
              <p className="font-semibold whitespace-nowrap">{formatZAR(item.lineTotalZar)}</p>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between border-t border-stone-200 px-5 py-4">
          <span className="font-semibold">Total</span>
          <span className="text-xl font-bold">{formatZAR(order.totalZar)}</span>
        </div>
        {order.deliveryMethod === "outside_area_quote" ? (
          <p className="px-5 pb-4 text-sm text-ink-soft">Courier fee not included. We&apos;ll send you a quote on WhatsApp.</p>
        ) : null}
      </section>

      <section aria-labelledby="details-heading" className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 id="details-heading" className="font-semibold">
          Order details
        </h2>
        <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <Detail label="Order number">
            <span className="flex items-center gap-2">
              {order.orderNumber}
              <CopyButton value={order.orderNumber} label="order number" />
            </span>
          </Detail>
          <Detail label="Name">{order.customerName}</Detail>
          <Detail label="Phone">{formatSaPhone(order.customerPhone)}</Detail>
          <Detail label="Delivery">{deliveryMethodLabel(order.deliveryMethod, settings.freeDeliveryArea)}</Detail>
          {order.deliveryAddress ? <Detail label="Address">{order.deliveryAddress}</Detail> : null}
          <Detail label="Payment">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</Detail>
          {order.notes ? <Detail label="Notes">{order.notes}</Detail> : null}
        </dl>
      </section>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-ink-soft">{label}</dt>
      <dd className="mt-0.5 font-medium break-words">{children}</dd>
    </div>
  );
}

function WhatsAppPanel({ order, settings }: { order: CustomerOrder; settings: PublicStoreSettings }) {
  const url = buildWhatsAppUrl(
    settings.whatsappNumber!,
    buildWhatsAppOrderMessage(order, settings.storeName, settings.freeDeliveryArea),
  );
  return (
    <section aria-labelledby="whatsapp-heading" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
      <h2 id="whatsapp-heading" className="flex items-center gap-2 text-lg font-semibold text-emerald-950">
        <Clock className="size-5" aria-hidden="true" />
        Send your order on WhatsApp
      </h2>
      <p className="mt-1 text-sm text-emerald-950/80">
        Your order is saved. If WhatsApp didn&apos;t open, tap below to send us the order summary so we can confirm it.
      </p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClasses({ variant: "whatsapp", size: "lg", fullWidth: true }) + " mt-4"}
      >
        <MessageCircle className="size-5" aria-hidden="true" />
        Open WhatsApp
      </a>
    </section>
  );
}
