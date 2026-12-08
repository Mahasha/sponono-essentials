import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CATALOG_TAG, SETTINGS_TAG } from "./cache-tags";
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

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const DEFAULT_SETTINGS: PublicStoreSettings = {
  storeName: "Sponono Essentials",
  tagline: null,
  whatsappNumber: null,
  freeDeliveryArea: "Ermelo",
  defaultLowStockThreshold: 5,
  eft: null,
  demoMode: true,
};

function toPublicSettings(row: Tables<"store_settings"> | null): PublicStoreSettings {
  if (!row) return DEFAULT_SETTINGS;
  // A database without the demo_mode column yet counts as a demo store (the safe side).
  const demoMode = row.demo_mode ?? true;
  const eftComplete =
    row.eft_bank_name && row.eft_account_holder && row.eft_account_number && row.eft_branch_code;
  return {
    storeName: row.store_name,
    tagline: row.tagline,
    whatsappNumber: row.whatsapp_number,
    freeDeliveryArea: row.free_delivery_area,
    defaultLowStockThreshold: row.default_low_stock_threshold,
    // Banking details are payment instructions: never sent to the browser in demo mode.
    eft:
      eftComplete && !demoMode
        ? {
            bankName: row.eft_bank_name!,
            accountHolder: row.eft_account_holder!,
            accountNumber: row.eft_account_number!,
            branchCode: row.eft_branch_code!,
          }
        : null,
    demoMode,
  };
}

export async function getStoreSettings(): Promise<PublicStoreSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");

  const supabase = createPublicClient();
  const { data, error } = await supabase.from("store_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(`Could not load store settings: ${error.message}`);
  return toPublicSettings(data);
}

export async function getCatalog(): Promise<Catalog> {
  "use cache";
  // Settings too: the default low-stock threshold decides "Low Stock" on the cards.
  cacheTag(CATALOG_TAG, SETTINGS_TAG);
  cacheLife("minutes");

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
        "id, name, slug, base_image_url, category_id, attribute_keys, categories!inner(name, is_active), product_variants(label, attributes, price_zar, stock_quantity, low_stock_threshold, image_url, display_order, is_active)",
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

  const products: ProductSummary[] = [];
  for (const product of productsResult.data) {
    const variants = [...product.product_variants]
      .filter((variant) => variant.is_active)
      .sort((a, b) => a.display_order - b.display_order);
    if (variants.length === 0) continue;

    const searchParts = [product.name, product.categories.name];
    for (const variant of variants) {
      searchParts.push(variant.label, ...Object.values(toVariantAttributes(variant.attributes)));
    }

    const facts = variants.map((variant) => ({
      attributes: toVariantAttributes(variant.attributes),
      priceZar: Number(variant.price_zar),
      stockQuantity: variant.stock_quantity,
      lowStockThreshold: variant.low_stock_threshold ?? settings.defaultLowStockThreshold,
    }));
    const prices = priceRange(facts);

    products.push({
      id: product.id,
      name: product.name,
      slug: product.slug,
      categoryId: product.category_id,
      categoryName: product.categories.name,
      imageUrl: product.base_image_url ?? variants.find((variant) => variant.image_url)?.image_url ?? null,
      fromPrice: prices.min,
      maxPrice: prices.max,
      variantCount: variants.length,
      inStock: variants.some((variant) => variant.stock_quantity > 0),
      availability: productAvailability(facts).status,
      optionSummary: optionSummary(resolveAttributeKeys(product.attribute_keys, facts), facts),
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
  cacheLife("minutes");

  if (!SLUG_PATTERN.test(slug) || slug.length > 120) return null;

  const supabase = createPublicClient();
  const [productResult, settings] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, slug, description, base_image_url, attribute_keys, categories!inner(id, name, slug, description, is_active), product_variants(id, sku, label, attributes, price_zar, stock_quantity, low_stock_threshold, image_url, display_order, is_active)",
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
    .filter((variant) => variant.is_active)
    .sort((a, b) => a.display_order - b.display_order)
    .map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      label: variant.label,
      attributes: toVariantAttributes(variant.attributes),
      priceZar: Number(variant.price_zar),
      stockQuantity: variant.stock_quantity,
      lowStockThreshold: variant.low_stock_threshold ?? settings.defaultLowStockThreshold,
      imageUrl: variant.image_url,
    }));

  if (variants.length === 0) return null;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    imageUrl: product.base_image_url,
    category: {
      id: product.categories.id,
      name: product.categories.name,
      slug: product.categories.slug,
      description: product.categories.description,
    },
    attributeKeys: resolveAttributeKeys(product.attribute_keys, variants),
    variants,
  };
}

export async function getActiveProductSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const { products } = await getCatalog();
  return products.map((product) => product.slug);
}

/** Active categories (including empty ones) with their product counts, for navigation and category cards. */
export async function getNavCategories(): Promise<NavCategory[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const { allCategories, products } = await getCatalog();
  return allCategories.map((category) => ({
    ...category,
    productCount: products.filter((product) => product.categoryId === category.id).length,
  }));
}
