import { useCartItems } from "@/lib/cart/store";
import { formatSaPhone } from "@/lib/phone";

export function CourierNote({ whatsapp }: { whatsapp: string | null }) {
  const items = useCartItems();
  const message = ["Please quote for courier delivery of:", ...items.map(item =>
    `${item.quantity} × ${item.productName} — ${item.variantLabel}`
  )].join("\n");
  return (
    <p className="mt-2 type-secondary text-ink-soft">
      Courier fees are separate.
      {whatsapp && (
        <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`} className="block py-2 font-semibold text-spice-800 underline">
          Request a quote on WhatsApp {formatSaPhone("+" + whatsapp)}
        </a>
      )}
    </p>
  );
}
