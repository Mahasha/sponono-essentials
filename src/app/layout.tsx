import type { Metadata, Viewport } from "next";
import { DM_Sans, Lora } from "next/font/google";
import { cacheLife, cacheTag } from "next/cache";
import { BottomOverlayWatcher } from "@/components/ui/bottom-overlay-watcher";
import { SETTINGS_TAG } from "@/lib/cache-tags";
import { getStoreSettings } from "@/lib/catalog";
import { isDemoStore } from "@/lib/demo-mode";
import "./globals.css";

// Brand typefaces (variable fonts, self-hosted by next/font). The metric-matched
// fallbacks next/font generates keep layout shift low while the fonts load.
// DM Sans: body text, navigation, buttons, forms and the admin interface.
const bodyFont = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

// Lora: headings and editorial text.
const headingFont = Lora({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

// Store name and tagline come from the database (store_settings).
export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");

  const settings = await getStoreSettings();
  return {
    metadataBase: siteUrl ? new URL(siteUrl) : undefined,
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
