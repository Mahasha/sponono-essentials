import type { MetadataRoute } from "next";
import { getStoreSettings } from "@/lib/catalog";
import { indexable } from "@/lib/indexing";
import { siteOrigin } from "@/lib/storefront";

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (!indexable(await getStoreSettings())) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/checkout", "/track", "/orders", "/design-system"] },
    sitemap: siteOrigin + "/sitemap.xml",
  };
}
