"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Menu, MessageCircle, PackageSearch, Search, Truck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { inputClasses } from "@/components/ui/field";
import type { NavCategory } from "@/lib/types";

/** Hamburger menu for small screens: search, categories, tracking and WhatsApp. */
export function MobileNav({
  hasContact,
  categories,
  whatsappNumber,
  freeDeliveryArea,
}: {
  hasContact: boolean;
  categories: NavCategory[];
  whatsappNumber: string | null;
  freeDeliveryArea: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  function search(event: FormEvent) {
    event.preventDefault();
    const term = query.trim();
    setOpen(false);
    router.push(term ? `/?q=${encodeURIComponent(term)}#catalogue` : "/#catalogue");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex size-11 items-center justify-center rounded-control text-ink hover:bg-sand xl:hidden"
        aria-label="Open menu"
        aria-haspopup="dialog"
      >
        <Menu className="size-6" aria-hidden="true" />
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} variant="drawer" title="Menu">
        <div className="space-y-6">
          <form onSubmit={search} role="search" className="relative">
            <label htmlFor="mobile-search" className="sr-only">
              Search products
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-soft"
              aria-hidden="true"
            />
            <input
              id="mobile-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search products"
              autoComplete="off"
              className={inputClasses({ className: "pl-11" })}
            />
          </form>

          <nav aria-label="Categories">
            <p className="type-eyebrow mb-2 text-ink-soft">Shop by category</p>
            <ul className="space-y-1">
              <MenuLink href="/#catalogue" onNavigate={() => setOpen(false)}>
                All products
              </MenuLink>
              {categories.map((category) => (
                <MenuLink
                  key={category.id}
                  href={category.productCount ? `/?category=${category.slug}#catalogue` : "/#school"}
                  onNavigate={() => setOpen(false)}
                >
                  {category.productCount ? category.name : `${category.name} · Coming soon`}
                </MenuLink>
              ))}
            </ul>
          </nav>

          <nav aria-label="Help" className="border-t border-line pt-4">
            <ul className="space-y-1">
              <MenuLink href="/track" onNavigate={() => setOpen(false)} icon={<PackageSearch className="size-5" aria-hidden="true" />}>
                Track your order
              </MenuLink>
              {hasContact && <MenuLink href="/contact" onNavigate={() => setOpen(false)}>Contact us</MenuLink>}
              {whatsappNumber ? (
                <li>
                  <a
                    href={`https://wa.me/${whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center gap-3 rounded-control px-3 font-semibold text-ink hover:bg-sand"
                  >
                    <MessageCircle className="size-5 text-whatsapp" aria-hidden="true" />
                    Chat on WhatsApp
                  </a>
                </li>
              ) : null}
            </ul>
          </nav>

          <p className="flex items-center gap-2 rounded-control bg-sand px-3 py-2.5 type-secondary text-ink-soft">
            <Truck className="size-4 shrink-0 text-accent" aria-hidden="true" />
            Free delivery around {freeDeliveryArea}
          </p>
        </div>
      </Dialog>
    </>
  );
}

function MenuLink({
  href,
  onNavigate,
  icon,
  children,
}: {
  href: string;
  onNavigate: () => void;
  icon?: React.ReactNode;
  children: string;
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onNavigate}
        className="flex min-h-11 items-center gap-3 rounded-control px-3 font-semibold text-ink hover:bg-sand"
      >
        {icon ?? null}
        <span className="flex-1">{children}</span>
        <ChevronRight className="size-4 text-ink-soft" aria-hidden="true" />
      </Link>
    </li>
  );
}
