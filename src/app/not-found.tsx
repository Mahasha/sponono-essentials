import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { NotFoundMessage } from "@/components/store/not-found-message";
import { getStoreSettings } from "@/lib/catalog";

export const metadata = { title: "Page not found" };

// Unknown URLs render here, outside the shop layout, so the page carries its own logo bar.
export default async function NotFound() {
  const settings = await getStoreSettings();
  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <header className="border-b border-line">
        <div className="page-container flex h-header items-center">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-control" aria-label={`${settings.storeName} home`}>
            <Logo name={settings.storeName} size="sm" />
          </Link>
        </div>
      </header>
      <main id="main" className="flex flex-1 items-center py-section">
        <div className="page-container">
          <NotFoundMessage title="Page not found" description="The page you're looking for doesn't exist or has moved." />
        </div>
      </main>
    </div>
  );
}
