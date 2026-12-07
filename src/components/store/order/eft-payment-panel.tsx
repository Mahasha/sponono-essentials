"use client";

import { Landmark, MessageCircle } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { formatZAR } from "@/lib/format";
import { formatSaPhone } from "@/lib/phone";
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
  const eft = settings.eft;
  const total = formatZAR(order.totalZar);
  const proofSent = order.hasProofOfPayment || order.paymentStatus === "pop_uploaded";

  // copyValue is what banking apps expect: no spaces, no currency symbol or commas.
  const rows: Array<{ label: string; value: string; copyValue?: string }> = eft
    ? [
        { label: "Bank", value: eft.bankName },
        { label: "Account holder", value: eft.accountHolder },
        { label: "Account number", value: eft.accountNumber, copyValue: eft.accountNumber.replace(/\s/g, "") },
        { label: "Branch code", value: eft.branchCode, copyValue: eft.branchCode.replace(/\s/g, "") },
        { label: "Reference", value: order.orderNumber, copyValue: order.orderNumber },
        { label: "Amount", value: total, copyValue: order.totalZar.toFixed(2) },
      ]
    : [];

  return (
    <section aria-labelledby="eft-heading" className="rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
      <PanelHeading id="eft-heading" icon={<Landmark className="size-5" aria-hidden="true" />} title="Pay by EFT">
        Pay <strong className="text-ink">{total}</strong> into the account below and use your order number{" "}
        <strong className="text-ink">{order.orderNumber}</strong> as the payment reference.
        {order.deliveryMethod === "outside_area_quote" ? " We'll WhatsApp you the courier fee separately." : ""}
      </PanelHeading>

      <NextSteps
        className="mt-5"
        steps={[
          { text: `Pay ${total} by EFT, with ${order.orderNumber} as the reference.`, state: proofSent ? "done" : "current" },
          { text: "Upload your proof of payment below.", state: proofSent ? "done" : "upcoming" },
          { text: "We check the payment and confirm your order.", state: proofSent ? "current" : "upcoming" },
        ]}
      />

      {eft ? (
        <dl className="mt-5 divide-y divide-line rounded-control border border-line bg-cream">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <dt className="type-secondary text-ink-soft">{row.label}</dt>
                <dd className="mt-0.5 type-body font-semibold break-words text-ink tabular-nums">{row.value}</dd>
              </div>
              {row.copyValue ? <CopyButton value={row.copyValue} label={row.label} /> : null}
            </div>
          ))}
        </dl>
      ) : (
        <div className="mt-5 rounded-control border border-line bg-cream px-4 py-3 type-secondary text-ink">
          {settings.whatsappNumber ? (
            <>
              <p>Our banking details are being updated. Please message us on WhatsApp for payment details.</p>
              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ variant: "whatsapp", className: "mt-3" })}
              >
                <MessageCircle className="size-5" aria-hidden="true" />
                Message us on WhatsApp
              </a>
            </>
          ) : (
            <p>
              Our banking details are being updated. We&apos;ll contact you on {formatSaPhone(order.customerPhone)} with
              payment details.
            </p>
          )}
        </div>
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
