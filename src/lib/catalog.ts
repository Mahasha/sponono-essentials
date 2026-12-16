import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CATALOG_TAG, SETTINGS_TAG } from "./cache-tags";
import { cataloguePhoto, stylePhoto, categoryName, matchesListing, optionLabel, productName, storefrontPhoto, vestSlug } from "./storefront";
import { optionSummary, priceRange, productAvailability } from "./product-facts";
import { createPublicClient } from "./supabase/public";
import type { Tables } from "./supabase/database.types";
import type {
  Catalog,
  CatalogCategory,
  CatalogVariant,
  NavCategory,
  ProductDetail,
  ProductSummary,
  PublicStoreSettings,
} from "./types";
import { resolveAttributeKeys, toVariantAttributes } from "./variants";

// Public, cacheable reads for the storefront. Each function is cached with
// `'use cache'` and tagged, and admin Server Actions call updateTag() after
// changes, so pages stay fast without showing stale prices or stock.

// Keep temporarily withdrawn listings in admin and historical orders.
const hiddenProducts = new Set([vestSlug]);

function categoryDescription(slug: string, description: string | null) {
  if (slug === "food-groceries" && description === "Pantry staples, home-style atchar and maize meal.") {
    return "Mango atchar and fine mabele.";
  }
  return slug === "religious-regalia" && hiddenProducts.has(vestSlug) && /\bvests?\b/i.test(description ?? "")
    ? "Dust coats and boots for church."
    : description;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// The starter descriptions include manufacturing and material claims that
// have not been verified. Keep owner edits intact, even with similar wording.
const starterDescriptions = new Map([
  ["Home-style mango atchar made in small batches with sunflower oil and our own spice blend. Choose your heat, from Plain to X Hot + Garlic, in household and bulk sizes.", "Choose a flavour and pack weight for your mango atchar."],
  ["Stone-ground mabele (sorghum) maize meal from Boyne Roller Mills. Perfect for soft porridge, ting and traditional pap.", "Compare the available pack weights and prices below."],
  ["Durable, easy-care dust coats for church services and gatherings. Available per denomination and size.", "Choose your colour and size."],
  ["Durable, easy-care dust coats for church services and gatherings. Available in khaki, green, blue, white and red, sizes S to XXL.", "Choose your colour and size."],
  ["Comfortable cotton-blend church vests with a neat finish.", "Sleeveless religious vest with a black scoop neckline and a brown, black and white leopard print."],
  ["Polished leather-look church boots with a cushioned sole for long services.", "Choose a colour and UK shoe size."],
]);

const DEFAULT_SETTINGS: PublicStoreSettings = {
  storeName: "Sponono Essentials",
  tagline: null,
  whatsappNumber: null,
  freeDeliveryArea: "Ermelo",
  defaultLowStockThreshold: 5,
  eft: false,
  demoMode: true,
};

function toPublicSettings(row: Pick<Tables<"store_settings">, "id" | "phone" | "email" | "physical_address" | "business_hours" | "delivery_days" | "delivery_options" | "default_low_stock_threshold" | "demo_mode" | "eft_enabled" | "free_delivery_area" | "store_name" | "tagline" | "whatsapp_number"> | null): PublicStoreSettings {
  if (!row) return DEFAULT_SETTINGS;
  // A database without the demo_mode column yet counts as a demo store (the safe side).
  const demoMode = row.demo_mode ?? true;
  return {
    storeName: row.store_name,
    phone: row.phone, email: row.email, address: row.physical_address,
    hours: row.business_hours, days: row.delivery_days,
    deliveryTitles: Object.fromEntries(Object.entries(row.delivery_options ?? {})
      .filter(([, title]) => typeof title === "string" && title.trim())) ,
    tagline: row.tagline,
    whatsappNumber: row.whatsapp_number,
    freeDeliveryArea: row.free_delivery_area,
    defaultLowStockThreshold: row.default_low_stock_threshold,
    eft: row.eft_enabled && !demoMode,
    demoMode,
  };
}

export async function getStoreSettings(): Promise<PublicStoreSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");

  const supabase = createPublicClient();
  const fields = "id,phone,email,physical_address,business_hours,delivery_days,delivery_options,default_low_stock_threshold,demo_mode,free_delivery_area,store_name,tagline,whatsapp_number";
  const { data, error } = await supabase.from("store_settings").select(`${fields},eft_enabled`).eq("id", 1).maybeSingle();
  // During a staged rollout, old schemas have no EFT eligibility flag.
  // Never fetch bank fields. Keep checkout disabled until the migration lands.
  if (error?.code === "42703" && error.message.includes("eft_enabled")) {
    const previous = await supabase.from("store_settings").select(fields).eq("id", 1).maybeSingle();
    if (previous.error) throw new Error(previous.error.message);
    if (!previous.data) return DEFAULT_SETTINGS;
    const contact = process.env.NEXT_PUBLIC_DEMO_WHATSAPP;
    return toPublicSettings({
      ...previous.data,
      demo_mode: true,
      eft_enabled: false,
      whatsapp_number: previous.data.whatsapp_number ?? (contact && /^27[1-9]\d{8}$/.test(contact) ? contact : null),
    });
  }
  if (error) throw new Error(`Could not load store settings: ${error.message}`);
  return toPublicSettings(data);
}

