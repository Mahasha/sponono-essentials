import { useSyncExternalStore } from "react";
import { isDeliveryMethod } from "@/lib/delivery";
import type { DeliveryMethod } from "@/lib/types";

// The delivery option picked in the cart drawer or at checkout, so both show
// the same choice. Stored under its own key: the cart's stored format
// (sponono-cart-v1) is unchanged. Shared across tabs like the cart.

const STORAGE_KEY = "sponono-delivery-v1";
export const DEFAULT_DELIVERY_METHOD: DeliveryMethod = "free_local_delivery";

let current: DeliveryMethod | null = null;
const listeners = new Set<() => void>();

function readStorage(): DeliveryMethod {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return isDeliveryMethod(raw) ? raw : DEFAULT_DELIVERY_METHOD;
  } catch {
    return DEFAULT_DELIVERY_METHOD;
  }
}

function emit() {
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY) {
    current = readStorage();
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

function getSnapshot(): DeliveryMethod {
  if (current === null) current = readStorage();
  return current;
}

function getServerSnapshot(): DeliveryMethod {
  return DEFAULT_DELIVERY_METHOD;
}

export function setDeliveryChoice(method: DeliveryMethod) {
  current = method;
  try {
    window.localStorage.setItem(STORAGE_KEY, method);
  } catch {
    // Storage unavailable: the choice still applies in this tab.
  }
  emit();
}

export function useDeliveryChoice(): DeliveryMethod {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
