import type { OrderStatus, PaymentStatus } from "@/lib/types";

// Sales figures for the admin dashboard, computed from real orders.
//
// What counts as a sale: an order that is not cancelled and has either been
// confirmed by the shop (Confirmed, Ready / out for delivery, Completed) or
// marked paid. Pending, unpaid orders are not sales yet. This is the same
// moment the database deducts stock (handle_order_stock).
// Each sale is dated by the day the order was placed, in South African time.

export const SALES_DEFINITION =
  "Sales are orders that are confirmed, ready, completed or marked paid. Pending unpaid orders and cancelled orders are not counted. Dates are the day the order was placed (South African time).";

export const SALES_RANGES = [7, 30, 90] as const;
export type SalesRange = (typeof SALES_RANGES)[number];

const SA_TIME_ZONE = "Africa/Johannesburg";
// South Africa has no daylight saving: always UTC+2.
const SA_OFFSET = "+02:00";
const CONFIRMED: ReadonlySet<OrderStatus> = new Set(["confirmed", "ready_or_out_for_delivery", "completed"]);

export type SalesOrder = {
  created_at: string;
  total_zar: number | string;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
};

export function isSale(order: Pick<SalesOrder, "order_status" | "payment_status">): boolean {
  return order.order_status !== "cancelled" && (CONFIRMED.has(order.order_status) || order.payment_status === "paid");
}

const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SA_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "2026-12-07" for the South African calendar day of `date`. */
export function saDayKey(date: Date): string {
  return dayKeyFormatter.format(date);
}

/** The key `days` calendar days before `key` (negative goes forward). */
export function shiftDayKey(key: string, days: number): string {
  const date = new Date(`${key}T12:00:00${SA_OFFSET}`);
  date.setUTCDate(date.getUTCDate() - days);
  return saDayKey(date);
}

/** The instant South African midnight starts on day `key`, as an ISO string for queries. */
export function saDayStartIso(key: string): string {
  return new Date(`${key}T00:00:00${SA_OFFSET}`).toISOString();
}

export type SalesTotals = { total: number; count: number };

function addCents(totals: { cents: number; count: number }, order: SalesOrder) {
  totals.cents += Math.round(Number(order.total_zar) * 100);
  totals.count += 1;
}

/** Sales (value and number of orders) placed on or after day `fromKey`. */
export function salesSince(orders: SalesOrder[], fromKey: string): SalesTotals {
  const totals = { cents: 0, count: 0 };
  for (const order of orders) {
    if (isSale(order) && saDayKey(new Date(order.created_at)) >= fromKey) addCents(totals, order);
  }
  return { total: totals.cents / 100, count: totals.count };
}

export type SalesBucket = {
  /** First day of the bucket (YYYY-MM-DD). */
  start: string;
  /** Last day of the bucket (YYYY-MM-DD). */
  end: string;
  total: number;
  count: number;
};

/**
 * Sales per day (7 and 30 days) or per week (90 days) up to and including
 * `todayKey`. Weeks are counted back from today, so the last bar ends today;
 * the oldest week is cut at the start of the range (90 days is not a whole
 * number of weeks), so the bars add up to the range total.
 */
export function salesSeries(orders: SalesOrder[], range: SalesRange, todayKey: string): SalesBucket[] {
  const size = range === 90 ? 7 : 1;
  const count = Math.ceil(range / size);
  const rangeStart = shiftDayKey(todayKey, range - 1);
  const buckets = Array.from({ length: count }, (_, index) => {
    const end = shiftDayKey(todayKey, (count - 1 - index) * size);
    const start = shiftDayKey(end, size - 1);
    return { start: start < rangeStart ? rangeStart : start, end, cents: 0, count: 0 };
  });
  const firstKey = buckets[0].start;

  for (const order of orders) {
    if (!isSale(order)) continue;
    const key = saDayKey(new Date(order.created_at));
    if (key < firstKey || key > todayKey) continue;
    const bucket = buckets.find((entry) => key >= entry.start && key <= entry.end);
    if (bucket) addCents(bucket, order);
  }

  return buckets.map(({ start, end, cents, count: orders }) => ({ start, end, total: cents / 100, count: orders }));
}

const shortDate = new Intl.DateTimeFormat("en-ZA", { timeZone: SA_TIME_ZONE, day: "numeric", month: "short" });
const weekday = new Intl.DateTimeFormat("en-ZA", { timeZone: SA_TIME_ZONE, weekday: "short" });

/** "7 Dec" for a day key. */
export function formatDayKey(key: string): string {
  return shortDate.format(new Date(`${key}T12:00:00${SA_OFFSET}`));
}

/** "Mon" for a day key. */
export function formatWeekday(key: string): string {
  return weekday.format(new Date(`${key}T12:00:00${SA_OFFSET}`));
}
