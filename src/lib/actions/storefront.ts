"use server";

import { z } from "zod";
import { getStoreSettings } from "@/lib/catalog";
import { DEMO_STORE, isDemoStore } from "@/lib/demo-mode";
import { toFieldErrors, toUserMessage } from "@/lib/errors";
import { isValidOrderNumber, normalizeOrderNumber, toCustomerOrder } from "@/lib/orders";
import { normalizeSaPhone } from "@/lib/phone";
import { createPublicClient } from "@/lib/supabase/public";
import type { ActionResult, CustomerOrder, VariantSnapshot } from "@/lib/types";

// Customer-facing Server Actions. They run with the public key only; the
// database functions they call validate everything again and re-price orders.
// Note: there is no rate limiting here; see README "Security notes".

const phoneSchema = z
  .string()
  .trim()
  .refine((value) => normalizeSaPhone(value) !== null, {
    message: "Enter a valid South African phone number, e.g. 082 123 4567.",
  });

const orderNumberSchema = z
  .string()
  .trim()
  .refine(isValidOrderNumber, { message: "Enter your order number, e.g. SE-2026-0001." });

const checkoutSchema = z
  .object({
    customerName: z
      .string()
      .trim()
      .min(2, { message: "Please enter your name." })
      .max(120, { message: "Name is too long." }),
    customerPhone: phoneSchema,
    deliveryMethod: z.enum(["free_local_delivery", "collection", "outside_area_quote"], {
      message: "Please choose a delivery option.",
    }),
    deliveryAddress: z.string().trim().max(500, { message: "Address is too long." }),
    paymentMethod: z.enum(["whatsapp", "manual_eft", "cash_on_delivery"], {
      message: "Please choose a payment option.",
    }),
    notes: z.string().trim().max(1000, { message: "Notes are too long (1000 characters max)." }),
    items: z
      .array(
        z.object({
          variantId: z.guid(),
          quantity: z.number().int().min(1).max(999),
        }),
      )
      .min(1, { message: "Your cart is empty." })
      .max(50, { message: "An order can contain at most 50 different items." }),
  })
  .superRefine((value, ctx) => {
    if (value.deliveryMethod !== "collection" && value.deliveryAddress.length < 5) {
      ctx.addIssue({
        code: "custom",
        path: ["deliveryAddress"],
        message: "Please enter your delivery address.",
      });
    }
    if (value.paymentMethod === "cash_on_delivery" && value.deliveryMethod === "outside_area_quote") {
      ctx.addIssue({
        code: "custom",
        path: ["paymentMethod"],
        message: "Cash on delivery is only available for local delivery and collection.",
      });
    }
  });

export type CheckoutInput = z.input<typeof checkoutSchema>;

export async function placeOrder(input: CheckoutInput): Promise<ActionResult<CustomerOrder>> {
  // Demo stores take no orders (the database refuses them too).
  if (isDemoStore(await getStoreSettings())) return { ok: false, error: DEMO_STORE.orderRefused };

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields.",
      fieldErrors: toFieldErrors(parsed.error.issues),
    };
  }

  const order = parsed.data;
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("place_order", {
    p_customer_name: order.customerName,
    p_customer_phone: order.customerPhone,
    p_delivery_method: order.deliveryMethod,
    p_delivery_address: order.deliveryMethod === "collection" ? "" : order.deliveryAddress,
    p_payment_method: order.paymentMethod,
    p_notes: order.notes,
    p_items: order.items.map((item) => ({ variant_id: item.variantId, quantity: item.quantity })),
  });

  if (error || !data) {
    if (error?.code !== "P0001") console.error("place_order failed", error);
    return { ok: false, error: toUserMessage(error, "We couldn't place your order. Please try again.") };
  }

  return { ok: true, data: toCustomerOrder(data) };
}

const lookupSchema = z.object({ orderNumber: orderNumberSchema, phone: phoneSchema });

export async function lookupOrder(
  orderNumber: string,
  phone: string,
): Promise<ActionResult<CustomerOrder>> {
  const parsed = lookupSchema.safeParse({ orderNumber, phone });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields.",
      fieldErrors: toFieldErrors(parsed.error.issues),
    };
  }

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_order_tracking", {
    p_order_number: normalizeOrderNumber(parsed.data.orderNumber),
    p_customer_phone: parsed.data.phone,
  });

  if (error) {
    console.error("get_order_tracking failed", error);
    return { ok: false, error: toUserMessage(error, "We couldn't look up that order. Please try again.") };
  }
  if (!data) {
    return {
      ok: false,
      error: "We couldn't find an order with that order number and phone number.",
    };
  }

  return { ok: true, data: toCustomerOrder(data) };
}

const proofSchema = z.object({
  orderNumber: orderNumberSchema,
  phone: phoneSchema,
  filePath: z.string().trim().min(10).max(300),
});

export async function attachProofOfPayment(
  orderNumber: string,
  phone: string,
  filePath: string,
): Promise<ActionResult> {
  if (isDemoStore(await getStoreSettings())) return { ok: false, error: DEMO_STORE.proofRefused };

  const parsed = proofSchema.safeParse({ orderNumber, phone, filePath });
  if (!parsed.success) {
    return { ok: false, error: "We couldn't link that file to your order. Please try again." };
  }

  const supabase = createPublicClient();
  const { error } = await supabase.rpc("attach_proof_of_payment", {
    p_order_number: normalizeOrderNumber(parsed.data.orderNumber),
    p_customer_phone: parsed.data.phone,
    p_file_path: parsed.data.filePath,
  });

  if (error) {
    if (error.code !== "P0001") console.error("attach_proof_of_payment failed", error);
    return { ok: false, error: toUserMessage(error, "We couldn't save your proof of payment. Please try again.") };
  }

  return { ok: true, data: null };
}

const snapshotSchema = z.array(z.guid()).max(50);

/** Live price and stock for the variants in a guest cart. */
export async function getCartSnapshots(variantIds: string[]): Promise<ActionResult<VariantSnapshot[]>> {
  const parsed = snapshotSchema.safeParse(variantIds);
  if (!parsed.success) return { ok: false, error: "Your cart could not be checked." };
  if (parsed.data.length === 0) return { ok: true, data: [] };

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("product_variants")
    .select(
      "id, label, price_zar, stock_quantity, is_active, products!inner(name, is_active, categories!inner(is_active))",
    )
    .in("id", parsed.data)
    .eq("is_active", true)
    .eq("products.is_active", true)
    .eq("products.categories.is_active", true);

  if (error) {
    console.error("cart snapshot failed", error);
    return { ok: false, error: "We couldn't check your cart right now." };
  }

  const found = new Map(data.map((row) => [row.id, row]));
  return {
    ok: true,
    data: parsed.data.map((variantId) => {
      const row = found.get(variantId);
      return row
        ? {
            variantId,
            available: true,
            productName: row.products.name,
            variantLabel: row.label,
            unitPrice: Number(row.price_zar),
            stockQuantity: row.stock_quantity,
          }
        : {
            variantId,
            available: false,
            productName: "",
            variantLabel: "",
            unitPrice: 0,
            stockQuantity: 0,
          };
    }),
  };
}
