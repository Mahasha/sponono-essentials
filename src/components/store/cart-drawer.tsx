"use client";

import Link from "next/link";
import { ShoppingBag, Trash2, Truck } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ProductImage } from "@/components/ui/product-image";
import { cart, cartTotals, MAX_LINE_QUANTITY, useCartItems } from "@/lib/cart/store";
import { formatZAR } from "@/lib/format";
import { useCartUI } from "./cart-provider";
import { QuantityStepper } from "./quantity-stepper";

export function CartDrawer({ freeDeliveryArea }: { freeDeliveryArea: string }) {
  const { isOpen, closeCart } = useCartUI();
  const items = useCartItems();
  const { count, subtotal } = cartTotals(items);

  return (
    <Dialog
      open={isOpen}
      onClose={closeCart}
      variant="drawer"
      title="Your cart"
      description={count > 0 ? `${count} item${count === 1 ? "" : "s"}` : undefined}
      footer={
        items.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-base font-semibold">Subtotal</span>
              <span className="text-xl font-bold">{formatZAR(subtotal)}</span>
            </div>
            <p className="flex items-center gap-2 text-sm text-ink-soft">
              <Truck className="size-4 shrink-0 text-spice-700" aria-hidden="true" />
              Free delivery around {freeDeliveryArea}. Courier quotes for other areas.
            </p>
            <ButtonLink href="/checkout" onClick={closeCart} size="lg" fullWidth>
              Checkout
            </ButtonLink>
            <button
              type="button"
              onClick={closeCart}
              className="w-full py-2 text-sm font-semibold text-spice-800 underline-offset-4 hover:underline"
            >
              Continue shopping
            </button>
          </div>
        ) : null
      }
    >
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <ShoppingBag className="size-10 text-stone-400" aria-hidden="true" />
          <p className="font-semibold">Your cart is empty</p>
          <p className="text-sm text-ink-soft">Browse the shop and add something you like.</p>
          <ButtonLink href="/" onClick={closeCart} variant="secondary">
            Start shopping
          </ButtonLink>
        </div>
      ) : (
        <ul className="divide-y divide-stone-200">
          {items.map((item) => (
            <li key={item.variantId} className="flex gap-3 py-4">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-sand">
                <ProductImage src={item.imageUrl} productSlug={item.productSlug} alt={item.productName} sizes="80px" />
              </div>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/products/${item.productSlug}`}
                  onClick={closeCart}
                  className="line-clamp-2 font-semibold hover:underline"
                >
                  {item.productName}
                </Link>
                <p className="text-sm text-ink-soft">{item.variantLabel}</p>
                <p className="mt-0.5 text-sm font-semibold">{formatZAR(item.unitPrice)} each</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <QuantityStepper
                    size="sm"
                    value={item.quantity}
                    max={Math.min(item.maxQuantity, MAX_LINE_QUANTITY)}
                    onChange={(quantity) => cart.setQuantity(item.variantId, quantity)}
                    label={`Quantity for ${item.productName} ${item.variantLabel}`}
                  />
                  <button
                    type="button"
                    onClick={() => cart.remove(item.variantId)}
                    className="rounded-lg p-2 text-ink-soft hover:bg-red-50 hover:text-red-700"
                    aria-label={`Remove ${item.productName} ${item.variantLabel}`}
                  >
                    <Trash2 className="size-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
