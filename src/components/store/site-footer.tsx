import Link from "next/link";
import { cacheLife } from "next/cache";
import { MapPin, MessageCircle, PackageSearch, Truck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";
import { DEMO_STORE, isDemoStore } from "@/lib/demo-mode";
import { availablePaymentMethods } from "@/lib/payment";
import { formatSaPhone } from "@/lib/phone";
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
  const year = await currentYear();
  // Only name payment methods checkout actually offers (none in demo mode).
  const offered = availablePaymentMethods(settings);
  const payments = FOOTER_PAYMENT_ORDER.filter((method) => offered.includes(method)).map((method) => PAYMENT_NAMES[method]);

  return (
    <footer className="surface-inverse mt-section border-t border-spice-900 bg-spice-800 text-cream">
      <Container className="grid gap-10 py-section sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        <div className="sm:col-span-2 md:col-span-3 lg:col-span-1">
          <Logo name={settings.storeName} size="md" tone="inverse" />
          <p className="mt-4 max-w-xs type-secondary text-spice-100">
            {settings.tagline ?? "Everyday essentials. Close to home."}
          </p>
        </div>

        <FooterColumn title="Shop">
          <FooterLink href="/#catalogue">All products</FooterLink>
          {categories.map((category) => (
            <FooterLink key={category.id} href={`/?category=${category.slug}#catalogue`}>
              {category.name}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title="Customer care">
          <li>
            <Link href="/track" className="inline-flex min-h-8 items-center gap-2 hover:text-gold-300">
              <PackageSearch className="size-4" aria-hidden="true" />
              Track your order
            </Link>
          </li>
          {settings.whatsappNumber ? (
            <li>
              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-8 items-center gap-2 hover:text-gold-300"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                WhatsApp {formatSaPhone(`+${settings.whatsappNumber}`)}
              </a>
            </li>
          ) : null}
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
      <div className="border-t border-spice-900">
        <Container className="flex flex-col gap-1 pt-5 pb-[calc(1.25rem+var(--bottom-overlay-height))] type-secondary text-spice-100 sm:flex-row sm:items-center sm:justify-between">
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
      <h2 className="type-eyebrow text-gold-300">{title}</h2>
      <ul className="mt-2 space-y-1 text-sm font-medium">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: string }) {
  return (
    <li>
      {/* 32px tall rows: comfortable to tap on phones without spreading the list out. */}
      <Link href={href} className="inline-flex min-h-8 items-center hover:text-gold-300">
        {children}
      </Link>
    </li>
  );
}

function joinWithAnd(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
