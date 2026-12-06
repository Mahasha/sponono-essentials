"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { getAdminForAction, NOT_AUTHORISED } from "@/lib/admin/auth";
import { formBoolean, formString, isProductImageUrl } from "@/lib/admin/form-data";
import { CATALOG_TAG } from "@/lib/cache-tags";
import { toFieldErrors, toUserMessage } from "@/lib/errors";
import { SLUG_REGEX } from "@/lib/slug";
import type { ActionResult, FieldErrors, FormState } from "@/lib/types";

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, { message: "Enter a URL slug." })
  .max(80, { message: "Slug is too long." })
  .regex(SLUG_REGEX, { message: "Use lowercase letters, numbers and single dashes only." });

const imageUrlSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || isProductImageUrl(value), {
    message: "Upload the image with the button so it is stored in Supabase.",
  });

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

const categorySchema = z.object({
  id: z.guid().optional(),
  name: z.string().trim().min(1, { message: "Enter a category name." }).max(80),
  slug: slugSchema,
  description: z.string().trim().max(500, { message: "Description is too long." }),
  displayOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
});

export async function saveCategory(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await getAdminForAction();
  if (!admin) return { status: "error", message: NOT_AUTHORISED };

  const parsed = categorySchema.safeParse({
    id: formString(formData, "id") || undefined,
    name: formString(formData, "name"),
    slug: formString(formData, "slug"),
    description: formString(formData, "description"),
    displayOrder: formString(formData, "displayOrder") || "0",
    isActive: formBoolean(formData, "isActive"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error.issues) };
  }

  const { id, name, slug, description, displayOrder, isActive } = parsed.data;
  const row = { name, slug, description: description || null, display_order: displayOrder, is_active: isActive };
  const { error } = id
    ? await admin.supabase.from("categories").update(row).eq("id", id)
    : await admin.supabase.from("categories").insert(row);

  if (error) {
    if (error.code === "23505") {
      return { status: "error", message: "That slug is already used by another category.", fieldErrors: { slug: "Already in use." } };
    }
    return { status: "error", message: toUserMessage(error) };
  }

  updateTag(CATALOG_TAG);
  return { status: "success", message: id ? `Saved "${name}".` : `Added "${name}".` };
}

export async function deleteCategory(categoryId: string): Promise<ActionResult> {
  const admin = await getAdminForAction();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };
  if (!z.guid().safeParse(categoryId).success) return { ok: false, error: "Unknown category." };

  const { error } = await admin.supabase.from("categories").delete().eq("id", categoryId);
  if (error) {
    return {
      ok: false,
      error:
        error.code === "23503"
          ? "This category still has products. Move them to another category or deactivate the category instead."
          : toUserMessage(error),
    };
  }

  updateTag(CATALOG_TAG);
  return { ok: true, data: null };
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

const productSchema = z.object({
  id: z.guid().optional(),
  name: z.string().trim().min(1, { message: "Enter a product name." }).max(120),
  slug: slugSchema,
  categoryId: z.guid({ message: "Choose a category." }),
  description: z.string().trim().max(4000, { message: "Description is too long." }),
  baseImageUrl: imageUrlSchema,
  isActive: z.boolean(),
});

export async function saveProduct(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await getAdminForAction();
  if (!admin) return { status: "error", message: NOT_AUTHORISED };

  const parsed = productSchema.safeParse({
    id: formString(formData, "id") || undefined,
    name: formString(formData, "name"),
    slug: formString(formData, "slug"),
    categoryId: formString(formData, "categoryId"),
    description: formString(formData, "description"),
    baseImageUrl: formString(formData, "baseImageUrl"),
    isActive: formBoolean(formData, "isActive"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error.issues) };
  }

  const { id, name, slug, categoryId, description, baseImageUrl, isActive } = parsed.data;
  const row = {
    name,
    slug,
    category_id: categoryId,
    description: description || null,
    base_image_url: baseImageUrl || null,
    is_active: isActive,
  };

  if (id) {
    const { error } = await admin.supabase.from("products").update(row).eq("id", id);
    if (error) return productError(error);
    updateTag(CATALOG_TAG);
    return { status: "success", message: "Product details saved." };
  }

  const { data, error } = await admin.supabase.from("products").insert(row).select("id").single();
  if (error || !data) return productError(error);

  updateTag(CATALOG_TAG);
  redirect(`/admin/products/${data.id}?created=1`);
}

function productError(error: { code?: string; message?: string } | null): FormState {
  if (error?.code === "23505") {
    return { status: "error", message: "Another product already uses that slug.", fieldErrors: { slug: "Already in use." } };
  }
  return { status: "error", message: toUserMessage(error) };
}

export async function setProductActive(productId: string, isActive: boolean): Promise<ActionResult> {
  const admin = await getAdminForAction();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };
  if (!z.guid().safeParse(productId).success) return { ok: false, error: "Unknown product." };

  const { error } = await admin.supabase.from("products").update({ is_active: isActive }).eq("id", productId);
  if (error) return { ok: false, error: toUserMessage(error) };

  updateTag(CATALOG_TAG);
  return { ok: true, data: null };
}

