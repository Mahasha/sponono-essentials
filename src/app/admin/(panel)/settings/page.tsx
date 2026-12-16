import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireAdmin } from "@/lib/admin/auth";
import { formatSaPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Store settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Store settings" description="Demo mode, branding, WhatsApp and delivery area. Changes show in the shop immediately." />
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <SettingsContent />
      </Suspense>
    </>
  );
}

async function SettingsContent() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("store_settings").select("demo_mode,store_name,tagline,whatsapp_number,free_delivery_area,default_low_stock_threshold,order_number_prefix").eq("id", 1).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The store_settings row is missing. Re-run the database migration.");

  return (
    <SettingsForm
      values={{
        // A database without the column yet counts as a demo store (as in the shop).
        demoMode: data.demo_mode ?? true,
        storeName: data.store_name,
        tagline: data.tagline ?? "",
        whatsappNumber: data.whatsapp_number ? formatSaPhone(`+${data.whatsapp_number}`) : "",
        freeDeliveryArea: data.free_delivery_area,
        defaultLowStockThreshold: data.default_low_stock_threshold,
        orderNumberPrefix: data.order_number_prefix,
      }}
    />
  );
}
