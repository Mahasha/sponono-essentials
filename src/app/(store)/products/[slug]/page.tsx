import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { productInfo } from "@/lib/approved-content";
import { optionLabel, productUrl, selectedPhoto, siteOrigin, storefrontPhoto } from "@/lib/storefront";
import { ProductImage } from "@/components/ui/product-image";
import { ProductDetail } from "@/components/store/product-detail";
import { getActiveProductSlugs, getProductBySlug, getStoreSettings } from "@/lib/catalog";

// Cache Components needs at least one param; this placeholder keeps the build
// working while the catalogue is still empty (it renders a 404).
const PLACEHOLDER_SLUG = "__no-products__";

export async function generateStaticParams() {
  const slugs = await getActiveProductSlugs();
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: PLACEHOLDER_SLUG }];
}

type Props = PageProps<"/products/[slug]">;

// Resolve only active options belonging to this product. Never take price,
// stock, labels or media from a link.
async function resolveProduct({ params, searchParams }: Props) {
  const { slug } = await params;
  const [product, { variant }] = await Promise.all([getProductBySlug(slug), searchParams]);
  if (!product) return null;
  const shared = product.variants.find(v => v.sku === variant);
  const initial = shared ?? product.variants.find(v => v.stockQuantity > 0) ?? product.variants[0];
  return { product, initial, shared, unavailable: variant !== undefined && !shared };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const resolved = await resolveProduct(props);
  if (!resolved) return { title: "Page not found", robots: { index: false } };
  const { product, initial, shared } = resolved;
  const title = shared ? `${product.name} — ${optionLabel(shared.label)}` : product.name;
  const photo = storefrontPhoto(initial ? selectedPhoto(initial, product.imageUrl) : product.imageUrl);
  const info = productInfo(product.slug);
  const description = (initial && info?.descriptionsBySku?.[initial.sku]) ?? product.description;
  return {
    title,
    description: description?.slice(0, 160),
    alternates: { canonical: productUrl(product.slug) },
    openGraph: {
      title,
      url: productUrl(product.slug, shared?.sku),
      images: photo ? [{ url: new URL(photo, siteOrigin).href, alt: title }] : [],
    },
  };
}

export default function ProductPage(props: Props) {
  return (
    <div className="page-container py-6 sm:py-10">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent {...props} />
      </Suspense>
    </div>
  );
}

async function ProductContent(props: Props) {
  const [resolved, settings] = await Promise.all([resolveProduct(props), getStoreSettings()]);
  if (!resolved) notFound();
  const { product, initial, unavailable } = resolved;
  if (!initial) {
    return (
      <article className="grid items-center gap-6 md:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-media border border-line bg-white">
          <ProductImage src={product.imageUrl} alt={product.name} sizes="(max-width: 767px) 100vw, 50vw" />
          {!product.imageUrl && <p className="absolute inset-x-0 bottom-4 text-center text-ink-soft">Photo pending</p>}
        </div>
        <div>
          <p className="type-eyebrow text-accent">{product.category.name}</p>
          <h1 className="mt-2 type-page text-brand">{product.name}</h1>
          {product.description && <p className="mt-3 type-body text-ink-soft">{product.description}</p>}
          <p className="mt-4 type-label text-ink">Currently unavailable</p>
          <Link className="mt-3 inline-flex min-h-11 items-center text-accent underline" href={`/?category=${product.category.slug}#catalogue`}>
            Browse {product.category.name}
          </Link>
        </div>
      </article>
    );
  }
  return (
    <>
      {unavailable && (
        <p role="status" className="mb-4 rounded-control bg-gold-100 p-3 text-gold-900">
          The shared option is unavailable. Check the current selection before adding to your cart.
        </p>
      )}
      <ProductDetail
        key={initial.id}
        initialVariant={initial}
        product={product}
        info={productInfo(product.slug)}
        freeDeliveryArea={settings.freeDeliveryArea}
      />
    </>
  );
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
