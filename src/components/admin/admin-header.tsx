import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, LogOut } from "lucide-react";
import { signOut } from "@/lib/actions/admin-auth";
import { getAdminSession } from "@/lib/admin/auth";
import { getStoreSettings } from "@/lib/catalog";

export async function AdminHeader() {
  const settings = await getStoreSettings();

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-spice-700 font-display text-lg font-bold text-gold-300"
          >
            {settings.storeName.charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{settings.storeName}</span>
            <span className="block text-xs text-ink-soft">Admin &amp; stock repository</span>
          </span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-ink hover:bg-stone-100"
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">View shop</span>
            <span className="sr-only sm:hidden">View shop</span>
          </Link>
          <Suspense fallback={null}>
            <SignedInUser />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function SignedInUser() {
  const session = await getAdminSession();
  if (!session) return null;

  return (
    <form action={signOut} className="flex items-center gap-2">
      <span className="hidden max-w-48 truncate text-sm text-ink-soft md:inline">{session.email}</span>
      <button
        type="submit"
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-ink hover:bg-stone-100"
      >
        <LogOut className="size-4" aria-hidden="true" />
        <span className="hidden sm:inline">Sign out</span>
        <span className="sr-only sm:hidden">Sign out</span>
      </button>
    </form>
  );
}
