import { buildWhatsAppUrl } from "@/lib/whatsapp";

export function BankingContact({ number, demo }: { number: string | null; demo: boolean }) {
  if (!number) return null;
  return (
    <p className="mt-4 type-secondary text-ink">
      For security, please{" "}
      <a className="font-semibold text-accent underline" target="_blank" rel="noopener noreferrer"
        href={buildWhatsAppUrl(number, "Hello, could I request your banking details for an EFT?")}>
        request banking details on WhatsApp
      </a>.
      {demo && " This is a demo store. Please do not send payment."}
    </p>
  );
}
