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
        <section id="school" className="page-container mb-10 scroll-mt-32">
          <div className="rounded-card border-l-4 border-gold-400 bg-sand">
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
