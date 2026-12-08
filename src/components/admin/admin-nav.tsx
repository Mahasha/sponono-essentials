"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Tags,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Dialog } from "@/components/ui/dialog";
import { signOut } from "@/lib/actions/admin-auth";

type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/stock", label: "Stock", icon: Boxes },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

// Phones: the four daily tasks get a tab; the rest live under "More".
const TAB_ITEMS = NAV_ITEMS.slice(0, 4);
const MORE_ITEMS = NAV_ITEMS.slice(4);

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop sidebar links. `pathname` is null in the prerendered fallback (nothing highlighted). */
export function SidebarLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
      <ul className="space-y-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-11 items-center gap-3 rounded-control px-3 type-label transition-colors",
                  active ? "bg-white/12 text-white" : "text-cream/80 hover:bg-white/6 hover:text-white",
                )}
              >
                {active ? (
                  <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-full bg-gold-400" />
                ) : null}
                <Icon className={cn("size-5", active ? "text-gold-400" : "text-cream/70")} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SidebarNav() {
  return <SidebarLinks pathname={usePathname()} />;
}

/**
 * Bottom tab bar for phones (Dashboard, Orders, Stock, Products, More).
 * "More" opens a sheet with Categories, Settings, View shop and Sign out.
 */
export function MobileTabBarView({ pathname, email }: { pathname: string | null; email: string | null }) {
  const [open, setOpen] = useState(false);
  const moreActive = MORE_ITEMS.some((item) => isActive(pathname, item.href));

  const tabClass = (active: boolean) =>
    cn(
      "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors",
      active ? "text-spice-700" : "text-ink-soft hover:text-ink",
    );

  return (
    <>
      {/* The bottom padding also makes room for a host's bottom overlay (e.g. a "Powered by"
          badge), so the badge sits below the tabs instead of on top of them. */}
      <nav
        aria-label="Admin"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[max(env(safe-area-inset-bottom),var(--bottom-overlay-height))] shadow-overlay backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {TAB_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={tabClass(active)}>
                  <span
                    className={cn(
                      "grid h-7 w-12 place-items-center rounded-full transition-colors",
                      active && "bg-spice-50 ring-1 ring-spice-200",
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={open}
              className={tabClass(moreActive)}
            >
              <span
                className={cn(
                  "grid h-7 w-12 place-items-center rounded-full transition-colors",
                  moreActive && "bg-spice-50 ring-1 ring-spice-200",
                )}
              >
                <Menu className="size-5" aria-hidden="true" />
              </span>
              More
            </button>
          </li>
        </ul>
      </nav>

      <Dialog open={open} onClose={() => setOpen(false)} variant="drawer" title="More">
        <div className="space-y-6">
          <ul className="space-y-1">
            {MORE_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-12 items-center gap-3 rounded-control px-3 type-label",
                      active ? "bg-spice-50 text-spice-800 ring-1 ring-spice-200" : "text-ink hover:bg-sand",
                    )}
                  >
                    <Icon className="size-5 text-spice-700" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
            <li>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 items-center gap-3 rounded-control px-3 type-label text-ink hover:bg-sand"
              >
                <ExternalLink className="size-5 text-spice-700" aria-hidden="true" />
                View shop
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          </ul>

          {email ? (
            <form action={signOut} className="space-y-3 border-t border-line pt-5">
              <p className="type-secondary text-ink-soft">
                Signed in as <span className="font-semibold break-all text-ink">{email}</span>
              </p>
              <Button type="submit" variant="secondary" fullWidth>
                <LogOut className="size-4" aria-hidden="true" />
                Sign out
              </Button>
            </form>
          ) : null}
        </div>
      </Dialog>
    </>
  );
}

export function MobileTabBar({ email }: { email: string | null }) {
  return <MobileTabBarView pathname={usePathname()} email={email} />;
}
