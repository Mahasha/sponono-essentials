import { BusinessDetails } from "@/components/store/business-details";
import { getStoreSettings } from "@/lib/catalog";
import { sections } from "@/lib/approved-content";

const section = sections.find(entry => entry.id === "contact");
export const metadata = { title: "Contact us", ...(!section && { robots: { index: false, follow: false } }) };

// OWNER TO COMPLETE — contact channels, address and business hours.
export default async function Page() {
  return (
    <article className="page-container max-w-narrow py-section">
      <h1 className="type-page">{metadata.title}</h1>
      <BusinessDetails settings={await getStoreSettings()} />
      <p className="mt-6 whitespace-pre-line">{section?.body ?? "Awaiting completion and approval by the store owner."}</p>
    </article>
  );
}
