import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";
import { StockTable, type StockRow } from "@/components/admin/stock-table";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { inputClass } from "@/components/ui/field";
import { requireAdmin } from "@/lib/admin/auth";
import { formatDateTime } from "@/lib/format";
import { STOCK_REASON_LABELS, type Tone } from "@/lib/labels";
import type { StockMovementReason } from "@/lib/types";

export const metadata: Metadata = { title: "Stock repository" };

const LOG_PAGE_SIZE = 50;
const REASONS = Object.keys(STOCK_REASON_LABELS) as StockMovementReason[];
const REASON_TONES: Record<StockMovementReason, Tone> = {
  restock: "success",
  order_confirmed: "info",
  order_cancelled: "accent",
  damaged: "error",
  manual_adjustment: "neutral",
};

type Query = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default function StockPage({ searchParams }: PageProps<"/admin/stock">) {
  return (
    <>
      <PageHeader
        title="Stock repository"
        description="Every variant's stock level, with a full audit log of restocks, write-offs, adjustments and order movements."
      />
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <StockContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function StockContent({ searchParams }: Pick<PageProps<"/admin/stock">, "searchParams">) {
  const [{ supabase }, query] = await Promise.all([requireAdmin(), searchParams]);
  const tab = first(query.tab) === "log" ? "log" : "inventory";

  return (
    <div className="space-y-5">
      <nav aria-label="Stock views" className="flex gap-2">
        <TabLink href="/admin/stock" active={tab === "inventory"}>
          Inventory
        </TabLink>
        <TabLink href="/admin/stock?tab=log" active={tab === "log"}>
          Stock movement log
        </TabLink>
      </nav>
      {tab === "inventory" ? (
        <Inventory supabase={supabase} query={query} />
      ) : (
        <MovementLog supabase={supabase} query={query} />
      )}
    </div>
  );
}

function TabLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold",
        active ? "bg-ink text-white" : "border border-stone-300 bg-white hover:bg-stone-50",
      )}
    >
      {children}
    </Link>
  );
}

type AdminClient = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

async function Inventory({ supabase, query }: { supabase: AdminClient; query: Query }) {
  const [stockResult, categoriesResult] = await Promise.all([
    supabase
      .from("variant_stock_overview")
      .select(
        "variant_id, product_name, product_is_active, category_id, category_name, sku, label, price_zar, stock_quantity, effective_low_stock_threshold, stock_status, is_active, display_order",
      )
      .order("product_name")
      .order("display_order"),
    supabase.from("categories").select("id, name").order("display_order").order("name"),
  ]);
  if (stockResult.error) throw new Error(stockResult.error.message);
  if (categoriesResult.error) throw new Error(categoriesResult.error.message);

  const rows: StockRow[] = stockResult.data.map((row) => ({
    variantId: row.variant_id ?? "",
    productName: row.product_name ?? "",
    productIsActive: row.product_is_active ?? false,
    categoryId: row.category_id ?? "",
    categoryName: row.category_name ?? "",
    sku: row.sku ?? "",
    label: row.label ?? "",
    priceZar: Number(row.price_zar ?? 0),
    stockQuantity: row.stock_quantity ?? 0,
    threshold: row.effective_low_stock_threshold ?? 0,
    status: (row.stock_status ?? "in_stock") as StockRow["status"],
    isActive: row.is_active ?? false,
  }));

  const status = first(query.status);
  return (
    <StockTable
      rows={rows}
      categories={categoriesResult.data}
      initialQuery={first(query.q)}
      initialStatus={status === "low" || status === "out" || status === "inactive" ? status : "all"}
    />
  );
}

async function MovementLog({ supabase, query }: { supabase: AdminClient; query: Query }) {
  const page = Math.max(1, Number.parseInt(first(query.page), 10) || 1);
  const reasonParam = first(query.reason);
  const reason = REASONS.includes(reasonParam as StockMovementReason) ? (reasonParam as StockMovementReason) : null;
  const search = first(query.q).replace(/[%,()*]/g, "").trim().slice(0, 64);

  let request = supabase
    .from("stock_movements")
    .select(
      "id, change_amount, previous_quantity, new_quantity, reason, note, created_at, reference_order_id, product_variants!inner(sku, label, products(name)), orders(order_number)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * LOG_PAGE_SIZE, page * LOG_PAGE_SIZE - 1);
  if (reason) request = request.eq("reason", reason);
  if (search) request = request.ilike("product_variants.sku", `%${search}%`);

  const { data, error, count } = await request;
  if (error) throw new Error(error.message);
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / LOG_PAGE_SIZE));

  const pageHref = (target: number) => {
    const params = new URLSearchParams({ tab: "log", page: String(target) });
    if (reason) params.set("reason", reason);
    if (search) params.set("q", search);
    return `/admin/stock?${params.toString()}`;
  };

  return (
    <div className="space-y-4">
      <Form action="/admin/stock" className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_auto]">
        <input type="hidden" name="tab" value="log" />
        <div>
          <label htmlFor="log-search" className="sr-only">
            Filter by SKU
          </label>
          <input id="log-search" name="q" defaultValue={search} placeholder="Filter by SKU" className={inputClass} />
        </div>
        <div>
          <label htmlFor="log-reason" className="sr-only">
            Reason
          </label>
          <select id="log-reason" name="reason" defaultValue={reason ?? ""} className={inputClass}>
            <option value="">All reasons</option>
            {REASONS.map((value) => (
              <option key={value} value={value}>
                {STOCK_REASON_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={buttonClasses({ variant: "secondary" })}>
          Apply
        </button>
      </Form>

      <p className="text-sm text-ink-soft">
        {count ?? 0} movement{count === 1 ? "" : "s"} · page {page} of {totalPages}
      </p>

      {data.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-ink-soft">
          No stock movements found.
        </p>
      ) : (
        <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          {data.map((movement) => (
            <li key={movement.id} className="grid grid-cols-1 gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={REASON_TONES[movement.reason]}>{STOCK_REASON_LABELS[movement.reason]}</Badge>
                  <span className="font-semibold">{movement.product_variants.products?.name}</span>
                  <span className="text-sm text-ink-soft">
                    {movement.product_variants.label} · <span className="font-mono text-xs">{movement.product_variants.sku}</span>
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-soft">
                  {formatDateTime(movement.created_at)}
                  {movement.note ? ` · ${movement.note}` : ""}
                  {movement.orders && movement.reference_order_id ? (
                    <>
                      {" · "}
                      <Link
                        href={`/admin/orders/${movement.reference_order_id}`}
                        className="font-semibold text-spice-800 hover:underline"
                      >
                        {movement.orders.order_number}
                      </Link>
                    </>
                  ) : null}
                </p>
              </div>
              <div className="flex items-baseline gap-3 sm:justify-end">
                <span
                  className={cn(
                    "text-lg font-bold",
                    movement.change_amount > 0 ? "text-emerald-700" : "text-red-700",
                  )}
                >
                  {movement.change_amount > 0 ? `+${movement.change_amount}` : movement.change_amount}
                </span>
                <span className="text-sm text-ink-soft">
                  {movement.previous_quantity} → {movement.new_quantity}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <nav aria-label="Pagination" className="flex items-center justify-between">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className={buttonClasses({ variant: "secondary", size: "sm" })}>
              Previous
            </Link>
          ) : (
            <span />
          )}
          {page < totalPages ? (
            <Link href={pageHref(page + 1)} className={buttonClasses({ variant: "secondary", size: "sm" })}>
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