export async function getCatalog(): Promise<Catalog> {
  "use cache";
  // Settings too: the default low-stock threshold decides "Low Stock" on the cards.
  cacheTag(CATALOG_TAG, SETTINGS_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });

  const supabase = createPublicClient();
  const [categoriesResult, productsResult, settings] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, description")
      .eq("is_active", true)
      .order("display_order")
      .order("name"),
    supabase
      .from("products")
      .select(
        "id, name, slug, search_keywords, base_image_url, category_id, attribute_keys, categories!inner(name, is_active), product_variants(label, attributes, price_zar, stock_quantity, low_stock_threshold, image_url, display_order, is_active)",
      )
      .eq("is_active", true)
      .eq("categories.is_active", true)
      .eq("product_variants.is_active", true)
      .order("name"),
    getStoreSettings(),
  ]);

  if (categoriesResult.error) {
    throw new Error(`Could not load categories: ${categoriesResult.error.message}`);
  }
  if (productsResult.error) {
    throw new Error(`Could not load products: ${productsResult.error.message}`);
  }

  for (const category of categoriesResult.data) {
    category.name = categoryName(category.name);
    category.description = categoryDescription(category.slug, category.description);
  }
  const products: ProductSummary[] = [];
  for (const product of productsResult.data) {
    if (hiddenProducts.has(product.slug)) continue;
    const variants = [...product.product_variants]
      .filter((variant) => variant.is_active && matchesListing(product.slug, toVariantAttributes(variant.attributes)))
      .sort((a, b) => a.display_order - b.display_order);
    if (variants.length === 0 && product.slug !== vestSlug) continue;

    const searchParts = [productName(product), product.categories.name, categoryName(product.categories.name)];
    searchParts.push(...product.search_keywords);
    for (const variant of variants) {
      searchParts.push(variant.label, optionLabel(variant.label), ...Object.values(toVariantAttributes(variant.attributes)));
    }

    const facts = variants.map((variant) => ({
      attributes: toVariantAttributes(variant.attributes),
      priceZar: Number(variant.price_zar),
      stockQuantity: variant.stock_quantity,
      lowStockThreshold: variant.low_stock_threshold ?? settings.defaultLowStockThreshold,
    }));
    const available = facts.filter(v => v.stockQuantity > 0);
    const prices = facts.length ? priceRange(available.length ? available : facts) : null;
    const photos = variants.map((v, i) => storefrontPhoto(v.image_url) ?? storefrontPhoto(product.base_image_url)
      ?? cataloguePhoto(settings.demoMode, product.slug, facts[i].attributes, facts[i].priceZar)
      ?? stylePhoto(settings.demoMode, product.slug));

    products.push({
      id: product.id,
      name: productName(product),
      slug: product.slug,
      categoryId: product.category_id,
      categoryName: categoryName(product.categories.name),
      imageUrl: !variants.length ? storefrontPhoto(product.base_image_url) : photos.find((url, i) => url && facts[i].priceZar === prices?.min && (!available.length || facts[i].stockQuantity > 0)) ?? null,
      fromPrice: prices?.min ?? null,
      maxPrice: prices?.max ?? null,
      variantCount: variants.length,
      inStock: variants.some((variant) => variant.stock_quantity > 0),
      availability: productAvailability(facts).status,
      optionSummary: optionSummary(resolveAttributeKeys(product.attribute_keys, facts), facts)
        .map(label => product.slug === "mango-atchar" && label.includes("flavour") ? label + " in 1kg" : label),
      searchText: searchParts.join(" ").toLowerCase(),
    });
  }

  // Only show categories that currently have something to buy.
  const categories: CatalogCategory[] = categoriesResult.data.filter((category) =>
    products.some((product) => product.categoryId === category.id),
  );

  // Every active category, including ones without products yet, for navigation.
  return { categories, products, allCategories: categoriesResult.data };
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheTag(CATALOG_TAG, SETTINGS_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });

  if (hiddenProducts.has(slug) || !SLUG_PATTERN.test(slug) || slug.length > 120) return null;

  const supabase = createPublicClient();
  const [productResult, settings] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, slug, description, ingredients, allergens, shelf_life, base_image_url, attribute_keys, categories!inner(id, name, slug, description, is_active), product_variants(id, sku, label, attributes, price_zar, stock_quantity, low_stock_threshold, image_url, display_order, is_active)",
      )
      .eq("slug", slug)
      .eq("is_active", true)
      .eq("categories.is_active", true)
      .eq("product_variants.is_active", true)
      .maybeSingle(),
    getStoreSettings(),
  ]);

  if (productResult.error) {
    throw new Error(`Could not load product: ${productResult.error.message}`);
  }
  const product = productResult.data;
  if (!product) return null;

  const variants: CatalogVariant[] = [...product.product_variants]
    .filter((variant) => variant.is_active && matchesListing(product.slug, toVariantAttributes(variant.attributes)))
    .sort((a, b) => a.display_order - b.display_order)
    .map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      label: variant.label,
      attributes: toVariantAttributes(variant.attributes),
      priceZar: Number(variant.price_zar),
      stockQuantity: variant.stock_quantity,
      lowStockThreshold: variant.low_stock_threshold ?? settings.defaultLowStockThreshold,
      imageUrl: storefrontPhoto(variant.image_url) ?? (storefrontPhoto(product.base_image_url) ? null :
        cataloguePhoto(settings.demoMode, product.slug, toVariantAttributes(variant.attributes), Number(variant.price_zar))),
    }));

  if (variants.length === 0 && product.slug !== vestSlug) return null;

  return {
    id: product.id,
    name: productName(product),
    slug: product.slug,
    ingredients: product.ingredients?.trim(),
    allergens: product.allergens?.trim(),
    shelfLife: product.shelf_life?.trim(),
    description: starterDescriptions.get(product.description ?? "") ?? product.description,
    imageUrl: storefrontPhoto(product.base_image_url)
      ?? (variants.some(v => v.imageUrl) ? null : stylePhoto(settings.demoMode, product.slug)),
    category: {
      id: product.categories.id,
      name: categoryName(product.categories.name),
      slug: product.categories.slug,
      description: categoryDescription(product.categories.slug, product.categories.description),
    },
    attributeKeys: resolveAttributeKeys(product.attribute_keys, variants),
    variants,
  };
}

export async function getActiveProductSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(CATALOG_TAG, SETTINGS_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });

  const { products } = await getCatalog();
  return products.map((product) => product.slug);
}

/** Active categories (including empty ones) with their product counts, for navigation and category cards. */
export async function getNavCategories(): Promise<NavCategory[]> {
  "use cache";
  cacheTag(CATALOG_TAG, SETTINGS_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });

  const { allCategories, products } = await getCatalog();
  return allCategories.map((category) => ({
    ...category,
    productCount: products.filter((product) => product.categoryId === category.id).length,
  }));
}
