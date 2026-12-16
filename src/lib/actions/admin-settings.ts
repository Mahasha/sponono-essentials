"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { getAdminForAction, NOT_AUTHORISED } from "@/lib/admin/auth";
import { formString } from "@/lib/admin/form-data";
import { CATALOG_TAG, SETTINGS_TAG } from "@/lib/cache-tags";
import { DEMO_STORE_ADMIN } from "@/lib/demo-mode";
import { toFieldErrors, toUserMessage } from "@/lib/errors";
import { toWhatsAppNumber } from "@/lib/phone";
import type { FormState } from "@/lib/types";

const optional = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, { message: message ?? `Keep this under ${max} characters.` });

const settingsSchema = z.object({
  demoMode: z.boolean(),
  storeName: z.string().trim().min(1, { message: "Enter the store name." }).max(80),
  tagline: optional(200),
  whatsappNumber: z
    .string()
    .trim()
    .refine((value) => value === "" || toWhatsAppNumber(value) !== null, {
      message: "Enter a South African mobile number, e.g. 082 123 4567 or +27 82 123 4567.",
    }),
  eftBankName: optional(80),
  eftAccountHolder: optional(120),
  eftAccountNumber: z
    .string()
    .trim()
    .refine((value) => value === "" || /^[0-9 ]{4,24}$/.test(value), { message: "Digits only (spaces allowed)." }),
  eftBranchCode: z
    .string()
    .trim()
    .refine((value) => value === "" || /^[0-9 ]{3,12}$/.test(value), { message: "Digits only (spaces allowed)." }),
  freeDeliveryArea: z.string().trim().min(1, { message: "Enter the free delivery area." }).max(80),
  defaultLowStockThreshold: z.coerce
    .number({ message: "Enter a number." })
    .int({ message: "Whole numbers only." })
    .min(0)
    .max(100_000),
  orderNumberPrefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{1,6}$/, { message: "1 to 6 letters, e.g. SE." }),
});

export async function updateSettings(_previous: FormState, formData: FormData): Promise<FormState> {
  const admin = await getAdminForAction();
  if (!admin) return { status: "error", message: NOT_AUTHORISED };

  const parsed = settingsSchema.safeParse({
    // A checkbox switch: sent as "on" only when it is switched on.
    demoMode: formData.get("demoMode") === "on",
    storeName: formString(formData, "storeName"),
    tagline: formString(formData, "tagline"),
    whatsappNumber: formString(formData, "whatsappNumber"),
    eftBankName: formString(formData, "eftBankName"),
    eftAccountHolder: formString(formData, "eftAccountHolder"),
    eftAccountNumber: formString(formData, "eftAccountNumber"),
    eftBranchCode: formString(formData, "eftBranchCode"),
    freeDeliveryArea: formString(formData, "freeDeliveryArea"),
    defaultLowStockThreshold: formString(formData, "defaultLowStockThreshold"),
    orderNumberPrefix: formString(formData, "orderNumberPrefix"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error.issues) };
  }

  const value = parsed.data;
  const bank = [value.eftBankName, value.eftAccountHolder, value.eftAccountNumber, value.eftBranchCode];
  if (!value.demoMode && bank.some(Boolean) && (
    !bank.every(Boolean) || value.eftBankName.toLowerCase() === "example bank" ||
    !/[1-9]/.test(value.eftAccountNumber) || !/[1-9]/.test(value.eftBranchCode)
  )) {
    return { status: "error", message: "Verify all EFT details or clear all four fields before opening checkout." };
  }
  const { error } = await admin.supabase
    .from("store_settings")
    .update({
      demo_mode: value.demoMode,
      store_name: value.storeName,
      tagline: value.tagline || null,
      whatsapp_number: value.whatsappNumber ? toWhatsAppNumber(value.whatsappNumber) : null,
      eft_bank_name: value.eftBankName || null,
      eft_account_holder: value.eftAccountHolder || null,
      eft_account_number: value.eftAccountNumber || null,
      eft_branch_code: value.eftBranchCode || null,
      free_delivery_area: value.freeDeliveryArea,
      default_low_stock_threshold: value.defaultLowStockThreshold,
      order_number_prefix: value.orderNumberPrefix,
    })
    .eq("id", 1);

  if (error) return { status: "error", message: toUserMessage(error) };

  updateTag(SETTINGS_TAG);
  updateTag(CATALOG_TAG);
  const eftComplete = value.eftBankName && value.eftAccountHolder && value.eftAccountNumber && value.eftBranchCode;
  return {
    status: "success",
    message: value.demoMode
      ? DEMO_STORE_ADMIN.savedOn
      : eftComplete
        ? "Settings saved. The shop now shows the new details."
        : "Settings saved. EFT checkout is hidden until all four banking fields are filled in.",
  };
}
