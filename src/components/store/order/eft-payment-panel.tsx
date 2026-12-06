"use client";

import { Landmark } from "lucide-react";
import { CopyButton } from "@/components/ui/copy-button";
import { formatZAR } from "@/lib/format";
import type { CustomerOrder, EftDetails } from "@/lib/types";
import { ProofOfPaymentUpload } from "./proof-of-payment-upload";

export function EftPaymentPanel({
  eft,
  order,
  phone,
  onProofUploaded,
}: {
  eft: EftDetails | null;
  order: CustomerOrder;
  phone: string;
  onProofUploaded: () => void;
}) {
  // copyValue is what banking apps expect: no spaces, no currency symbol or commas.
  const rows: Array<{ label: string; value: string; copyValue?: string }> = eft
    ? [
        { label: "Bank", value: eft.bankName },
        { label: "Account holder", value: eft.accountHolder },
        { label: "Account number", value: eft.accountNumber, copyValue: eft.accountNumber.replace(/\s/g, "") },
        { label: "Branch code", value: eft.branchCode, copyValue: eft.branchCode.replace(/\s/g, "") },
        { label: "Reference", value: order.orderNumber, copyValue: order.orderNumber },
        { label: "Amount", value: formatZAR(order.totalZar), copyValue: order.totalZar.toFixed(2) },
      ]
    : [];

  return (
    <section aria-labelledby="eft-heading" className="rounded-2xl border border-gold-300 bg-gold-50 p-5">
      <h2 id="eft-heading" className="flex items-center gap-2 text-lg font-semibold">
        <Landmark className="size-5 text-gold-800" aria-hidden="true" />
        Pay by EFT
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        Use your order number <strong className="text-ink">{order.orderNumber}</strong> as the payment reference, then
        upload your proof of payment below.
        {order.deliveryMethod === "outside_area_quote"
          ? " We'll WhatsApp you the courier fee separately."
          : ""}
      </p>

      {eft ? (
        <dl className="mt-4 divide-y divide-gold-200 rounded-xl bg-white ring-1 ring-gold-200">
          {rows.map((row) => (
            <div key={row.label} className="px-4 py-3">
              <dt className="text-sm text-ink-soft">{row.label}</dt>
              <dd className="mt-0.5 flex items-center justify-between gap-3">
                <span className="min-w-0 text-base font-semibold break-words tabular-nums">{row.value}</span>
                {row.copyValue ? <CopyButton value={row.copyValue} label={row.label} /> : null}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-4 rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-gold-200">
          Banking details are being updated. Please contact us on WhatsApp for payment details.
        </p>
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
