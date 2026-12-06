import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryManager, type AdminCategory } from "@/components/admin/category-manager";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader
        title="Categories"
        description="Group products in the shop. Hidden categories (and their products) don't appear to customers."
      />
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <CategoriesContent />
      </Suspense>
    </>
  );
}

async function CategoriesContent() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, description, display_order, is_active, products(count)")
    .order("display_order")
    .order("name");
  if (error) throw new Error(error.message);

  const categories: AdminCategory[] = data.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    displayOrder: row.display_order,
    isActive: row.is_active,
    productCount: row.products[0]?.count ?? 0,
  }));

  return <CategoryManager categories={categories} />;
}
