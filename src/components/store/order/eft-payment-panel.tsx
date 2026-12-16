"use client";

import { Landmark, MessageCircle } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { formatZAR } from "@/lib/format";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { CustomerOrder, PublicStoreSettings } from "@/lib/types";
import { NextSteps } from "./next-steps";
import { PanelHeading } from "./panel-heading";
import { ProofOfPaymentUpload } from "./proof-of-payment-upload";

export function EftPaymentPanel({
  settings,
  order,
  phone,
  onProofUploaded,
}: {
  settings: PublicStoreSettings;
  order: CustomerOrder;
  phone: string;
  onProofUploaded: () => void;
}) {
  const total = formatZAR(order.totalZar);
  const proofSent = order.hasProofOfPayment || order.paymentStatus === "pop_uploaded";

  const number = settings.whatsappNumber;
  const request = `Hello ${settings.storeName}, please send me the banking details for order ${order.orderNumber}.`;

  return (
    <section aria-labelledby="eft-heading" className="rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
      <PanelHeading id="eft-heading" icon={<Landmark className="size-5" aria-hidden="true" />} title="Pay by EFT">
        {proofSent ? "We have received your proof of payment." : "For security, we share banking details only on WhatsApp."}
        {order.deliveryMethod === "outside_area_quote" ? " The courier fee is quoted separately." : ""}
      </PanelHeading>

      <NextSteps
        className="mt-5"
        steps={[
          { text: `Pay ${total} by EFT, with ${order.orderNumber} as the reference.`, state: proofSent ? "done" : "current" },
          { text: "Upload your proof of payment below.", state: proofSent ? "done" : "upcoming" },
          { text: "We check the payment and confirm your order.", state: proofSent ? "current" : "upcoming" },
        ]}
      />

      {!proofSent && number && (
        <a
          href={buildWhatsAppUrl(number, request)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses({ variant: "whatsapp", className: "mt-4" })}
        >
          <MessageCircle className="size-5" aria-hidden="true" />
          Request banking details on WhatsApp
        </a>
      )}

      {order.popUploadToken ? (
        <div className="mt-5">
          <ProofOfPaymentUpload
            orderNumber={order.orderNumber}
            phone={phone}
            uploadToken={order.popUploadToken}
            alreadyUploaded={order.hasProofOfPayment}
            onUploaded={onProofUploaded}
          />
        </div>
      ) : null}
    </section>
  );
}
