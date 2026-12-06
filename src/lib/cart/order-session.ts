import { useSyncExternalStore } from "react";
import type { CustomerOrder } from "@/lib/types";

// Remembers the order a customer just placed for the confirmation page, in
// sessionStorage only (cleared when the tab closes). /track works without it.

export type RememberedOrder = { phone: string; order: CustomerOrder };

const PREFIX = "sponono-order:";
const listeners = new Set<() => void>();
let cached: { key: string; raw: string | null; value: RememberedOrder | null } | null = null;

export function rememberOrder(order: CustomerOrder, phone: string) {
  try {
    window.sessionStorage.setItem(PREFIX + order.orderNumber, JSON.stringify({ phone, order }));
  } catch {
    // Storage unavailable: the confirmation page falls back to a phone prompt.
  }
  for (const listener of listeners) listener();
}

function read(orderNumber: string): RememberedOrder | null {
  const key = PREFIX + orderNumber;
  let raw: string | null = null;
  try {
    raw = window.sessionStorage.getItem(key);
  } catch {
    raw = null;
  }
  if (cached && cached.key === key && cached.raw === raw) return cached.value;

  let value: RememberedOrder | null = null;
  try {
    const parsed = raw ? (JSON.parse(raw) as RememberedOrder) : null;
    value = parsed && typeof parsed.phone === "string" && parsed.order ? parsed : null;
  } catch {
    value = null;
  }
  cached = { key, raw, value };
  return value;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** `undefined` while hydrating, then the remembered order or null. */
export function useRememberedOrder(orderNumber: string): RememberedOrder | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => read(orderNumber),
    () => undefined,
  );
}
