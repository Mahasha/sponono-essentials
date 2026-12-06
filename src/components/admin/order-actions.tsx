"use client";

import { Ban, CheckCircle2, PackageCheck, RotateCcw, Truck, Wallet } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, inputClass } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { updateOrderStatus, updatePaymentStatus } from "@/lib/actions/admin-orders";
import { orderStatusLabel, PAYMENT_STATUS_LABELS } from "@/lib/labels";
import { Constants } from "@/lib/supabase/database.types";
import type { ActionResult, DeliveryMethod, OrderStatus, PaymentStatus } from "@/lib/types";

type Props = {
  orderId: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryMethod: DeliveryMethod;
  stockDeducted: boolean;
};

export function OrderActions({ orderId, orderStatus, paymentStatus, deliveryMethod, stockDeducted }: Props) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [manualStatus, setManualStatus] = useState<OrderStatus>(orderStatus);

  function run(action: () => Promise<ActionResult>, successText: string, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setMessage(null);
    startTransition(async () => {
      const result = await action();
      setMessage(result.ok ? { tone: "success", text: successText } : { tone: "error", text: result.error });
    });
  }

  const setStatus = (status: OrderStatus, text: string, confirmText?: string) =>
    run(() => updateOrderStatus(orderId, status), text, confirmText);
  const setPayment = (status: PaymentStatus, text: string, confirmText?: string) =>
    run(() => updatePaymentStatus(orderId, status), text, confirmText);

  const isClosed = orderStatus === "completed" || orderStatus === "cancelled";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {orderStatus === "pending" ? (
          <Button
            onClick={() =>
              setStatus("confirmed", stockDeducted ? "Order confirmed." : "Order confirmed. Stock has been deducted.")
            }
            disabled={pending}
          >
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Confirm order
          </Button>
        ) : null}
        {orderStatus === "confirmed" ? (
          <Button
            onClick={() =>
              setStatus(
                "ready_or_out_for_delivery",
                deliveryMethod === "collection" ? "Marked ready for collection." : "Marked out for delivery.",
              )
            }
            disabled={pending}
          >
            <Truck className="size-4" aria-hidden="true" />
            {deliveryMethod === "collection" ? "Mark ready for collection" : "Mark out for delivery"}
          </Button>
        ) : null}
        {orderStatus === "ready_or_out_for_delivery" ? (
          <Button onClick={() => setStatus("completed", "Order completed.")} disabled={pending}>
            <PackageCheck className="size-4" aria-hidden="true" />
            Mark completed
          </Button>
        ) : null}

        {paymentStatus !== "paid" && orderStatus !== "cancelled" ? (
          <Button
            variant="gold"
            onClick={() =>
              setPayment(
                "paid",
                stockDeducted ? "Payment recorded." : "Payment recorded. Stock has been deducted.",
              )
            }
            disabled={pending}
          >
            <Wallet className="size-4" aria-hidden="true" />
            {paymentStatus === "pop_uploaded" ? "Approve payment (mark paid)" : "Mark as paid"}
          </Button>
        ) : null}
        {paymentStatus === "paid" ? (
          <Button
            variant="ghost"
            onClick={() =>
              setPayment("unpaid", "Payment marked as unpaid.", "Mark this order as unpaid? Stock levels are not changed.")
            }
            disabled={pending}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Mark as unpaid
          </Button>
        ) : null}

        {!isClosed ? (
          <Button
            variant="danger"
            onClick={() =>
              setStatus(
                "cancelled",
                stockDeducted ? "Order cancelled. Stock has been restored." : "Order cancelled.",
                stockDeducted
                  ? "Cancel this order? The deducted stock will be added back."
                  : "Cancel this order?",
              )
            }
            disabled={pending}
          >
            <Ban className="size-4" aria-hidden="true" />
            Cancel order
          </Button>
        ) : null}
        {orderStatus === "cancelled" ? (
          <Button variant="secondary" onClick={() => setStatus("pending", "Order reopened as pending.")} disabled={pending}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Reopen order
          </Button>
        ) : null}
        {pending ? <Spinner className="self-center text-spice-700" label="Updating order" /> : null}
      </div>

      {message ? <FormMessage tone={message.tone}>{message.text}</FormMessage> : null}

      <details className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">Set status manually</summary>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label htmlFor="manual-status" className="sr-only">
            Order status
          </label>
          <select
            id="manual-status"
            value={manualStatus}
            onChange={(event) => setManualStatus(event.target.value as OrderStatus)}
            className={`${inputClass} w-auto`}
          >
            {Constants.public.Enums.order_status.map((status) => (
              <option key={status} value={status}>
                {orderStatusLabel(status, deliveryMethod)}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="secondary"
            disabled={pending || manualStatus === orderStatus}
            onClick={() => setStatus(manualStatus, `Status changed to ${orderStatusLabel(manualStatus, deliveryMethod)}.`)}
          >
            Update
          </Button>
        </div>
        <p className="mt-2 text-ink-soft">
          Stock is deducted once when an order is confirmed (or marked paid) and restored if it is cancelled. Payment:{" "}
          {PAYMENT_STATUS_LABELS[paymentStatus]}.
        </p>
      </details>
    </div>
  );
}
