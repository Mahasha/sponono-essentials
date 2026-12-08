import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, LogOut } from "lucide-react";
import { BrandEmblem } from "@/components/brand/brand-emblem";
import { Logo } from "@/components/brand/logo";
import { signOut } from "@/lib/actions/admin-auth";
import { getAdminSession } from "@/lib/admin/auth";
import { getStoreSettings } from "@/lib/catalog";
import { MobileTabBar, MobileTabBarView, SidebarLinks, SidebarNav } from "./admin-nav";

// Admin shell pieces. The store name comes from cached settings, so these
// render in the static shell; anything per-admin (email, sign out, the active
// link) sits in its own Suspense boundary.

/** Desktop: full-height Spice Brown sidebar with the logo, navigation, View shop and Sign out. */
export async function AdminSidebar() {
  const settings = await getStoreSettings();

  return (
    <aside className="surface-inverse sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-spice-900 text-cream lg:flex">
      <Link href="/admin" className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <Logo name={settings.storeName} size="sm" tone="inverse" />
        <span className="ml-auto rounded-full bg-gold-400 px-2 py-0.5 text-xs font-bold text-ink">Admin</span>
      </Link>
      <Suspense fallback={<SidebarLinks pathname={null} />}>
        <SidebarNav />
      </Suspense>
      <div className="space-y-1 border-t border-white/10 p-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center gap-3 rounded-control px-3 type-label text-cream/80 transition-colors hover:bg-white/6 hover:text-white"
        >
          <ExternalLink className="size-5 text-cream/70" aria-hidden="true" />
          View shop
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        <Suspense fallback={null}>
          <SidebarUser />
        </Suspense>
      </div>
    </aside>
  );
}

async function SidebarUser() {
  const session = await getAdminSession();
  if (!session) return null;

  return (
    <form action={signOut}>
      {session.email ? (
        <p className="truncate px-3 pt-2 pb-1 type-secondary text-cream/60" title={session.email}>
          {session.email}
        </p>
      ) : null}
      <button
        type="submit"
        className="flex min-h-11 w-full items-center gap-3 rounded-control px-3 type-label text-cream/80 transition-colors hover:bg-white/6 hover:text-white"
      >
        <LogOut className="size-5 text-cream/70" aria-hidden="true" />
        Sign out
      </button>
    </form>
  );
}

/** Phones and tablets: slim top bar with the emblem, store name and a View shop link. */
export async function AdminMobileHeader() {
  const settings = await getStoreSettings();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-white/95 px-gutter backdrop-blur sm:px-gutter-wide lg:hidden">
      <Link href="/admin" className="flex min-w-0 items-center gap-2">
        <BrandEmblem className="size-8 shrink-0" />
        <span className="truncate type-label text-ink">{settings.storeName}</span>
        <span className="shrink-0 rounded-full bg-spice-700 px-2 py-0.5 text-xs font-bold text-white">Admin</span>
      </Link>
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-2.5 type-secondary font-semibold text-ink hover:bg-sand"
      >
        <ExternalLink className="size-4" aria-hidden="true" />
        Shop
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </header>
  );
}

/** Bottom tab bar with the signed-in admin's email for the More sheet. */
export function AdminMobileNav() {
  return (
    <Suspense fallback={<MobileTabBarView pathname={null} email={null} />}>
      <MobileNavWithUser />
    </Suspense>
  );
}

async function MobileNavWithUser() {
  const session = await getAdminSession();
  return <MobileTabBar email={session?.email ?? null} />;
}
