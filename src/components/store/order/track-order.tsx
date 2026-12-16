"use client";

import { useSearchParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { lookupOrder } from "@/lib/actions/storefront";
import type { RememberedOrder } from "@/lib/cart/order-session";
import { formatDateTime } from "@/lib/format";
import { normalizeOrderNumber } from "@/lib/orders";
import type { PublicStoreSettings } from "@/lib/types";
import { OrderLookupForm } from "./order-lookup-form";
import { OrderView } from "./order-view";

export function TrackOrder({ settings }: { settings: PublicStoreSettings }) {
  // ?order= (from the confirmation page) fills in the order number. Never the phone.
  const initialOrderNumber = normalizeOrderNumber(useSearchParams().get("order") ?? "");
  const [found, setFound] = useState<RememberedOrder | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const foundNumber = found?.order.orderNumber;

  // Move focus to the result so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (foundNumber) headingRef.current?.focus();
  }, [foundNumber]);

  if (!found) {
    return (
      <div className="rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
        <OrderLookupForm
          initialOrderNumber={initialOrderNumber}
          onFound={(order, phone) => {
            setRefreshError(null);
            setFound({ order, phone });
          }}
        />
      </div>
    );
  }

  function refresh() {
    if (!found) return;
    setRefreshError(null);
    startRefresh(async () => {
      try {
        const result = await lookupOrder(found.order.orderNumber, found.phone);
        if (result.ok) setFound({ order: result.data, phone: found.phone });
        else setRefreshError(result.error);
      } catch {
        setRefreshError("We couldn't reach the shop to refresh this order. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 ref={headingRef} tabIndex={-1} className="type-section text-brand focus:outline-none">
            Order {found.order.orderNumber}
          </h2>
          {found.order.createdAt ? (
            <p className="mt-1 type-secondary text-ink-soft">Placed {formatDateTime(found.order.createdAt)}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={refresh} disabled={isRefreshing}>
            <RefreshCw className={isRefreshing ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
            {isRefreshing ? "Refreshing…" : "Refresh"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setFound(null);
              setRefreshError(null);
            }}
          >
            Track another order
          </Button>
        </div>
      </div>
      {refreshError ? <FormMessage tone="error">{refreshError}</FormMessage> : null}
      <OrderView
        order={found.order}
        phone={found.phone}
        settings={settings}
        variant="tracking"
        onOrderChange={(order) => setFound({ order, phone: found.phone })}
      />
    </div>
  );
}
