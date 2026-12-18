import { hasContact, sections } from "@/lib/approved-content";
import { BusinessDetails } from "./business-details";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { MapPin, PackageSearch, Truck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";
import { DEMO_STORE, isDemoStore } from "@/lib/demo-mode";
import { availablePaymentMethods } from "@/lib/payment";
import type { NavCategory, PaymentMethod, PublicStoreSettings } from "@/lib/types";

const PAYMENT_NAMES: Record<PaymentMethod, string> = {
  manual_eft: "bank transfer (EFT)",
  cash_on_delivery: "cash on delivery",
  whatsapp: "WhatsApp",
};
const FOOTER_PAYMENT_ORDER: PaymentMethod[] = ["manual_eft", "cash_on_delivery", "whatsapp"];

// The year for the copyright line. Cached so the page can still be prerendered.
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function SiteFooter({ settings, categories }: { settings: PublicStoreSettings; categories: NavCategory[] }) {
  const policies = sections.filter(s => ["returns", "privacy", "terms"].includes(s.id));
  const year = await currentYear();
  // Only name payment methods checkout actually offers (none in demo mode).
  const offered = availablePaymentMethods(settings);
  const payments = FOOTER_PAYMENT_ORDER.filter((method) => offered.includes(method)).map((method) => PAYMENT_NAMES[method]);

  return (
    <footer className="surface-inverse mt-section border-t border-brand bg-brand pb-[var(--bottom-overlay-height)] text-cream">
      <Container className="grid gap-1 py-6 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
        <div className="sm:col-span-2 md:col-span-3 lg:col-span-1">
          <Logo name={settings.storeName} size="md" tone="inverse" />
          <p className="mt-4 hidden max-w-xs type-secondary text-spice-100 md:block">
            {settings.tagline ?? "Everyday essentials. Close to home."}
          </p>
          {hasContact(settings) && <BusinessDetails settings={settings} />}
        </div>

        <FooterColumn title="Shop">
          <FooterLink href="/#catalogue">All products</FooterLink>
          {categories.map((category) => (
            <FooterLink key={category.id} href={category.productCount ? `/?category=${category.slug}#catalogue` : "/#school"}>
              {category.productCount ? category.name : `${category.name} · Coming soon`}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title="Customer care">
          {hasContact(settings) && <FooterLink href="/contact">Contact us</FooterLink>}
          {policies.map(s => <FooterLink key={s.id} href={`/${s.id}`}>{s.title}</FooterLink>)}
          <li>
            <Link href="/track" className="inline-flex min-h-11 items-center gap-2 hover:text-gold-300">
              <PackageSearch className="size-4" aria-hidden="true" />
              Track your order
            </Link>
          </li>
          {isDemoStore(settings) ? (
            <li className="py-1 type-secondary text-spice-100">{DEMO_STORE.footer}</li>
          ) : payments.length > 0 ? (
            <li className="py-1 type-secondary text-spice-100">Pay by {joinWithAnd(payments)}.</li>
          ) : null}
        </FooterColumn>

        <FooterColumn title="Delivery">
          <li className="flex items-start gap-2 py-1">
            <Truck className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden="true" />
            <span>Free delivery around {settings.freeDeliveryArea}</span>
          </li>
          <li className="flex items-start gap-2 py-1">
            <MapPin className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden="true" />
            <span>Collection available in {settings.freeDeliveryArea}</span>
          </li>
          <li className="py-1 type-secondary text-spice-100">Courier quotes on request for other areas.</li>
        </FooterColumn>
      </Container>

      {/* The bottom padding grows by the height of a host's bottom overlay (e.g. a
          "Powered by" badge), so the last line is never stuck underneath it. */}
      <div className="border-t border-accent">
        <Container className="flex flex-col gap-1 pt-5 pb-5 type-secondary text-spice-100 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.storeName}
          </p>
          <p>Prices in South African Rand (ZAR).</p>
        </Container>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <details className="border-b border-spice-600 md:hidden">
        <summary className="cursor-pointer py-3 font-semibold text-gold-300">{title}</summary>
        <ul className="pb-3 text-sm font-medium">{children}</ul>
      </details>
      <div className="hidden md:block">
        <h2 className="type-eyebrow text-gold-300">{title}</h2>
        <ul className="mt-2 text-sm font-medium">{children}</ul>
      </div>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: string }) {
  return (
    <li>
      <Link href={href} className="inline-flex min-h-11 items-center hover:text-gold-300">
        {children}
      </Link>
    </li>
  );
}

function joinWithAnd(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
