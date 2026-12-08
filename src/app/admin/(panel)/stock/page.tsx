import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Boxes, History, X } from "lucide-react";
import { EmptyState, Pagination, TABLE } from "@/components/admin/admin-ui";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";
import { StockTable, type StockRow } from "@/components/admin/stock-table";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { inputClasses } from "@/components/ui/field";
import { requireAdmin } from "@/lib/admin/auth";
import { isStockFilter } from "@/lib/admin/stock-filters";
import { formatDate, formatDateTime, formatTime } from "@/lib/format";
import { STOCK_REASON_LABELS, type Tone } from "@/lib/labels";
import type { StockMovementReason } from "@/lib/types";

export const metadata: Metadata = { title: "Stock repository" };

const LOG_PAGE_SIZE = 50;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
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
        description="Stock levels for every variant, and a full history of restocks, write-offs, stock takes and order movements."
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
      <nav aria-label="Stock views" className="inline-flex rounded-control border border-line-strong bg-white p-1 shadow-control">
        <TabLink href="/admin/stock" active={tab === "inventory"} icon={<Boxes className="size-4" aria-hidden="true" />}>
          Inventory
        </TabLink>
        <TabLink href="/admin/stock?tab=log" active={tab === "log"} icon={<History className="size-4" aria-hidden="true" />}>
          Movement history
        </TabLink>
      </nav>
      {tab === "inventory" ? <Inventory supabase={supabase} query={query} /> : <MovementLog supabase={supabase} query={query} />}
    </div>
  );
}

function TabLink({ href, active, icon, children }: { href: string; active: boolean; icon: ReactNode; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-10 items-center gap-2 rounded-control px-4 type-label transition-colors",
        active ? "bg-spice-700 text-white" : "text-ink hover:bg-sand",
      )}
    >
      {icon}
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
        "variant_id, product_id, product_name, product_is_active, category_id, category_name, sku, label, price_zar, stock_quantity, low_stock_threshold, effective_low_stock_threshold, stock_status, is_active, display_order",
      )
      .order("product_name")
      .order("display_order"),
    supabase.from("categories").select("id, name").order("display_order").order("name"),
  ]);
  if (stockResult.error) throw new Error(stockResult.error.message);
  if (categoriesResult.error) throw new Error(categoriesResult.error.message);

  const rows: StockRow[] = stockResult.data.map((row) => ({
    variantId: row.variant_id ?? "",
    productId: row.product_id ?? "",
    productName: row.product_name ?? "",
    productIsActive: row.product_is_active ?? false,
    categoryId: row.category_id ?? "",
    categoryName: row.category_name ?? "",
    sku: row.sku ?? "",
    label: row.label ?? "",
    priceZar: Number(row.price_zar ?? 0),
    stockQuantity: row.stock_quantity ?? 0,
    threshold: row.effective_low_stock_threshold ?? 0,
    usesDefaultThreshold: row.low_stock_threshold === null,
    status: (row.stock_status ?? "in_stock") as StockRow["status"],
    isActive: row.is_active ?? false,
  }));

  const status = first(query.status);
  return (
    <StockTable
      rows={rows}
      categories={categoriesResult.data}
      initial={{
        query: first(query.q),
        categoryId: first(query.category),
        productId: first(query.product),
        status: isStockFilter(status) ? status : "all",
      }}
    />
  );
}

