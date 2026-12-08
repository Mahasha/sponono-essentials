import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  ClipboardList,
  Eye,
  FileCheck2,
  Info,
  PackageCheck,
  TrendingUp,
} from "lucide-react";
import { EmptyState } from "@/components/admin/admin-ui";
import { FilterPills } from "@/components/admin/filter-pills";
import { LowStockPanel, type LowStockRow } from "@/components/admin/low-stock-panel";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";
import { SalesChart } from "@/components/admin/sales-chart";
import { StatCard } from "@/components/admin/stat-card";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/status-badge";
import { requireAdmin } from "@/lib/admin/auth";
import { getStoreSettings } from "@/lib/catalog";
import { DEMO_STORE_ADMIN, isDemoStore } from "@/lib/demo-mode";
import {
  SALES_DEFINITION,
  SALES_RANGES,
  saDayKey,
  saDayStartIso,
  salesSeries,
  salesSince,
  shiftDayKey,
  type SalesOrder,
  type SalesRange,
} from "@/lib/admin/sales";
import { formatDate, formatDateTime, formatZAR } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

type DashboardStats = {
  pending_orders: number;
  awaiting_payment_review: number;
  todays_orders: number;
  todays_order_value: number;
  low_stock_variants: number;
  out_of_stock_variants: number;
};

const LOW_STOCK_LIMIT = 8;
const PAGE = 1000;

