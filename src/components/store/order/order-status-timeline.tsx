import { Ban, Check } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { ORDER_STATUS_FLOW, orderStatusLabel } from "@/lib/labels";
import type { DeliveryMethod, OrderStatus } from "@/lib/types";

/** Four-step progress for an order. A cancelled order shows a neutral notice instead. */
export function OrderStatusTimeline({
  status,
  deliveryMethod,
}: {
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
}) {
  if (status === "cancelled") {
    // Neutral, not red: red is reserved for errors and failures (labels.ts).
    return (
      <p className="flex items-center gap-2 rounded-control border border-line-strong bg-sand px-4 py-3 type-label text-ink">
        <Ban className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
        This order was cancelled.
      </p>
    );
  }

  const currentIndex = ORDER_STATUS_FLOW.indexOf(status);
  const finished = status === "completed";

  return (
    <ol className="grid grid-cols-4" aria-label="Order progress">
      {ORDER_STATUS_FLOW.map((step, index) => {
        // The last step is done (not just current) once the order is completed.
        const done = index < currentIndex || (finished && index === currentIndex);
        const current = index === currentIndex;
        return (
          <li
            key={step}
            className="relative flex flex-col items-center px-1 text-center"
            aria-current={current ? "step" : undefined}
          >
            {index > 0 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-4 right-1/2 h-0.5 w-full -translate-y-1/2",
                  index <= currentIndex ? "bg-accent" : "bg-line",
                )}
              />
            ) : null}
            {/* z-10: the next step's connector starts at this circle's centre and must pass behind it. */}
            <span
              className={cn(
                "relative z-10 grid size-8 place-items-center rounded-full border-2 text-sm font-bold",
                done && "border-accent bg-accent text-white ring-1 ring-accent",
                current && !done && "border-gold-500 bg-gold-400 text-ink",
                !done && !current && "border-line-strong bg-white text-ink-soft",
              )}
            >
              {done ? <Check className="size-4" aria-hidden="true" /> : index + 1}
            </span>
            <span className={cn("mt-2 type-secondary", current ? "font-semibold text-ink" : "text-ink-soft")}>
              {orderStatusLabel(step, deliveryMethod)}
              <span className="sr-only">{current ? " (current)" : done ? " (done)" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
