"use client";

import { useRouter } from "next/navigation";
import { CircleAlert, ShoppingBag, Store } from "lucide-react";
import {
  startTransition,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { FormMessage, TextAreaField, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { getCartSnapshots, placeOrder } from "@/lib/actions/storefront";
import { setDeliveryChoice, useDeliveryChoice } from "@/lib/cart/delivery-choice";
import { rememberOrder } from "@/lib/cart/order-session";
import { cart, cartTotals, useCartItems, useHydrated } from "@/lib/cart/store";
import { needsAddress } from "@/lib/delivery";
import { formatZAR } from "@/lib/format";
import { normalizeSaPhone } from "@/lib/phone";
import type {
  ActionResult,
  CustomerOrder,
  DeliveryMethod,
  FieldErrors,
  PaymentMethod,
  PublicStoreSettings,
} from "@/lib/types";
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { useCartUI } from "../cart-provider";
import { DeliveryOptions } from "../delivery-options";
import { availablePaymentMethods, nextStepText, paymentAllowed } from "@/lib/payment";
import { CheckoutSummary } from "./checkout-summary";
import { PaymentOptions } from "./payment-options";

type Details = {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
};

type Problem = { title: string; detail?: string };

const PHONE_ERROR = "Enter a valid South African phone number, e.g. 082 123 4567.";

// Field errors are listed in page order in the error summary.
const FIELD_LABELS: Record<string, string> = {
  customerName: "Full name",
  customerPhone: "Phone number",
  deliveryAddress: "Delivery address",
  paymentMethod: "Payment",
  notes: "Order notes",
};

/** The same rules as placeOrder's schema, checked before anything is sent. */
function validate(details: Details, delivery: DeliveryMethod, payment: PaymentMethod | null): FieldErrors {
  const errors: FieldErrors = {};
  if (details.customerName.trim().length < 2) errors.customerName = "Please enter your name.";
  if (!normalizeSaPhone(details.customerPhone)) errors.customerPhone = PHONE_ERROR;
  if (needsAddress(delivery) && details.deliveryAddress.trim().length < 5) {
    errors.deliveryAddress = "Please enter your delivery address.";
  }
  if (!payment) {
    errors.paymentMethod = "Please choose a payment option.";
  } else if (!paymentAllowed(payment, delivery)) {
    errors.paymentMethod = "Cash on delivery is only available for local delivery and collection.";
  }
  return errors;
}

/** Moves focus to a field without hiding it under the sticky header. */
function focusField(id: string) {
  const target = document.getElementById(id);
  const field =
    target instanceof HTMLFieldSetElement
      ? target.querySelector<HTMLInputElement>("input:not(:disabled)")
      : target;
  if (!field) return;
  field.focus({ preventScroll: true });
  field.scrollIntoView({ block: "center" });
}

export function CheckoutForm({ settings }: { settings: PublicStoreSettings }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const items = useCartItems();
  const delivery = useDeliveryChoice();
  const { openCart } = useCartUI();
  const { count, subtotal } = cartTotals(items);
  const methods = availablePaymentMethods(settings);
  const area = settings.freeDeliveryArea;

  const [details, setDetails] = useState<Details>({
    customerName: "",
    customerPhone: "",
    deliveryAddress: "",
    notes: "",
  });
  const [chosenPayment, setChosenPayment] = useState<PaymentMethod>(methods[0]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState<Problem | null>(null);
  const [cartNotes, setCartNotes] = useState<string[]>([]);
  const [placedOrderNumber, setPlacedOrderNumber] = useState<string | null>(null);
  const [isPending, startSubmit] = useTransition();
  const problemRef = useRef<HTMLDivElement>(null);

  // Cash can't pay for a courier delivery: fall back to the first method that can.
  const payment = paymentAllowed(chosenPayment, delivery)
    ? chosenPayment
    : (methods.find((method) => paymentAllowed(method, delivery)) ?? null);

  function addCartNotes(notes: string[]) {
    if (notes.length === 0) return;
    setCartNotes((previous) => [...new Set([...previous, ...notes])]);
  }

  // Re-check live prices and stock for the cart when checkout opens.
  const variantKey = items
    .map((item) => item.variantId)
    .sort()
    .join(",");
  useEffect(() => {
    if (!variantKey) return;
    let cancelled = false;
    startTransition(async () => {
      try {
        const result = await getCartSnapshots(variantKey.split(","));
        if (cancelled || !result.ok) return;
        addCartNotes(cart.reconcile(result.data));
      } catch {
        // Offline: placing the order checks prices and stock again anyway.
      }
    });
    return () => {
      cancelled = true;
    };
  }, [variantKey]);

  function update<K extends keyof Details>(key: K, value: Details[K]) {
    setDetails((previous) => ({ ...previous, [key]: value }));
    clearFieldError(key);
  }

  function clearFieldError(key: string) {
    if (problem) setProblem(null);
    if (fieldErrors[key]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }
  }

  function chooseDelivery(method: DeliveryMethod) {
    setDeliveryChoice(method);
    if (!paymentAllowed(chosenPayment, method)) {
      const fallback = methods.find((candidate) => paymentAllowed(candidate, method));
      if (fallback) setChosenPayment(fallback);
    }
    clearFieldError("deliveryAddress");
    clearFieldError("paymentMethod");
  }

  function showProblem(next: Problem) {
    setProblem(next);
    requestAnimationFrame(() => {
      problemRef.current?.focus({ preventScroll: true });
      problemRef.current?.scrollIntoView({ block: "center" });
    });
  }

  /**
   * After a failed order, compare the cart with live stock so the customer
   * sees what changed. Returns true when the cart was updated.
   */
  async function recheckCart(variantIds: string[]): Promise<boolean> {
    try {
      const result = await getCartSnapshots(variantIds);
      if (!result.ok) return false;
      const notes = cart.reconcile(result.data);
      addCartNotes(notes);
      return notes.length > 0;
    } catch {
      // Offline: the error already shown covers it.
      return false;
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setProblem(null);

    const errors = validate(details, delivery, payment);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0 || !payment) {
      showProblem({ title: "Please check the highlighted fields." });
      return;
    }

    const lines = items.map((item) => ({ variantId: item.variantId, quantity: item.quantity }));
    startSubmit(async () => {
      let result: ActionResult<CustomerOrder>;
      try {
        result = await placeOrder({
          ...details,
          deliveryMethod: delivery,
          paymentMethod: payment,
          items: lines,
        });
      } catch {
        showProblem({
          title: "We couldn't reach the shop.",
          detail: "Your order wasn't confirmed. Check your internet connection and try again.",
        });
        return;
      }

      if (!result.ok) {
        const serverErrors = result.fieldErrors ?? {};
        setFieldErrors(serverErrors);
        showProblem({ title: result.error });
        // Stock or availability problems: update the cart from live stock.
        if (Object.keys(serverErrors).length === 0 && (await recheckCart(lines.map((line) => line.variantId)))) {
          setProblem({
            title: result.error,
            detail: "We've updated your cart to what's in stock. Check your order summary, then place your order again.",
          });
        }
        return;
      }

      const order = result.data;
      setPlacedOrderNumber(order.orderNumber);
      // This page stays mounted (hidden) after navigating away: don't show old notices next time.
      setCartNotes([]);
      setProblem(null);
      rememberOrder(order, details.customerPhone);
      cart.clear();

      if (order.paymentMethod === "whatsapp" && settings.whatsappNumber) {
        const url = buildWhatsAppUrl(
          settings.whatsappNumber,
          buildWhatsAppOrderMessage(order, settings.storeName, settings.freeDeliveryArea),
        );
        // May be blocked on some phones; the confirmation page has a button too.
        window.open(url, "_blank", "noopener,noreferrer");
      }

      router.push(`/order/${encodeURIComponent(order.orderNumber)}`);
    });
  }

  // Only while navigating to the order page. With Cache Components the page
  // is kept (hidden) in the background, so a returning customer must not get
  // stuck on this screen once the navigation has finished.
  if (placedOrderNumber && isPending) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-center" role="status">
        <Spinner className="text-spice-700" label="Opening your order" />
        <p className="type-label text-ink">Order {placedOrderNumber} placed. Opening your order…</p>
      </div>
    );
  }

  if (!hydrated) {
    return <div className="h-96 animate-pulse rounded-card bg-sand" aria-hidden="true" />;
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-card border border-dashed border-line-strong bg-white px-6 py-16 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-sand text-spice-700">
          <ShoppingBag className="size-8" aria-hidden="true" />
        </span>
        <p className="mt-4 type-card text-ink">Your cart is empty</p>
        {cartNotes.length > 0 ? (
          <ul className="mt-2 space-y-1 type-secondary text-ink-soft">
            {cartNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 type-secondary text-ink-soft">Add a few things and come back to check out.</p>
        )}
        <ButtonLink href="/#catalogue" className="mt-6">
          Browse the shop
        </ButtonLink>
      </div>
    );
  }

  // Known fields first, in page order; anything else (e.g. "items") after them.
  const listedErrors = [
    ...Object.keys(FIELD_LABELS).flatMap((key) => (fieldErrors[key] ? [[key, fieldErrors[key]] as const] : [])),
    ...Object.entries(fieldErrors).filter(([key]) => !(key in FIELD_LABELS)),
  ];
  const submitLabel =
    payment === "whatsapp"
      ? "Place order & open WhatsApp"
      : payment === "manual_eft"
        ? "Place order & get banking details"
        : "Place order";

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:gap-10">
        <div className="space-y-6">
          {problem ? (
            <div ref={problemRef} tabIndex={-1} className="focus:outline-none">
              <FormMessage tone="error">
                <p className="flex items-center gap-2 font-semibold">
                  <CircleAlert className="size-5 shrink-0" aria-hidden="true" />
                  {problem.title}
                </p>
                {problem.detail ? <p className="mt-1">{problem.detail}</p> : null}
                {listedErrors.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-6">
                    {listedErrors.map(([key, message]) => (
                      <li key={key}>
                        {key in FIELD_LABELS ? (
                          <a
                            href={`#${key}`}
                            onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                              event.preventDefault();
                              focusField(key);
                            }}
                            className="font-medium underline underline-offset-4"
                          >
                            {FIELD_LABELS[key]}: {message}
                          </a>
                        ) : (
                          message
                        )}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </FormMessage>
            </div>
          ) : null}

          {cartNotes.length > 0 ? (
            <FormMessage tone="info">
              <p className="font-semibold">We updated your cart</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {cartNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
              {problem ? null : <p className="mt-1">Please check your order summary before you continue.</p>}
            </FormMessage>
          ) : null}

          {/* Phones: the summary is below the form, so show the cart total up top. */}
          <div className="lg:hidden">
            <div className="flex items-center justify-between gap-3 rounded-card border border-line bg-white px-4 py-2 shadow-card">
              <p className="type-secondary text-ink">
                <span className="font-semibold">
                  {count} item{count === 1 ? "" : "s"}
                </span>{" "}
                · <span className="tabular-nums">{formatZAR(subtotal)}</span>
              </p>
              <Button variant="ghost" size="sm" onClick={openCart} aria-haspopup="dialog">
                Edit cart
              </Button>
            </div>
          </div>

          <CheckoutSection id="checkout-details" step={1} title="Your details" description="We'll use these to confirm your order. You'll also need your phone number to track it.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                id="customerName"
                label="Full name"
                required
                autoComplete="name"
                value={details.customerName}
                onChange={(event) => update("customerName", event.target.value)}
                error={fieldErrors.customerName}
                maxLength={120}
              />
              <TextField
                id="customerPhone"
                label="Phone number"
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="082 123 4567"
                value={details.customerPhone}
                onChange={(event) => update("customerPhone", event.target.value)}
                onBlur={() => {
                  if (details.customerPhone.trim() && !normalizeSaPhone(details.customerPhone)) {
                    setFieldErrors((previous) => ({ ...previous, customerPhone: PHONE_ERROR }));
                  }
                }}
                error={fieldErrors.customerPhone}
                hint="A South African number, e.g. 082 123 4567."
              />
            </div>
          </CheckoutSection>

          <CheckoutSection id="checkout-delivery" step={2} title="Delivery">
            <DeliveryOptions titles={settings.deliveryTitles}
              name="deliveryMethod"
              idPrefix="deliveryMethod"
              area={area}
              value={delivery}
              onChange={chooseDelivery}
              legend="Delivery option"
              hideLegend
            />
            {needsAddress(delivery) ? (
              <TextAreaField
                id="deliveryAddress"
                label="Delivery address"
                required
                className="mt-5"
                autoComplete="street-address"
                placeholder="Street, suburb, town and any landmarks"
                value={details.deliveryAddress}
                onChange={(event) => update("deliveryAddress", event.target.value)}
                error={fieldErrors.deliveryAddress}
                hint={
                  delivery === "outside_area_quote"
                    ? "Include your street address, town and postal code so we can get you a courier quote."
                    : `Your street address, suburb and any landmarks in ${area}.`
                }
                maxLength={500}
              />
            ) : (
              <p className="mt-5 flex items-start gap-3 rounded-control border border-line bg-sand px-4 py-3 type-secondary text-ink">
                <Store className="mt-0.5 size-5 shrink-0 text-spice-700" aria-hidden="true" />
                No address needed. We&apos;ll let you know when your order is ready to collect.
              </p>
            )}
          </CheckoutSection>

          <CheckoutSection id="checkout-payment" step={3} title="Payment" description="Choose how you'd like to pay.">
            <PaymentOptions
              methods={methods}
              value={payment}
              delivery={delivery}
              onChange={(method) => {
                setChosenPayment(method);
                clearFieldError("paymentMethod");
              }}
              error={fieldErrors.paymentMethod}
            />
          </CheckoutSection>

          <CheckoutSection id="checkout-notes" step={4} title="Order notes" optional>
            <TextAreaField
              id="notes"
              label="Anything we should know?"
              placeholder="e.g. Please call when you arrive"
              value={details.notes}
              onChange={(event) => update("notes", event.target.value)}
              error={fieldErrors.notes}
              maxLength={1000}
            />
          </CheckoutSection>
        </div>

        <CheckoutSummary
          whatsapp={settings.whatsappNumber}
          items={items}
          count={count}
          subtotal={subtotal}
          delivery={delivery}
          area={area}
          review={{ payment, details }}
          onEditCart={openCart}
        >
          <Button
            type="submit"
            size="lg"
            fullWidth
            variant={payment === "whatsapp" ? "whatsapp" : "primary"}
            disabled={isPending}
            aria-describedby="checkout-next-step"
          >
            {isPending ? (
              <>
                <Spinner label="Placing your order" /> Placing your order…
              </>
            ) : (
              submitLabel
            )}
          </Button>
          {payment ? (
            <p id="checkout-next-step" className="mt-3 type-secondary text-ink-soft">
              {nextStepText(payment, delivery)}
            </p>
          ) : null}
          <p className="mt-2 type-secondary text-ink-soft">Prices and stock are confirmed when you place your order.</p>
        </CheckoutSummary>
      </div>
    </form>
  );
}

function CheckoutSection({
  id,
  step,
  title,
  description,
  optional,
  children,
}: {
  id: string;
  step: number;
  title: string;
  description?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-[calc(var(--spacing-header)+1rem)] rounded-card border border-line bg-white p-5 shadow-card sm:p-6"
    >
      <div className="mb-5 flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-full bg-spice-700 text-sm font-bold text-white"
        >
          {step}
        </span>
        <div className="min-w-0">
          <h2 id={headingId} className="type-card text-ink">
            {title}
            {optional ? <span className="type-secondary text-ink-soft"> (optional)</span> : null}
          </h2>
          {description ? <p className="mt-0.5 type-secondary text-ink-soft">{description}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}
