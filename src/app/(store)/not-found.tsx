import { NotFoundMessage } from "@/components/store/not-found-message";

export const metadata = { title: "Page not found" };

export default function StoreNotFound() {
  return (
    <div className="page-container py-section-wide">
      <NotFoundMessage
        title="We couldn't find that page"
        description="The product may have sold out or moved. Have a look at what's in stock today."
      />
    </div>
  );
}
