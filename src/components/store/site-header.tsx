import Link from "next/link";
import { MessageCircle, Search, Store, Truck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";
import type { NavCategory } from "@/lib/types";
import { CartButton } from "./cart-button";
import { MobileNav } from "./mobile-nav";

type HeaderProps = {
  hasContact: boolean;
  days?: string | null;
  storeName: string;
  categories: NavCategory[];
  whatsappNumber: string | null;
  freeDeliveryArea: string;
};

export function SiteHeader({ hasContact, days, storeName, categories, whatsappNumber, freeDeliveryArea }: HeaderProps) {
  return (
    // The whole header is sticky (a sticky child could only stick inside the header's own box).
    // From md it sticks 2.25rem above the top, so the h-9 utility bar scrolls away and the main bar stays.
    <header className="sticky top-0 z-30 md:-top-9">
      {/* Utility bar: delivery and collection. */}
      <div className="surface-inverse hidden bg-brand text-cream md:block">
        <Container className="flex h-9 items-center justify-between gap-4 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <Truck className="size-4 text-gold-300" aria-hidden="true" />
            Free delivery around {freeDeliveryArea}{days && ` · ${days}`}
          </p>
          <p className="flex items-center gap-2 font-medium">
            <Store className="size-4 text-gold-300" aria-hidden="true" />
            Collection available in {freeDeliveryArea}
          </p>
        </Container>
      </div>

      {/* Main bar: stays on screen while scrolling. */}
      <div className="border-b border-line bg-cream">
        <Container className="flex h-header items-center justify-between gap-1 sm:gap-4">
          <Link href="/" className="inline-flex min-h-11 min-w-0 items-center rounded-control">
            <Logo name={storeName} size="sm" />
            <span className="sr-only"> home</span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 xl:flex">
            <NavLink href="/#catalogue">Shop</NavLink>
            {categories.map((category) => (
              <NavLink key={category.id} href={category.productCount ? `/?category=${category.slug}#catalogue` : "/#school"}>
                {category.productCount ? (category.slug === "religious-regalia" ? "Church Wear" : category.name) : "School · Coming soon"}
              </NavLink>
            ))}
            <NavLink href="/track">Track order</NavLink>
            {hasContact && <NavLink href="/contact">Contact</NavLink>}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {whatsappNumber ? (
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden min-h-11 items-center gap-2 rounded-control sm:flex sm:px-2.5 text-sm font-semibold text-whatsapp hover:bg-sand"
                aria-label="Chat on WhatsApp"
              >
                <MessageCircle className="size-5" aria-hidden="true" />
                <span className="hidden 2xl:inline">WhatsApp</span>
              </a>
            ) : null}
            <Link
              href="/#catalogue-search"
              className="inline-flex size-11 items-center justify-center rounded-control text-ink hover:bg-sand"
              aria-label="Search products"
            >
              <Search className="size-5" aria-hidden="true" />
            </Link>
            <CartButton />
            <MobileNav hasContact={hasContact} categories={categories} whatsappNumber={whatsappNumber} freeDeliveryArea={freeDeliveryArea} />
          </div>
        </Container>
      </div>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center rounded-control px-2 text-sm font-semibold text-accent transition-colors hover:bg-sand hover:text-accent"
    >
      {children}
    </Link>
  );
}
