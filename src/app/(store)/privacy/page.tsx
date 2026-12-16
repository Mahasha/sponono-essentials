import { sections } from "@/lib/approved-content";

const section = sections.find(entry => entry.id === "privacy");
export const metadata = { title: "Privacy policy", ...(!section && { robots: { index: false, follow: false } }) };

// OWNER TO COMPLETE — POPIA notice, phone number use, purpose, retention, rights and privacy contact.
export default async function Page() {
  return (
    <article className="page-container max-w-narrow py-section">
      <h1 className="type-page">{metadata.title}</h1>

      <p className="mt-6 whitespace-pre-line">{section?.body ?? "Awaiting completion and approval by the store owner."}</p>
    </article>
  );
}
