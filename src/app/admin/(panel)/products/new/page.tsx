import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { PageHeader, Panel, PanelSkeleton } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <>
      <Link
        href="/admin/products"
        className="mb-4 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-spice-800 hover:underline"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Products
      </Link>
      <PageHeader title="New product" description="Save the product first, then add its variants, prices and stock." />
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
    <Panel title="Product details">
      <div className="p-5">
        <ProductForm categories={data} />
      </div>
    </Panel>
  );
}
