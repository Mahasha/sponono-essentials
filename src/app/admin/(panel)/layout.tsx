import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminNav, AdminNavLinks } from "@/components/admin/admin-nav";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

// Every page below verifies admin access itself (requireAdmin) inside a
// Suspense boundary; src/proxy.ts sends signed-out visitors to /admin/login.
export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-dvh bg-stone-50">
      <AdminHeader />
      <div className="mx-auto max-w-7xl lg:flex">
        <aside className="sticky top-16 z-20 border-b border-stone-200 bg-stone-50/95 backdrop-blur lg:h-[calc(100dvh-4rem)] lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
          <Suspense fallback={<AdminNavLinks pathname={null} />}>
            <AdminNav />
          </Suspense>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
