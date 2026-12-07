"use client";

import { Search } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { lookupOrder } from "@/lib/actions/storefront";
import { useHydrated } from "@/lib/cart/store";
import { isValidOrderNumber, normalizeOrderNumber } from "@/lib/orders";
import { normalizeSaPhone } from "@/lib/phone";
import type { ActionResult, CustomerOrder, FieldErrors } from "@/lib/types";

const ORDER_NUMBER_ERROR = "Enter your order number, e.g. SE-2026-0001.";
const PHONE_ERROR = "Enter a valid South African phone number, e.g. 082 123 4567.";

/**
 * Order number + phone form. Pass `orderNumber` to only ask for the phone.
 * Formats are checked here first; the server then only returns an order when
 * both match. It never says which one was wrong, so order numbers can't be
 * probed with random phone numbers.
 */
export function OrderLookupForm({
  orderNumber: fixedOrderNumber,
  initialOrderNumber = "",
  onFound,
  submitLabel = "Find my order",
}: {
  orderNumber?: string;
  initialOrderNumber?: string;
  onFound: (order: CustomerOrder, phone: string) => void;
  submitLabel?: string;
}) {
  const [orderNumber, setOrderNumber] = useState(fixedOrderNumber ?? initialOrderNumber);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isPending, startTransition] = useTransition();
  // The lookup runs through JavaScript; block submits until it has loaded so
  // the phone number never ends up in a GET query string.
  const hydrated = useHydrated();

  function clearError(key: string) {
    setError(null);
    if (fieldErrors[key]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setError(null);

    const number = fixedOrderNumber ?? orderNumber;
    const errors: FieldErrors = {};
    if (!fixedOrderNumber && !isValidOrderNumber(number)) errors.orderNumber = ORDER_NUMBER_ERROR;
    if (!normalizeSaPhone(phone)) errors.phone = PHONE_ERROR;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      document.getElementById(errors.orderNumber ? "orderNumber" : "phone")?.focus();
      return;
    }

    startTransition(async () => {
      let result: ActionResult<CustomerOrder>;
      try {
        result = await lookupOrder(number, phone);
      } catch {
        setError("We couldn't reach the shop. Check your internet connection and try again.");
        return;
      }
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setError(result.error);
        return;
      }
      setFieldErrors({});
      onFound(result.data, phone);
    });
  }

  const showGeneralError = error && Object.keys(fieldErrors).length === 0;

  return (
    <form onSubmit={handleSubmit} method="post" noValidate className="space-y-4">
      {fixedOrderNumber ? null : (
        <TextField
          id="orderNumber"
          label="Order number"
          required
          placeholder="SE-2026-0001"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={orderNumber}
          onChange={(event) => {
            setOrderNumber(event.target.value);
            clearError("orderNumber");
          }}
          onBlur={() => setOrderNumber((value) => normalizeOrderNumber(value))}
          error={fieldErrors.orderNumber}
          hint="It's on your order confirmation and in your WhatsApp message."
        />
      )}
      <TextField
        id="phone"
        label="Phone number used for the order"
        required
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="082 123 4567"
        value={phone}
        onChange={(event) => {
          setPhone(event.target.value);
          clearError("phone");
        }}
        error={fieldErrors.phone}
      />
      {showGeneralError ? (
        <FormMessage tone="error">
          <p className="font-semibold">{error}</p>
          <p className="mt-1">Check both details and use the phone number you entered at checkout.</p>
        </FormMessage>
      ) : null}
      <Button type="submit" size="lg" fullWidth disabled={isPending || !hydrated}>
        {isPending ? <Spinner label="Searching" /> : <Search className="size-5" aria-hidden="true" />}
        {submitLabel}
      </Button>
    </form>
  );
}
