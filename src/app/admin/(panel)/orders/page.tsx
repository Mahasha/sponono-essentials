import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, FileCheck2, Search, ShoppingCart, X } from "lucide-react";
import { EmptyState, Pagination, TABLE } from "@/components/admin/admin-ui";
import { FilterPills } from "@/components/admin/filter-pills";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { inputClasses } from "@/components/ui/field";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badge";
import { requireAdmin } from "@/lib/admin/auth";
import { saDayKey, saDayStartIso, shiftDayKey } from "@/lib/admin/sales";
import { formatDate, formatDateTime, formatTime, formatZAR } from "@/lib/format";
import { DELIVERY_METHOD_SHORT_LABELS, PAYMENT_METHOD_SHORT_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/labels";
import { formatSaPhone } from "@/lib/phone";
import { Constants } from "@/lib/supabase/database.types";
import type { OrderStatus, PaymentStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Orders" };

const PAGE_SIZE = 20;
const STATUSES = Constants.public.Enums.order_status;
const PAYMENTS = Constants.public.Enums.payment_status;
const STATUS_FILTER_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  ready_or_out_for_delivery: "Ready / out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};
const PLACED = { today: "Today", "7d": "Last 7 days", "30d": "Last 30 days" } as const;
type Placed = keyof typeof PLACED;
const PLACED_DAYS: Record<Placed, number> = { today: 0, "7d": 6, "30d": 29 };

type Filters = {
  status: OrderStatus | null;
  payment: PaymentStatus | null;
  /** Payments to review: proof uploaded on an order that isn't cancelled (as on the dashboard). */
  review: boolean;
  placedFrom: string | null;
  search: string;
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

// PostgREST filter builders return themselves, so filters can be chained on any query.
type FilterBuilder<B> = {
  eq(column: string, value: string): B;
  neq(column: string, value: string): B;
  gte(column: string, value: string): B;
  or(filters: string): B;
};

function applyFilters<B extends FilterBuilder<B>>(request: B, filters: Filters, skip?: "status" | "payment"): B {
  let next = request;
  if (filters.status && skip !== "status") next = next.eq("order_status", filters.status);
  if (filters.review && skip !== "payment") next = next.eq("payment_status", "pop_uploaded").neq("order_status", "cancelled");
  else if (filters.payment && skip !== "payment") next = next.eq("payment_status", filters.payment);
  if (filters.placedFrom) next = next.gte("created_at", filters.placedFrom);
  if (filters.search) {
    const digits = filters.search.replace(/\D/g, "").replace(/^(27|0)/, "");
    const conditions = [`order_number.ilike.%${filters.search}%`, `customer_name.ilike.%${filters.search}%`];
    if (digits.length >= 4) conditions.push(`customer_phone.ilike.%${digits}%`);
    next = next.or(conditions.join(","));
  }
  return next;
}

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <PageHeader title="Orders" description="Confirm orders, review payments and move orders through delivery." />
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <OrdersContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OrdersContent({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  const [{ supabase }, query] = await Promise.all([requireAdmin(), searchParams]);

  const statusParam = first(query.status);
  const paymentParam = first(query.payment);
  const placedParam = first(query.placed);
  const placed = placedParam in PLACED ? (placedParam as Placed) : null;
  const filters: Filters = {
    status: (STATUSES as readonly string[]).includes(statusParam) ? (statusParam as OrderStatus) : null,
    payment: (PAYMENTS as readonly string[]).includes(paymentParam) ? (paymentParam as PaymentStatus) : null,
    review: first(query.review) === "payments",
    placedFrom: placed ? saDayStartIso(shiftDayKey(saDayKey(new Date()), PLACED_DAYS[placed])) : null,
    // Strip characters that have meaning in PostgREST filter syntax.
    search: first(query.q).replace(/[%,()*\\"]/g, "").trim().slice(0, 60),
  };
  const page = Math.max(1, Number.parseInt(first(query.page), 10) || 1);

  const count = () => supabase.from("orders").select("id", { count: "exact", head: true });
  const listRequest = applyFilters(
    supabase
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_phone, total_zar, order_status, payment_status, payment_method, delivery_method, created_at",
        { count: "exact" },
      ),
    filters,
  )
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  // Counts on each pill respect the other filters, so the numbers match the list.
  const [list, statusAll, paymentAll, reviewCount, ...facetCounts] = await Promise.all([
    listRequest,
    applyFilters(count(), filters, "status"),
    applyFilters(count(), filters, "payment"),
    applyFilters(count(), { ...filters, payment: null, review: true }, "status"),
    ...STATUSES.map((value) => applyFilters(count(), filters, "status").eq("order_status", value)),
    ...PAYMENTS.map((value) => applyFilters(count(), filters, "payment").eq("payment_status", value)),
  ]);
  if (list.error) throw new Error(list.error.message);
  const statusCounts = Object.fromEntries(STATUSES.map((value, index) => [value, facetCounts[index].count ?? 0]));
  const paymentCounts = Object.fromEntries(
    PAYMENTS.map((value, index) => [value, facetCounts[STATUSES.length + index].count ?? 0]),
  );
  const total = list.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const anyFilter = Boolean(filters.status || filters.payment || filters.review || placed || filters.search);

  const hrefWith = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.payment) params.set("payment", filters.payment);
    if (filters.review) params.set("review", "payments");
    if (placed) params.set("placed", placed);
    if (filters.search) params.set("q", filters.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    if (!("page" in changes)) params.delete("page");
    const text = params.toString();
    return text ? `/admin/orders?${text}` : "/admin/orders";
  };
  const firstShown = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastShown = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="space-y-5">
      <Form action="/admin/orders" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_auto]">
        {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
        {filters.payment ? <input type="hidden" name="payment" value={filters.payment} /> : null}
        {filters.review ? <input type="hidden" name="review" value="payments" /> : null}
        <div className="relative col-span-2 sm:col-span-1">
          <label htmlFor="order-search" className="sr-only">
            Search orders
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <input
            id="order-search"
            name="q"
            type="search"
            defaultValue={filters.search}
            placeholder="Order number, name or phone"
            className={inputClasses({ className: "pl-10" })}
          />
        </div>
        <div>
          <label htmlFor="order-placed" className="sr-only">
            Order date
          </label>
          <select id="order-placed" name="placed" defaultValue={placed ?? ""} className={inputClasses()}>
            <option value="">Any date</option>
            {Object.entries(PLACED).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={buttonClasses({ variant: "secondary" })}>
          <Search className="size-4" aria-hidden="true" />
          Search
        </button>
      </Form>

      <div className="space-y-3">
        <FilterPills
          label="Filter by order status"
          items={[
            { href: hrefWith({ status: null }), label: "All statuses", count: statusAll.count ?? 0, active: !filters.status },
            ...STATUSES.map((value) => ({
              href: hrefWith({ status: value }),
              label: STATUS_FILTER_LABELS[value],
              count: statusCounts[value],
              active: filters.status === value,
            })),
          ]}
        />
        <FilterPills
          label="Filter by payment status"
          items={[
            {
              href: hrefWith({ payment: null, review: null }),
              label: "All payments",
              count: paymentAll.count ?? 0,
              active: !filters.payment && !filters.review,
            },
            ...PAYMENTS.map((value) => ({
              href: hrefWith({ payment: value, review: null }),
              label: PAYMENT_STATUS_LABELS[value],
              count: paymentCounts[value],
              active: !filters.review && filters.payment === value,
            })),
          ]}
        />
        {(reviewCount.count ?? 0) > 0 || filters.review ? (
          <Link
            href={filters.review ? hrefWith({ review: null }) : hrefWith({ review: "payments", payment: null })}
            aria-current={filters.review ? "true" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center gap-2 rounded-control border px-3 type-secondary font-semibold",
              filters.review
                ? "border-gold-500 bg-gold-400 text-ink"
                : "border-gold-300 bg-gold-50 text-gold-900 hover:border-gold-500",
            )}
          >
            <FileCheck2 className="size-4" aria-hidden="true" />
            Payments to review: {reviewCount.count ?? 0}
            {filters.review ? (
              <>
                <X className="size-4" aria-hidden="true" />
                <span className="sr-only">(showing these only, select to clear)</span>
              </>
            ) : null}
          </Link>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-secondary text-ink-soft" aria-live="polite">
          {total === 0 ? "No orders" : `Showing ${firstShown}–${lastShown} of ${total} order${total === 1 ? "" : "s"}`}
          {placed ? ` · placed ${PLACED[placed].toLowerCase()}` : ""}
        </p>
        {anyFilter ? (
          <Link href="/admin/orders" className="type-label text-spice-700 hover:text-spice-800 hover:underline">
            Clear filters
          </Link>
        ) : null}
      </div>

      {list.data.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart className="size-6" aria-hidden="true" />}
          title={anyFilter ? "No orders match these filters" : "No orders yet"}
          description={anyFilter ? "Try another status, date or search." : "New orders from the shop appear here."}
        />
      ) : (
        // The list's own width decides: the table where all its columns fit, cards otherwise.
        <div className="@container">
          <div className={cn(TABLE.wrapper, "hidden @min-[50rem]:block")}>
            <table className={TABLE.table}>
              <caption className="sr-only">Orders</caption>
              <thead className={TABLE.head}>
                <tr>
                  <th scope="col" className={TABLE.th}>
                    Order
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Date
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Customer
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Delivery
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Status and payment
                  </th>
                  <th scope="col" className={cn(TABLE.th, "text-right")}>
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.data.map((order) => (
                  <tr key={order.id} className={cn(TABLE.row, "transition-colors hover:bg-sand/50")}>
                    <td className={cn(TABLE.td, "whitespace-nowrap")}>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="type-label text-spice-700 hover:text-spice-800 hover:underline"
                      >
                        {order.order_number}
                      </Link>
                    </td>
                    <td className={cn(TABLE.td, "whitespace-nowrap")}>
                      <time dateTime={order.created_at}>
                        <span className="block text-ink">{formatDate(order.created_at)}</span>
                        <span className="block text-xs text-ink-soft">{formatTime(order.created_at)}</span>
                      </time>
                    </td>
                    <td className={TABLE.td}>
                      <p className="font-medium text-ink">{order.customer_name}</p>
                      <p className="text-xs text-ink-soft">{formatSaPhone(order.customer_phone)}</p>
                    </td>
                    <td className={cn(TABLE.td, "whitespace-nowrap")}>{DELIVERY_METHOD_SHORT_LABELS[order.delivery_method]}</td>
                    <td className={TABLE.td}>
                      <div className="flex flex-col items-start gap-1">
                        <OrderStatusBadge status={order.order_status} deliveryMethod={order.delivery_method} />
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          <PaymentStatusBadge status={order.payment_status} />
                          <span className="text-xs text-ink-soft">{PAYMENT_METHOD_SHORT_LABELS[order.payment_method]}</span>
                        </span>
                      </div>
                    </td>
                    <td className={cn(TABLE.td, "text-right type-label whitespace-nowrap text-ink tabular-nums")}>
                      {formatZAR(order.total_zar)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Narrower: one card per order, two per row when there's room */}
          <ul className="grid grid-cols-1 gap-3 @min-[40rem]:grid-cols-2 @min-[50rem]:hidden">
            {list.data.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="block h-full rounded-card border border-line bg-white p-4 shadow-card transition-colors hover:border-spice-600"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="type-label text-ink">{order.order_number}</p>
                      <p className="text-xs text-ink-soft">{formatDateTime(order.created_at)}</p>
                    </div>
                    <p className="type-label text-ink tabular-nums">{formatZAR(order.total_zar)}</p>
                  </div>
                  <p className="mt-2 truncate type-secondary text-ink">
                    {order.customer_name} · <span className="text-ink-soft">{formatSaPhone(order.customer_phone)}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={order.order_status} deliveryMethod={order.delivery_method} />
                    <PaymentStatusBadge status={order.payment_status} />
                    <span className="text-xs text-ink-soft">
                      {PAYMENT_METHOD_SHORT_LABELS[order.payment_method]} · {DELIVERY_METHOD_SHORT_LABELS[order.delivery_method]}
                    </span>
                    <ChevronRight className="ml-auto size-4 text-ink-soft" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} hrefFor={(target) => hrefWith({ page: String(target) })} />
    </div>
  );
}
