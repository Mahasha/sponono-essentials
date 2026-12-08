import type { Metadata } from "next";
import { AdminMobileHeader, AdminMobileNav, AdminSidebar } from "@/components/admin/admin-header";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

// Every page below verifies admin access itself (requireAdmin) inside a
// Suspense boundary; src/proxy.ts sends signed-out visitors to /admin/login.
export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-dvh bg-cream lg:flex">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminMobileHeader />
        {/* Bottom padding on phones clears the tab bar; both grow by a host's bottom overlay. */}
        <main
          id="main"
          className="flex-1 px-gutter pt-5 pb-[calc(7rem+var(--bottom-overlay-height))] sm:px-gutter-wide lg:px-8 lg:pt-8 lg:pb-[calc(2.5rem+var(--bottom-overlay-height))]"
        >
          <div className="mx-auto w-full max-w-page">{children}</div>
        </main>
      </div>
      <AdminMobileNav />
    </div>
  );
}
