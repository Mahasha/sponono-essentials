"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { getAdminForAction, NOT_AUTHORISED } from "@/lib/admin/auth";
import { CATALOG_TAG } from "@/lib/cache-tags";
import { toUserMessage } from "@/lib/errors";
import { Constants } from "@/lib/supabase/database.types";
import type { ActionResult, OrderStatus, PaymentStatus } from "@/lib/types";

const orderIdSchema = z.guid();
const orderStatusSchema = z.enum(Constants.public.Enums.order_status);
const paymentStatusSchema = z.enum(Constants.public.Enums.payment_status);

// Stock deduction/restoration happens in the database trigger
// (handle_order_stock), so these actions only change the status. A trigger
// error such as "Not enough stock for ..." is returned to the admin as-is.

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<ActionResult> {
  const admin = await getAdminForAction();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };
  if (!orderIdSchema.safeParse(orderId).success || !orderStatusSchema.safeParse(status).success) {
    return { ok: false, error: "Invalid order update." };
  }

  const { data, error } = await admin.supabase
    .from("orders")
    .update({ order_status: status })
    .eq("id", orderId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code !== "P0001") console.error("order status update failed", error);
    return { ok: false, error: toUserMessage(error, "The order could not be updated.") };
  }
  if (!data) return { ok: false, error: "Order not found." };

  // Confirming or cancelling changes stock levels shown in the shop.
  updateTag(CATALOG_TAG);
  return { ok: true, data: null };
}

export async function updatePaymentStatus(orderId: string, status: PaymentStatus): Promise<ActionResult> {
  const admin = await getAdminForAction();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };
  if (!orderIdSchema.safeParse(orderId).success || !paymentStatusSchema.safeParse(status).success) {
    return { ok: false, error: "Invalid payment update." };
  }

  const { data, error } = await admin.supabase
    .from("orders")
    .update({ payment_status: status })
    .eq("id", orderId)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code !== "P0001") console.error("payment status update failed", error);
    return { ok: false, error: toUserMessage(error, "The payment status could not be updated.") };
  }
  if (!data) return { ok: false, error: "Order not found." };

  // Marking an order paid for the first time deducts stock.
  updateTag(CATALOG_TAG);
  return { ok: true, data: null };
}
