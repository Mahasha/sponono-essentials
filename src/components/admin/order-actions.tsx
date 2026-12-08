"use client";

import { AlertTriangle, Ban, Check, CheckCircle2, PackageCheck, RotateCcw, Truck, Wallet } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { FormMessage, inputClasses } from "@/components/ui/field";
import { updateOrderStatus, updatePaymentStatus } from "@/lib/actions/admin-orders";
import { formatZAR } from "@/lib/format";
import { ORDER_STATUS_FLOW, orderStatusLabel, PAYMENT_STATUS_LABELS } from "@/lib/labels";
import { Constants } from "@/lib/supabase/database.types";
import type { ActionResult, DeliveryMethod, OrderStatus, PaymentMethod, PaymentStatus } from "@/lib/types";
import { ConfirmDialog } from "./confirm-dialog";

export type OrderActionItem = { name: string; label: string; sku: string | null; quantity: number; stock: number | null };

type Props = {
  orderId: string;
  orderNumber: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  deliveryMethod: DeliveryMethod;
  stockDeducted: boolean;
  totalZar: number;
  items: OrderActionItem[];
};

type Pending = {
  title: string;
  body: ReactNode;
  confirmLabel: string;
  tone: "primary" | "danger" | "gold";
  run: () => Promise<ActionResult>;
  success: string;
};

// Same rule as handle_order_stock(): stock is taken once the order is
// confirmed (or later) or paid, and put back when a deducted order is cancelled.
const COMMITS: ReadonlySet<OrderStatus> = new Set(["confirmed", "ready_or_out_for_delivery", "completed"]);

