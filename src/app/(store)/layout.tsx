import { CustomerCare } from "@/components/store/customer-care";
import { CartDrawer } from "@/components/store/cart-drawer";
import { CartProvider } from "@/components/store/cart-provider";
import { DemoStoreBanner } from "@/components/store/demo-store-banner";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";
import { getNavCategories, getStoreSettings } from "@/lib/catalog";
import { isDemoStore } from "@/lib/demo-mode";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const [settings, categories] = await Promise.all([getStoreSettings(), getNavCategories()]);
  const demo = isDemoStore(settings);

  return (
    <CartProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <SiteHeader
        storeName={settings.storeName}
        categories={categories}
        whatsappNumber={settings.whatsappNumber}
        freeDeliveryArea={settings.freeDeliveryArea}
      />
      {demo ? <DemoStoreBanner /> : null}
      <main id="main" className="min-h-[60dvh]">
        {children}
      </main>
      <CustomerCare whatsapp={settings.whatsappNumber} />
      <SiteFooter settings={settings} categories={categories} />
      <CartDrawer freeDeliveryArea={settings.freeDeliveryArea} demoMode={demo} />
    </CartProvider>
  );
}
