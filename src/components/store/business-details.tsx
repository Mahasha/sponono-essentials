import { formatSaPhone } from "@/lib/phone";
import type { PublicStoreSettings } from "@/lib/types";

export function BusinessDetails({ settings: s }: { settings: PublicStoreSettings }) {
  return (
    <address className="mt-4 grid gap-2 type-secondary not-italic wrap-anywhere">
      <strong>{s.storeName}</strong>
      {s.whatsappNumber && <a className="underline" href={`https://wa.me/${s.whatsappNumber}`}>WhatsApp {formatSaPhone("+" + s.whatsappNumber)}</a>}
      {s.phone && <a className="underline" href={`tel:${s.phone}`}>{s.phone}</a>}
      {s.email && <a className="underline" href={`mailto:${s.email}`}>{s.email}</a>}
      {s.address && <span>{s.address}</span>}
      {s.hours && <span>{s.hours}</span>}
    </address>
  );
}
