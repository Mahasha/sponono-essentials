import type { Metadata } from "next";
import { Suspense } from "react";
import { Package, Plus } from "lucide-react";
import { EmptyState } from "@/components/admin/admin-ui";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";
import { ProductsTable, type AdminProductRow } from "@/components/admin/products-table";
import { ButtonLink } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";
import { getStoreSettings } from "@/lib/catalog";
import { getStockStatus } from "@/lib/stock";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <>
      <PageHeader
        title="Products & variants"
        description="Add products, upload photos, build variants with their own prices and SKUs, and choose what's visible in the shop."
        actions={
          <ButtonLink href="/admin/products/new">
            <Plus className="size-4" aria-hidden="true" />
            New product
          </ButtonLink>
        }
      />
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <ProductsContent />
      </Suspense>
    </>
  );
}

async function ProductsContent() {
  const [{ supabase }, settings] = await Promise.all([requireAdmin(), getStoreSettings()]);
  const [productsResult, categoriesResult] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, slug, category_id, base_image_url, is_active, categories(name), product_variants(price_zar, stock_quantity, low_stock_threshold, is_active, image_url)",
      )
      .order("name"),
    supabase.from("categories").select("id, name").order("display_order").order("name"),
  ]);
  if (productsResult.error) throw new Error(productsResult.error.message);
  if (categoriesResult.error) throw new Error(categoriesResult.error.message);

  const products: AdminProductRow[] = productsResult.data.map((product) => {
    const variants = product.product_variants;
    const prices = variants.map((variant) => Number(variant.price_zar));
    const statuses = variants
      .filter((variant) => variant.is_active)
      .map((variant) =>
        getStockStatus(variant.stock_quantity, variant.low_stock_threshold ?? settings.defaultLowStockThreshold),
      );
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      categoryId: product.category_id,
      categoryName: product.categories?.name ?? "Uncategorised",
      imageUrl: product.base_image_url ?? variants.find((variant) => variant.image_url)?.image_url ?? null,
      isActive: product.is_active,
      variantCount: variants.length,
      activeVariantCount: variants.filter((variant) => variant.is_active).length,
      minPrice: prices.length ? Math.min(...prices) : null,
      maxPrice: prices.length ? Math.max(...prices) : null,
      totalStock: variants.reduce((sum, variant) => sum + variant.stock_quantity, 0),
      lowCount: statuses.filter((status) => status === "low_stock").length,
      outCount: statuses.filter((status) => status === "out_of_stock").length,
    };
  });

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<Package className="size-6" aria-hidden="true" />}
        title="No products yet"
        description="Create your first product, then add its variants."
        action={<ButtonLink href="/admin/products/new">New product</ButtonLink>}
      />
    );
  }

  return <ProductsTable products={products} categories={categoriesResult.data} />;
}
