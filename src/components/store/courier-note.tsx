import { formatSaPhone } from "@/lib/phone";

export function CourierNote({ whatsapp }: { whatsapp: string | null }) {
  return (
    <p className="mt-2 type-secondary text-ink-soft">
      Courier fees are separate.
      {whatsapp && (
        <a href={`https://wa.me/${whatsapp}`} className="block py-2 font-semibold text-spice-800 underline">
          Request a quote on WhatsApp {formatSaPhone("+" + whatsapp)}
        </a>
      )}
    </p>
  );
}
