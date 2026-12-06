import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";
import { ProductsTable, type AdminProductRow } from "@/components/admin/products-table";
import { ButtonLink } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <>
      <PageHeader
        title="Products & variants"
        description="Add products, upload photos and build variants with their own prices, SKUs and stock."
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
  const { supabase } = await requireAdmin();
  const [productsResult, categoriesResult] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, slug, category_id, base_image_url, is_active, categories(name), product_variants(price_zar, stock_quantity, is_active, image_url)",
      )
      .order("name"),
    supabase.from("categories").select("id, name").order("display_order").order("name"),
  ]);
  if (productsResult.error) throw new Error(productsResult.error.message);
  if (categoriesResult.error) throw new Error(categoriesResult.error.message);

  const products: AdminProductRow[] = productsResult.data.map((product) => {
    const variants = product.product_variants;
    const prices = variants.map((variant) => Number(variant.price_zar));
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
    };
  });

  if (products.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
        <p className="font-semibold">No products yet</p>
        <p className="mt-1 text-sm text-ink-soft">Create your first product, then add its variants.</p>
        <ButtonLink href="/admin/products/new" className="mt-4">
          New product
        </ButtonLink>
      </div>
    );
  }

  return <ProductsTable products={products} categories={categoriesResult.data} />;
}
