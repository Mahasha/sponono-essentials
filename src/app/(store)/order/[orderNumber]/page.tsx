import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderConfirmation } from "@/components/store/order/order-confirmation";
import { getStoreSettings } from "@/lib/catalog";
import { normalizeOrderNumber } from "@/lib/orders";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false },
};

export default function OrderPage({ params }: PageProps<"/order/[orderNumber]">) {
  return (
    <div className="page-container py-8 sm:py-12">
      <div className="mx-auto max-w-narrow">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-sand" aria-hidden="true" />}>
          <OrderLoader params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function OrderLoader({ params }: Pick<PageProps<"/order/[orderNumber]">, "params">) {
  const [{ orderNumber }, settings] = await Promise.all([params, getStoreSettings()]);
  return <OrderConfirmation orderNumber={normalizeOrderNumber(orderNumber)} settings={settings} />;
}
