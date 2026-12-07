import { MessageCircle, Truck } from "lucide-react";
import { buttonClasses, ButtonLink } from "@/components/ui/button";
import type { PublicStoreSettings } from "@/lib/types";

export function Hero({ settings }: { settings: PublicStoreSettings }) {
  return (
    <section className="surface-inverse relative overflow-hidden bg-spice-800 text-white">
      {/* Decorative spice-and-gold glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-gold-400/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-16 size-72 rounded-full bg-spice-500/40 blur-3xl"
      />
      <div className="page-container relative py-12 sm:py-16">
        <p className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-3.5 py-1.5 text-sm font-bold text-ink shadow-sm">
          <Truck className="size-4" aria-hidden="true" />
          Free Delivery around {settings.freeDeliveryArea}
        </p>
        <h1 className="mt-5 max-w-2xl font-display text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
          {settings.storeName}
        </h1>
        {settings.tagline ? (
          <p className="mt-4 max-w-xl text-lg text-spice-50/90 text-pretty">{settings.tagline}</p>
        ) : null}
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="#catalogue" variant="gold" size="lg">
            Shop now
          </ButtonLink>
          {settings.whatsappNumber ? (
            <a
              href={`https://wa.me/${settings.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: "secondary", size: "lg" })}
            >
              <MessageCircle className="size-5" aria-hidden="true" />
              Chat on WhatsApp
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
