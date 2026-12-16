import type { Enums } from "./supabase/database.types";

export type DeliveryMethod = Enums<"delivery_method">;
export type PaymentMethod = Enums<"payment_method">;
export type PaymentStatus = Enums<"payment_status">;
export type OrderStatus = Enums<"order_status">;
export type StockMovementReason = Enums<"stock_movement_reason">;

/** Variant attribute pairs, e.g. { weight: "1kg", flavour: "Hot" }. */
export type VariantAttributes = Record<string, string>;

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export type EftDetails = {
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  branchCode: string;
};

/** Store settings that are safe to send to the browser. */
export type PublicStoreSettings = {
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  hours?: string | null;
  days?: string | null;
  deliveryTitles?: Partial<Record<DeliveryMethod, string>>;
  storeName: string;
  tagline: string | null;
  /** International format without "+", e.g. 27821234567. */
  whatsappNumber: string | null;
  freeDeliveryArea: string;
  defaultLowStockThreshold: number;
  /** Null when banking details are incomplete, and always in demo mode (EFT checkout is then hidden). */
  eft: EftDetails | null;
  /** Demo store: browsing and carts only, no ordering (see src/lib/demo-mode.ts). */
  demoMode: boolean;
};

export type CatalogCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

/** A category plus how many listed products it has, for navigation and category cards. */
export type NavCategory = CatalogCategory & { productCount: number };

export type CatalogVariant = {
  id: string;
  sku: string;
  label: string;
  attributes: VariantAttributes;
  priceZar: number;
  stockQuantity: number;
  /** Effective threshold: the variant's own, or the store default. */
  lowStockThreshold: number;
  imageUrl: string | null;
};

export type ProductSummary = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string | null;
  /** Cheapest active variant. */
  fromPrice: number | null;
  /** Dearest active variant (equal to fromPrice when every variant costs the same). */
  maxPrice: number | null;
  variantCount: number;
  inStock: boolean;
  /** Product-level stock: low_stock when every option still in stock is running low. */
  availability: StockStatus;
  /** The choices on offer, e.g. ["3 weights", "7 flavours"]. Empty for a single variant. */
  optionSummary: string[];
  /** Lower-cased text used by the live search. */
  searchText: string;
};

export type ProductDetail = {
  ingredients?: string;
  allergens?: string;
  shelfLife?: string;
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  category: CatalogCategory;
  attributeKeys: string[];
  variants: CatalogVariant[];
};

export type Catalog = {
  /** Active categories that currently have products. */
  categories: CatalogCategory[];
  products: ProductSummary[];
  /** Every active category in display order, including empty ones (navigation). */
  allCategories: CatalogCategory[];
};

export type OrderLine = {
  productName: string;
  variantLabel: string;
  unitPriceZar: number;
  quantity: number;
  lineTotalZar: number;
};

/** An order as the customer sees it (checkout confirmation and tracking). */
export type CustomerOrder = {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  totalZar: number;
  notes: string | null;
  createdAt: string | null;
  hasProofOfPayment: boolean;
  /** Secret folder for proof-of-payment uploads (unpaid EFT orders only). */
  popUploadToken: string | null;
  items: OrderLine[];
};

/** Live price/stock for a cart line, used to reconcile the guest cart. */
export type VariantSnapshot = {
  variantId: string;
  available: boolean;
  productName: string;
  variantLabel: string;
  unitPrice: number;
  stockQuantity: number;
};

export type FieldErrors = Record<string, string>;

export type ActionFailure = { ok: false; error: string; fieldErrors?: FieldErrors };
export type ActionResult<T = null> = { ok: true; data: T } | ActionFailure;

/** State shape for forms driven by useActionState. */
export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: FieldErrors;
  /** Non-secret values echoed back so a re-rendered form keeps them. */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };
