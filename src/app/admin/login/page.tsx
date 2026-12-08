import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/brand/logo";
import { Card } from "@/components/ui/card";
import { getAdminSession } from "@/lib/admin/auth";
import { getStoreSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const settings = await getStoreSettings();

  return (
    <main className="flex min-h-dvh items-center justify-center bg-spice-800 px-gutter py-12">
      <Card padding="lg" className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo name={settings.storeName} layout="stacked" size="sm" />
          <h1 className="mt-5 type-section text-ink">Admin sign in</h1>
          <p className="mt-1 type-secondary text-ink-soft">Sign in to manage orders and stock</p>
        </div>
        {/* Part of the static shell, so it works before (or without) JavaScript. */}
        <LoginForm />
        <Suspense fallback={null}>
          <RedirectIfSignedIn />
        </Suspense>
        <p className="mt-4 text-center type-secondary">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center font-semibold text-spice-700 hover:text-spice-800 hover:underline"
          >
            Back to the shop
          </Link>
        </p>
      </Card>
    </main>
  );
}

async function RedirectIfSignedIn() {
  const session = await getAdminSession();
  if (session) redirect("/admin");
  return null;
}
