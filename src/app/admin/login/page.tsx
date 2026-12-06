import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminSession } from "@/lib/admin/auth";
import { getStoreSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const settings = await getStoreSettings();

  return (
    <main className="flex min-h-dvh items-center justify-center bg-spice-800 px-4 py-12">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-6 text-center">
          <span
            aria-hidden="true"
            className="mx-auto grid size-12 place-items-center rounded-2xl bg-spice-700 font-display text-2xl font-bold text-gold-300"
          >
            {settings.storeName.charAt(0).toUpperCase()}
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold">{settings.storeName}</h1>
          <p className="text-sm text-ink-soft">Sign in to manage orders and stock</p>
        </div>
        {/* Part of the static shell, so it works before (or without) JavaScript. */}
        <LoginForm />
        <Suspense fallback={null}>
          <RedirectIfSignedIn />
        </Suspense>
        <p className="mt-6 text-center text-sm">
          <Link href="/" className="font-semibold text-spice-800 hover:underline">
            Back to the shop
          </Link>
        </p>
      </div>
    </main>
  );
}

async function RedirectIfSignedIn() {
  const session = await getAdminSession();
  if (session) redirect("/admin");
  return null;
}
