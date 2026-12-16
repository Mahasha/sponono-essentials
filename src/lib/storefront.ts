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
  if (slug === "mango-atchar" && ["20kg", "50kg"].includes(attributes.weight)) {
    return attributes.flavour === "Plain";
  }
  if (slug !== vestSlug) return true;
  const print = attributes.pattern || attributes.colour;
  return /^leopard[ -]print$/i.test(print?.trim() ?? "");
}

export const mabeleSlug = "boyne-mabele-maize-meal";

export function productName({ slug, name }: { slug: string; name: string }) {
  if (slug === mabeleSlug && name === "Boyne Roller Mills Mabele Maize Meal") return "Boyne Roller Mills Mabele Fine";
  if (slug === vestSlug && name === "Religious Vests") return "Leopard Print Religious Vest";
  return slug === "church-boots" && name === "Boots" ? "Church Boots" : name;
}

export function categoryName(name: string) {
  return name === "Religious Regalia" ? "Church & Religious Wear" : name;
}

export function optionLabel(value: string) {
  return value.replace(/\bX Hot\b/g, "Extra Hot").replace(" + Garlic", " with Garlic");
}

const coatRange = "/images/products/religious-dust-coats/colour-range.jpg";
const boots = "/images/products/church-boots/boots.jpg";
const tubs: Record<string, string> = {
  Plain: "plain", Mild: "mild", Hot: "hot", "X Hot": "x-hot",
  "Mild + Garlic": "mild-garlic", "Hot + Garlic": "hot-garlic", "X Hot + Garlic": "x-hot-garlic",
};

// The old catalogue is for demonstration only. Uploaded replacements take precedence.
// The old 20kg bag says Hot. Neither plain bulk pack has a matching photo.
export function cataloguePhoto(demo: boolean, slug: string, attributes: VariantAttributes, price: number) {
  if (!demo) return null;
  if (slug === "mango-atchar" && attributes.weight === "1kg" && price === 50) {
    const file = tubs[attributes.flavour];
    return typeof file === "string" ? `/images/products/mango-atchar/${file}.jpg` : null;
  }
  if (slug === mabeleSlug && ["2kg", "5kg", "10kg", "12.5kg"].includes(attributes.weight)) {
    return `/images/products/${slug}/fine-${attributes.weight.replace(".", "-")}.jpg`;
  }
  return null;
}

export function stylePhoto(demo: boolean, slug: string) {
  if (!demo) return null;
  if (slug === "church-boots") return boots;
  return slug === "religious-dust-coats" ? coatRange : null;
}

export function referenceNote(url: string | null) {
  if (url === boots) return "Style example only · Colour differs";
  if (url === coatRange) return "Previous colour range · Examples only";
  return null;
}

// Filter demo originals before using database paths or restoring a saved cart.
// Replacement photos uploaded through the admin use Supabase Storage URLs.
export function storefrontPhoto(url: string | null) {
  if (url && [coatRange, "/images/products/religious-dust-coats/red.jpg"].includes(url)) return null;
  if (url && /^\/images\/products\/(mango-atchar|boyne-mabele-maize-meal|church-boots)\//.test(url)) return null;
  return url;
}

export function selectedPhoto(variant: CatalogVariant, base: string | null) {
  return variant.imageUrl ?? base;
}

export function galleryLabel(matches: CatalogVariant[]) {
  if (!matches.length) return "";
  const attributes = matches[0].attributes;
  // Shared photos describe only the options common to every matching SKU.
  const keys = ["flavour", ...Object.keys(attributes).filter(k => k !== "flavour" && k !== "weight"), "weight"];
  return keys.filter(k => attributes[k] && matches.every(v => v.attributes[k] === attributes[k]))
    .map(k => optionLabel(attributes[k])).join(", ");
}

export function pricePerKg(weight: string, price: number) {
  const match = /^(\d+(?:\.\d+)?)\s*(kg|g)$/i.exec(weight.trim());
  if (!match || !Number(match[1])) return null;
  const kg = Number(match[1]) / (match[2].toLowerCase() === "g" ? 1000 : 1);
  return price / kg;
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
