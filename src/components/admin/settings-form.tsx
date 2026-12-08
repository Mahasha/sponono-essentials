"use client";

import { Boxes, Eye, Hash, Landmark, MessageCircle, Save, Store, Truck, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormMessage, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { useFormAction } from "@/components/ui/use-form-action";
import { updateSettings } from "@/lib/actions/admin-settings";
import { DEMO_STORE, DEMO_STORE_ADMIN } from "@/lib/demo-mode";

export type SettingsValues = {
  demoMode: boolean;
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

/**
 * Store settings, saved to store_settings in Supabase. The On/Off badges show
 * what the shop is doing with the saved values right now.
 */
export function SettingsForm({ values }: { values: SettingsValues }) {
  const { state, formProps, pending } = useFormAction(updateSettings);
  const errors = state.fieldErrors ?? {};
  const whatsappOn = values.whatsappNumber !== "";
  const eftOn = Boolean(values.eftBankName && values.eftAccountHolder && values.eftAccountNumber && values.eftBranchCode);
  const year = new Date().getFullYear();

  return (
    <form {...formProps} noValidate className="space-y-6">
      <Group
        icon={Eye}
        title="Store status"
        status={
          values.demoMode ? (
            <Badge tone="accent">{DEMO_STORE.label}</Badge>
          ) : (
            <StatusBadge on onText="Open for orders" offText="" />
          )
        }
        description={DEMO_STORE_ADMIN.settingsDescription}
        columns={1}
      >
        <div className="flex items-start justify-between gap-4 rounded-control border border-line bg-cream px-4 py-3">
          <div className="min-w-0">
            <label htmlFor="demoMode" className="block cursor-pointer type-label text-ink">
              Demo mode
            </label>
            <p id="demoMode-hint" className="mt-0.5 type-secondary text-ink-soft">
              {DEMO_STORE_ADMIN.settingsHint}
            </p>
          </div>
          <Switch id="demoMode" name="demoMode" defaultChecked={values.demoMode} describedBy="demoMode-hint" />
        </div>
      </Group>

      <Group
        icon={Store}
        title="Store"
        description="Shown in the header, home page, page titles and WhatsApp messages."
      >
        <TextField id="storeName" label="Store name" required defaultValue={values.storeName} error={errors.storeName} />
        <TextField
          id="tagline"
          label="Tagline"
          defaultValue={values.tagline}
          error={errors.tagline}
          hint="One short sentence, shown on the home page."
        />
      </Group>

      <Group
        icon={MessageCircle}
        title="WhatsApp ordering"
        status={<StatusBadge on={whatsappOn} onText="On" offText="Off" />}
        description="Customers send WhatsApp orders to this number, and it's shown as a contact link. Leave empty to switch WhatsApp ordering off."
      >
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
        icon={Landmark}
        title="EFT banking details"
        status={<StatusBadge on={eftOn} onText="EFT checkout on" offText="EFT checkout off" />}
        description="Shown to customers who pay by Manual EFT. EFT checkout stays off until all four fields are filled in."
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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Group icon={Truck} title="Delivery" columns={1}>
          <TextField
            id="freeDeliveryArea"
            label="Free delivery area"
            required
            defaultValue={values.freeDeliveryArea}
            error={errors.freeDeliveryArea}
            hint={`Shown as “Free Delivery around ${values.freeDeliveryArea}” and in the checkout options.`}
          />
        </Group>
        <Group icon={Boxes} title="Stock alerts" columns={1}>
          <TextField
            id="defaultLowStockThreshold"
            label="Default low-stock threshold"
            type="number"
            inputMode="numeric"
            min={0}
            required
            defaultValue={values.defaultLowStockThreshold}
            error={errors.defaultLowStockThreshold}
            hint="Variants at or below this show “Only X left” in the shop and appear in low-stock alerts, unless they have their own level."
          />
        </Group>
        <Group icon={Hash} title="Order numbers" columns={1}>
          <TextField
            id="orderNumberPrefix"
            label="Order number prefix"
            required
            maxLength={6}
            defaultValue={values.orderNumberPrefix}
            error={errors.orderNumberPrefix}
            hint={`1 to 6 letters. Orders look like ${values.orderNumberPrefix}-${year}-0001.`}
          />
        </Group>
      </div>

      {/* Stays above the phone tab bar, and above a host's bottom overlay (e.g. a badge). */}
      <div className="sticky bottom-[calc(3.75rem+max(env(safe-area-inset-bottom),var(--bottom-overlay-height)))] z-20 rounded-card border border-line bg-white/95 p-3 shadow-raised backdrop-blur lg:bottom-[calc(1rem+var(--bottom-overlay-height))]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 sm:flex-1">
            {state.status !== "idle" && state.message ? (
              <FormMessage tone={state.status === "success" ? "success" : "error"}>{state.message}</FormMessage>
            ) : (
              <p className="type-secondary text-ink-soft">Changes show in the shop as soon as you save.</p>
            )}
          </div>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? <Spinner label="Saving" /> : <Save className="size-4" aria-hidden="true" />}
            Save settings
          </Button>
        </div>
      </div>
    </form>
  );
}

function StatusBadge({ on, onText, offText }: { on: boolean; onText: string; offText: string }) {
  return (
    <Badge tone={on ? "success" : "neutral"}>
      <span aria-hidden="true" className={on ? "size-1.5 rounded-full bg-success" : "size-1.5 rounded-full bg-ink-soft"} />
      {on ? onText : offText}
    </Badge>
  );
}

function Group({
  icon: Icon,
  title,
  description,
  status,
  columns = 2,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  status?: ReactNode;
  columns?: 1 | 2;
  children: ReactNode;
}) {
  const headingId = `settings-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <section aria-labelledby={headingId} className="rounded-card border border-line bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-control bg-spice-50 text-spice-700 ring-1 ring-spice-200">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <h2 id={headingId} className="type-ui-heading text-ink">
            {title}
          </h2>
        </div>
        {status}
      </div>
      {description ? <p className="mt-2 type-secondary text-ink-soft">{description}</p> : null}
      <div className={columns === 2 ? "mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2" : "mt-4 grid grid-cols-1 gap-4"}>
        {children}
      </div>
    </section>
  );
}
