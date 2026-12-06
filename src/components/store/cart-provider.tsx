"use client";

import { createContext, use, useMemo, useState, type ReactNode } from "react";

type CartUI = {
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
};

const CartUIContext = createContext<CartUI | null>(null);

/** Holds the open/closed state of the slide-out cart drawer. */
export function CartProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const value = useMemo<CartUI>(
    () => ({
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
    }),
    [isOpen],
  );
  return <CartUIContext value={value}>{children}</CartUIContext>;
}

export function useCartUI(): CartUI {
  const value = use(CartUIContext);
  if (!value) throw new Error("useCartUI must be used inside <CartProvider>");
  return value;
}
