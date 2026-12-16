"use client";

import { ArrowRight, ShoppingBag, Trash2, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ProductImage } from "@/components/ui/product-image";
import { setDeliveryChoice, useDeliveryChoice } from "@/lib/cart/delivery-choice";
import { cart, cartPhoto, cartTotals, lineTotal, MAX_LINE_QUANTITY, useCartItems, type CartItem } from "@/lib/cart/store";
import { deliveryOption } from "@/lib/delivery";
import { DEMO_STORE } from "@/lib/demo-mode";
import { formatZAR } from "@/lib/format";
import { useCartUI } from "./cart-provider";
import { BusinessDetails } from "./business-details";
import { CourierNote } from "./courier-note";
import { DeliveryOptions } from "./delivery-options";
import { QuantityStepper } from "./quantity-stepper";

export function CartDrawer({ settings, freeDeliveryArea, demoMode, whatsapp }: { settings: import("@/lib/types").PublicStoreSettings; whatsapp: string | null; freeDeliveryArea: string; demoMode: boolean }) {
  const { isOpen, closeCart } = useCartUI();
  const items = useCartItems();
  const delivery = useDeliveryChoice();
  const { count, subtotal } = cartTotals(items);
  const option = deliveryOption(delivery, freeDeliveryArea);
  // The last removed line, so an accidental tap can be undone.
  const [removed, setRemoved] = useState<CartItem | null>(null);
  const undoRef = useRef<HTMLButtonElement>(null);

  // The removed line's button is gone: move focus to Undo so it stays in the drawer.
  useEffect(() => {
    if (removed) undoRef.current?.focus();
  }, [removed]);

  function close() {
    setRemoved(null);
    closeCart();
  }

  function remove(item: CartItem) {
    cart.remove(item.variantId);
    setRemoved(item);
  }

  function undo() {
    if (!removed) return;
    const { quantity, ...line } = removed;
    cart.add(line, quantity);
    setRemoved(null);
  }

  return (
    <Dialog
      open={isOpen}
      onClose={close}
      variant="drawer"
      title="Your cart"
      description={count > 0 ? `${count} item${count === 1 ? "" : "s"}` : undefined}
      footer={
        items.length > 0 ? (
          <div className="space-y-2">
            <dl className="space-y-1.5 type-secondary">
              <div className="hidden justify-between gap-4 sm:flex">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="font-semibold text-ink tabular-nums">{formatZAR(subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt><button type="button" className="min-h-9 font-semibold text-accent underline" onClick={() => {
                  document.querySelector<HTMLInputElement>('input[name="cart-delivery"]:checked')?.focus();
                }}>Change delivery</button></dt>
                <dd className="font-semibold text-ink">{option.totalLabel}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-line pt-1">
                <dt className="type-label text-ink">Total</dt>
                <dd className="text-xl font-bold text-ink tabular-nums">{formatZAR(subtotal)}</dd>
              </div>
            </dl>
            <p className="sr-only" aria-live="polite">
              {`Cart total ${formatZAR(subtotal)}`}
            </p>
            {demoMode ? (
              <p className="text-sm text-ink-soft">
                {DEMO_STORE.cartNote}
              </p>
            ) : null}
            <div className="space-y-1">
              <ButtonLink href="/checkout" onClick={close} size="lg" fullWidth>
                {demoMode ? DEMO_STORE.cartButton : "Proceed to checkout"}
                <ArrowRight className="size-5" aria-hidden="true" />
              </ButtonLink>
              <Button variant="ghost" className="max-sm:hidden" fullWidth onClick={close}>
                Continue shopping
              </Button>
            </div>
          </div>
        ) : null
      }
    >
      {removed ? (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-control border border-line bg-sand px-3 py-2">
          <p role="status" className="min-w-0 type-secondary text-ink">
            Removed {removed.productName} ({removed.variantLabel}).
          </p>
          <Button ref={undoRef} variant="secondary" size="sm" onClick={undo}>
            <Undo2 className="size-4" aria-hidden="true" />
            Undo
          </Button>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="flex flex-col items-center px-4 py-14 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-sand text-accent">
            <ShoppingBag className="size-8" aria-hidden="true" />
          </span>
          <p className="mt-4 type-card text-ink">Your cart is empty</p>
          <p className="mt-1 type-secondary text-ink-soft">Browse the shop and add something you like.</p>
          <ButtonLink href="/#catalogue" onClick={close} variant="secondary" className="mt-5">
            Start shopping
          </ButtonLink>
        </div>
      ) : (
        <>
          <ul aria-label="Items in your cart" className="divide-y divide-line">
            {items.map((item) => (
              <CartLine demo={demoMode} key={item.variantId} item={item} onRemove={remove} onNavigate={close} />
            ))}
          </ul>
          <div className="mt-2 border-t border-line pt-4">
            <DeliveryOptions titles={settings.deliveryTitles}
              name="cart-delivery"
              idPrefix="cart-delivery"
              area={freeDeliveryArea}
              value={delivery}
              onChange={setDeliveryChoice}
              legend="Delivery"
              compact
            />
            {delivery === "outside_area_quote" ? (
              <>
                <CourierNote whatsapp={whatsapp} />
                <BusinessDetails settings={settings} />
              </>
            ) : null}
          </div>
          <Button variant="ghost" className="mt-3 sm:hidden" fullWidth onClick={close}>
            Continue shopping
          </Button>
        </>
      )}
    </Dialog>
  );
}

function CartLine({
  demo,
  item,
  onRemove,
  onNavigate,
}: {
  demo: boolean;
  item: CartItem;
  onRemove: (item: CartItem) => void;
  onNavigate: () => void;
}) {
  const max = Math.min(item.maxQuantity, MAX_LINE_QUANTITY);
  const name = `${item.productName} (${item.variantLabel})`;

  return (
    <li className="flex gap-3 py-4 first:pt-0">
      <div className="relative size-14 shrink-0 sm:size-20 overflow-hidden rounded-control border border-line bg-white">
        <ProductImage src={cartPhoto(item, demo)} productSlug={item.productSlug} alt="" sizes="80px" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-col items-start justify-between gap-1 sm:flex-row sm:gap-3">
          <div className="min-w-0">
            <a
              href={`/products/${item.productSlug}`}
              onClick={onNavigate}
              className="line-clamp-2 type-label text-ink hover:text-accent hover:underline"
            >
              {item.productName}
            </a>
            <p className="type-secondary text-ink-soft">{item.variantLabel}</p>
          </div>
          <p className="type-price whitespace-nowrap text-ink">{formatZAR(lineTotal(item))}</p>
        </div>
        {item.quantity > 1 && <p className="type-secondary text-ink-soft">{formatZAR(item.unitPrice)} each</p>}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <QuantityStepper
            size="sm"
            value={item.quantity}
            max={max}
            onChange={(quantity) => cart.setQuantity(item.variantId, quantity)}
            label={`Quantity of ${name}`}
          />
          <Button variant="ghost" size="sm" onClick={() => onRemove(item)} aria-label={`Remove ${name} from your cart`}>
            <Trash2 className="size-4" aria-hidden="true" />
            Remove
          </Button>
        </div>
        {item.quantity >= max && max < MAX_LINE_QUANTITY ? (
          <p className="mt-1.5 type-secondary text-warning">Only {max} available</p>
        ) : null}
      </div>
    </li>
  );
}
