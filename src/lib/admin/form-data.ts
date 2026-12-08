import "server-only";

/** Trimmed string value from FormData ("" when missing). */
export function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** Checkbox value from FormData. */
export function formBoolean(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

// The shop's own product photos, deployed with the site (public/images/products).
const SHOP_PHOTO = /^\/images\/products\/[a-z0-9-]+\/[a-z0-9-]+\.(?:jpe?g|png|webp)$/;

/**
 * Product images are either the shop's own photos or uploads in this project's
 * public `product-images` bucket, never other sites' images.
 */
export function isProductImageUrl(url: string): boolean {
  if (SHOP_PHOTO.test(url)) return true;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  if (!base) return false;
  return url.startsWith(`${base}/storage/v1/object/public/product-images/`);
}
