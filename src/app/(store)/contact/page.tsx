import { BankingContact } from "@/components/store/banking-contact";
import { BusinessDetails } from "@/components/store/business-details";
import { getStoreSettings } from "@/lib/catalog";
import { hasContact, sections } from "@/lib/approved-content";

const section = sections.find(entry => entry.id === "contact");
export const metadata = { title: "Contact us", ...(!section && { robots: { index: false, follow: false } }) };

// OWNER TO COMPLETE — contact channels, address and business hours.
export default async function Page() {
  const settings = await getStoreSettings();
  return (
    <article className="page-container max-w-narrow py-section">
      <h1 className="type-page">{metadata.title}</h1>
      <BusinessDetails settings={settings} />
      <BankingContact number={settings.whatsappNumber} demo={settings.demoMode} />
      <p className="mt-6 whitespace-pre-line">{section?.body ?? (!hasContact(settings) && "Contact details are awaiting approval.")}</p>
    </article>
  );
}
