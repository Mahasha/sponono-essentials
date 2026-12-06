import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { CartButton } from "./cart-button";

export function SiteHeader({ storeName }: { storeName: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/80">
      <div className="page-container flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label={`${storeName} home`}>
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-spice-700 font-display text-lg font-bold text-gold-300"
          >
            {storeName.charAt(0).toUpperCase()}
          </span>
          <span className="truncate font-display text-lg font-semibold tracking-tight sm:text-xl">{storeName}</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1.5 sm:gap-3">
          <Link
            href="/track"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-ink hover:bg-sand"
          >
            <PackageSearch className="size-5" aria-hidden="true" />
            <span className="hidden sm:inline">Track order</span>
            <span className="sr-only sm:hidden">Track order</span>
          </Link>
          <CartButton />
        </nav>
      </div>
    </header>
  );
}
