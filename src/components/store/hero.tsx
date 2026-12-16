import { BrandEmblem } from "@/components/brand/brand-emblem";
import { BrandPattern } from "@/components/brand/brand-pattern";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { PublicStoreSettings } from "@/lib/types";

export function Hero({ settings }: { settings: PublicStoreSettings }) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-cream">
      <BrandPattern pattern="band" tone="spice" className="bottom-0" />
      <Container className="relative py-9 text-center lg:grid lg:grid-cols-[3fr_2fr] lg:items-center lg:gap-10 lg:py-10 lg:text-left">
        <div className="mx-auto max-w-2xl lg:mx-0">
          <h1 className="type-hero text-balance text-brand">{settings.tagline ?? "Everyday essentials. Close to home."}</h1>
          <p className="mt-3 type-body text-ink-soft">Groceries, traditional favourites and church wear, delivered locally.</p>
          <ButtonLink href="#catalogue" size="lg" className="mt-5">Shop essentials</ButtonLink>
          <p className="mt-4 type-secondary text-ink-soft">
            Free delivery around {settings.freeDeliveryArea}{settings.days && ` · ${settings.days}`} · Local collection available
          </p>
        </div>
        {/* Owner photo slot. Use only existing brand art until the replacement is approved. */}
        <div className="hidden h-80 place-items-center rounded-media bg-sand lg:grid xl:h-96">
          <BrandEmblem className="size-64 xl:size-72" />
        </div>
      </Container>
    </section>
  );
}
