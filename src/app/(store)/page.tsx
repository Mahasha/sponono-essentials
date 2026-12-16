import Image from "next/image";
import stationery from "@/assets/photos/categories/school-everyday-essentials.jpg";
import { Catalogue } from "@/components/store/catalogue";
import { CategoryCards } from "@/components/store/category-cards";
import { Hero } from "@/components/store/hero";
import { getCatalog, getNavCategories, getStoreSettings } from "@/lib/catalog";

export default async function HomePage() {
  const [settings, catalog, navCategories] = await Promise.all([
    getStoreSettings(),
    getCatalog(),
    getNavCategories(),
  ]);

  return (
    <>
      <Hero settings={settings} />
      <CategoryCards categories={navCategories.filter((category) => category.productCount > 0)} />
      <Catalogue categories={catalog.allCategories} products={catalog.products} />
      {navCategories.some((category) => category.slug === "school-everyday-essentials" && !category.productCount) && (
        <section className="page-container mb-10">
          <div className="grid items-center overflow-hidden rounded-card bg-sand sm:grid-cols-[1fr_2fr]">
            <Image src={stationery} alt="Notebooks, glue sticks and coloured pencils" sizes="(min-width: 640px) 33vw, 100vw" />
            <div className="p-5 sm:p-8">
              <h2 className="type-section">School &amp; Everyday Essentials</h2>
              <p className="mt-2 type-body text-ink-soft">Coming soon — stationery and everyday school supplies.</p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
