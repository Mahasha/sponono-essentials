import { CartDrawer } from "@/components/store/cart-drawer";
import { CartProvider } from "@/components/store/cart-provider";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";
import { getStoreSettings } from "@/lib/catalog";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const settings = await getStoreSettings();

  return (
    <CartProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <SiteHeader storeName={settings.storeName} />
      <main id="main" className="min-h-[60dvh]">
        {children}
      </main>
      <SiteFooter settings={settings} />
      <CartDrawer freeDeliveryArea={settings.freeDeliveryArea} />
    </CartProvider>
  );
}
