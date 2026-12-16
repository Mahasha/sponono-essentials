import type { Metadata } from "next";
import { Suspense } from "react";
import { PackageSearch } from "lucide-react";
import { sections } from "@/lib/approved-content";
import { TrackOrder } from "@/components/store/order/track-order";
import { getStoreSettings } from "@/lib/catalog";
import { DEMO_STORE, isDemoStore } from "@/lib/demo-mode";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Check the status of your order with your order number and phone number.",
};

export default async function TrackPage() {
  const settings = await getStoreSettings();

  const demo = isDemoStore(settings);
  const privacy = sections.find(section => section.id === "privacy");
  return (
    <div className="page-container py-8 sm:py-12">
      <div className="mx-auto max-w-narrow">
        <header className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-spice-50 text-spice-700 ring-1 ring-spice-200">
            <PackageSearch className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="type-page text-ink">Track your order</h1>
            {!demo && <p className="mt-2 type-body text-ink-soft">
              Enter the order number from your confirmation and the phone number you used at checkout.
            </p>}
          </div>
        </header>
        <a href="/privacy" className="mt-4 inline-block underline">Privacy policy</a>
        {demo ? (
          <p className="mt-6 rounded-control border border-gold-200 bg-gold-50 px-4 py-3 type-secondary text-gold-900">
            {DEMO_STORE.trackNote}
          </p>
        ) : (
        <div className="mt-8">
          {privacy && (
            <details className="mb-4 type-secondary">
              <summary className="cursor-pointer py-3 font-semibold">{privacy.title}</summary>
              <p className="whitespace-pre-line">{privacy.body}</p>
            </details>
          )}
          {/* The order number can come from ?order=, which is only known in the browser. */}
          <Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-sand" aria-hidden="true" />}>
            <TrackOrder settings={settings} />
          </Suspense>
        </div>
        )}
      </div>
    </div>
  );
}
