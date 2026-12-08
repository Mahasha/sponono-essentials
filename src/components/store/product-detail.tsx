"use client";

import Link from "next/link";
import { ChevronRight, PackageSearch, ShoppingBag, Store, Truck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StockBadge } from "@/components/ui/stock-badge";
import { cart, MAX_LINE_QUANTITY, useCartItems } from "@/lib/cart/store";
import { formatZAR } from "@/lib/format";
import type { CatalogVariant, ProductDetail as Product, VariantAttributes } from "@/lib/types";
import { findVariant } from "@/lib/variants";
import { useCartUI } from "./cart-provider";
import { ProductGallery } from "./product-gallery";
import { QuantityStepper } from "./quantity-stepper";
import { VariantSelector } from "./variant-selector";

function pickAttributes(variant: CatalogVariant, keys: string[]): VariantAttributes {
  const picked: VariantAttributes = {};
  for (const key of keys) {
    const value = variant.attributes[key];
    if (value) picked[key] = value;
  }
  return picked;
}

/** Product photo plus distinct variant photos, in order, without duplicates. */
function galleryImages(product: Product): string[] {
  const urls = [product.imageUrl, ...product.variants.map((variant) => variant.imageUrl)];
  return urls.filter((url, index): url is string => Boolean(url) && urls.indexOf(url) === index);
}

