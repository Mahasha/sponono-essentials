import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/checkout/checkout-form";
import { getStoreSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const settings = await getStoreSettings();

  return (
    <div className="page-container py-8 sm:py-10">
      <h1 className="mb-6 font-display text-3xl font-semibold tracking-tight">Checkout</h1>
      <CheckoutForm settings={settings} />
    </div>
  );
}
