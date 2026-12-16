import { sections } from "@/lib/approved-content";

const section = sections.find(entry => entry.id === "terms");
export const metadata = { title: "Terms and conditions", ...(!section && { robots: { index: false, follow: false } }) };

// OWNER TO COMPLETE — seller identity, ordering, payment, delivery and dispute terms.
export default async function Page() {
  return (
    <article className="page-container max-w-narrow py-section">
      <h1 className="type-page">{metadata.title}</h1>

      <p className="mt-6 whitespace-pre-line">{section?.body ?? "Awaiting completion and approval by the store owner."}</p>
    </article>
  );
}
