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
      <Hero settings={settings} categories={catalog.allCategories} />
      <CategoryCards categories={navCategories} />
      <Catalogue categories={catalog.allCategories} products={catalog.products} />
    </>
  );
}
