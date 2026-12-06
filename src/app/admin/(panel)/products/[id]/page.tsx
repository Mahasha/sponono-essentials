import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { PageHeader, Panel, PanelSkeleton } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { VariantEditor, type BuilderVariant } from "@/components/admin/variant-builder";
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
    <>
      <Link
        href="/admin/products"
        className="mb-4 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-spice-800 hover:underline"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Products
      </Link>
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <EditProductContent params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function EditProductContent({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const [{ supabase }, { id }, query] = await Promise.all([requireAdmin(), params, searchParams]);
  if (!UUID_PATTERN.test(id)) notFound();

  const [productResult, categoriesResult, settingsResult] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, slug, category_id, description, base_image_url, attribute_keys, is_active, updated_at, product_variants(id, sku, label, attributes, price_zar, low_stock_threshold, image_url, is_active, stock_quantity, display_order)",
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={product.name}
        description={product.is_active ? "Visible in the shop" : "Hidden from the shop"}
        actions={
          <Link
            href={`/products/${product.slug}`}
            target="_blank"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold hover:bg-stone-50"
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            View in shop
          </Link>
        }
      />

      {created ? <FormMessage tone="success">Product created. Now add its variants below.</FormMessage> : null}

      <Panel title="Product details">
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

      <Panel title={`Variants (${variants.length})`}>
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

      <Panel title="Danger zone">
        <div className="space-y-3 p-5 text-sm text-ink-soft">
          <p>
            Products with orders or stock history can&apos;t be deleted; untick &ldquo;Visible in the shop&rdquo; to hide
            them instead.
          </p>
          <DeleteProductButton productId={product.id} productName={product.name} />
        </div>
      </Panel>
    </div>
  );
}
