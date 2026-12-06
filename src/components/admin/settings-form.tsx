"use client";

import { Save } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useFormAction } from "@/components/ui/use-form-action";
import { updateSettings } from "@/lib/actions/admin-settings";

export type SettingsValues = {
  storeName: string;
  tagline: string;
  whatsappNumber: string;
  eftBankName: string;
  eftAccountHolder: string;
  eftAccountNumber: string;
  eftBranchCode: string;
  freeDeliveryArea: string;
  defaultLowStockThreshold: number;
  orderNumberPrefix: string;
};

export function SettingsForm({ values }: { values: SettingsValues }) {
  const { state, formProps, pending } = useFormAction(updateSettings);
  const errors = state.fieldErrors ?? {};

  return (
    <form {...formProps} noValidate className="space-y-6">
      <Group title="Store" description="Shown in the header, hero banner, page titles and WhatsApp messages.">
        <TextField id="storeName" label="Store name" required defaultValue={values.storeName} error={errors.storeName} />
        <TextField
          id="tagline"
          label="Tagline"
          defaultValue={values.tagline}
          error={errors.tagline}
          hint="One short sentence under the store name."
        />
      </Group>

      <Group title="WhatsApp" description="Customers send WhatsApp orders to this number. Leave empty to hide WhatsApp checkout.">
        <TextField
          id="whatsappNumber"
          label="WhatsApp number"
          type="tel"
          inputMode="tel"
          defaultValue={values.whatsappNumber}
          error={errors.whatsappNumber}
          hint="e.g. 082 123 4567. Saved in international format (27821234567)."
        />
      </Group>

      <Group
        title="EFT banking details"
        description="Shown to customers who choose Manual EFT. EFT checkout is hidden until all four fields are filled in."
      >
        <TextField id="eftBankName" label="Bank" defaultValue={values.eftBankName} error={errors.eftBankName} />
        <TextField
          id="eftAccountHolder"
          label="Account holder"
          defaultValue={values.eftAccountHolder}
          error={errors.eftAccountHolder}
        />
        <TextField
          id="eftAccountNumber"
          label="Account number"
          inputMode="numeric"
          defaultValue={values.eftAccountNumber}
          error={errors.eftAccountNumber}
        />
        <TextField
          id="eftBranchCode"
          label="Branch code"
          inputMode="numeric"
          defaultValue={values.eftBranchCode}
          error={errors.eftBranchCode}
        />
      </Group>

      <Group title="Delivery & stock">
        <TextField
          id="freeDeliveryArea"
          label="Free delivery area"
          required
          defaultValue={values.freeDeliveryArea}
          error={errors.freeDeliveryArea}
          hint='Used in "Free Delivery around …" and the delivery options at checkout.'
        />
        <TextField
          id="defaultLowStockThreshold"
          label="Default low-stock threshold"
          type="number"
          inputMode="numeric"
          min={0}
          required
          defaultValue={values.defaultLowStockThreshold}
          error={errors.defaultLowStockThreshold}
          hint="Variants at or below this level show “Only X left” and appear in low-stock alerts."
        />
        <TextField
          id="orderNumberPrefix"
          label="Order number prefix"
          required
          maxLength={6}
          defaultValue={values.orderNumberPrefix}
          error={errors.orderNumberPrefix}
          hint="Order numbers look like SE-2026-0001."
        />
      </Group>

      {state.status !== "idle" && state.message ? (
        <FormMessage tone={state.status === "success" ? "success" : "error"}>{state.message}</FormMessage>
      ) : null}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Spinner label="Saving" /> : <Save className="size-4" aria-hidden="true" />}
        Save settings
      </Button>
    </form>
  );
}

function Group({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const headingId = `settings-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <section aria-labelledby={headingId} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 id={headingId} className="font-semibold">
        {title}
      </h2>
      {description ? <p className="mt-1 text-sm text-ink-soft">{description}</p> : null}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}
