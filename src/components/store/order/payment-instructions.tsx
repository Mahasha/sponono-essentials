"use client";

import { Banknote, CheckCircle2, Info, MessageCircle } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { DEMO_STORE, isDemoStore } from "@/lib/demo-mode";
import { formatZAR } from "@/lib/format";
import { formatSaPhone } from "@/lib/phone";
import type { CustomerOrder, PublicStoreSettings } from "@/lib/types";
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { EftPaymentPanel } from "./eft-payment-panel";
import { NextSteps } from "./next-steps";
import { PanelHeading } from "./panel-heading";

type Props = {
  order: CustomerOrder;
  phone: string;
  settings: PublicStoreSettings;
  onOrderChange: (order: CustomerOrder) => void;
};

/**
 * What the customer still has to do for this order, by payment method:
 * send the WhatsApp message, pay by EFT and upload proof, or have cash ready.
 * Nothing for completed or cancelled orders.
 */
export function PaymentInstructions({ order, phone, settings, onOrderChange }: Props) {
  // Demo store: no payment details or proof-of-payment uploads, whatever the order says.
  if (isDemoStore(settings)) {
    return (
      <p className="flex items-start gap-2 rounded-card border border-gold-200 bg-gold-50 px-5 py-4 type-secondary text-gold-900">
        <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        {DEMO_STORE.paymentNotice}
      </p>
    );
  }

  if (order.paymentStatus === "paid") {
    return (
      <p className="flex items-center gap-2 rounded-card border border-success-line bg-success-soft px-5 py-4 type-label text-success">
        <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
        Payment received. Thank you!
      </p>
    );
  }

  const isActive = order.orderStatus !== "cancelled" && order.orderStatus !== "completed";
  if (!isActive) return null;

  switch (order.paymentMethod) {
    case "whatsapp":
      return order.orderStatus === "pending" && settings.whatsappNumber ? (
        <WhatsAppPanel order={order} settings={settings} whatsappNumber={settings.whatsappNumber} />
      ) : null;
    case "manual_eft":
      return (
        <EftPaymentPanel
          settings={settings}
          order={order}
          phone={phone}
          onProofUploaded={() => onOrderChange({ ...order, paymentStatus: "pop_uploaded", hasProofOfPayment: true })}
        />
      );
    case "cash_on_delivery":
      return <CashPanel order={order} area={settings.freeDeliveryArea} />;
  }
}

function WhatsAppPanel({
  order,
  settings,
  whatsappNumber,
}: {
  order: CustomerOrder;
  settings: PublicStoreSettings;
  whatsappNumber: string;
}) {
  const message = buildWhatsAppOrderMessage(order, settings.storeName, settings.freeDeliveryArea);
  const url = buildWhatsAppUrl(whatsappNumber, message);

  return (
    <section aria-labelledby="whatsapp-heading" className="rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
      <PanelHeading
        id="whatsapp-heading"
        tone="whatsapp"
        icon={<MessageCircle className="size-5" aria-hidden="true" />}
        title="Send your order on WhatsApp"
      >
        Your order is saved. If WhatsApp didn&apos;t open, tap below to send us the order summary so we can confirm it.
      </PanelHeading>

      <NextSteps
        className="mt-5"
        steps={[
          { text: "Open WhatsApp. Your itemised order is ready to send.", state: "current" },
          { text: `Send the message to ${settings.storeName}.` },
          { text: "We confirm your order and arrange payment with you." },
        ]}
      />

      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClasses({ variant: "whatsapp", size: "lg", fullWidth: true, className: "mt-5" })}
      >
        <MessageCircle className="size-5" aria-hidden="true" />
        Open WhatsApp
      </a>

      <details className="mt-4 rounded-control border border-line bg-cream">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 type-label text-ink">Preview the message</summary>
        <pre className="border-t border-line px-4 py-3 font-sans type-secondary break-words whitespace-pre-wrap text-ink">
          {message}
        </pre>
      </details>
    </section>
  );
}

function CashPanel({ order, area }: { order: CustomerOrder; area: string }) {
  const total = formatZAR(order.totalZar);
  const collecting = order.deliveryMethod === "collection";

  return (
    <section aria-labelledby="cash-heading" className="rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
      <PanelHeading
        id="cash-heading"
        icon={<Banknote className="size-5" aria-hidden="true" />}
        title={collecting ? "Pay in cash when you collect" : "Pay in cash on delivery"}
      >
        Please have <strong className="text-ink">{total}</strong> ready in cash when your order is{" "}
        {collecting ? "collected" : "delivered"}. We&apos;ll be in touch on {formatSaPhone(order.customerPhone)} to
        confirm.
      </PanelHeading>

      <NextSteps
        className="mt-5"
        steps={[
          { text: `We contact you on ${formatSaPhone(order.customerPhone)} to confirm your order.`, state: "current" },
          {
            text: collecting
              ? "We let you know when your order is ready to collect."
              : `We deliver your order around ${area}.`,
          },
          { text: `You pay ${total} in cash when you ${collecting ? "collect it" : "receive it"}.` },
        ]}
      />
    </section>
  );
}
