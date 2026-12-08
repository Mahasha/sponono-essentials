import { formatDayKey, formatWeekday, type SalesBucket, type SalesRange } from "@/lib/admin/sales";
import { formatZAR } from "@/lib/format";

/** "R 1,500" (whole rands) for axis labels. */
function formatRand(value: number): string {
  return `R ${Math.round(value).toLocaleString("en-US")}`;
}

/** A round axis maximum at or above `value`, e.g. 1 240 -> 1 500. */
function niceMax(value: number): number {
  if (value <= 0) return 0;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((candidate) => candidate * magnitude >= value) ?? 10;
  return step * magnitude;
}

function bucketLabel(bucket: SalesBucket, weekly: boolean): string {
  return weekly ? `${formatDayKey(bucket.start)} – ${formatDayKey(bucket.end)}` : formatDayKey(bucket.start);
}

/**
 * Bar chart of sales per day (7 and 30 days) or per week (90 days). Plain HTML
 * bars scale with the container; the same numbers are available as a table.
 */
export function SalesChart({ buckets, range }: { buckets: SalesBucket[]; range: SalesRange }) {
  const weekly = range === 90;
  const top = niceMax(Math.max(...buckets.map((bucket) => bucket.total)));
  const total = buckets.reduce((sum, bucket) => sum + bucket.total, 0);
  // Label every bar for a week, otherwise every few so labels never collide.
  const labelEvery = range === 7 ? 1 : weekly ? 2 : 5;
  const summary = `Sales per ${weekly ? "week" : "day"} for the last ${range} days. Total ${formatZAR(total)}. Highest ${
    weekly ? "week" : "day"
  }: ${formatZAR(Math.max(...buckets.map((bucket) => bucket.total)))}.`;

  return (
    <figure>
      <div className="flex gap-2">
        {/* Y axis */}
        <div aria-hidden="true" className="flex h-56 w-16 shrink-0 flex-col justify-between py-0 text-right type-secondary text-ink-soft tabular-nums">
          <span className="-translate-y-1/2">{formatRand(top)}</span>
          <span>{formatRand(top / 2)}</span>
          <span className="translate-y-1/2">R 0</span>
        </div>
        <div className="relative h-56 min-w-0 flex-1">
          {/* Gridlines at the top, middle and bottom */}
          <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
            <span className="border-t border-dashed border-line" />
            <span className="border-t border-dashed border-line" />
            <span className="border-t border-line-strong" />
          </div>
          <div role="img" aria-label={summary} className="absolute inset-0 flex items-end gap-0.5 sm:gap-1">
            {buckets.map((bucket) => {
              const height = top > 0 ? (bucket.total / top) * 100 : 0;
              return (
                <div
                  key={bucket.start}
                  className="group flex h-full min-w-0 flex-1 items-end"
                  title={`${bucketLabel(bucket, weekly)}: ${formatZAR(bucket.total)} (${bucket.count} order${bucket.count === 1 ? "" : "s"})`}
                >
                  <div
                    className={
                      bucket.total > 0
                        ? "w-full rounded-t-sm bg-spice-700 transition-colors group-hover:bg-gold-500"
                        : "w-full rounded-t-sm bg-line"
                    }
                    style={{ height: bucket.total > 0 ? `${Math.max(height, 1.5)}%` : "2px" }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* X axis */}
      <div aria-hidden="true" className="mt-2 ml-18 flex gap-0.5 sm:gap-1">
        {buckets.map((bucket, index) => (
          <span key={bucket.start} className="min-w-0 flex-1 overflow-visible text-center text-xs whitespace-nowrap text-ink-soft">
            {(buckets.length - 1 - index) % labelEvery === 0
              ? range === 7
                ? formatWeekday(bucket.start)
                : formatDayKey(bucket.start)
              : ""}
          </span>
        ))}
      </div>

      <details className="mt-4 rounded-control border border-line">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 type-label text-ink">Show the numbers</summary>
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full text-left type-secondary">
            <caption className="sr-only">Sales per {weekly ? "week" : "day"}</caption>
            <thead className="bg-sand/70">
              <tr>
                <th scope="col" className="px-4 py-2 type-label text-ink-soft">
                  {weekly ? "Week" : "Day"}
                </th>
                <th scope="col" className="px-4 py-2 text-right type-label text-ink-soft">
                  Orders
                </th>
                <th scope="col" className="px-4 py-2 text-right type-label text-ink-soft">
                  Sales
                </th>
              </tr>
            </thead>
            <tbody>
              {[...buckets].reverse().map((bucket) => (
                <tr key={bucket.start} className="border-t border-line">
                  <th scope="row" className="px-4 py-2 font-normal text-ink">
                    {bucketLabel(bucket, weekly)}
                  </th>
                  <td className="px-4 py-2 text-right tabular-nums">{bucket.count}</td>
                  <td className="px-4 py-2 text-right font-semibold tabular-nums">{formatZAR(bucket.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
