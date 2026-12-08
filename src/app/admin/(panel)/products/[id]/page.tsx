import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { PageHeader, Panel, PanelSkeleton } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { VariantEditor, type BuilderVariant } from "@/components/admin/variant-builder";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { requireAdmin } from "@/lib/admin/auth";
import { resolveAttributeKeys, toVariantAttributes } from "@/lib/variants";

export const metadata: Metadata = { title: "Edit product" };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Small non-cryptographic hash (djb2) used as a React key. */
function hashString(value: string): string {
  let hash = 5381;
  for (let index = 0; index < value.length; index++) {
    hash = ((hash << 5) + hash + value.charCodeAt(index)) | 0;
  }
  return (hash >>> 0).toString(36);
}

export default function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Edit product" back={{ href: "/admin/products", label: "Products" }} />
          <PanelSkeleton rows={8} />
        </>
      }
    >
      <EditProductContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditProductContent({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const [{ supabase }, { id }, query] = await Promise.all([requireAdmin(), params, searchParams]);
  if (!UUID_PATTERN.test(id)) notFound();

  const [productResult, categoriesResult, settingsResult] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, slug, category_id, description, base_image_url, attribute_keys, is_active, updated_at, categories(name), product_variants(id, sku, label, attributes, price_zar, low_stock_threshold, image_url, is_active, stock_quantity, display_order)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("categories").select("id, name").order("display_order").order("name"),
    supabase.from("store_settings").select("default_low_stock_threshold").eq("id", 1).maybeSingle(),
  ]);
  if (productResult.error) throw new Error(productResult.error.message);
  if (categoriesResult.error) throw new Error(categoriesResult.error.message);
  const product = productResult.data;
  if (!product) notFound();

  const variants: BuilderVariant[] = [...product.product_variants]
    .sort((a, b) => a.display_order - b.display_order)
    .map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      label: variant.label,
      attributes: toVariantAttributes(variant.attributes),
      priceZar: Number(variant.price_zar),
      lowStockThreshold: variant.low_stock_threshold,
      imageUrl: variant.image_url,
      isActive: variant.is_active,
      stockQuantity: variant.stock_quantity,
    }));

  const attributeKeys = resolveAttributeKeys(product.attribute_keys, variants);
  const created = query.created === "1";
  // Changes whenever saved variant data changes, so the builder re-mounts
  // with fresh ids after a save (but not after saving product details).
  const variantsVersion = hashString(JSON.stringify([attributeKeys, variants]));
  const activeVariants = variants.filter((variant) => variant.isActive).length;
  const units = variants.reduce((sum, variant) => sum + variant.stockQuantity, 0);

  return (
    <>
      <PageHeader
        title={product.name}
        back={{ href: "/admin/products", label: "Products" }}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={product.is_active ? "success" : "neutral"}>{product.is_active ? "Visible in the shop" : "Hidden"}</Badge>
            <span>
              {product.categories?.name ?? "Uncategorised"} · {activeVariants} of {variants.length} variants active · {units} units
              in stock
            </span>
          </span>
        }
        actions={
          product.is_active ? (
            <Link
              href={`/products/${product.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              View in shop
              <span className="sr-only"> (opens in a new tab)</span>
            </Link>
          ) : null
        }
      />

      <div className="space-y-6">
        {created ? <FormMessage tone="success">Product created. Now add its variants below.</FormMessage> : null}

        <Panel title="Product details" id="product-details-heading">
          <div className="p-5">
            <ProductForm
              categories={categoriesResult.data}
              product={{
                id: product.id,
                name: product.name,
                slug: product.slug,
                categoryId: product.category_id,
                description: product.description,
                baseImageUrl: product.base_image_url,
                isActive: product.is_active,
              }}
            />
          </div>
        </Panel>

        <Panel
          title={`Variants (${variants.length})`}
          id="variants-heading"
          description="Options customers choose from, each with its own price, SKU and stock. Stock changes go through the stock repository."
        >
          <div className="p-5">
            <VariantEditor
              version={variantsVersion}
              productId={product.id}
              productName={product.name}
              attributeKeys={attributeKeys}
              variants={variants}
              defaultThreshold={settingsResult.data?.default_low_stock_threshold ?? 5}
            />
          </div>
        </Panel>

        <Panel title="Danger zone" id="danger-heading">
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="type-secondary text-ink-soft">
              Products with orders or stock history can&apos;t be deleted. Switch off &ldquo;Visible in the shop&rdquo; to hide
              them instead.
            </p>
            <DeleteProductButton productId={product.id} productName={product.name} />
          </div>
        </Panel>
      </div>
    </>
  );
}
