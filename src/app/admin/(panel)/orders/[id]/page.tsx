import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FileText, MessageCircle, Phone } from "lucide-react";
import { DetailItem, TABLE } from "@/components/admin/admin-ui";
import { OrderActions } from "@/components/admin/order-actions";
import { BackLink, PageHeader, Panel, PanelSkeleton } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badge";
import { requireAdmin } from "@/lib/admin/auth";
import { getStoreSettings } from "@/lib/catalog";
import { formatDateTime, formatZAR } from "@/lib/format";
import { deliveryMethodLabel, PAYMENT_METHOD_LABELS, STOCK_REASON_LABELS } from "@/lib/labels";
import { formatSaPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Order" };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <>
      <BackLink href="/admin/orders">Orders</BackLink>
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
      .select("id, change_amount, previous_quantity, new_quantity, reason, created_at, product_variants(sku, label, products(name))")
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
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const reviewingProof = order.payment_status === "pop_uploaded" && order.order_status !== "cancelled";

  // Keyed, so the actions keep their state (e.g. the success message) when the panels swap places.
  const actionsPanel = (
    <Panel key="actions" title="Next step" id="actions-heading">
      <div className="p-5">
        <OrderActions
          orderId={order.id}
          orderNumber={order.order_number}
          orderStatus={order.order_status}
          paymentStatus={order.payment_status}
          paymentMethod={order.payment_method}
          deliveryMethod={order.delivery_method}
          stockDeducted={order.stock_deducted}
          totalZar={Number(order.total_zar)}
          items={items.map((item) => ({
            name: item.product_name_snapshot,
            label: item.variant_label_snapshot,
            sku: item.product_variants?.sku ?? null,
            quantity: item.quantity,
            stock: item.product_variants?.stock_quantity ?? null,
          }))}
        />
      </div>
    </Panel>
  );

  const paymentPanel = (
    <Panel key="payment" title="Payment" id="payment-heading">
      <div className="space-y-4 p-5">
        <dl className="grid grid-cols-2 gap-3">
          {/* Full row: "Proof of payment received" is wider than half the panel. */}
          <DetailItem label="Status" className="col-span-2">
            <PaymentStatusBadge status={order.payment_status} />
          </DetailItem>
          <DetailItem label="Method">{PAYMENT_METHOD_LABELS[order.payment_method]}</DetailItem>
          <DetailItem label="Amount">{formatZAR(order.total_zar)}</DetailItem>
        </dl>
        <div>
          <h3 className="type-label text-ink">Proof of payment</h3>
          {order.payment_method !== "manual_eft" ? (
            <p className="mt-1 type-secondary text-ink-soft">
              Not needed for {PAYMENT_METHOD_LABELS[order.payment_method]} orders.
            </p>
          ) : proofUrl ? (
            <div className="mt-2 space-y-3">
              {proofIsPdf ? (
                <p className="flex items-center gap-2 rounded-control border border-line bg-sand/60 px-3 py-2 type-secondary">
                  <FileText className="size-5 text-spice-700" aria-hidden="true" />
                  PDF uploaded by the customer
                </p>
              ) : (
                // Signed URLs carry a token query string, so next/image is not used here.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={proofUrl}
                  alt={`Proof of payment for ${order.order_number}`}
                  className="max-h-96 w-full rounded-control border border-line bg-white object-contain"
                />
              )}
              <a
                href={proofUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ variant: "secondary", size: "sm", fullWidth: true })}
              >
                <FileText className="size-4" aria-hidden="true" />
                Open {proofIsPdf ? "PDF" : "full size"}
                <span className="sr-only"> (opens in a new tab; link valid for 10 minutes)</span>
              </a>
              <p className="type-secondary text-ink-soft">
                Check the amount and reference ({order.order_number}) before approving
                {reviewingProof ? " with the button below" : ""}.
              </p>
            </div>
          ) : order.proof_of_payment_url ? (
            <p className="mt-1 type-secondary text-error">The uploaded file could not be loaded. Refresh to try again.</p>
          ) : (
            <p className="mt-1 type-secondary text-ink-soft">The customer hasn&apos;t uploaded a proof of payment yet.</p>
          )}
        </div>
      </div>
    </Panel>
  );

  return (
    <>
      <PageHeader
        title={`Order ${order.order_number}`}
        description={`Placed ${formatDateTime(order.created_at)} · last updated ${formatDateTime(order.updated_at)}`}
      />
      <div className="-mt-3 mb-6 flex flex-wrap gap-2">
        <OrderStatusBadge status={order.order_status} deliveryMethod={order.delivery_method} />
        <PaymentStatusBadge status={order.payment_status} />
        <Badge tone="neutral">{PAYMENT_METHOD_LABELS[order.payment_method]}</Badge>
        {order.stock_deducted ? <Badge tone="info">Stock deducted</Badge> : null}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        {/* Phones show the actions first; desktop keeps them in the right column. A proof of
            payment waiting for review comes before the actions, so it's checked before approving. */}
        <div className="space-y-6 lg:sticky lg:top-6 lg:order-last">
          {reviewingProof ? [paymentPanel, actionsPanel] : [actionsPanel, paymentPanel]}
        </div>

        <div className="space-y-6">
          <Panel title={`Items (${itemCount})`} id="items-heading">
            {/* The panel's own width decides (it's narrow next to the actions at lg). */}
            <div className="@container">
              <div className="hidden overflow-x-auto @min-[26rem]:block">
                <table className={TABLE.table}>
                  <caption className="sr-only">Items in this order</caption>
                  <thead className={TABLE.head}>
                    <tr>
                      <th scope="col" className={TABLE.th}>
                        Product
                      </th>
                      <th scope="col" className={TABLE.th}>
                        SKU
                      </th>
                      <th scope="col" className={cn(TABLE.th, "text-right")}>
                        Qty
                      </th>
                      <th scope="col" className={cn(TABLE.th, "text-right")}>
                        Unit price
                      </th>
                      <th scope="col" className={cn(TABLE.th, "text-right")}>
                        Line total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id} className={TABLE.row}>
                        <td className={TABLE.td}>
                          <p className="font-medium text-ink">{item.product_name_snapshot}</p>
                          <p className="text-xs text-ink-soft">{item.variant_label_snapshot}</p>
                        </td>
                        <td className={TABLE.td}>
                          <span className="font-mono text-xs">{item.product_variants?.sku ?? "—"}</span>
                          {item.product_variants ? (
                            <p className="text-xs text-ink-soft">{item.product_variants.stock_quantity} in stock now</p>
                          ) : null}
                        </td>
                        <td className={cn(TABLE.td, "text-right tabular-nums")}>{item.quantity}</td>
                        <td className={cn(TABLE.td, "text-right tabular-nums")}>{formatZAR(item.unit_price_zar)}</td>
                        <td className={cn(TABLE.td, "text-right font-semibold tabular-nums")}>
                          {formatZAR(Number(item.unit_price_zar) * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Narrow panel: one row per item */}
              <ul className="divide-y divide-line @min-[26rem]:hidden">
                {items.map((item) => (
                  <li key={item.id} className="px-5 py-3">
                    <div className="flex justify-between gap-3">
                      <p className="font-medium text-ink">{item.product_name_snapshot}</p>
                      <p className="font-semibold tabular-nums">{formatZAR(Number(item.unit_price_zar) * item.quantity)}</p>
                    </div>
                    <p className="type-secondary text-ink-soft">
                      {item.variant_label_snapshot} · {item.quantity} × {formatZAR(item.unit_price_zar)}
                    </p>
                    {item.product_variants ? (
                      <p className="text-xs text-ink-soft">
                        <span className="font-mono">{item.product_variants.sku}</span> · {item.product_variants.stock_quantity} in stock now
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex items-baseline justify-between border-t border-line px-5 py-4">
              <span className="type-label text-ink">Total</span>
              <span className="text-xl font-bold text-ink tabular-nums">{formatZAR(order.total_zar)}</span>
            </div>
          </Panel>

          <Panel title="Customer and delivery" id="customer-heading">
            <div className="@container">
              <dl className="grid grid-cols-1 gap-4 p-5 @min-[28rem]:grid-cols-2">
                <DetailItem label="Name">{order.customer_name}</DetailItem>
                <DetailItem label="Phone">{formatSaPhone(order.customer_phone)}</DetailItem>
                <DetailItem label="Delivery">{deliveryMethodLabel(order.delivery_method, settings.freeDeliveryArea)}</DetailItem>
                {order.delivery_address ? (
                  <DetailItem label="Address">
                    <span className="whitespace-pre-line">{order.delivery_address}</span>
                  </DetailItem>
                ) : null}
                {order.notes ? (
                  <DetailItem label="Customer notes" wide>
                    <span className="whitespace-pre-line">{order.notes}</span>
                  </DetailItem>
                ) : null}
              </dl>
              <div className="flex flex-wrap gap-2 px-5 pb-5">
                <a href={`tel:${order.customer_phone}`} className={buttonClasses({ variant: "secondary", size: "sm" })}>
                  <Phone className="size-4" aria-hidden="true" />
                  Call
                </a>
                <a
                  href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses({ variant: "whatsapp", size: "sm" })}
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  WhatsApp customer
                </a>
              </div>
            </div>
          </Panel>

          <Panel title="Stock movements for this order" id="movements-heading">
            {movementsResult.data.length === 0 ? (
              <p className="px-5 py-6 type-secondary text-ink-soft">
                No stock has moved yet. Stock is deducted when the order is confirmed or marked paid.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {movementsResult.data.map((movement) => (
                  <li key={movement.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 type-secondary">
                    <span className="flex min-w-0 flex-wrap items-center gap-2">
                      <Badge tone={movement.change_amount < 0 ? "info" : "accent"}>{STOCK_REASON_LABELS[movement.reason]}</Badge>
                      <span className="text-ink">
                        {movement.product_variants?.products?.name} ({movement.product_variants?.label})
                      </span>
                      <span className="font-mono text-xs text-ink-soft">{movement.product_variants?.sku}</span>
                    </span>
                    <span className="text-ink-soft">
                      <strong className={movement.change_amount < 0 ? "text-error" : "text-success"}>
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
      </div>
    </>
  );
}
