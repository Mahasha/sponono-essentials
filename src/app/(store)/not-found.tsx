import { ButtonLink } from "@/components/ui/button";

export default function StoreNotFound() {
  return (
    <div className="page-container flex flex-col items-center py-24 text-center">
      <p className="font-display text-5xl font-semibold text-spice-700">404</p>
      <h1 className="mt-4 text-2xl font-semibold">We couldn&apos;t find that page</h1>
      <p className="mt-2 max-w-md text-ink-soft">
        The product may have sold out or moved. Have a look at what&apos;s in stock today.
      </p>
      <ButtonLink href="/" className="mt-8">
        Back to the shop
      </ButtonLink>
    </div>
  );
}
