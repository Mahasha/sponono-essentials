"use client";

import { Search } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { lookupOrder } from "@/lib/actions/storefront";
import { useHydrated } from "@/lib/cart/store";
import type { CustomerOrder, FieldErrors } from "@/lib/types";

/** Order number + phone form. Pass `orderNumber` to only ask for the phone. */
export function OrderLookupForm({
  orderNumber: fixedOrderNumber,
  onFound,
  submitLabel = "Find my order",
}: {
  orderNumber?: string;
  onFound: (order: CustomerOrder, phone: string) => void;
  submitLabel?: string;
}) {
  const [orderNumber, setOrderNumber] = useState(fixedOrderNumber ?? "");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isPending, startTransition] = useTransition();
  // The lookup runs through JavaScript; block submits until it has loaded so
  // the phone number never ends up in a GET query string.
  const hydrated = useHydrated();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await lookupOrder(fixedOrderNumber ?? orderNumber, phone);
      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      setFieldErrors({});
      onFound(result.data, phone);
    });
  }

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
          value={orderNumber}
          onChange={(event) => setOrderNumber(event.target.value)}
          error={fieldErrors.orderNumber}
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
        onChange={(event) => setPhone(event.target.value)}
        error={fieldErrors.phone}
      />
      {error && Object.keys(fieldErrors).length === 0 ? <FormMessage tone="error">{error}</FormMessage> : null}
      <Button type="submit" size="lg" fullWidth disabled={isPending || !hydrated}>
        {isPending ? <Spinner label="Searching" /> : <Search className="size-5" aria-hidden="true" />}
        {submitLabel}
      </Button>
    </form>
  );
}
