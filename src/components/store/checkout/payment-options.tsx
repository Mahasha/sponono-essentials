"use client";

import { Banknote, Landmark, MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import { ChoiceCard } from "@/components/ui/choice-card";
import { FormMessage } from "@/components/ui/field";
import { PAYMENT_OPTIONS, paymentAllowed } from "@/lib/payment";
import type { DeliveryMethod, PaymentMethod } from "@/lib/types";

const ICONS: Record<PaymentMethod, ReactNode> = {
  whatsapp: <MessageCircle className="size-5 shrink-0 text-whatsapp" aria-hidden="true" />,
  manual_eft: <Landmark className="size-5 shrink-0 text-spice-700" aria-hidden="true" />,
  cash_on_delivery: <Banknote className="size-5 shrink-0 text-spice-700" aria-hidden="true" />,
};

/** Payment methods as radio cards. Cash is shown but disabled for courier deliveries. */
export function PaymentOptions({
  methods,
  value,
  delivery,
  onChange,
  error,
}: {
  methods: PaymentMethod[];
  value: PaymentMethod | null;
  delivery: DeliveryMethod;
  onChange: (method: PaymentMethod) => void;
  error?: string;
}) {
  const noneAllowed = !methods.some((method) => paymentAllowed(method, delivery));

  return (
    <fieldset id="paymentMethod" aria-describedby={error ? "paymentMethod-error" : undefined}>
      <legend className="sr-only">Payment option</legend>
      <div className="space-y-3">
        {methods.map((method) => {
          const disabled = !paymentAllowed(method, delivery);
          return (
            <ChoiceCard
              key={method}
              id={`paymentMethod-${method}`}
              name="paymentMethod"
              value={method}
              checked={value === method}
              disabled={disabled}
              onChange={() => onChange(method)}
              title={PAYMENT_OPTIONS[method].title}
              description={disabled ? "Not available for courier deliveries." : PAYMENT_OPTIONS[method].description}
              icon={ICONS[method]}
            />
          );
        })}
      </div>
      {error ? (
        <p id="paymentMethod-error" className="mt-2 type-secondary font-medium text-error">
          {error}
        </p>
      ) : null}
      {noneAllowed ? (
        <div className="mt-3">
          <FormMessage tone="info">
            Courier deliveries can&apos;t be paid in cash. Choose free delivery or collection to pay in cash.
          </FormMessage>
        </div>
      ) : null}
    </fieldset>
  );
}
