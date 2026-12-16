import type { CatalogVariant, VariantAttributes } from "./types";

const production = "https://sponono-essentials.netlify.app";

function publicOrigin(value?: string) {
  if (!value || !URL.canParse(value)) return production;
  const url = new URL(value);
  const host = url.hostname;
  if (url.protocol !== "https:" || !host.includes(".") || /localhost|^127\.|^0\.0\.|--|\.local$|\.vercel\.app$/i.test(host)) return production;
  return url.origin;
}

export const siteOrigin = publicOrigin(process.env.NEXT_PUBLIC_SITE_URL);

export function productUrl(slug: string, sku?: string) {
  const url = new URL("/products/" + encodeURIComponent(slug), siteOrigin);
  if (sku) url.searchParams.set("variant", sku);
  return url.href;
}

export const vestSlug = "religious-vests";

// Preserve the old stock records for order history. Only explicitly matched
// variants may supply price, stock and options for the replacement.
export function matchesListing(slug: string, attributes: VariantAttributes) {
  if (slug !== vestSlug) return true;
  const print = attributes.pattern || attributes.colour;
  return /^leopard[ -]print$/i.test(print?.trim() ?? "");
}

export function productName({ slug, name }: { slug: string; name: string }) {
  if (slug === vestSlug && name === "Religious Vests") return "Leopard Print Religious Vest";
  return slug === "church-boots" && name === "Boots" ? "Church Boots" : name;
}

export function categoryName(name: string) {
  return name === "Religious Regalia" ? "Church & Religious Wear" : name;
}

export function optionLabel(value: string) {
  return value.replace(/\bX Hot\b/g, "Extra Hot").replace(" + Garlic", " with Garlic");
}

// These specific originals have printed weights and prices. Never substitute
// a different tub, or show a printed price after a catalogue price change.
const tubs: Record<string, string> = {
  Plain: "plain", Mild: "mild", Hot: "hot", "X Hot": "x-hot",
  "Mild + Garlic": "mild-garlic", "Hot + Garlic": "hot-garlic", "X Hot + Garlic": "x-hot-garlic",
};
const atcharPath = "/images/products/mango-atchar/";

export function variantPhoto(url: string | null, attributes: VariantAttributes, price: number) {
  if (url === "/images/products/church-boots/boots.jpg" && attributes.colour !== "Black") return null;
  if (!url?.startsWith(atcharPath)) return url;
  const { weight, flavour } = attributes;
  const file = weight === "20kg" && price === 600 ? "bulk-20kg"
    : weight === "1kg" && price === 50 ? tubs[flavour] : null;
  return file && url === atcharPath + file + ".jpg" ? url : null;
}

export function selectedPhoto(variant: CatalogVariant, base: string | null) {
  return variant.imageUrl ?? variantPhoto(base, variant.attributes, variant.priceZar);
}

// Compare whole packs of the same recipe only, using the current catalogue.
export function bulkValue(selected: CatalogVariant, variants: CatalogVariant[]) {
  const { weight, ...rest } = selected.attributes;
  const kg = Number(/^(\d+(?:\.\d+)?)\s*kg$/i.exec(weight)?.[1]);
  if (!(kg > 1)) return null;
  const single = variants.find(v => v.attributes.weight === "1kg" && v.stockQuantity > 0 &&
    Object.keys(v.attributes).length === Object.keys(selected.attributes).length &&
    Object.entries(rest).every(([key, value]) => v.attributes[key] === value));
  const saving = single && Number.isInteger(kg) ? single.priceZar * kg - selected.priceZar : 0;
  return { kg, perKg: selected.priceZar / kg, saving };
}
