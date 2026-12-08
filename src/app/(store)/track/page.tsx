import type { Metadata } from "next";
import { Suspense } from "react";
import { PackageSearch } from "lucide-react";
import { TrackOrder } from "@/components/store/order/track-order";
import { getStoreSettings } from "@/lib/catalog";
import { DEMO_STORE, isDemoStore } from "@/lib/demo-mode";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Check the status of your order with your order number and phone number.",
};

export default async function TrackPage() {
  const settings = await getStoreSettings();

  return (
    <div className="page-container py-8 sm:py-12">
      <div className="mx-auto max-w-narrow">
        <header className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-spice-50 text-spice-700 ring-1 ring-spice-200">
            <PackageSearch className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="type-page text-ink">Track your order</h1>
            <p className="mt-2 type-body text-ink-soft">
              Enter the order number from your confirmation and the phone number you used at checkout.
            </p>
          </div>
        </header>
        {isDemoStore(settings) ? (
          <p className="mt-6 rounded-control border border-gold-200 bg-gold-50 px-4 py-3 type-secondary text-gold-900">
            {DEMO_STORE.trackNote}
          </p>
        ) : null}
        <div className="mt-8">
          {/* The order number can come from ?order=, which is only known in the browser. */}
          <Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-sand" aria-hidden="true" />}>
            <TrackOrder settings={settings} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