async function MovementLog({ supabase, query }: { supabase: AdminClient; query: Query }) {
  const page = Math.max(1, Number.parseInt(first(query.page), 10) || 1);
  const reasonParam = first(query.reason);
  const reason = REASONS.includes(reasonParam as StockMovementReason) ? (reasonParam as StockMovementReason) : null;
  const search = first(query.q).replace(/[%,()*]/g, "").trim().slice(0, 64);
  const variantParam = first(query.variant);
  const variantId = UUID_PATTERN.test(variantParam) ? variantParam : null;
  const productParam = first(query.product);
  const productId = UUID_PATTERN.test(productParam) ? productParam : null;

  let request = supabase
    .from("stock_movements")
    .select(
      "id, change_amount, previous_quantity, new_quantity, reason, note, created_at, reference_order_id, product_variants!inner(sku, label, product_id, products(name)), orders(order_number)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * LOG_PAGE_SIZE, page * LOG_PAGE_SIZE - 1);
  if (reason) request = request.eq("reason", reason);
  if (search) request = request.ilike("product_variants.sku", `%${search}%`);
  if (variantId) request = request.eq("variant_id", variantId);
  if (productId) request = request.eq("product_variants.product_id", productId);

  const [{ data, error, count }, productsResult, variantResult] = await Promise.all([
    request,
    supabase.from("products").select("id, name").order("name"),
    variantId
      ? supabase.from("variant_stock_overview").select("product_name, label, sku, stock_quantity").eq("variant_id", variantId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (error) throw new Error(error.message);
  if (productsResult.error) throw new Error(productsResult.error.message);
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / LOG_PAGE_SIZE));
  const variant = variantResult.data;

  const hrefWith = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams({ tab: "log" });
    if (reason) params.set("reason", reason);
    if (search) params.set("q", search);
    if (variantId) params.set("variant", variantId);
    if (productId) params.set("product", productId);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    if (!("page" in changes)) params.delete("page");
    return `/admin/stock?${params.toString()}`;
  };
  const anyFilter = Boolean(reason || search || variantId || productId);

  return (
    <div className="space-y-4">
      <Form action="/admin/stock" className="grid grid-cols-2 gap-2 xl:grid-cols-[minmax(0,1fr)_13rem_13rem_auto]">
        <input type="hidden" name="tab" value="log" />
        {variantId ? <input type="hidden" name="variant" value={variantId} /> : null}
        <div className="col-span-2 xl:col-span-1">
          <label htmlFor="log-search" className="sr-only">
            Filter by SKU
          </label>
          <input id="log-search" name="q" defaultValue={search} placeholder="Filter by SKU" className={inputClasses()} />
        </div>
        <div>
          <label htmlFor="log-product" className="sr-only">
            Product
          </label>
          <select id="log-product" name="product" defaultValue={productId ?? ""} className={inputClasses()}>
            <option value="">All products</option>
            {productsResult.data.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="log-reason" className="sr-only">
            Reason
          </label>
          <select id="log-reason" name="reason" defaultValue={reason ?? ""} className={inputClasses()}>
            <option value="">All reasons</option>
            {REASONS.map((value) => (
              <option key={value} value={value}>
                {STOCK_REASON_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={buttonClasses({ variant: "secondary", className: "col-span-2 xl:col-span-1" })}>
          Apply
        </button>
      </Form>

      {variant ? (
        <p className="flex flex-wrap items-center gap-2 type-secondary text-ink">
          History for <strong>{variant.product_name}</strong> ({variant.label}) · <span className="font-mono">{variant.sku}</span> ·{" "}
          {variant.stock_quantity} in stock now
          <Link
            href={hrefWith({ variant: null })}
            className="inline-flex min-h-9 items-center gap-1 rounded-control px-2 font-semibold text-spice-700 hover:bg-sand"
          >
            <X className="size-4" aria-hidden="true" />
            Show all variants
          </Link>
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-secondary text-ink-soft" aria-live="polite">
          {count ?? 0} movement{count === 1 ? "" : "s"}
          {totalPages > 1 ? ` · page ${page} of ${totalPages}` : ""}
        </p>
        {anyFilter ? (
          <Link href="/admin/stock?tab=log" className="type-label text-spice-700 hover:text-spice-800 hover:underline">
            Clear filters
          </Link>
        ) : null}
      </div>

      {data.length === 0 ? (
        <EmptyState
          icon={<History className="size-6" aria-hidden="true" />}
          title="No stock movements found"
          description={anyFilter ? "Try another product, reason or SKU." : "Restocks, write-offs, stock takes and order movements appear here."}
        />
      ) : (
        // The list's own width decides: the table where all its columns fit, cards otherwise.
        <div className="@container">
          <div className={cn(TABLE.wrapper, "hidden @min-[57rem]:block")}>
            <table className={TABLE.table}>
              <caption className="sr-only">Stock movement history</caption>
              <thead className={TABLE.head}>
                <tr>
                  <th scope="col" className={TABLE.th}>
                    Date
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Product
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Variant
                  </th>
                  <th scope="col" className={cn(TABLE.th, "text-right")}>
                    Change
                  </th>
                  <th scope="col" className={cn(TABLE.thWrap, "text-right")}>
                    Previous qty
                  </th>
                  <th scope="col" className={cn(TABLE.thWrap, "text-right")}>
                    New qty
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Reason
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Note
                  </th>
                  <th scope="col" className={TABLE.th}>
                    Order
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((movement) => (
                  <tr key={movement.id} className={TABLE.row}>
                    <td className={cn(TABLE.td, "whitespace-nowrap")}>
                      <time dateTime={movement.created_at}>
                        <span className="block text-ink">{formatDate(movement.created_at)}</span>
                        <span className="block text-xs text-ink-soft">{formatTime(movement.created_at)}</span>
                      </time>
                    </td>
                    <td className={cn(TABLE.td, "font-medium text-ink")}>{movement.product_variants.products?.name}</td>
                    <td className={TABLE.td}>
                      {movement.product_variants.label}
                      <span className="block font-mono text-xs text-ink-soft">{movement.product_variants.sku}</span>
                    </td>
                    <td
                      className={cn(
                        TABLE.td,
                        "text-right font-bold tabular-nums",
                        movement.change_amount > 0 ? "text-success" : "text-error",
                      )}
                    >
                      {movement.change_amount > 0 ? `+${movement.change_amount}` : movement.change_amount}
                    </td>
                    <td className={cn(TABLE.td, "text-right tabular-nums text-ink-soft")}>{movement.previous_quantity}</td>
                    <td className={cn(TABLE.td, "text-right font-semibold tabular-nums text-ink")}>{movement.new_quantity}</td>
                    <td className={TABLE.td}>
                      <Badge tone={REASON_TONES[movement.reason]}>{STOCK_REASON_LABELS[movement.reason]}</Badge>
                    </td>
                    <td className={cn(TABLE.td, "max-w-56 text-ink-soft")}>{movement.note ?? "—"}</td>
                    <td className={cn(TABLE.td, "whitespace-nowrap")}>
                      {movement.orders && movement.reference_order_id ? (
                        <Link
                          href={`/admin/orders/${movement.reference_order_id}`}
                          className="font-semibold text-spice-700 hover:text-spice-800 hover:underline"
                        >
                          {movement.orders.order_number}
                        </Link>
                      ) : (
                        <span className="text-ink-soft">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Narrower: cards, two per row when there's room */}
          <ul className="grid grid-cols-1 gap-3 @min-[40rem]:grid-cols-2 @min-[57rem]:hidden">
            {data.map((movement) => (
              <li key={movement.id} className="rounded-card border border-line bg-white p-4 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="type-label text-ink">{movement.product_variants.products?.name}</p>
                    <p className="type-secondary text-ink-soft">
                      {movement.product_variants.label} · <span className="font-mono text-xs">{movement.product_variants.sku}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={cn("text-lg font-bold tabular-nums", movement.change_amount > 0 ? "text-success" : "text-error")}>
                      {movement.change_amount > 0 ? `+${movement.change_amount}` : movement.change_amount}
                    </p>
                    <p className="type-secondary text-ink-soft tabular-nums">
                      {movement.previous_quantity} → {movement.new_quantity}
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 type-secondary text-ink-soft">
                  <Badge tone={REASON_TONES[movement.reason]}>{STOCK_REASON_LABELS[movement.reason]}</Badge>
                  <span>{formatDateTime(movement.created_at)}</span>
                  {movement.orders && movement.reference_order_id ? (
                    <Link
                      href={`/admin/orders/${movement.reference_order_id}`}
                      className="font-semibold text-spice-700 hover:underline"
                    >
                      {movement.orders.order_number}
                    </Link>
                  ) : null}
                </div>
                {movement.note ? <p className="mt-2 type-secondary text-ink">{movement.note}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} hrefFor={(target) => hrefWith({ page: String(target) })} />
    </div>
  );
}