export default function DashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Dashboard" description="Orders, sales and stock alerts." />
          <DashboardSkeleton />
        </>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DashboardContent({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const [{ supabase }, query, settings] = await Promise.all([requireAdmin(), searchParams, getStoreSettings()]);
  const rangeParam = Number(Array.isArray(query.range) ? query.range[0] : query.range);
  const range: SalesRange = (SALES_RANGES as readonly number[]).includes(rangeParam) ? (rangeParam as SalesRange) : 7;

  const todayKey = saDayKey(new Date());
  const windowStart = shiftDayKey(todayKey, 89); // 90 days including today: enough for every figure below

  // Orders from the last 90 days that are not cancelled, read in pages of 1000.
  async function loadSalesOrders(): Promise<SalesOrder[]> {
    const rows: SalesOrder[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from("orders")
        .select("created_at, total_zar, order_status, payment_status")
        .gte("created_at", saDayStartIso(windowStart))
        .neq("order_status", "cancelled")
        .order("created_at")
        .range(from, from + PAGE - 1);
      if (error) throw new Error(error.message);
      rows.push(...data);
      if (data.length < PAGE) return rows;
    }
  }

  const [statsResult, lowStockResult, ordersResult, completedResult, salesOrders] = await Promise.all([
    supabase.rpc("admin_dashboard_stats"),
    supabase
      .from("variant_stock_overview")
      .select("variant_id, product_name, label, sku, stock_quantity, effective_low_stock_threshold")
      .eq("is_active", true)
      .eq("product_is_active", true)
      .eq("is_low_stock", true)
      .order("stock_quantity")
      .order("product_name")
      .limit(LOW_STOCK_LIMIT),
    supabase
      .from("orders")
      .select("id, order_number, customer_name, total_zar, order_status, payment_status, delivery_method, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("order_status", "completed"),
    loadSalesOrders(),
  ]);
  if (statsResult.error) throw new Error(statsResult.error.message);
  if (lowStockResult.error) throw new Error(lowStockResult.error.message);
  if (ordersResult.error) throw new Error(ordersResult.error.message);
  if (completedResult.error) throw new Error(completedResult.error.message);

  const stats = statsResult.data as unknown as DashboardStats;
  const today = salesSince(salesOrders, todayKey);
  const week = salesSince(salesOrders, shiftDayKey(todayKey, 6));
  const month = salesSince(salesOrders, shiftDayKey(todayKey, 29));
  const monthStart = shiftDayKey(todayKey, 29);
  const completedMonth = salesOrders.filter(
    (order) => order.order_status === "completed" && saDayKey(new Date(order.created_at)) >= monthStart,
  ).length;
  const buckets = salesSeries(salesOrders, range, todayKey);
  const rangeTotals = salesSince(salesOrders, shiftDayKey(todayKey, range - 1));

  const lowStock: LowStockRow[] = lowStockResult.data.map((row) => ({
    variantId: row.variant_id ?? "",
    productName: row.product_name ?? "",
    label: row.label ?? "",
    sku: row.sku ?? "",
    stockQuantity: row.stock_quantity ?? 0,
    threshold: row.effective_low_stock_threshold ?? 0,
  }));

  const orders = (count: number) => `${count} order${count === 1 ? "" : "s"}`;

  return (
    <>
      <PageHeader title="Dashboard" description={`${formatDate(new Date().toISOString())} · orders, sales and stock alerts`} />

      {isDemoStore(settings) ? (
        <div className="mb-8 flex flex-col gap-3 rounded-card border border-gold-200 bg-gold-50 px-4 py-3 text-gold-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 type-secondary">
            <Eye className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {DEMO_STORE_ADMIN.dashboard}
          </p>
          <Link
            href="/admin/settings"
            className="inline-flex min-h-11 shrink-0 items-center gap-1 type-label text-spice-700 underline-offset-4 hover:text-spice-800 hover:underline"
          >
            Store settings
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      <div className="space-y-8">
        <section aria-labelledby="attention-heading">
          <h2 id="attention-heading" className="mb-3 type-eyebrow text-ink-soft">
            Needs attention
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard
              label="Pending orders"
              value={stats.pending_orders}
              detail="Waiting for you to confirm"
              href="/admin/orders?status=pending"
              icon={ClipboardList}
              tone={stats.pending_orders > 0 ? "attention" : "neutral"}
            />
            <StatCard
              label="Payments to review"
              value={stats.awaiting_payment_review}
              detail="Proof of payment uploaded"
              href="/admin/orders?review=payments"
              icon={FileCheck2}
              tone={stats.awaiting_payment_review > 0 ? "attention" : "neutral"}
            />
            <StatCard
              label="Low-stock variants"
              value={stats.low_stock_variants}
              detail={`${stats.out_of_stock_variants} out of stock`}
              href="/admin/stock?status=low"
              icon={AlertTriangle}
              tone={stats.out_of_stock_variants > 0 ? "alert" : stats.low_stock_variants > 0 ? "attention" : "neutral"}
            />
            <StatCard
              label="Today's orders"
              value={stats.todays_orders}
              detail={`${formatZAR(stats.todays_order_value)} ordered, not cancelled`}
              href="/admin/orders?placed=today"
              icon={CalendarClock}
              tone="brand"
            />
          </div>
        </section>

        <section aria-labelledby="sales-heading">
          <h2 id="sales-heading" className="mb-3 type-eyebrow text-ink-soft">
            Sales
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard label="Today's sales" value={formatZAR(today.total)} detail={orders(today.count)} icon={TrendingUp} tone="success" />
            <StatCard label="Last 7 days" value={formatZAR(week.total)} detail={orders(week.count)} icon={CalendarDays} />
            <StatCard label="Last 30 days" value={formatZAR(month.total)} detail={orders(month.count)} icon={CalendarRange} />
            <StatCard
              label="Completed orders"
              value={completedMonth}
              detail={`Last 30 days · ${completedResult.count ?? 0} all time`}
              href="/admin/orders?status=completed"
              icon={PackageCheck}
            />
          </div>
          <p className="mt-3 flex items-start gap-2 type-secondary text-ink-soft">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {SALES_DEFINITION}
          </p>
        </section>

        <section aria-labelledby="chart-heading" className="rounded-card border border-line bg-white shadow-card">
          <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="chart-heading" className="type-ui-heading text-ink">
                Sales performance
              </h2>
              <p className="mt-0.5 type-secondary text-ink-soft">
                {rangeTotals.count > 0
                  ? `${formatZAR(rangeTotals.total)} from ${orders(rangeTotals.count)} in the last ${range} days · average ${formatZAR(rangeTotals.total / rangeTotals.count)}`
                  : `Last ${range} days`}
              </p>
            </div>
            <FilterPills
              label="Sales period"
              items={SALES_RANGES.map((value) => ({
                href: value === 7 ? "/admin" : `/admin?range=${value}`,
                label: `${value} days`,
                active: value === range,
              }))}
            />
          </div>
          <div className="p-5">
            {rangeTotals.count > 0 ? (
              <SalesChart buckets={buckets} range={range} />
            ) : (
              <EmptyState
                icon={<TrendingUp className="size-6" aria-hidden="true" />}
                title={`No sales in the last ${range} days yet`}
                description="The chart fills in as orders are confirmed or marked paid."
              />
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <LowStockPanel rows={lowStock} total={stats.low_stock_variants} />

          <section aria-labelledby="recent-heading" className="rounded-card border border-line bg-white shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <h2 id="recent-heading" className="type-ui-heading text-ink">
                Recent orders
              </h2>
              <Link href="/admin/orders" className="type-label text-spice-700 hover:text-spice-800 hover:underline">
                All orders
              </Link>
            </div>
            {ordersResult.data.length === 0 ? (
              <p className="px-5 py-10 text-center type-secondary text-ink-soft">No orders yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {ordersResult.data.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-sand/60"
                    >
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-baseline gap-x-2">
                          <span className="type-label text-ink">{order.order_number}</span>
                          <span className="type-secondary text-ink-soft">{formatDateTime(order.created_at)}</span>
                        </p>
                        <p className="truncate type-secondary text-ink">{order.customer_name}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          <OrderStatusBadge status={order.order_status} deliveryMethod={order.delivery_method} />
                          <PaymentStatusBadge status={order.payment_status} />
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="type-label text-ink tabular-nums">{formatZAR(order.total_zar)}</span>
                        <ChevronRight className="size-4 text-ink-soft" aria-hidden="true" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-hidden="true">
      {[0, 1].map((group) => (
        <div key={group} className="grid animate-pulse grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-28 rounded-card border border-line bg-white" />
          ))}
        </div>
      ))}
      <div className="h-80 animate-pulse rounded-card border border-line bg-white" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <PanelSkeleton />
        <PanelSkeleton />
      </div>
    </div>
  );
}
