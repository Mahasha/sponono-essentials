import type { LucideIcon } from "lucide-react";
import {
  Ban,
  Banknote,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  Clock3,
  FileCheck2,
  PackageCheck,
  Store,
  Truck,
} from "lucide-react";
import {
  ORDER_STATUS_TONES,
  orderStatusLabel,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
} from "@/lib/labels";
import type { DeliveryMethod, OrderStatus, PaymentStatus } from "@/lib/types";
import { Badge } from "./badge";

// Each status has its own icon, label and tone, so none depends on colour alone.
//   Pending   warning (amber)   clock
//   Confirmed info (olive)      check in a circle
//   Ready     accent (gold)     truck, or shop for collection
//   Completed success, solid    package with tick
//   Cancelled neutral (grey)    ban
//   Unpaid    neutral           dashed circle
//   Proof     accent (gold)     document with tick (needs review)
//   Paid      success, outline  banknote
//   Failed    error (red)       alert: used for failed actions (not an order or payment status)

const ORDER_ICONS: Record<OrderStatus, LucideIcon> = {
  pending: Clock3,
  confirmed: CircleCheck,
  ready_or_out_for_delivery: Truck,
  completed: PackageCheck,
  cancelled: Ban,
};

const PAYMENT_ICONS: Record<PaymentStatus, LucideIcon> = {
  unpaid: CircleDashed,
  pop_uploaded: FileCheck2,
  paid: Banknote,
};

export function OrderStatusBadge({ status, deliveryMethod }: { status: OrderStatus; deliveryMethod?: DeliveryMethod }) {
  const Icon = status === "ready_or_out_for_delivery" && deliveryMethod === "collection" ? Store : ORDER_ICONS[status];
  return (
    <Badge tone={ORDER_STATUS_TONES[status]} variant={status === "completed" ? "solid" : "soft"}>
      <Icon className="size-3.5" aria-hidden="true" />
      {orderStatusLabel(status, deliveryMethod)}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const Icon = PAYMENT_ICONS[status];
  return (
    <Badge tone={PAYMENT_STATUS_TONES[status]} variant={status === "paid" ? "outline" : "soft"}>
      <Icon className="size-3.5" aria-hidden="true" />
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

/** For failed actions (e.g. a failed upload). There is no "failed" order or payment status. */
export function FailedBadge({ children = "Failed" }: { children?: string }) {
  return (
    <Badge tone="error">
      <CircleAlert className="size-3.5" aria-hidden="true" />
      {children}
    </Badge>
  );
}
