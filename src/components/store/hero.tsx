import { MessageCircle, PackageSearch, ShoppingBag, Store, Truck } from "lucide-react";
import { buttonClasses, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { BrandPattern } from "@/components/brand/brand-pattern";
import { ProductPlaceholder } from "@/components/ui/placeholders/product-placeholder";
import type { CatalogCategory, PublicStoreSettings } from "@/lib/types";

// Builds "a, b and c" from category names, e.g. for the supporting line.
function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "everyday essentials";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function Hero({ settings, categories }: { settings: PublicStoreSettings; categories: CatalogCategory[] }) {
  const tagline = settings.tagline ?? "Everyday essentials. Close to home.";
  const categoryNames = joinNames(categories.map((category) => category.name));

  return (
    <section className="border-b border-line bg-cream">
      <Container className="grid items-center gap-10 py-section lg:grid-cols-2 lg:gap-12 lg:py-section-wide">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-gold-100 px-3.5 py-1.5 text-sm font-semibold text-gold-900 ring-1 ring-gold-300">
            <Truck className="size-4" aria-hidden="true" />
            Free delivery around {settings.freeDeliveryArea}
          </p>

          <h1 className="type-hero mt-5 text-ink">{tagline}</h1>

          <p className="mt-4 type-body text-ink-soft">
            Your local shop for {categoryNames} in {settings.freeDeliveryArea}. Fair prices, friendly service and free
            delivery to your door.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="#catalogue" variant="primary" size="lg">
              <ShoppingBag className="size-5" aria-hidden="true" />
              Shop now
            </ButtonLink>
            {settings.whatsappNumber ? (
              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ variant: "whatsapp", size: "lg" })}
              >
                <MessageCircle className="size-5" aria-hidden="true" />
                Chat on WhatsApp
              </a>
            ) : null}
          </div>

          {/* Items keep their natural width and wrap as a whole, so a long delivery area never splits one. */}
          <ul className="mt-8 flex flex-col gap-3 border-t border-line pt-6 text-sm sm:flex-row sm:flex-wrap sm:gap-x-6">
            <TrustItem icon={<Truck className="size-5" aria-hidden="true" />}>Free local delivery</TrustItem>
            <TrustItem icon={<Store className="size-5" aria-hidden="true" />}>Collection in {settings.freeDeliveryArea}</TrustItem>
            <TrustItem icon={<PackageSearch className="size-5" aria-hidden="true" />}>Track your order</TrustItem>
          </ul>
        </div>

        <HeroArt />
      </Container>
    </section>
  );
}

function TrustItem({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2.5 font-medium text-ink">
      <span className="text-spice-700">{icon}</span>
      {children}
    </li>
  );
}

// A branded product composition stands in for a hero photograph until real
// retail photography is added. Reuses the product placeholder motifs.
function HeroArt() {
  const tiles: Array<{ slug: string; label: string }> = [
    { slug: "mango-atchar", label: "Mango Atchar" },
    { slug: "boyne-mabele-maize-meal", label: "Maize meal" },
    { slug: "religious-dust-coats", label: "Religious regalia" },
    { slug: "church-boots", label: "Boots" },
  ];
  return (
    <div
      aria-hidden="true"
      className="surface-inverse relative w-full overflow-hidden rounded-media bg-spice-700 p-3 shadow-raised sm:p-5 lg:ml-auto lg:max-w-lg lg:p-7"
    >
      <BrandPattern pattern="weave" tone="gold" className="opacity-60" />
      {/* One row of four on phones and tablets; a 2x2 shelf beside the text on desktop. */}
      <div className="relative grid grid-cols-4 gap-2 sm:gap-3 lg:grid-cols-2 lg:gap-4">
        {tiles.map((tile) => (
          <div key={tile.slug} className="relative aspect-square overflow-hidden rounded-card bg-white shadow-card">
            <ProductPlaceholder slug={tile.slug} alt={tile.label} />
          </div>
        ))}
      </div>
    </div>
  );
}
