import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { inputClass } from "@/components/ui/field";
import { requireAdmin } from "@/lib/admin/auth";
import { formatDateTime, formatZAR } from "@/lib/format";
import {
  ORDER_STATUS_TONES,
  orderStatusLabel,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
} from "@/lib/labels";
import { formatSaPhone } from "@/lib/phone";
import { Constants } from "@/lib/supabase/database.types";
import type { OrderStatus, PaymentStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Orders" };

const PAGE_SIZE = 20;
const STATUSES = Constants.public.Enums.order_status;
const STATUS_FILTER_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  ready_or_out_for_delivery: "Ready / out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <PageHeader title="Orders" description="Confirm orders, track payments and move orders through delivery." />
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <OrdersContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OrdersContent({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  const [{ supabase }, query] = await Promise.all([requireAdmin(), searchParams]);

  const statusParam = first(query.status);
  const status = (STATUSES as readonly string[]).includes(statusParam) ? (statusParam as OrderStatus) : null;
  const paymentParam = first(query.payment);
  const payment = (Constants.public.Enums.payment_status as readonly string[]).includes(paymentParam)
    ? (paymentParam as PaymentStatus)
    : null;
  const page = Math.max(1, Number.parseInt(first(query.page), 10) || 1);
  // Strip characters that have meaning in PostgREST filter syntax.
  const search = first(query.q).replace(/[%,()*\\"]/g, "").trim().slice(0, 60);

  let request = supabase
    .from("orders")
    .select(
      "id, order_number, customer_name, customer_phone, total_zar, order_status, payment_status, payment_method, delivery_method, created_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (status) request = request.eq("order_status", status);
  if (payment) request = request.eq("payment_status", payment);
  if (search) {
    const digits = search.replace(/\D/g, "").replace(/^(27|0)/, "");
    const conditions = [`order_number.ilike.%${search}%`, `customer_name.ilike.%${search}%`];
    if (digits.length >= 4) conditions.push(`customer_phone.ilike.%${digits}%`);
    request = request.or(conditions.join(","));
  }

  const countFor = (value: OrderStatus) =>
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("order_status", value);

  const [ordersResult, ...countResults] = await Promise.all([
    request,
    ...STATUSES.map((value) => countFor(value)),
  ]);
  if (ordersResult.error) throw new Error(ordersResult.error.message);

  const counts = Object.fromEntries(STATUSES.map((value, index) => [value, countResults[index].count ?? 0])) as Record<
    OrderStatus,
    number
  >;
  const totalAll = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const totalPages = Math.max(1, Math.ceil((ordersResult.count ?? 0) / PAGE_SIZE));

  const hrefWith = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (payment) params.set("payment", payment);
    if (search) params.set("q", search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    params.delete("page");
    if (changes.page) params.set("page", changes.page);
    const text = params.toString();
    return text ? `/admin/orders?${text}` : "/admin/orders";
  };

  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Filter by status"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        <FilterPill href={hrefWith({ status: null })} active={!status} label="All" count={totalAll} />
        {STATUSES.map((value) => (
          <FilterPill
            key={value}
            href={hrefWith({ status: value })}
            active={status === value}
            label={STATUS_FILTER_LABELS[value]}
            count={counts[value]}
          />
        ))}
      </div>

      <Form action="/admin/orders" className="flex gap-2">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        {payment ? <input type="hidden" name="payment" value={payment} /> : null}
        <div className="relative flex-1">
          <label htmlFor="order-search" className="sr-only">
            Search orders
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone-500" aria-hidden="true" />
          <input
            id="order-search"
            name="q"
            type="search"
            defaultValue={search}
            placeholder="Order number, name or phone"
            className={cn(inputClass, "pl-10")}
          />
        </div>
        <button type="submit" className={buttonClasses({ variant: "secondary" })}>
          Search
        </button>
      </Form>

      {payment ? (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          Showing orders with payment status <Badge tone={PAYMENT_STATUS_TONES[payment]}>{PAYMENT_STATUS_LABELS[payment]}</Badge>
          <Link href={hrefWith({ payment: null })} className="font-semibold text-spice-800 hover:underline">
            Clear
          </Link>
        </p>
      ) : null}

      {ordersResult.data.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-ink-soft">
          No orders found.
        </p>
      ) : (
        <ul className="space-y-3">
          {ordersResult.data.map((order) => (
            <li key={order.id}>
              <Link
                href={`/admin/orders/${order.id}`}
                className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-spice-600 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{order.order_number}</span>
                    <Badge tone={ORDER_STATUS_TONES[order.order_status]}>
                      {orderStatusLabel(order.order_status, order.delivery_method)}
                    </Badge>
                    <Badge tone={PAYMENT_STATUS_TONES[order.payment_status]}>
                      {PAYMENT_STATUS_LABELS[order.payment_status]}
                    </Badge>
                  </div>
                  <p className="mt-1 truncate text-sm">
                    {order.customer_name} · {formatSaPhone(order.customer_phone)}
                  </p>
                  <p className="text-sm text-ink-soft">
                    {formatDateTime(order.created_at)} · {PAYMENT_METHOD_LABELS[order.payment_method]}
                  </p>
                </div>
                <span className="text-lg font-bold sm:text-right">{formatZAR(order.total_zar)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <nav aria-label="Pagination" className="flex items-center justify-between">
          {page > 1 ? (
            <Link href={hrefWith({ page: String(page - 1) })} className={buttonClasses({ variant: "secondary", size: "sm" })}>
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-ink-soft">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={hrefWith({ page: String(page + 1) })} className={buttonClasses({ variant: "secondary", size: "sm" })}>
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}

function FilterPill({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap",
        active ? "border-spice-700 bg-spice-700 text-white" : "border-stone-300 bg-white hover:border-spice-600",
      )}
    >
      {label}
      <span className={cn("rounded-full px-2 text-xs", active ? "bg-white/20" : "bg-stone-100")}>{count}</span>
    </Link>
  );
}
