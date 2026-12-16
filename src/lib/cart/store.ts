import { cataloguePhoto, productName, storefrontPhoto } from "../storefront";
import { useSyncExternalStore } from "react";
import type { VariantSnapshot } from "@/lib/types";

// Guest cart persisted in localStorage and shared across tabs.
// Prices here are for display only: place_order re-prices every line.

export type CartItem = {
  variantId: string;
  productSlug: string;
  productName: string;
  variantLabel: string;
  unitPrice: number;
  imageUrl: string | null;
  quantity: number;
  /** Stock when the item was added or last re-checked; caps the quantity. */
  maxQuantity: number;
};

// Only exact pack matches are suitable for the cart. Do not carry demonstration
// imagery across to a live checkout via localStorage.
export function cartPhoto(item: CartItem, demo: boolean) {
  const [weight, flavour] = item.variantLabel.split(" - ");
  return storefrontPhoto(item.imageUrl) ?? cataloguePhoto(demo, item.productSlug, { weight, flavour }, item.unitPrice);
}

export const MAX_LINE_QUANTITY = 999;
const STORAGE_KEY = "sponono-cart-v1";
const EMPTY_CART: CartItem[] = [];

let items: CartItem[] | null = null;
const listeners = new Set<() => void>();

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.variantId === "string" &&
    typeof item.productSlug === "string" &&
    typeof item.productName === "string" &&
    typeof item.variantLabel === "string" &&
    typeof item.unitPrice === "number" &&
    typeof item.quantity === "number" &&
    typeof item.maxQuantity === "number" &&
    (item.imageUrl === null || typeof item.imageUrl === "string")
  );
}

function readStorage(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_CART;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCartItem).filter(item =>
      item.productSlug !== "mango-atchar" || !/^(20|50)kg\b/i.test(item.variantLabel) || /\bPlain$/i.test(item.variantLabel)
    ).map(item => ({
      ...item,
      imageUrl: storefrontPhoto(item.imageUrl),
      productName: productName({ slug: item.productSlug, name: item.productName }),
    })) : EMPTY_CART;
  } catch {
    return EMPTY_CART;
  }
}

function emit() {
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY) {
    items = readStorage();
    emit();
  }
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): CartItem[] {
  if (items === null) items = readStorage();
  return items;
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function commit(next: CartItem[]) {
  items = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private browsing or full storage: the cart still works for this tab.
  }
  emit();
}

function clampQuantity(quantity: number, maxQuantity: number): number {
  const ceiling = Math.max(0, Math.min(MAX_LINE_QUANTITY, maxQuantity));
  return Math.max(0, Math.min(Math.floor(quantity), ceiling));
}

export const cart = {
  /** Adds (or tops up) a line. Returns the quantity now in the cart. */
  add(item: Omit<CartItem, "quantity">, quantity: number): number {
    const current = getSnapshot();
    const existing = current.find((line) => line.variantId === item.variantId);
    const nextQuantity = clampQuantity((existing?.quantity ?? 0) + quantity, item.maxQuantity);
    if (nextQuantity <= 0) return existing?.quantity ?? 0;

    const line: CartItem = { ...item, quantity: nextQuantity };
    commit(
      existing
        ? current.map((entry) => (entry.variantId === item.variantId ? line : entry))
        : [...current, line],
    );
    return nextQuantity;
  },

  setQuantity(variantId: string, quantity: number) {
    const current = getSnapshot();
    const line = current.find((entry) => entry.variantId === variantId);
    if (!line) return;
    const nextQuantity = clampQuantity(quantity, line.maxQuantity);
    commit(
      nextQuantity <= 0
        ? current.filter((entry) => entry.variantId !== variantId)
        : current.map((entry) => (entry.variantId === variantId ? { ...entry, quantity: nextQuantity } : entry)),
    );
  },

  remove(variantId: string) {
    commit(getSnapshot().filter((entry) => entry.variantId !== variantId));
  },

  clear() {
    commit(EMPTY_CART);
  },

  /**
   * Reconciles the cart with live prices and stock. Returns human-readable
   * notes about anything that changed.
   */
  reconcile(snapshots: VariantSnapshot[]): string[] {
    const byId = new Map(snapshots.map((snapshot) => [snapshot.variantId, snapshot]));
    const notes: string[] = [];
    const next: CartItem[] = [];

    for (const line of getSnapshot()) {
      const snapshot = byId.get(line.variantId);
      const name = `${line.productName} (${line.variantLabel})`;
      if (!snapshot || !snapshot.available || snapshot.stockQuantity <= 0) {
        notes.push(`${name} is no longer available and was removed.`);
        continue;
      }
      const quantity = clampQuantity(line.quantity, snapshot.stockQuantity);
      if (quantity < line.quantity) {
        notes.push(`Only ${snapshot.stockQuantity} of ${name} left, so we updated the quantity.`);
      }
      if (Math.abs(snapshot.unitPrice - line.unitPrice) >= 0.005) {
        notes.push(`The price of ${name} changed to R${snapshot.unitPrice.toFixed(2)}.`);
      }
      next.push({
        ...line,
        productName: snapshot.productName,
        variantLabel: snapshot.variantLabel,
        unitPrice: snapshot.unitPrice,
        maxQuantity: snapshot.stockQuantity,
        quantity,
      });
    }

    if (JSON.stringify(next) !== JSON.stringify(getSnapshot())) commit(next);
    return notes;
  },
};

export function useCartItems(): CartItem[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Line total in whole cents, so R 0.10 x 3 stays R 0.30. */
export function lineTotal(line: Pick<CartItem, "unitPrice" | "quantity">): number {
  return (Math.round(line.unitPrice * 100) * line.quantity) / 100;
}

export function cartTotals(lines: CartItem[]): { count: number; subtotal: number } {
  let count = 0;
  let cents = 0;
  for (const line of lines) {
    count += line.quantity;
    cents += Math.round(line.unitPrice * 100) * line.quantity;
  }
  return { count, subtotal: cents / 100 };
}

const noopSubscribe = () => () => {};

/** False during server rendering and hydration, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
