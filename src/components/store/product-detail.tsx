"use client";

import { ShoppingBag, Truck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/ui/product-image";
import { StockBadge } from "@/components/ui/stock-badge";
import { cart, MAX_LINE_QUANTITY, useCartItems } from "@/lib/cart/store";
import { formatZAR } from "@/lib/format";
import type { CatalogVariant, ProductDetail as Product, VariantAttributes } from "@/lib/types";
import { findVariant } from "@/lib/variants";
import { useCartUI } from "./cart-provider";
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

export function ProductDetail({ product, freeDeliveryArea }: { product: Product; freeDeliveryArea: string }) {
  const { openCart } = useCartUI();
  const cartItems = useCartItems();
  const keys = product.attributeKeys;

  const initialVariant = product.variants.find((variant) => variant.stockQuantity > 0) ?? product.variants[0];
  const [selection, setSelection] = useState<VariantAttributes>(() => pickAttributes(initialVariant, keys));
  const [requestedQuantity, setRequestedQuantity] = useState(1);

  const variant =
    (keys.length > 0 ? findVariant(product.variants, selection, keys) : product.variants[0]) ?? initialVariant;

  const inCart = cartItems.find((item) => item.variantId === variant.id)?.quantity ?? 0;
  const maxAddable = Math.max(0, Math.min(variant.stockQuantity, MAX_LINE_QUANTITY) - inCart);
  const quantity = Math.max(1, Math.min(requestedQuantity, maxAddable || 1));
  const soldOut = variant.stockQuantity <= 0;
  const imageUrl = variant.imageUrl ?? product.imageUrl;

  function handleSelect(key: string, value: string) {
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

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
      <div className="relative aspect-square overflow-hidden rounded-3xl bg-sand md:sticky md:top-24 md:self-start">
        <ProductImage
          src={imageUrl}
          productSlug={product.slug}
          alt={product.name}
          sizes="(max-width: 768px) 100vw, 50vw"
          preload
        />
      </div>

      <div>
        <p className="text-sm font-semibold tracking-wide text-spice-700 uppercase">{product.category.name}</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {product.name}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-3" aria-live="polite">
          <p className="text-3xl font-bold text-ink">{formatZAR(variant.priceZar)}</p>
          <StockBadge quantity={variant.stockQuantity} threshold={variant.lowStockThreshold} />
        </div>
        <p className="mt-1 text-sm text-ink-soft">{variant.label}</p>

        {keys.length > 0 && product.variants.length > 1 ? (
          <div className="mt-6">
            <VariantSelector
              productId={product.id}
              attributeKeys={keys}
              variants={product.variants}
              selection={selection}
              onSelect={handleSelect}
            />
          </div>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {!soldOut && maxAddable > 0 ? (
            <QuantityStepper
              value={quantity}
              max={maxAddable}
              onChange={setRequestedQuantity}
              label={`Quantity of ${product.name} ${variant.label}`}
            />
          ) : null}
          <Button size="lg" onClick={handleAdd} disabled={soldOut || maxAddable <= 0} className="flex-1 sm:flex-none">
            <ShoppingBag className="size-5" aria-hidden="true" />
            {soldOut ? "Out of Stock" : maxAddable <= 0 ? "All available stock is in your cart" : "Add to cart"}
          </Button>
        </div>
        {inCart > 0 ? (
          <p className="mt-2 text-sm text-ink-soft">
            {inCart} already in your cart.{" "}
            <button type="button" onClick={openCart} className="font-semibold text-spice-800 underline underline-offset-4">
              View cart
            </button>
          </p>
        ) : null}

        <p className="mt-6 flex items-center gap-2 rounded-xl bg-gold-50 px-4 py-3 text-sm font-medium text-gold-900 ring-1 ring-gold-200">
          <Truck className="size-5 shrink-0" aria-hidden="true" />
          Free delivery around {freeDeliveryArea}, or collect locally.
        </p>

        {product.description ? (
          <div className="mt-8 border-t border-stone-200 pt-6">
            <h2 className="font-semibold">About this product</h2>
            <p className="mt-2 leading-relaxed whitespace-pre-line text-ink-soft">{product.description}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
