import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { siteOrigin } from "@/lib/storefront";
import { BottomOverlayWatcher } from "@/components/ui/bottom-overlay-watcher";
import { getStoreSettings } from "@/lib/catalog";
import { isDemoStore } from "@/lib/demo-mode";
import "./globals.css";

// Brand typefaces (variable fonts, self-hosted by next/font). The metric-matched
// fallbacks next/font generates keep layout shift low while the fonts load.
// DM Sans: body text, navigation, buttons, forms and the admin interface.
const bodyFont = localFont({
  src: "../assets/fonts/dm-sans-latin-wght-normal.woff2",
  weight: "100 1000",
  variable: "--font-body",
  display: "swap",
});

// Lora: headings and editorial text.
const headingFont = localFont({
  src: "../assets/fonts/lora-latin-wght-normal.woff2",
  weight: "400 700",
  adjustFontFallback: "Times New Roman",
  variable: "--font-heading",
  display: "swap",
});

// Store name and tagline come from the database (store_settings).
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  return {
    metadataBase: new URL(siteOrigin),
    title: { default: settings.storeName, template: `%s | ${settings.storeName}` },
    description: settings.tagline ?? `Shop ${settings.storeName} online.`,
    applicationName: settings.storeName,
    openGraph: {
      siteName: settings.storeName,
      type: "website",
      locale: "en_ZA",
    },
    // A demo store's sample prices shouldn't turn up in search results.
    ...(isDemoStore(settings) ? { robots: { index: false, follow: false } } : {}),
  };
}

export const viewport: Viewport = {
  // Warm Cream (--color-cream), so the phone's browser bar matches the header.
  themeColor: "#fff8ee",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-ZA" className={`${bodyFont.variable} ${headingFont.variable}`}>
      <body className="min-h-dvh antialiased">
        {children}
        <BottomOverlayWatcher />
      </body>
    </html>
  );
}
