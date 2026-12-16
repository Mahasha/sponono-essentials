import Image from "next/image";
import previousRange from "@/assets/photos/hero-banner.jpg";
import { heroPhoto } from "@/lib/approved-content";
import { ProductImage } from "@/components/ui/product-image";
import { BrandPattern } from "@/components/brand/brand-pattern";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { PublicStoreSettings } from "@/lib/types";

export function Hero({ settings, showPreviousRange }: { settings: PublicStoreSettings; showPreviousRange: boolean }) {
  const photo = heroPhoto();
  return (
    <section className="relative overflow-hidden border-b border-line bg-cream">
      <BrandPattern pattern="band" tone="spice" className="bottom-0" />
      <Container className={photo || showPreviousRange
        ? "relative grid items-center gap-5 py-6 text-center md:grid-cols-[3fr_2fr] md:text-left"
        : "relative py-6 text-center lg:py-8"}>
        <div className="mx-auto max-w-2xl">
          <h1 className="type-hero max-sm:text-[clamp(1.75rem,8vw,2.5rem)] max-sm:leading-tight text-balance text-brand">{settings.tagline ?? "Everyday essentials. Close to home."}</h1>
          <p className="mt-3 type-body text-ink-soft">Groceries, traditional favourites and church wear, delivered locally.</p>
          <ButtonLink href="#catalogue" size="lg" className="mt-4">Shop essentials</ButtonLink>
          <p className="mt-3 type-secondary text-ink-soft md:hidden">
            Free delivery around {settings.freeDeliveryArea}{settings.days && ` · ${settings.days}`} · Local collection available
          </p>
        </div>
        {showPreviousRange && !photo && (
          <figure className="min-w-0">
            <Image src={previousRange} alt="A coat, Mabele, mango atchar and boots from the previous catalogue"
              placeholder="blur" sizes="(min-width: 768px) 40vw, 95vw" preload className="w-full rounded-media" />
            <figcaption className="mt-1 text-center text-xs text-ink-soft">Previous range · AI-edited catalogue example</figcaption>
          </figure>
        )}
        {photo && (
          <div className="relative h-40 overflow-hidden rounded-media bg-white md:h-64 lg:h-72">
            <ProductImage {...photo} preload sizes="(min-width: 768px) 40vw, 95vw" />
          </div>
        )}
      </Container>
    </section>
  );
}
