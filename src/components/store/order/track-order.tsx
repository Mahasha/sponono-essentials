"use client";

import { RefreshCw } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { lookupOrder } from "@/lib/actions/storefront";
import type { RememberedOrder } from "@/lib/cart/order-session";
import type { PublicStoreSettings } from "@/lib/types";
import { OrderLookupForm } from "./order-lookup-form";
import { OrderView } from "./order-view";

export function TrackOrder({ settings }: { settings: PublicStoreSettings }) {
  const [found, setFound] = useState<RememberedOrder | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  if (!found) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <OrderLookupForm onFound={(order, phone) => setFound({ order, phone })} />
      </div>
    );
  }

  function refresh() {
    if (!found) return;
    setRefreshError(null);
    startRefresh(async () => {
      const result = await lookupOrder(found.order.orderNumber, found.phone);
      if (result.ok) setFound({ order: result.data, phone: found.phone });
      else setRefreshError(result.error);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold">Order {found.order.orderNumber}</h2>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={refresh} disabled={isRefreshing}>
            <RefreshCw className={isRefreshing ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
            Refresh
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setFound(null)}>
            Track another order
          </Button>
        </div>
      </div>
      {refreshError ? <FormMessage tone="error">{refreshError}</FormMessage> : null}
      <OrderView
        order={found.order}
        phone={found.phone}
        settings={settings}
        onOrderChange={(order) => setFound({ order, phone: found.phone })}
      />
    </div>
  );
}
