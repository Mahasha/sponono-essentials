import { Check, XCircle } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { ORDER_STATUS_FLOW, orderStatusLabel } from "@/lib/labels";
import type { DeliveryMethod, OrderStatus } from "@/lib/types";

export function OrderStatusTimeline({
  status,
  deliveryMethod,
}: {
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
}) {
  if (status === "cancelled") {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-800 ring-1 ring-red-200">
        <XCircle className="size-5" aria-hidden="true" />
        This order was cancelled.
      </p>
    );
  }

  const currentIndex = ORDER_STATUS_FLOW.indexOf(status);

  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
      {ORDER_STATUS_FLOW.map((step, index) => {
        const done = index < currentIndex;
        const current = index === currentIndex;
        return (
          <li key={step} className="flex flex-col items-center text-center" aria-current={current ? "step" : undefined}>
            <span
              className={cn(
                "grid size-9 place-items-center rounded-full border-2 text-sm font-bold",
                done && "border-spice-700 bg-spice-700 text-white",
                current && "border-gold-500 bg-gold-400 text-ink",
                !done && !current && "border-stone-300 bg-white text-stone-500",
              )}
            >
              {done ? <Check className="size-4" aria-hidden="true" /> : index + 1}
            </span>
            <span className={cn("mt-2 text-xs leading-tight", current ? "font-bold text-ink" : "text-ink-soft")}>
              {orderStatusLabel(step, deliveryMethod)}
              <span className="sr-only">{done ? " (done)" : current ? " (current)" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
