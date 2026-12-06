import type { Metadata } from "next";
import { TrackOrder } from "@/components/store/order/track-order";
import { getStoreSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Check the status of your order with your order number and phone number.",
};

export default async function TrackPage() {
  const settings = await getStoreSettings();

  return (
    <div className="page-container py-8 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Track your order</h1>
        <p className="mt-2 mb-6 text-ink-soft">
          Enter the order number from your confirmation and the phone number you used at checkout.
        </p>
        <TrackOrder settings={settings} />
      </div>
    </div>
  );
}