export function ProductDetail({ product, freeDeliveryArea }: { product: Product; freeDeliveryArea: string }) {
  const { openCart } = useCartUI();
  const cartItems = useCartItems();
  const keys = product.attributeKeys;

  const initialVariant = product.variants.find((variant) => variant.stockQuantity > 0) ?? product.variants[0];
  const [selection, setSelection] = useState<VariantAttributes>(() => pickAttributes(initialVariant, keys));
  const [requestedQuantity, setRequestedQuantity] = useState(1);
  // A thumbnail the shopper picked; cleared when the variant changes.
  const [viewing, setViewing] = useState<string | null>(null);

  const variant =
    (keys.length > 0 ? findVariant(product.variants, selection, keys) : product.variants[0]) ?? initialVariant;

  const inCart = cartItems.find((item) => item.variantId === variant.id)?.quantity ?? 0;
  const maxAddable = Math.max(0, Math.min(variant.stockQuantity, MAX_LINE_QUANTITY) - inCart);
  const quantity = Math.max(1, Math.min(requestedQuantity, maxAddable || 1));
  const soldOut = variant.stockQuantity <= 0;
  const imageUrl = variant.imageUrl ?? product.imageUrl;
  const images = galleryImages(product);

  function handleSelect(key: string, value: string) {
    setViewing(null);
    const next = { ...selection, [key]: value };
    if (findVariant(product.variants, next, keys)) {
      setSelection(next);
      return;
    }
    // No exact match: jump to the closest variant with this value, preferring
    // ones that keep the other choices and ones that are in stock.
    const best = product.variants
      .filter((candidate) => candidate.attributes[key] === value)
      .map((candidate) => ({
        candidate,
        score:
          keys.filter((other) => other !== key && candidate.attributes[other] === selection[other]).length * 2 +
          (candidate.stockQuantity > 0 ? 1 : 0),
      }))
      .sort((a, b) => b.score - a.score)[0]?.candidate;
    if (best) setSelection(pickAttributes(best, keys));
  }

  function handleAdd() {
    if (soldOut || maxAddable <= 0) return;
    cart.add(
      {
        variantId: variant.id,
        productSlug: product.slug,
        productName: product.name,
        variantLabel: variant.label,
        unitPrice: variant.priceZar,
        imageUrl,
        maxQuantity: variant.stockQuantity,
      },
      quantity,
    );
    setRequestedQuantity(1);
    openCart();
  }

  const lineTotal = formatZAR(variant.priceZar * quantity);
  const addLabel = soldOut ? (
    "Out of Stock"
  ) : maxAddable <= 0 ? (
    "All available stock is in your cart"
  ) : (
    // Stacked wherever the button is narrow: phones, and tablets (md), where the
    // purchase column sits beside the gallery. One line on sm and from lg.
    <span className="flex flex-col items-center leading-tight whitespace-nowrap sm:flex-row sm:gap-1.5 md:flex-col md:gap-0 lg:flex-row lg:gap-1.5">
      <span>Add to cart</span>
      <span className="text-sm font-medium sm:text-base sm:font-semibold md:text-sm md:font-medium lg:text-base lg:font-semibold">
        <span className="hidden sm:inline md:hidden lg:inline" aria-hidden="true">
          ·{" "}
        </span>
        {lineTotal}
      </span>
    </span>
  );

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1 type-secondary text-ink-soft">
          <li>
            <Link href="/#catalogue" className="inline-flex min-h-11 items-center hover:text-spice-800 hover:underline">
              Shop
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-4" />
          </li>
          <li>
            <Link
              href={`/?category=${product.category.slug}#catalogue`}
              className="inline-flex min-h-11 items-center hover:text-spice-800 hover:underline"
            >
              {product.category.name}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-4" />
          </li>
          <li aria-current="page" className="font-medium text-ink">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10 lg:gap-14">
        <div className="md:sticky md:top-[calc(var(--spacing-header)+1.5rem)] md:self-start">
          <ProductGallery
            images={images}
            activeUrl={viewing ?? imageUrl}
            onSelect={setViewing}
            productName={product.name}
            productSlug={product.slug}
          />
        </div>

        <div>
          <p className="type-eyebrow text-spice-700">{product.category.name}</p>
          <h1 className="mt-2 type-page text-ink">{product.name}</h1>

          <div className="mt-4 flex flex-wrap items-center gap-3" aria-live="polite">
            <p className="type-price-lg text-ink">{formatZAR(variant.priceZar)}</p>
            <StockBadge quantity={variant.stockQuantity} threshold={variant.lowStockThreshold} />
          </div>
          {product.variants.length > 1 ? (
            <p className="mt-1 type-secondary text-ink-soft">
              Selected: <span className="font-medium text-ink">{variant.label}</span>
            </p>
          ) : null}

          {keys.length > 0 && product.variants.length > 1 ? (
            <div className="mt-6 border-t border-line pt-6">
              <VariantSelector
                productId={product.id}
                attributeKeys={keys}
                variants={product.variants}
                selection={selection}
                onSelect={handleSelect}
              />
            </div>
          ) : null}

          {/* On phones this bar sticks to the bottom of the screen until its place in the page is reached. */}
          <div className="sticky bottom-0 z-20 -mx-gutter mt-6 border-t border-line bg-cream/95 px-gutter py-3 backdrop-blur sm:-mx-gutter-wide sm:px-gutter-wide md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-none">
            <div className="flex items-center gap-3">
              {!soldOut && maxAddable > 0 ? (
                <QuantityStepper
                  value={quantity}
                  max={maxAddable}
                  onChange={setRequestedQuantity}
                  label={`Quantity of ${product.name} ${variant.label}`}
                />
              ) : null}
              <Button size="lg" onClick={handleAdd} disabled={soldOut || maxAddable <= 0} className="flex-1">
                <ShoppingBag className="size-5" aria-hidden="true" />
                {addLabel}
              </Button>
            </div>
          </div>

          {inCart > 0 ? (
            <p className="mt-3 type-secondary text-ink-soft">
              {inCart} already in your cart.{" "}
              <button
                type="button"
                onClick={openCart}
                className="font-semibold text-spice-700 underline underline-offset-4 hover:text-spice-800"
              >
                View cart
              </button>
            </p>
          ) : null}

          <ul className="mt-6 divide-y divide-line rounded-card border border-line bg-white type-secondary text-ink">
            <InfoRow icon={<Truck className="size-5" aria-hidden="true" />}>Free delivery around {freeDeliveryArea}</InfoRow>
            <InfoRow icon={<Store className="size-5" aria-hidden="true" />}>Local collection available</InfoRow>
            <InfoRow icon={<PackageSearch className="size-5" aria-hidden="true" />}>Track your order online after checkout</InfoRow>
          </ul>

          {product.description ? (
            <section aria-labelledby="about-heading" className="mt-8">
              <h2 id="about-heading" className="type-card text-ink">
                About this product
              </h2>
              <p className="mt-2 type-body whitespace-pre-line text-ink-soft">{product.description}</p>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="text-spice-700">{icon}</span>
      {children}
    </li>
  );
}
