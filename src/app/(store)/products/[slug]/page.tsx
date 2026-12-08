import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetail } from "@/components/store/product-detail";
import { getActiveProductSlugs, getProductBySlug, getStoreSettings } from "@/lib/catalog";

// Cache Components needs at least one param; this placeholder keeps the build
// working while the catalogue is still empty (it renders a 404).
const PLACEHOLDER_SLUG = "__no-products__";

export async function generateStaticParams() {
  const slugs = await getActiveProductSlugs();
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: PLACEHOLDER_SLUG }];
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.description?.slice(0, 160) ?? undefined,
    openGraph: product.imageUrl ? { images: [product.imageUrl] } : undefined,
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <div className="page-container py-6 sm:py-10">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProductBySlug(slug), getStoreSettings()]);
  if (!product) notFound();
  return <ProductDetail product={product} freeDeliveryArea={settings.freeDeliveryArea} />;
}

function ProductSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="mb-6 h-11 w-64 rounded-control bg-sand" />
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10 lg:gap-14">
        <div className="aspect-square rounded-media bg-sand" />
        <div className="space-y-4">
          <div className="h-4 w-32 rounded-full bg-sand" />
          <div className="h-9 w-3/4 rounded-control bg-sand" />
          <div className="h-9 w-40 rounded-control bg-sand" />
          <div className="flex gap-2 pt-6">
            <div className="h-11 w-20 rounded-full bg-sand" />
            <div className="h-11 w-20 rounded-full bg-sand" />
            <div className="h-11 w-20 rounded-full bg-sand" />
          </div>
          <div className="h-12 w-full rounded-control bg-sand" />
        </div>
      </div>
    </div>
  );
}
