import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CheckoutForm } from "@/components/store/checkout/checkout-form";
import { getStoreSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const settings = await getStoreSettings();

  return (
    <div className="page-container py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-4">
        <ol className="flex flex-wrap items-center gap-1 type-secondary text-ink-soft">
          <li>
            <Link href="/#catalogue" className="inline-flex min-h-11 items-center hover:text-spice-800 hover:underline">
              Shop
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-4" />
          </li>
          <li aria-current="page" className="font-medium text-ink">
            Checkout
          </li>
        </ol>
      </nav>
      <div className="mb-8">
        <h1 className="type-page text-ink">Checkout</h1>
        <p className="mt-2 type-body text-ink-soft">Add your details, choose delivery and how you&apos;d like to pay.</p>
      </div>
      <CheckoutForm settings={settings} />
    </div>
  );
}