export async function deleteProduct(productId: string): Promise<ActionResult> {
  const admin = await getAdminForAction();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };
  if (!z.guid().safeParse(productId).success) return { ok: false, error: "Unknown product." };

  const { error } = await admin.supabase.from("products").delete().eq("id", productId);
  if (error) {
    return {
      ok: false,
      error:
        error.code === "23503"
          ? "This product has orders or stock history, so it can't be deleted. Deactivate it instead."
          : toUserMessage(error),
    };
  }

  updateTag(CATALOG_TAG);
  redirect("/admin/products");
}

// ---------------------------------------------------------------------------
// Variants (variant builder)
// ---------------------------------------------------------------------------

const variantSchema = z.object({
  id: z.guid().optional(),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, { message: "Enter a SKU." })
    .max(64, { message: "SKU is too long." })
    .regex(/^[A-Z0-9][A-Z0-9._-]*$/, { message: "SKU: use A-Z, 0-9, dashes, dots or underscores." }),
  label: z.string().trim().min(1, { message: "Enter a label." }).max(120),
  attributes: z.record(z.string(), z.string().trim().min(1).max(60)),
  priceZar: z.number({ message: "Enter a price." }).min(0, { message: "Price can't be negative." }).max(1_000_000),
  lowStockThreshold: z.number().int().min(0).max(100_000).nullable(),
  openingStock: z.number().int({ message: "Whole numbers only." }).min(0).max(100_000),
  imageUrl: imageUrlSchema.nullable(),
  isActive: z.boolean(),
});

const saveVariantsSchema = z
  .object({
    productId: z.guid(),
    attributeKeys: z
      .array(z.string().regex(/^[a-z0-9_]{1,40}$/, { message: "Invalid attribute name." }))
      .max(5, { message: "Use at most 5 attributes." }),
    variants: z.array(variantSchema).max(300, { message: "Too many variants for one product." }),
    deletedIds: z.array(z.guid()).max(300),
  })
  .superRefine((value, ctx) => {
    const skus = new Map<string, number>();
    const combos = new Map<string, number>();
    value.variants.forEach((variant, index) => {
      const sku = variant.sku.trim().toUpperCase();
      if (skus.has(sku)) {
        ctx.addIssue({ code: "custom", path: ["variants", index, "sku"], message: `Duplicate SKU (also on row ${skus.get(sku)! + 1}).` });
      } else {
        skus.set(sku, index);
      }

      for (const key of value.attributeKeys) {
        if (!variant.attributes[key]) {
          ctx.addIssue({ code: "custom", path: ["variants", index, "attributes"], message: `Fill in "${key.replace(/_/g, " ")}".` });
        }
      }

      const combo = value.attributeKeys.map((key) => (variant.attributes[key] ?? "").toLowerCase()).join("|");
      if (value.attributeKeys.length > 0 && combos.has(combo)) {
        ctx.addIssue({ code: "custom", path: ["variants", index, "attributes"], message: `Same options as row ${combos.get(combo)! + 1}.` });
      } else {
        combos.set(combo, index);
      }
    });
  });

export type SaveVariantsInput = z.input<typeof saveVariantsSchema>;
export type SaveVariantsResult = ActionResult<{ inserted: number; updated: number; deleted: number }>;

export async function saveVariants(input: SaveVariantsInput): Promise<SaveVariantsResult> {
  const admin = await getAdminForAction();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const parsed = saveVariantsSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const [scope, index] = issue.path;
      const key = scope === "variants" && typeof index === "number" ? `row-${index}` : String(scope ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Some variants need attention. Check the highlighted rows.", fieldErrors };
  }

  const { productId, attributeKeys, variants, deletedIds } = parsed.data;
  // Only keep attributes that belong to the product's attribute list.
  const payload = variants.map((variant) => ({
    id: variant.id ?? null,
    sku: variant.sku,
    label: variant.label,
    attributes: Object.fromEntries(attributeKeys.map((key) => [key, variant.attributes[key]])),
    price_zar: Math.round(variant.priceZar * 100) / 100,
    low_stock_threshold: variant.lowStockThreshold,
    opening_stock: variant.id ? 0 : variant.openingStock,
    image_url: variant.imageUrl || null,
    is_active: variant.isActive,
  }));

  const { data, error } = await admin.supabase.rpc("save_product_variants", {
    p_product_id: productId,
    p_attribute_keys: attributeKeys,
    p_variants: payload,
    p_deleted_variant_ids: deletedIds,
  });

  if (error || !data) {
    if (error?.code !== "P0001") console.error("save_product_variants failed", error);
    return { ok: false, error: toUserMessage(error, "Variants could not be saved. Please try again.") };
  }

  updateTag(CATALOG_TAG);
  const summary = data as { inserted: number; updated: number; deleted: number };
  return { ok: true, data: summary };
}
