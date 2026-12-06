import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ChevronLeft, FileText, MessageCircle, Phone } from "lucide-react";
import { OrderActions } from "@/components/admin/order-actions";
import { PageHeader, Panel, PanelSkeleton } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/admin/auth";
import { getStoreSettings } from "@/lib/catalog";
import { formatDateTime, formatZAR } from "@/lib/format";
import {
  deliveryMethodLabel,
  ORDER_STATUS_TONES,
  orderStatusLabel,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
  STOCK_REASON_LABELS,
} from "@/lib/labels";
import { formatSaPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Order" };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <>
      <Link
        href="/admin/orders"
        className="mb-4 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-spice-800 hover:underline"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Orders
      </Link>
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <OrderContent params={params} />
      </Suspense>
    </>
  );
}

async function OrderContent({ params }: Pick<PageProps<"/admin/orders/[id]">, "params">) {
  const [{ supabase }, { id }, settings] = await Promise.all([requireAdmin(), params, getStoreSettings()]);
  if (!UUID_PATTERN.test(id)) notFound();

  const [orderResult, movementsResult] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_phone, delivery_method, delivery_address, payment_method, payment_status, order_status, proof_of_payment_url, total_zar, notes, stock_deducted, created_at, updated_at, order_items(id, product_name_snapshot, variant_label_snapshot, unit_price_zar, quantity, product_variants(sku, stock_quantity))",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("stock_movements")
      .select("id, change_amount, previous_quantity, new_quantity, reason, created_at, product_variants(sku)")
      .eq("reference_order_id", id)
      .order("created_at"),
  ]);
  if (orderResult.error) throw new Error(orderResult.error.message);
  if (movementsResult.error) throw new Error(movementsResult.error.message);
  const order = orderResult.data;
  if (!order) notFound();

  // Proofs of payment live in a private bucket: create a short-lived link.
  let proofUrl: string | null = null;
  if (order.proof_of_payment_url) {
    const { data } = await supabase.storage.from("payment-proofs").createSignedUrl(order.proof_of_payment_url, 60 * 10);
    proofUrl = data?.signedUrl ?? null;
  }
  const proofIsPdf = order.proof_of_payment_url?.toLowerCase().endsWith(".pdf") ?? false;

  const whatsappNumber = order.customer_phone.replace(/^\+/, "");
  const whatsappText = encodeURIComponent(
    `Hi ${order.customer_name}, this is ${settings.storeName} about your order ${order.order_number}.`,
  );
  const items = [...order.order_items].sort((a, b) => a.product_name_snapshot.localeCompare(b.product_name_snapshot));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order ${order.order_number}`}
        description={`Placed ${formatDateTime(order.created_at)} · last updated ${formatDateTime(order.updated_at)}`}
      />

      <div className="flex flex-wrap gap-2">
        <Badge tone={ORDER_STATUS_TONES[order.order_status]}>
          {orderStatusLabel(order.order_status, order.delivery_method)}
        </Badge>
        <Badge tone={PAYMENT_STATUS_TONES[order.payment_status]}>{PAYMENT_STATUS_LABELS[order.payment_status]}</Badge>
        <Badge tone="neutral">{PAYMENT_METHOD_LABELS[order.payment_method]}</Badge>
        {order.stock_deducted ? <Badge tone="blue">Stock deducted</Badge> : null}
      </div>

      <Panel title="Actions">
        <div className="p-5">
          <OrderActions
            orderId={order.id}
            orderStatus={order.order_status}
            paymentStatus={order.payment_status}
            deliveryMethod={order.delivery_method}
            stockDeducted={order.stock_deducted}
          />
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Customer">
          <dl className="grid grid-cols-1 gap-3 p-5 text-sm">
            <Detail label="Name">{order.customer_name}</Detail>
            <Detail label="Phone">{formatSaPhone(order.customer_phone)}</Detail>
            <Detail label="Delivery">{deliveryMethodLabel(order.delivery_method, settings.freeDeliveryArea)}</Detail>
            {order.delivery_address ? <Detail label="Address">{order.delivery_address}</Detail> : null}
            {order.notes ? <Detail label="Customer notes">{order.notes}</Detail> : null}
          </dl>
          <div className="flex flex-wrap gap-2 px-5 pb-5">
            <a
              href={`tel:${order.customer_phone}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-300 px-3 text-sm font-semibold hover:bg-stone-50"
            >
              <Phone className="size-4" aria-hidden="true" />
              Call
            </a>
            <a
              href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#1b7a48] px-3 text-sm font-semibold text-white hover:bg-[#15653b]"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              WhatsApp customer
            </a>
          </div>
        </Panel>

        <Panel title="Proof of payment">
          <div className="p-5 text-sm">
            {order.payment_method !== "manual_eft" ? (
              <p className="text-ink-soft">Not required for {PAYMENT_METHOD_LABELS[order.payment_method]} orders.</p>
            ) : proofUrl ? (
              <div className="space-y-3">
                {proofIsPdf ? null : (
                  // Signed URLs carry a token query string, so next/image is not used here.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={proofUrl}
                    alt={`Proof of payment for ${order.order_number}`}
                    className="max-h-96 w-full rounded-xl border border-stone-200 object-contain"
                  />
                )}
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-300 px-3 font-semibold hover:bg-stone-50"
                >
                  <FileText className="size-4" aria-hidden="true" />
                  Open {proofIsPdf ? "PDF" : "full size"} (link valid for 10 minutes)
                </a>
              </div>
            ) : order.proof_of_payment_url ? (
              <p className="text-red-700">The uploaded file could not be loaded. Refresh to try again.</p>
            ) : (
              <p className="text-ink-soft">The customer hasn&apos;t uploaded a proof of payment yet.</p>
            )}
          </div>
        </Panel>
      </div>

      <Panel title="Items">
        <ul className="divide-y divide-stone-100">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">{item.product_name_snapshot}</p>
                <p className="text-sm text-ink-soft">
                  {item.variant_label_snapshot}
                  {item.product_variants ? (
                    <>
                      {" · "}
                      <span className="font-mono text-xs">{item.product_variants.sku}</span> · {item.product_variants.stock_quantity} in
                      stock
                    </>
                  ) : null}
                </p>
              </div>
              <p className="text-sm">
                {item.quantity} × {formatZAR(item.unit_price_zar)} ={" "}
                <strong>{formatZAR(item.unit_price_zar * item.quantity)}</strong>
              </p>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between border-t border-stone-200 px-5 py-4">
          <span className="font-semibold">Total</span>
          <span className="text-xl font-bold">{formatZAR(order.total_zar)}</span>
        </div>
      </Panel>

      <Panel title="Stock movements for this order">
        {movementsResult.data.length === 0 ? (
          <p className="px-5 py-6 text-sm text-ink-soft">
            No stock has moved yet. Stock is deducted when the order is confirmed or marked paid.
          </p>
        ) : (
          <ul className="divide-y divide-stone-100 text-sm">
            {movementsResult.data.map((movement) => (
              <li key={movement.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                <span>
                  <Badge tone={movement.change_amount < 0 ? "blue" : "gold"}>{STOCK_REASON_LABELS[movement.reason]}</Badge>{" "}
                  <span className="font-mono text-xs">{movement.product_variants?.sku}</span>
                </span>
                <span className="text-ink-soft">
                  <strong className={movement.change_amount < 0 ? "text-red-700" : "text-emerald-700"}>
                    {movement.change_amount > 0 ? `+${movement.change_amount}` : movement.change_amount}
                  </strong>{" "}
                  ({movement.previous_quantity} → {movement.new_quantity}) · {formatDateTime(movement.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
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
