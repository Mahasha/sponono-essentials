import Link from "next/link";
import { MessageCircle, Truck } from "lucide-react";
import { formatSaPhone } from "@/lib/phone";
import type { PublicStoreSettings } from "@/lib/types";

export function SiteFooter({ settings }: { settings: PublicStoreSettings }) {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-sand/60">
      <div className="page-container grid grid-cols-1 gap-8 py-10 sm:grid-cols-3">
        <div>
          <p className="font-display text-lg font-semibold">{settings.storeName}</p>
          {settings.tagline ? <p className="mt-2 text-sm text-ink-soft">{settings.tagline}</p> : null}
        </div>
        <div className="space-y-2 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <Truck className="size-4 text-spice-700" aria-hidden="true" />
            Free delivery around {settings.freeDeliveryArea}
          </p>
          <p className="text-ink-soft">Collection available. Courier quotes on request for other areas.</p>
        </div>
        <div className="space-y-2 text-sm">
          {settings.whatsappNumber ? (
            <a
              href={`https://wa.me/${settings.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-semibold text-spice-800 hover:underline"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              WhatsApp {formatSaPhone(`+${settings.whatsappNumber}`)}
            </a>
          ) : null}
          <p>
            <Link href="/track" className="font-semibold text-spice-800 hover:underline">
              Track your order
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
