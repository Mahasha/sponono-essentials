import Image from "next/image";
import { MessageCircle, PackageSearch, ShoppingBag, Store, Truck } from "lucide-react";
import { buttonClasses, ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Container } from "@/components/ui/container";
import type { CatalogCategory, PublicStoreSettings } from "@/lib/types";
import heroBanner from "@/assets/photos/hero-banner.jpg";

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
      <Container className="grid items-center gap-8 pt-5 pb-section sm:gap-10 sm:pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:py-section-wide">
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

        {/* Phones and tablets: shown first, at the top of the page. Desktop: beside the text. */}
        <HeroPhoto className="max-lg:order-first" />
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

// The shop's banner photo. 2:1 everywhere: the products sit between 9% and 92% of
// its width, so the slight crop at the sides never reaches them.
function HeroPhoto({ className }: { className?: string }) {
  return (
    <div className={cn("relative aspect-[2/1] w-full overflow-hidden rounded-media bg-sand shadow-raised", className)}>
      <Image
        src={heroBanner}
        alt="A red dust coat, a bag of Boyne Roller Mills mabele, a tub of Sponono's extra hot atchar and a pair of leather boots"
        fill
        preload
        placeholder="blur"
        sizes="(min-width: 72rem) 39rem, (min-width: 64rem) 54vw, 100vw"
        className="object-cover"
      />
    </div>
  );
}
