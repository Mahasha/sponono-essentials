import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { cacheLife, cacheTag } from "next/cache";
import { SETTINGS_TAG } from "@/lib/cache-tags";
import { getStoreSettings } from "@/lib/catalog";
import "./globals.css";

const bodyFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const displayFont = Fraunces({
  subsets: ["latin"],
  variable: "--font-display-serif",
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
  };
}

export const viewport: Viewport = {
  themeColor: "#8c3415",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-ZA" className={`${bodyFont.variable} ${displayFont.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
