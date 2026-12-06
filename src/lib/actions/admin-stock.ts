"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { getAdminForAction, NOT_AUTHORISED } from "@/lib/admin/auth";
import { CATALOG_TAG } from "@/lib/cache-tags";
import { toFieldErrors, toUserMessage } from "@/lib/errors";
import type { ActionResult } from "@/lib/types";

const adjustSchema = z.object({
  variantId: z.guid(),
  reason: z.enum(["restock", "damaged", "manual_adjustment"], { message: "Choose an adjustment type." }),
  quantity: z
    .number({ message: "Enter a quantity." })
    .int({ message: "Whole numbers only." })
    .min(0, { message: "Quantity can't be negative." })
    .max(100_000, { message: "That quantity is too large." }),
  note: z
    .string()
    .trim()
    .min(3, { message: "Add a short reason, e.g. 'Delivery from supplier'." })
    .max(500, { message: "Keep the note under 500 characters." }),
});

export type AdjustStockInput = z.input<typeof adjustSchema>;

/** Atomically updates stock_quantity and writes a stock_movements row (adjust_stock RPC). */
export async function adjustStock(
  input: AdjustStockInput,
): Promise<ActionResult<{ previousQuantity: number; newQuantity: number }>> {
  const admin = await getAdminForAction();
  if (!admin) return { ok: false, error: NOT_AUTHORISED };

  const parsed = adjustSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Please check the form.", fieldErrors: toFieldErrors(parsed.error.issues) };
  }

  const { data, error } = await admin.supabase.rpc("adjust_stock", {
    p_variant_id: parsed.data.variantId,
    p_reason: parsed.data.reason,
    p_quantity: parsed.data.quantity,
    p_note: parsed.data.note,
  });

  if (error || !data) {
    if (error?.code !== "P0001") console.error("adjust_stock failed", error);
    return { ok: false, error: toUserMessage(error, "Stock could not be updated. Please try again.") };
  }

  updateTag(CATALOG_TAG);
  const result = data as { previous_quantity: number; new_quantity: number };
  return { ok: true, data: { previousQuantity: result.previous_quantity, newQuantity: result.new_quantity } };
}
