import "server-only";
import type { PublicStoreSettings } from "./types";
import { z } from "zod";

// Server-only configuration. Never pass the raw register (including drafts)
// to client components. Each entry requires explicit owner approval.
const text = z.string().trim().min(1);
const approved = z.object({ approved: z.literal(true) });
const support = approved.extend({
  telephone: z.string().regex(/^\+27[1-9]\d{8}$/).optional(),
  email: z.email().optional(),
  hours: text.optional(),
  collectionAddress: text.optional(),
  collectionInstructions: text.optional(),
  coverage: text.optional(),
  turnaround: text.optional(),
});
const product = approved.extend({
  ingredients: text.optional(),
  allergens: text.optional(),
  storage: text.optional(),
  shelfLife: text.optional(),
  sizeGuide: z.array(z.object({ size: text, measurements: text })).min(1).optional(),
  descriptionsBySku: z.record(z.string(), text).optional(),
});
const titles = {
  about: "About Sponono Essentials", contact: "Contact us",
  delivery: "Delivery and collection", faq: "Frequently asked questions",
  returns: "Returns and refunds", privacy: "Privacy policy", terms: "Terms and conditions",
};
const register = z.object({
  hero: z.unknown().optional(),
  support: z.unknown().optional(),
  sections: z.record(z.string(), z.unknown()).optional(),
  products: z.record(z.string(), z.unknown()).optional(),
});

function readRegister() {
  try {
    return register.safeParse(JSON.parse(process.env.STORE_CONTENT_JSON || "{}")).data;
  } catch {
    return undefined;
  }
}
const content = readRegister();
// Owner-approved photo from the same public bucket as the catalogue.
export function heroPhoto() {
  const hero = approved.extend({ path: text, alt: text }).safeParse(content?.hero).data;
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!origin || !hero || !/^[\w-]+(?:\/[\w-]+)*\.(webp|avif|jpe?g|png)$/i.test(hero.path)) return null;
  return { src: new URL("/storage/v1/object/public/product-images/" + hero.path, origin).href, alt: hero.alt };
}

export const contacts = support.safeParse(content?.support).data;
export const sections = Object.entries(titles).flatMap(([id, title]) => {
  const entry = approved.extend({ body: text }).safeParse(content?.sections?.[id]).data;
  return entry ? [{ id, title, body: entry.body }] : [];
});
export function hasContact(s: PublicStoreSettings) {
  return !!(s.whatsappNumber || s.phone || s.email || s.address || sections.some(entry => entry.id === "contact"));
}

export type ProductInfo = z.infer<typeof product>;
export function productInfo(slug: string) {
  return product.safeParse(content?.products?.[slug]).data;
}
