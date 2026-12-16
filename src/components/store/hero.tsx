import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Container } from "@/components/ui/container";
import type { PublicStoreSettings } from "@/lib/types";
import heroBanner from "@/assets/photos/hero-banner.jpg";

export function Hero({ settings }: { settings: PublicStoreSettings }) {
  return (
    <section className="border-b border-line bg-cream">
      <Container className="grid items-center gap-5 py-6 lg:grid-cols-[5fr_7fr] lg:gap-12 lg:py-10">
        <div className="max-w-xl">
          <h1 className="type-hero text-balance text-ink">{settings.tagline ?? "Everyday essentials. Close to home."}</h1>
          <p className="mt-3 type-body text-ink-soft">Groceries, traditional favourites and church wear, delivered locally.</p>
          <ButtonLink href="#catalogue" size="lg" className="mt-5">Shop essentials</ButtonLink>
          <p className="mt-4 type-secondary text-ink-soft md:hidden">
            Free delivery around {settings.freeDeliveryArea} · Local collection available
          </p>
        </div>
        <HeroPhoto className="max-lg:order-first" />
      </Container>
    </section>
  );
}

// The shop's banner photo. 2:1 everywhere: the products sit between 9% and 92% of
// its width, so the slight crop at the sides never reaches them.
function HeroPhoto({ className }: { className?: string }) {
  return (
    <div className={cn("relative aspect-[2/1] w-full overflow-hidden rounded-media bg-sand", className)}>
      <Image
        src={heroBanner}
        alt="A red dust coat, a bag of Boyne Roller Mills mabele, a tub of Sponono's extra hot atchar and a pair of church boots"
        fill
        preload
        placeholder="blur"
        sizes="(min-width: 72rem) 39rem, (min-width: 64rem) 54vw, 100vw"
        className="object-cover"
      />
    </div>
  );
}
