import { contacts, sections } from "@/lib/approved-content";
import { formatSaPhone } from "@/lib/phone";

export function CustomerCare({ whatsapp }: { whatsapp: string | null }) {
  const details = [
    ["Opening hours", contacts?.hours],
    ["Collection address", contacts?.collectionAddress],
    ["Collection instructions", contacts?.collectionInstructions],
    ["Delivery coverage", contacts?.coverage],
    ["Delivery times", contacts?.turnaround],
  ].filter(([, value]) => value);
  if (!whatsapp && !contacts?.telephone && !contacts?.email && !details.length && !sections.length) return null;
  return (
    <section className="page-container mb-10 wrap-anywhere" aria-labelledby="care-heading">
      <h2 id="care-heading" className="type-section">Customer care</h2>
      <div className="flex flex-wrap gap-x-6 font-semibold text-spice-800 underline underline-offset-4">
        {whatsapp && <a className="py-3" href={`https://wa.me/${whatsapp}`}>WhatsApp {formatSaPhone("+" + whatsapp)}</a>}
        {contacts?.telephone && <a className="py-3" href={"tel:" + contacts.telephone}>{formatSaPhone(contacts.telephone)}</a>}
        {contacts?.email && <a className="py-3" href={"mailto:" + contacts.email}>{contacts.email}</a>}
      </div>
      {details.map(([label, value]) => <p className="my-2 whitespace-pre-line" key={label}><strong>{label}</strong> {value}</p>)}
      {sections.map(({ id, title, body }) => (
        <details key={id} id={id} className="scroll-mt-24 border-b border-line">
          <summary className="cursor-pointer py-3 font-semibold">{title}</summary>
          <p className="mb-4 max-w-prose whitespace-pre-line">{body}</p>
        </details>
      ))}
    </section>
  );
}
