import { sections } from "@/lib/approved-content";

const section = sections.find(entry => entry.id === "returns");
export const metadata = { title: "Returns and refunds", ...(!section && { robots: { index: false, follow: false } }) };

// OWNER TO COMPLETE — eligibility, time limits, return costs and refund process.
export default async function Page() {
  return (
    <article className="page-container max-w-narrow py-section">
      <h1 className="type-page">{metadata.title}</h1>

      <p className="mt-6 whitespace-pre-line">{section?.body ?? "Awaiting completion and approval by the store owner."}</p>
    </article>
  );
}
