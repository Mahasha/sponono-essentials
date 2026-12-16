import { BrandPattern } from "@/components/brand/brand-pattern";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { PublicStoreSettings } from "@/lib/types";

export function Hero({ settings }: { settings: PublicStoreSettings }) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-cream">
      <BrandPattern pattern="band" tone="spice" className="bottom-0" />
      <Container className="relative py-9 text-center lg:py-12">
        <div className="mx-auto max-w-2xl">
          <h1 className="type-hero text-balance text-ink">{settings.tagline ?? "Everyday essentials. Close to home."}</h1>
          <p className="mt-3 type-body text-ink-soft">Groceries, traditional favourites and church wear, delivered locally.</p>
          <ButtonLink href="#catalogue" size="lg" className="mt-5">Shop essentials</ButtonLink>
          <p className="mt-4 type-secondary text-ink-soft md:hidden">
            Free delivery around {settings.freeDeliveryArea} · Local collection available
          </p>
        </div>
      </Container>
    </section>
  );
}
