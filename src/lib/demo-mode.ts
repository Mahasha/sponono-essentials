import type { PublicStoreSettings } from "./types";

// Demo mode
// ---------
// One switch for a shop that is shown before it trades: store_settings.demo_mode,
// set in Admin → Settings → Store status (on by default). While it is on:
//  - shoppers browse, choose options and build a cart as usual;
//  - checkout explains that ordering isn't open yet and asks for no details;
//  - no payment instructions are shown, and banking details never leave the
//    server (toPublicSettings in catalog.ts drops them);
//  - placing orders and attaching proofs of payment are refused here and in the
//    database (supabase/migrations/20261209000000_demo_mode.sql);
//  - search engines are asked not to index the shop.
// Switch it off when prices, stock, banking and contact details are real.
// All shopper-facing demo wording lives in DEMO_STORE below.

export function isDemoStore(settings: Pick<PublicStoreSettings, "demoMode">): boolean {
  return settings.demoMode;
}

export const DEMO_STORE = {
  /** Short label: the header strip and admin status badges. */
  label: "Demo store",
  banner: "Browse and fill your cart. Online ordering isn't open yet.",
  /** Phones: one line. */
  bannerShort: "Online ordering isn't open yet.",
  cartNote: "This is a demo store, so orders can't be placed yet. Your cart stays saved on this device.",
  /** The cart drawer's checkout button: checkout only shows the cart in demo mode. */
  cartButton: "Review your cart",
  checkoutIntro: "Review what's in your cart.",
  checkoutTitle: "Ordering isn't open yet",
  checkoutBody: (storeName: string) =>
    `This is a demo of ${storeName}. You can browse products, choose options and build a cart, but orders can't be placed and no payments are taken yet.`,
  checkoutWorks: [
    "Browse the shop and compare products",
    "Choose weights, flavours, sizes and colours",
    "Add to your cart and change quantities",
  ],
  checkoutSaved: "Your cart stays saved on this device.",
  footer: "Online ordering isn't open yet.",
  trackNote: "This is a demo store, so there are no orders to track yet.",
  paymentNotice: "No payments are taken in this demo store, so there is nothing to pay.",
  /** Server Actions (the database refuses with the same meaning). */
  orderRefused: "This is a demo store, so orders can't be placed yet.",
  proofRefused: "This is a demo store, so payments and proofs of payment can't be accepted yet.",
} as const;

export const DEMO_STORE_ADMIN = {
  dashboard:
    "Demo mode is on. Shoppers can browse and build a cart, but can't place orders or see payment details. Switch it off in Settings when the shop is ready to trade.",
  settingsDescription:
    "While demo mode is on, shoppers can browse and build a cart, but checkout is closed: no orders, payment details or proof-of-payment uploads.",
  settingsHint: "Switch off only when your prices, stock, banking details and contact details are real.",
  savedOn: "Settings saved. Demo mode is on: shoppers can browse but can't order.",
  savedOff: "Settings saved. The shop is open for orders.",
} as const;