/** Status and payment actions. Every change is confirmed in a dialog that spells out its stock effect. */
export function OrderActions(props: Props) {
  const { orderId, orderNumber, orderStatus, paymentStatus, deliveryMethod, stockDeducted, totalZar, items } = props;
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState<Pending | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  // null = show the order's current status in the manual picker.
  const [manualChoice, setManualChoice] = useState<OrderStatus | null>(null);
  const manualStatus = manualChoice ?? orderStatus;

  const isClosed = orderStatus === "completed" || orderStatus === "cancelled";
  const readyLabel = deliveryMethod === "collection" ? "Mark ready for collection" : "Mark out for delivery";
  const shortages = items.filter((item) => item.stock !== null && item.stock < item.quantity);

  function ask(next: Pending) {
    setDialogError(null);
    setMessage(null);
    setConfirming(next);
  }

  function confirm() {
    if (!confirming) return;
    const current = confirming;
    startTransition(async () => {
      let result: ActionResult;
      try {
        result = await current.run();
      } catch {
        setDialogError("We couldn't reach the server, so nothing was changed. Check your connection and try again.");
        return;
      }
      if (!result.ok) {
        setDialogError(result.error);
        return;
      }
      setConfirming(null);
      setManualChoice(null);
      setMessage(current.success);
    });
  }

  /** What a status change does to stock, for the dialog. */
  function stockEffect(nextStatus: OrderStatus, nextPayment: PaymentStatus): ReactNode {
    const commits = nextStatus !== "cancelled" && (COMMITS.has(nextStatus) || nextPayment === "paid");
    if (!stockDeducted && commits) {
      return (
        <>
          <StockList title="Stock will be deducted:" items={items} direction={-1} />
          {shortages.length > 0 ? (
            <p className="flex items-start gap-2 rounded-control border border-warning-line bg-warning-soft px-3 py-2 type-secondary text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Not enough stock for {shortages.map((item) => `${item.name} (${item.label})`).join(", ")}. This will fail
              until you restock.
            </p>
          ) : null}
        </>
      );
    }
    if (stockDeducted && nextStatus === "cancelled") {
      return <StockList title="Stock will be added back:" items={items} direction={1} />;
    }
    return <p className="type-secondary text-ink-soft">Stock levels don&apos;t change.</p>;
  }

  const setStatus = (status: OrderStatus, title: string, confirmLabel: string, success: string, tone: Pending["tone"] = "primary") =>
    ask({
      title,
      confirmLabel,
      tone,
      success,
      run: () => updateOrderStatus(orderId, status),
      body: (
        <>
          <p>
            Order <strong>{orderNumber}</strong> moves from <strong>{orderStatusLabel(orderStatus, deliveryMethod)}</strong> to{" "}
            <strong>{orderStatusLabel(status, deliveryMethod)}</strong>.
          </p>
          {stockEffect(status, paymentStatus)}
        </>
      ),
    });

  const setPayment = (status: PaymentStatus, title: string, confirmLabel: string, success: string, tone: Pending["tone"] = "gold") =>
    ask({
      title,
      confirmLabel,
      tone,
      success,
      run: () => updatePaymentStatus(orderId, status),
      body: (
        <>
          <p>
            {status === "paid" ? (
              <>
                Record that <strong>{formatZAR(totalZar)}</strong> has been paid for order <strong>{orderNumber}</strong>.
              </>
            ) : (
              <>
                Payment for order <strong>{orderNumber}</strong> goes back to <strong>{PAYMENT_STATUS_LABELS[status]}</strong>.
              </>
            )}
          </p>
          {stockEffect(orderStatus, status)}
        </>
      ),
    });

  const deductNote = (text: string) => (stockDeducted ? text : `${text} Stock has been deducted.`);
  const currentIndex = ORDER_STATUS_FLOW.indexOf(orderStatus);

  return (
    <div className="space-y-5">
      {/* Progress */}
      {orderStatus === "cancelled" ? (
        <p className="flex items-center gap-2 rounded-control border border-line-strong bg-sand px-4 py-3 type-label text-ink">
          <Ban className="size-5 text-ink-soft" aria-hidden="true" />
          This order was cancelled.
        </p>
      ) : (
        <ol aria-label="Order progress" className="space-y-2">
          {ORDER_STATUS_FLOW.map((step, index) => {
            const done = index < currentIndex || (orderStatus === "completed" && index === currentIndex);
            const current = index === currentIndex && !done;
            return (
              <li key={step} className="flex items-center gap-3" aria-current={index === currentIndex ? "step" : undefined}>
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-bold",
                    done && "border-spice-700 bg-spice-700 text-white",
                    current && "border-gold-500 bg-gold-400 text-ink",
                    !done && !current && "border-line-strong bg-white text-ink-soft",
                  )}
                  aria-hidden="true"
                >
                  {done ? <Check className="size-4" /> : index + 1}
                </span>
                <span className={cn("type-secondary", index === currentIndex ? "font-semibold text-ink" : "text-ink-soft")}>
                  {orderStatusLabel(step, deliveryMethod)}
                  <span className="sr-only">{done ? " (done)" : current ? " (current)" : ""}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {message ? <FormMessage tone="success">{message}</FormMessage> : null}

      {/* The next step for this order */}
      <div className="space-y-2">
        {orderStatus === "pending" ? (
          <Button
            fullWidth
            size="lg"
            disabled={isPending}
            onClick={() =>
              setStatus("confirmed", "Confirm this order?", "Confirm order", deductNote("Order confirmed."))
            }
          >
            <CheckCircle2 className="size-5" aria-hidden="true" />
            Confirm order
          </Button>
        ) : null}
        {orderStatus === "confirmed" ? (
          <Button
            fullWidth
            size="lg"
            disabled={isPending}
            onClick={() =>
              setStatus(
                "ready_or_out_for_delivery",
                deliveryMethod === "collection" ? "Ready for collection?" : "Out for delivery?",
                readyLabel,
                deliveryMethod === "collection" ? "Marked ready for collection." : "Marked out for delivery.",
              )
            }
          >
            <Truck className="size-5" aria-hidden="true" />
            {readyLabel}
          </Button>
        ) : null}
        {orderStatus === "ready_or_out_for_delivery" ? (
          <Button
            fullWidth
            size="lg"
            disabled={isPending}
            onClick={() => setStatus("completed", "Complete this order?", "Mark completed", "Order completed.")}
          >
            <PackageCheck className="size-5" aria-hidden="true" />
            Mark completed
          </Button>
        ) : null}

        {paymentStatus !== "paid" && orderStatus !== "cancelled" ? (
          <Button
            fullWidth
            variant={paymentStatus === "pop_uploaded" ? "gold" : "secondary"}
            disabled={isPending}
            onClick={() =>
              setPayment(
                "paid",
                paymentStatus === "pop_uploaded" ? "Approve this payment?" : "Mark this order as paid?",
                paymentStatus === "pop_uploaded" ? "Approve payment" : "Mark as paid",
                deductNote("Payment recorded."),
              )
            }
          >
            <Wallet className="size-4" aria-hidden="true" />
            {paymentStatus === "pop_uploaded" ? "Approve payment (mark paid)" : "Mark as paid"}
          </Button>
        ) : null}
        {paymentStatus === "paid" ? (
          <Button
            fullWidth
            variant="ghost"
            disabled={isPending}
            onClick={() =>
              setPayment("unpaid", "Mark this order as unpaid?", "Mark as unpaid", "Payment marked as unpaid.", "primary")
            }
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Mark as unpaid
          </Button>
        ) : null}

        {orderStatus === "cancelled" ? (
          <Button
            fullWidth
            variant="secondary"
            disabled={isPending}
            onClick={() => setStatus("pending", "Reopen this order?", "Reopen order", "Order reopened as pending.")}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reopen order
          </Button>
        ) : null}
      </div>

      {/* Less common actions, kept apart from the main step */}
      <div className="space-y-3 border-t border-line pt-4">
        {!isClosed ? (
          <Button
            fullWidth
            variant="danger"
            disabled={isPending}
            onClick={() =>
              setStatus(
                "cancelled",
                "Cancel this order?",
                "Cancel order",
                stockDeducted ? "Order cancelled. Stock has been restored." : "Order cancelled.",
                "danger",
              )
            }
          >
            <Ban className="size-4" aria-hidden="true" />
            Cancel order
          </Button>
        ) : null}

        <details className="rounded-control border border-line bg-sand/50 px-3 py-2">
          <summary className="flex min-h-10 cursor-pointer items-center type-label text-ink">Set status manually</summary>
          <div className="mt-2 flex flex-wrap items-center gap-2 pb-2">
            <label htmlFor="manual-status" className="sr-only">
              Order status
            </label>
            <select
              id="manual-status"
              value={manualStatus}
              onChange={(event) => setManualChoice(event.target.value as OrderStatus)}
              className={inputClasses({ size: "sm", width: "auto" })}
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
              disabled={isPending || manualStatus === orderStatus}
              onClick={() =>
                setStatus(
                  manualStatus,
                  "Change the status?",
                  "Change status",
                  `Status changed to ${orderStatusLabel(manualStatus, deliveryMethod)}.`,
                  manualStatus === "cancelled" ? "danger" : "primary",
                )
              }
            >
              Update
            </Button>
          </div>
          <p className="pb-2 type-secondary text-ink-soft">
            Stock is deducted once when an order is confirmed or marked paid, and added back if it is cancelled.
          </p>
        </details>
      </div>

      <ConfirmDialog
        open={confirming !== null}
        title={confirming?.title ?? ""}
        confirmLabel={confirming?.confirmLabel ?? "Confirm"}
        tone={confirming?.tone ?? "primary"}
        pending={isPending}
        error={dialogError}
        onConfirm={confirm}
        onCancel={() => setConfirming(null)}
      >
        {confirming?.body}
      </ConfirmDialog>
    </div>
  );
}

function StockList({ title, items, direction }: { title: string; items: OrderActionItem[]; direction: 1 | -1 }) {
  return (
    <div className="rounded-control border border-line bg-sand/50 px-3 py-2">
      <p className="type-label text-ink">{title}</p>
      <ul className="mt-1 space-y-1 type-secondary">
        {items.map((item) => (
          <li key={`${item.sku}-${item.label}`} className="flex justify-between gap-3">
            <span className="min-w-0">
              {item.name} ({item.label}) × {item.quantity}
            </span>
            {item.stock !== null ? (
              <span className="shrink-0 text-ink-soft tabular-nums">
                {item.stock} → {item.stock + direction * item.quantity}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
