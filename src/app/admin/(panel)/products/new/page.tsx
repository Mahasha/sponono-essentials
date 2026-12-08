import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Panel, PanelSkeleton } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader
        title="New product"
        description="Save the product first, then add its variants, prices and stock."
        back={{ href: "/admin/products", label: "Products" }}
      />
      <Suspense fallback={<PanelSkeleton rows={4} />}>
        <NewProductContent />
      </Suspense>
    </>
  );
}

async function NewProductContent() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("categories").select("id, name").order("display_order").order("name");
  if (error) throw new Error(error.message);
  return (
    <Panel title="Product details" id="product-details-heading">
      <div className="p-5">
        <ProductForm categories={data} />
      </div>
    </Panel>
  );
}
