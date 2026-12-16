"use client";

import Link from "next/link";
import { ChevronRight, ShoppingBag, Store, Truck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { StockBadge } from "@/components/ui/stock-badge";
import { useBottomOverlay } from "@/lib/bottom-overlay";
import { cart, MAX_LINE_QUANTITY, useCartItems } from "@/lib/cart/store";
import { formatZAR, humanizeKey } from "@/lib/format";
import { availabilitySummary, priceRange, pricesByAttribute, productAvailability } from "@/lib/product-facts";
import type { CatalogVariant, ProductDetail as Product, VariantAttributes } from "@/lib/types";
import { useMediaQuery } from "@/lib/use-media-query";
import { attributeValues, findVariant } from "@/lib/variants";
import { useCartUI } from "./cart-provider";
import type { ProductInfo } from "@/lib/approved-content";
import { bulkValue, optionLabel, selectedPhoto } from "@/lib/storefront";
import { ProductShare } from "./product-share";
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

/** The first paragraph introduces the product under its name; any others go under the details. */
function splitDescription(text: string | null): { lead: string | null; more: string[] } {
  const paragraphs = (text ?? "")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  return { lead: paragraphs[0] ?? null, more: paragraphs.slice(1) };
}

type BuyBarLayout = "inline" | "beside" | "above";

// Quantity stepper widths: two buttons, a 48px field and their borders.
const STEPPER_WIDTH = { md: 140, sm: 124 } as const;
const BAR_GAP = 12;

/**
 * Below md the buy bar sticks to the bottom of the screen, which is where a
 * host may fix an overlay: on Netlify's Free plan a "Powered by Netlify" badge
 * sits in the bottom-right corner (see src/lib/bottom-overlay.ts).
 *  - "beside": Add to cart takes the full width above the overlay and the
 *    quantity sits next to it (the compact stepper where space is tight);
 *  - "above": too narrow for that, so the whole bar sits above the overlay;
 *  - "inline": no overlay, or the bar isn't sticky (md and up).
 */
function useBuyBarLayout(): { layout: BuyBarLayout; stepperSize: "sm" | "md" } {
  const overlay = useBottomOverlay();
  const sticky = useMediaQuery("(width < 48rem)");
  const wideGutter = useMediaQuery("(width >= 40rem)");
  if (!overlay || !sticky) return { layout: "inline", stepperSize: "md" };
  const room = overlay.left - (wideGutter ? 24 : 16) - BAR_GAP;
  if (room >= STEPPER_WIDTH.md) return { layout: "beside", stepperSize: "md" };
  if (room >= STEPPER_WIDTH.sm) return { layout: "beside", stepperSize: "sm" };
  return { layout: "above", stepperSize: "sm" };
}

export function ProductDetail({ product, initialVariant, info, freeDeliveryArea }: {
  product: Product;
  initialVariant: CatalogVariant;
  info?: ProductInfo;
  freeDeliveryArea: string;
}) {
  const { openCart } = useCartUI();
  const cartItems = useCartItems();
  const keys = product.attributeKeys;
  const multi = product.variants.length > 1;

  const [selection, setSelection] = useState<VariantAttributes>(() => pickAttributes(initialVariant, keys));
  const [requestedQuantity, setRequestedQuantity] = useState(1);
  // A thumbnail the shopper picked; cleared when the variant changes.
  const [viewing, setViewing] = useState<string | null>(null);

  const match = keys.length > 0 ? findVariant(product.variants, selection, keys) : product.variants[0];
  const variant = match ?? initialVariant;

  const inCart = cartItems.find((item) => item.variantId === variant.id)?.quantity ?? 0;
  const maxAddable = Math.max(0, Math.min(variant.stockQuantity, MAX_LINE_QUANTITY) - inCart);
  const quantity = Math.max(1, Math.min(requestedQuantity, maxAddable || 1));
  const soldOut = variant.stockQuantity <= 0;
  const canAdd = !!match && !soldOut && maxAddable > 0;
  const imageUrl = selectedPhoto(variant, product.imageUrl);
  const bulk = product.slug === "mango-atchar" ? bulkValue(variant, product.variants) : null;
  const description = info?.descriptionsBySku?.[variant.sku];
  const images = galleryImages(product);
  const { lead, more } = splitDescription(product.description);
  const optionNames = keys.map((key) => humanizeKey(key).toLowerCase()).join(" or ");

  const { layout: preferredLayout, stepperSize } = useBuyBarLayout();
  // Nothing to put beside the overlay without the quantity stepper.
  const barLayout = preferredLayout === "beside" && !canAdd ? "above" : preferredLayout;

  function handleSelect(key: string, value: string) {
    setViewing(null);
    setRequestedQuantity(1);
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
    if (!canAdd) return;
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
  const addLabel = (oneLine: boolean) =>
    !match ? "Choose options" : soldOut ? (
      "Out of Stock"
    ) : maxAddable <= 0 ? (
      "All available stock is in your cart"
    ) : oneLine ? (
      // Full width above the overlay: room for one line.
      <span className="flex items-center gap-1.5 whitespace-nowrap">
        <span>Add to cart</span>
        <span aria-hidden="true">·</span>
        <span>{lineTotal}</span>
      </span>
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

  const stepper = canAdd ? (
    <QuantityStepper
      value={quantity}
      max={maxAddable}
      onChange={setRequestedQuantity}
      label={`Quantity of ${product.name} ${variant.label}`}
      size={barLayout === "inline" ? "md" : stepperSize}
    />
  ) : null;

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

      {/* Phones: no grid boxes (display: contents), so the sticky buy bar's containing block
          is the whole page section and it can stick from the top of the page, even when the
          product details start near the bottom of a short screen. */}
      <div className="max-md:contents md:grid md:grid-cols-2 md:gap-10 lg:gap-14">
        <div className="max-md:mb-8 md:sticky md:top-[calc(var(--spacing-header)+1.5rem)] md:self-start">
          <ProductGallery
            images={images}
            activeUrl={viewing ?? imageUrl}
            onSelect={(url) => {
              if (url === imageUrl) { setViewing(null); return; }
              setRequestedQuantity(1);
              const match = product.variants.find(v => v.imageUrl === url && v.attributes.flavour === variant.attributes.flavour)
                ?? product.variants.find(v => v.imageUrl === url);
              if (match) {
                setSelection(pickAttributes(match, keys));
                setViewing(null);
              } else setViewing(url);
            }}
            labels={images.map(url => {
              const matches = product.variants.filter(v => v.imageUrl === url);
              return matches.length === 1 ? optionLabel(matches[0].label) : matches[0]?.attributes.weight ?? "";
            })}
            productName={product.name}
            productSlug={product.slug}
          />
        </div>

        <div className="max-md:contents">
          <p className="type-eyebrow text-spice-700">{product.category.name}</p>
          <h1 className="mt-2 type-page text-ink">{product.name}</h1>
          {lead ? <p className="mt-3 max-w-prose type-body whitespace-pre-line text-ink-soft">{lead}</p> : null}

          <div className="mt-5 flex flex-wrap items-center gap-3" aria-live="polite">
            <p className="type-price-lg text-ink">{formatZAR(variant.priceZar)}</p>
            <StockBadge quantity={variant.stockQuantity} threshold={variant.lowStockThreshold} />
          </div>
          {multi ? (
            <p aria-live="polite" className="mt-1 type-secondary text-ink-soft">
              Selected: <span className="font-medium text-ink">{optionLabel(variant.label)}</span>
            </p>
          ) : null}
          {bulk && (
            <p className="mt-2 type-secondary text-ink">
              {formatZAR(bulk.perKg)} per kg
              {!soldOut && bulk.saving > 0 && <> · Save {formatZAR(bulk.saving)} compared with {bulk.kg} × 1 kg</>}
            </p>
          )}
          {description && <p className="mt-2 type-body">{description}</p>}
          {info?.sizeGuide && (
            <details className="mt-3">
              <summary className="cursor-pointer py-3 type-label text-spice-800">Size guide</summary>
              {info.sizeGuide.map(row => <p key={row.size}><strong>{row.size}</strong> {row.measurements}</p>)}
            </details>
          )}
          {soldOut && multi && optionNames ? (
            <p className="mt-2 type-secondary text-ink">This option is out of stock. Choose another {optionNames}.</p>
          ) : null}

          {keys.length > 0 && multi ? (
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
          <div
            data-buy-bar={barLayout}
            className={cn(
              "sticky bottom-0 z-20 -mx-gutter mt-6 border-t border-line bg-cream/95 px-gutter py-3 backdrop-blur sm:-mx-gutter-wide sm:px-gutter-wide md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-none",
              barLayout !== "above" && "max-md:pb-[calc(0.75rem+env(safe-area-inset-bottom))]",
              barLayout === "above" && "pb-[calc(0.75rem+var(--bottom-overlay-height))]",
            )}
          >
            {barLayout === "beside" ? (
              <div className="space-y-2">
                <Button size="lg" fullWidth onClick={handleAdd} disabled={!canAdd}>
                  <ShoppingBag className="size-5" aria-hidden="true" />
                  {addLabel(true)}
                </Button>
                {/* As tall as the overlay, so Add to cart stays clear of it. */}
                <div className="flex min-h-[calc(var(--bottom-overlay-height)-0.75rem)] items-center">{stepper}</div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {/* Never squeezed: on the narrowest phones the button gives way instead (its icon goes). */}
                {stepper ? <div className="shrink-0">{stepper}</div> : null}
                <Button size="lg" onClick={handleAdd} disabled={!canAdd} className="min-w-0 flex-1">
                  <ShoppingBag className="size-5 max-[22.5rem]:hidden" aria-hidden="true" />
                  {addLabel(false)}
                </Button>
              </div>
            )}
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

          <ProductShare name={product.name} slug={product.slug} variant={variant} />
          <ul className="mt-3 divide-y divide-line rounded-card border border-line bg-white type-secondary text-ink">
            <InfoRow icon={<Truck className="size-5" aria-hidden="true" />}>Free delivery around {freeDeliveryArea}</InfoRow>
            <InfoRow icon={<Store className="size-5" aria-hidden="true" />}>Local collection available</InfoRow>
          </ul>

          <ProductFacts product={product} />
          {info && (
            <dl className="mt-3 divide-y divide-line type-secondary">
              {info.ingredients && <FactRow label="Ingredients">{info.ingredients}</FactRow>}
              {info.allergens && <FactRow label="Allergens">{info.allergens}</FactRow>}
              {info.storage && <FactRow label="Storage">{info.storage}</FactRow>}
              {info.shelfLife && <FactRow label="Shelf life">{info.shelfLife}</FactRow>}
            </dl>
          )}

          {more.length > 0 ? (
            <section aria-labelledby="about-heading" className="mt-8">
              <h2 id="about-heading" className="type-card text-ink">
                About this product
              </h2>
              <div className="mt-2 max-w-prose space-y-3 type-body text-ink-soft">
                {more.map((paragraph) => (
                  <p key={paragraph} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="text-spice-700">{icon}</span>
      {children}
    </li>
  );
}

/** Options, prices and stock at a glance, all worked out from the variants. */
function ProductFacts({ product }: { product: Product }) {
  const options = product.attributeKeys
    .map((key) => ({ key, values: attributeValues(product.variants, key) }))
    .filter(({ values }) => values.length > 0);
  const byAttribute = pricesByAttribute(product.attributeKeys, product.variants);
  const range = priceRange(product.variants);
  const availability = productAvailability(product.variants);

  return (
    <section aria-labelledby="details-heading" className="mt-8">
      <h2 id="details-heading" className="type-card text-ink">
        Product details
      </h2>
      <dl className="mt-3 divide-y divide-line rounded-card border border-line bg-white type-secondary">
        {options.map(({ key, values }) => (
          <FactRow key={key} label={humanizeKey(key)}>
            <ValueList values={values} />
          </FactRow>
        ))}
        {byAttribute ? (
          <FactRow label={`Price by ${humanizeKey(byAttribute.key).toLowerCase()}`}>
            <ul className="space-y-1">
              {byAttribute.groups.map((group) => (
                <li key={group.price} className="flex flex-wrap justify-between gap-3">
                  <span>
                    <ValueList values={group.values} />
                  </span>
                  <span className="font-semibold whitespace-nowrap tabular-nums">{formatZAR(group.price)}</span>
                </li>
              ))}
            </ul>
          </FactRow>
        ) : (
          <FactRow label="Price">
            {range.min === range.max ? formatZAR(range.min) : `${formatZAR(range.min)} to ${formatZAR(range.max)}`}
          </FactRow>
        )}
        <FactRow label="Availability">{availabilitySummary(availability)}</FactRow>
        <FactRow label="Category">
          <Link
            href={`/?category=${product.category.slug}#catalogue`}
            className="font-medium text-spice-700 underline-offset-4 hover:text-spice-800 hover:underline"
          >
            {product.category.name}
          </Link>
        </FactRow>
      </dl>
    </section>
  );
}

/** "Plain, Mild, X Hot + Garlic": lines only break between values, never inside one. */
function ValueList({ values }: { values: string[] }) {
  return values.map((value, index) => (
    <span key={value}>
      <span className="wrap-anywhere">{optionLabel(value)}</span>
      {index < values.length - 1 ? ", " : null}
    </span>
  ));
}

function FactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3 px-4 py-3">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </div>
  );
}
