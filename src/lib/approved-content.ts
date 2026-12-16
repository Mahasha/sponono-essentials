import "server-only";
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
export const contacts = support.safeParse(content?.support).data;
export const sections = Object.entries(titles).flatMap(([id, title]) => {
  const entry = approved.extend({ body: text }).safeParse(content?.sections?.[id]).data;
  return entry ? [{ id, title, body: entry.body }] : [];
});
export type ProductInfo = z.infer<typeof product>;
export function productInfo(slug: string) {
  return product.safeParse(content?.products?.[slug]).data;
}
