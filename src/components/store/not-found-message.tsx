import { PackageSearch, ShoppingBag } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

/** "Page not found" message shared by the shop's 404 pages (inside and outside the shop layout). */
export function NotFoundMessage({ title, description }: { title: string; description: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center text-center">
      <p className="type-eyebrow text-spice-700">Error 404</p>
      <h1 className="mt-2 type-page text-ink">{title}</h1>
      <p className="mt-3 type-body text-ink-soft">{description}</p>
      {/* Full-width, stacked buttons on phones; side by side from sm. */}
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:justify-center">
        <ButtonLink href="/" size="lg" className="w-full sm:w-auto">
          <ShoppingBag className="size-5" aria-hidden="true" />
          Back to the shop
        </ButtonLink>
        <ButtonLink href="/track" variant="secondary" size="lg" className="w-full sm:w-auto">
          <PackageSearch className="size-5" aria-hidden="true" />
          Track an order
        </ButtonLink>
      </div>
    </div>
  );
}
