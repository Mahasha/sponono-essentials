"use client";

import { ShoppingBag } from "lucide-react";
import { cartTotals, useCartItems } from "@/lib/cart/store";
import { useCartUI } from "./cart-provider";

export function CartButton() {
  const { openCart } = useCartUI();
  const { count } = cartTotals(useCartItems());

  return (
    <button
      type="button"
      onClick={openCart}
      aria-haspopup="dialog"
      className="relative inline-flex min-h-11 items-center gap-2 rounded-control border border-on-action bg-action px-3.5 font-semibold text-on-action shadow-control hover:shadow-none active:shadow-none"
      aria-label={count > 0 ? `Open cart, ${count} item${count === 1 ? "" : "s"}` : "Open cart"}
    >
      <ShoppingBag className="size-5" aria-hidden="true" />
      <span className="hidden sm:inline">Cart</span>
      {count > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -top-2 -right-2 grid min-w-6 place-items-center rounded-full bg-action px-1.5 text-xs font-bold text-on-action ring-1 ring-on-action"
        >
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </button>
  );
}
