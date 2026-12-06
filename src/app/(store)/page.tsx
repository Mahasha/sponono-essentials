import { Catalogue } from "@/components/store/catalogue";
import { Hero } from "@/components/store/hero";
import { getCatalog, getStoreSettings } from "@/lib/catalog";

export default async function HomePage() {
  const [settings, catalog] = await Promise.all([getStoreSettings(), getCatalog()]);

  return (
    <>
      <Hero settings={settings} />
      <Catalogue categories={catalog.categories} products={catalog.products} />
    </>
  );
}
