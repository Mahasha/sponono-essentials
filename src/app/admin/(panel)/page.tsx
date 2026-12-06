import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, CalendarClock, ClipboardList, FileCheck2 } from "lucide-react";
import { KpiCard } from "@/components/admin/kpi-card";
import { PageHeader, Panel, PanelSkeleton } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { StockBadge } from "@/components/ui/stock-badge";
import { requireAdmin } from "@/lib/admin/auth";
import { formatDateTime, formatZAR } from "@/lib/format";
import { ORDER_STATUS_TONES, orderStatusLabel, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONES } from "@/lib/labels";

export const metadata: Metadata = { title: "Dashboard" };

type DashboardStats = {
  pending_orders: number;
  awaiting_payment_review: number;
  todays_orders: number;
  todays_order_value: number;
  low_stock_variants: number;
  out_of_stock_variants: number;
};

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Today's orders, pending work and stock alerts." />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </>
  );
}

async function DashboardContent() {
  const { supabase } = await requireAdmin();

  const [statsResult, lowStockResult, ordersResult] = await Promise.all([
    supabase.rpc("admin_dashboard_stats"),
    supabase
      .from("variant_stock_overview")
      .select("variant_id, product_name, label, sku, stock_quantity, effective_low_stock_threshold")
      .eq("is_active", true)
      .eq("product_is_active", true)
      .eq("is_low_stock", true)
      .order("stock_quantity")
      .order("product_name")
      .limit(10),
    supabase
      .from("orders")
      .select("id, order_number, customer_name, total_zar, order_status, payment_status, delivery_method, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  if (statsResult.error) throw new Error(statsResult.error.message);
  if (lowStockResult.error) throw new Error(lowStockResult.error.message);
  if (ordersResult.error) throw new Error(ordersResult.error.message);

  const stats = statsResult.data as unknown as DashboardStats;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Pending orders"
          value={stats.pending_orders}
          detail="Waiting for confirmation"
          href="/admin/orders?status=pending"
          icon={ClipboardList}
          tone={stats.pending_orders > 0 ? "amber" : "neutral"}
        />
        <KpiCard
          label="Low stock variants"
          value={stats.low_stock_variants}
          detail={`${stats.out_of_stock_variants} out of stock`}
          href="/admin/stock?status=low"
          icon={AlertTriangle}
          tone={stats.low_stock_variants > 0 ? "red" : "neutral"}
        />
        <KpiCard
          label="Today's orders"
          value={stats.todays_orders}
          detail={`${formatZAR(stats.todays_order_value)} ordered today`}
          href="/admin/orders"
          icon={CalendarClock}
          tone="gold"
        />
        <KpiCard
          label="Payments to review"
          value={stats.awaiting_payment_review}
          detail="Proof of payment uploaded"
          href="/admin/orders?payment=pop_uploaded"
          icon={FileCheck2}
          tone={stats.awaiting_payment_review > 0 ? "amber" : "neutral"}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel
          title="Low stock alerts"
          actions={
            <Link href="/admin/stock?status=low" className="text-sm font-semibold text-spice-800 hover:underline">
              Open stock
            </Link>
          }
        >
          {lowStockResult.data.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-ink-soft">All active variants are above their low-stock level.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {lowStockResult.data.map((row) => (
                <li key={row.variant_id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{row.product_name}</p>
                    <p className="truncate text-sm text-ink-soft">
                      {row.label} · {row.sku}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StockBadge quantity={row.stock_quantity ?? 0} threshold={row.effective_low_stock_threshold ?? 0} />
                    <Link
                      href={`/admin/stock?q=${encodeURIComponent(row.sku ?? "")}`}
                      className="text-sm font-semibold text-spice-800 hover:underline"
                    >
                      Adjust
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Recent orders"
          actions={
            <Link href="/admin/orders" className="text-sm font-semibold text-spice-800 hover:underline">
              All orders
            </Link>
          }
        >
          {ordersResult.data.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-ink-soft">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {ordersResult.data.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-stone-50"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">{order.order_number}</p>
                      <p className="truncate text-sm text-ink-soft">
                        {order.customer_name} · {formatDateTime(order.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="font-semibold">{formatZAR(order.total_zar)}</span>
                      <div className="flex gap-1">
                        <Badge tone={ORDER_STATUS_TONES[order.order_status]}>
                          {orderStatusLabel(order.order_status, order.delivery_method)}
                        </Badge>
                        <Badge tone={PAYMENT_STATUS_TONES[order.payment_status]} className="hidden sm:inline-flex">
                          {PAYMENT_STATUS_LABELS[order.payment_status]}
                        </Badge>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="grid animate-pulse grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-32 rounded-2xl bg-white ring-1 ring-stone-200" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <PanelSkeleton />
        <PanelSkeleton />
      </div>
    </div>
  );
}
