"use client";

import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badge";
import { isDemoStore } from "@/lib/demo-mode";
import { formatZAR } from "@/lib/format";
import type { CustomerOrder, PublicStoreSettings } from "@/lib/types";
import { OrderDetailsCard, OrderItemsCard } from "./order-cards";
import { OrderStatusTimeline } from "./order-status-timeline";
import { PaymentInstructions } from "./payment-instructions";

type OrderViewProps = {
  order: CustomerOrder;
  phone: string;
  settings: PublicStoreSettings;
  /** Confirmation leads with what to do next; tracking leads with the status. */
  variant: "confirmation" | "tracking";
  onOrderChange: (order: CustomerOrder) => void;
};

export function OrderView({ order, phone, settings, variant, onOrderChange }: OrderViewProps) {
  const area = settings.freeDeliveryArea;
  const instructions = (
    <PaymentInstructions order={order} phone={phone} settings={settings} onOrderChange={onOrderChange} />
  );

  return (
    <div className="space-y-6">
      {variant === "tracking" ? <OrderStatusCard order={order} demo={isDemoStore(settings)} /> : null}
      {instructions}
      <OrderItemsCard order={order} area={area} />
      <OrderDetailsCard order={order} area={area} />
    </div>
  );
}

function statusMessage(order: CustomerOrder): string {
  switch (order.orderStatus) {
    case "pending":
      return order.paymentMethod === "whatsapp"
        ? "We'll confirm your order once we receive your WhatsApp message."
        : "We've received your order and will confirm it soon.";
    case "confirmed":
      return "Your order is confirmed.";
    case "ready_or_out_for_delivery":
      return order.deliveryMethod === "collection" ? "Your order is ready for collection." : "Your order is on its way.";
    case "completed":
      return "Your order is complete. Thank you for shopping with us.";
    case "cancelled":
      return "This order was cancelled.";
  }
}

function paymentMessage(order: CustomerOrder): string | null {
  if (order.paymentStatus === "paid") return "Payment received.";
  if (order.orderStatus === "cancelled") return null;
  switch (order.paymentMethod) {
    case "manual_eft":
      return order.paymentStatus === "pop_uploaded"
        ? "We've received your proof of payment and will confirm your payment shortly."
        : "Waiting for your EFT payment.";
    case "cash_on_delivery":
      return `Pay ${formatZAR(order.totalZar)} in cash when your order is ${
        order.deliveryMethod === "collection" ? "collected" : "delivered"
      }.`;
    case "whatsapp":
      return "We'll arrange payment with you on WhatsApp.";
  }
}

function OrderStatusCard({ order, demo }: { order: CustomerOrder; demo: boolean }) {
  // Demo store: the payment notice below says it all; no "pay R…" instructions.
  const payment = demo ? null : paymentMessage(order);
  return (
    <section aria-labelledby="status-heading" className="rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="status-heading" className="type-card text-brand">
          Order status
        </h2>
        <div className="flex flex-wrap gap-2">
          <OrderStatusBadge status={order.orderStatus} deliveryMethod={order.deliveryMethod} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>
      <p className="mt-2 type-body text-ink">{statusMessage(order)}</p>
      {payment ? (
        <p className="mt-1 type-secondary text-ink-soft">
          <span className="font-semibold text-ink">Payment:</span> {payment}
        </p>
      ) : null}
      {order.orderStatus === "cancelled" ? null : (
        <div className="mt-6">
          <OrderStatusTimeline status={order.orderStatus} deliveryMethod={order.deliveryMethod} />
        </div>
      )}
    </section>
  );
}
