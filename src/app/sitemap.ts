import { sections } from "@/lib/approved-content";
import type { MetadataRoute } from "next";
import { getStoreSettings, getActiveProductSlugs } from "@/lib/catalog";
import { indexable } from "@/lib/indexing";
import { siteOrigin } from "@/lib/storefront";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexable(await getStoreSettings())) return [];
  const pages = sections.filter(s => ["privacy", "returns", "terms", "contact"].includes(s.id));
  return ["/", ...pages.map(s => "/" + s.id), ...(await getActiveProductSlugs()).map(s => "/products/" + s)]
    .map(path => ({ url: siteOrigin + path }));
}
