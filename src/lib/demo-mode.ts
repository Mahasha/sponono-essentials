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
// All shopper-facing wording for this mode lives in DEMO_STORE below. It reads
// as a live shop that takes orders on WhatsApp; it never says "demo".

export function isDemoStore(settings: Pick<PublicStoreSettings, "demoMode">): boolean {
  return settings.demoMode;
}

export const DEMO_STORE = {
  /** Admin status badges only. */
  label: "Demo store",
  cartNote: "We confirm stock, delivery and payment on WhatsApp.",
  cartButton: "Review order",
  checkoutTitle: "Send us your order on WhatsApp.",
  checkoutSaved: "We'll confirm stock, delivery and payment with you directly.",
  orderButton: "Send order on WhatsApp",
  footer: "Orders are placed on WhatsApp.",
  trackNote: "For an update on your order, message us on WhatsApp.",
  paymentNotice: "We'll confirm payment details with you on WhatsApp.",
  /** Server Actions (the database refuses with the same meaning). */
  orderRefused: "Online checkout isn't available. Please send your order on WhatsApp.",
  proofRefused: "Please send your proof of payment on WhatsApp.",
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
