"use client";

import { useRouter } from "next/navigation";
import { Banknote, Landmark, MessageCircle, ShoppingBag } from "lucide-react";
import { startTransition, useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { FormMessage, TextAreaField, TextField } from "@/components/ui/field";
import { ProductImage } from "@/components/ui/product-image";
import { Spinner } from "@/components/ui/spinner";
import { getCartSnapshots, placeOrder } from "@/lib/actions/storefront";
import { rememberOrder } from "@/lib/cart/order-session";
import { cart, cartTotals, useCartItems, useHydrated } from "@/lib/cart/store";
import { formatZAR } from "@/lib/format";
import { normalizeSaPhone } from "@/lib/phone";
import type { DeliveryMethod, FieldErrors, PaymentMethod, PublicStoreSettings } from "@/lib/types";
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

type FormValues = {
  customerName: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  notes: string;
};

function availablePaymentMethods(settings: PublicStoreSettings): PaymentMethod[] {
  const methods: PaymentMethod[] = [];
  if (settings.whatsappNumber) methods.push("whatsapp");
  if (settings.eft) methods.push("manual_eft");
  methods.push("cash_on_delivery");
  return methods;
}

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};
  if (values.customerName.trim().length < 2) errors.customerName = "Please enter your name.";
  if (!normalizeSaPhone(values.customerPhone)) {
    errors.customerPhone = "Enter a valid South African phone number, e.g. 082 123 4567.";
  }
  if (values.deliveryMethod !== "collection" && values.deliveryAddress.trim().length < 5) {
    errors.deliveryAddress = "Please enter your delivery address.";
  }
  if (values.paymentMethod === "cash_on_delivery" && values.deliveryMethod === "outside_area_quote") {
    errors.paymentMethod = "Cash on delivery is only available for local delivery and collection.";
  }
  return errors;
}

export function CheckoutForm({ settings }: { settings: PublicStoreSettings }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const items = useCartItems();
  const { count, subtotal } = cartTotals(items);
  const paymentMethods = availablePaymentMethods(settings);

  const [values, setValues] = useState<FormValues>({
    customerName: "",
    customerPhone: "",
    deliveryMethod: "free_local_delivery",
    deliveryAddress: "",
    paymentMethod: paymentMethods[0],
    notes: "",
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [cartNotes, setCartNotes] = useState<string[]>([]);
  const [placedOrderNumber, setPlacedOrderNumber] = useState<string | null>(null);
  const [isPending, startSubmit] = useTransition();
  const errorRef = useRef<HTMLDivElement>(null);

  // Re-check live prices and stock for the cart when checkout opens.
  const variantKey = items
    .map((item) => item.variantId)
    .sort()
    .join(",");
  useEffect(() => {
    if (!variantKey) return;
    let cancelled = false;
    startTransition(async () => {
      const result = await getCartSnapshots(variantKey.split(","));
      if (cancelled || !result.ok) return;
      const notes = cart.reconcile(result.data);
      if (notes.length > 0) setCartNotes((previous) => [...previous, ...notes]);
    });
    return () => {
      cancelled = true;
    };
  }, [variantKey]);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    if (formError) setFormError(null);
    setValues((previous) => {
      const next = { ...previous, [key]: value };
      // Courier deliveries can't be paid in cash: switch to another option.
      if (next.deliveryMethod === "outside_area_quote" && next.paymentMethod === "cash_on_delivery") {
        next.paymentMethod = paymentMethods.find((method) => method !== "cash_on_delivery") ?? next.paymentMethod;
      }
      return next;
    });
    if (fieldErrors[key]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }
  }

  function showError(message: string) {
    setFormError(message);
    requestAnimationFrame(() => errorRef.current?.focus());
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validate(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      showError("Please check the highlighted fields.");
      return;
    }

    startSubmit(async () => {
      const result = await placeOrder({
        ...values,
        items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
      });

      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        showError(result.error);
        return;
      }

      const order = result.data;
      setPlacedOrderNumber(order.orderNumber);
      rememberOrder(order, values.customerPhone);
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
        <p className="font-semibold">Order {placedOrderNumber} placed. Opening your order…</p>
      </div>
    );
  }

  if (!hydrated) {
    return <div className="h-96 animate-pulse rounded-2xl bg-sand" aria-hidden="true" />;
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-20 text-center">
        <ShoppingBag className="size-10 text-stone-400" aria-hidden="true" />
        <p className="text-lg font-semibold">Your cart is empty</p>
        {cartNotes.length > 0 ? (
          <ul className="text-sm text-ink-soft">
            {cartNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">Add a few things and come back to check out.</p>
        )}
        <ButtonLink href="/" className="mt-2">
          Browse the shop
        </ButtonLink>
      </div>
    );
  }

  const area = settings.freeDeliveryArea;
  const deliveryOptions: Array<{ value: DeliveryMethod; title: string; description: string }> = [
    {
      value: "free_local_delivery",
      title: `Free Delivery (${area})`,
      description: `We deliver to your door around ${area} at no charge.`,
    },
    {
      value: "collection",
      title: "Local Collection",
      description: `Collect from us in ${area}. We'll let you know when it's ready.`,
    },
    {
      value: "outside_area_quote",
      title: `Outside ${area} (Courier Quote via WhatsApp)`,
      description: "We'll WhatsApp you a courier quote. The courier fee isn't included in the total.",
    },
  ];

  const paymentOptions: Record<PaymentMethod, { title: string; description: string; icon: ReactNode }> = {
    whatsapp: {
      title: "Order via WhatsApp",
      description: "We'll open WhatsApp with your order summary so we can confirm and arrange payment.",
      icon: <MessageCircle className="size-5 text-emerald-700" aria-hidden="true" />,
    },
    manual_eft: {
      title: "Manual EFT",
      description: "Pay into our bank account and upload your proof of payment.",
      icon: <Landmark className="size-5 text-gold-800" aria-hidden="true" />,
    },
    cash_on_delivery: {
      title: "Cash on Delivery / Collection",
      description: "Pay cash when your order is delivered or collected.",
      icon: <Banknote className="size-5 text-spice-700" aria-hidden="true" />,
    },
  };

  const submitLabel =
    values.paymentMethod === "whatsapp"
      ? "Place order & open WhatsApp"
      : values.paymentMethod === "manual_eft"
        ? "Place order & get banking details"
        : "Place order";

  return (
    <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <div className="space-y-8">
        {formError ? (
          <div ref={errorRef} tabIndex={-1} className="focus:outline-none">
            <FormMessage tone="error">{formError}</FormMessage>
          </div>
        ) : null}
        {cartNotes.length > 0 ? (
          <FormMessage tone="info">
            <p className="font-semibold">We updated your cart</p>
            <ul className="mt-1 list-disc pl-5">
              {cartNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </FormMessage>
        ) : null}

        <Section title="Your details">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              id="customerName"
              label="Full name"
              required
              autoComplete="name"
              value={values.customerName}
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
              value={values.customerPhone}
              onChange={(event) => update("customerPhone", event.target.value)}
              error={fieldErrors.customerPhone}
              hint="We use this to confirm your order and for tracking."
            />
          </div>
        </Section>

        <Section title="Delivery">
          <fieldset>
            <legend className="sr-only">Delivery option</legend>
            <div className="space-y-3">
              {deliveryOptions.map((option) => (
                <OptionCard
                  key={option.value}
                  name="deliveryMethod"
                  value={option.value}
                  checked={values.deliveryMethod === option.value}
                  onChange={() => update("deliveryMethod", option.value)}
                  title={option.title}
                  description={option.description}
                />
              ))}
            </div>
          </fieldset>
          {values.deliveryMethod !== "collection" ? (
            <TextAreaField
              id="deliveryAddress"
              label="Delivery address"
              required
              className="mt-4"
              autoComplete="street-address"
              placeholder="Street, suburb, town and any landmarks"
              value={values.deliveryAddress}
              onChange={(event) => update("deliveryAddress", event.target.value)}
              error={fieldErrors.deliveryAddress}
              maxLength={500}
            />
          ) : null}
        </Section>

        <Section title="Payment">
          <fieldset aria-describedby={fieldErrors.paymentMethod ? "paymentMethod-error" : undefined}>
            <legend className="sr-only">Payment option</legend>
            <div className="space-y-3">
              {paymentMethods.map((method) => {
                const disabled = method === "cash_on_delivery" && values.deliveryMethod === "outside_area_quote";
                return (
                  <OptionCard
                    key={method}
                    name="paymentMethod"
                    value={method}
                    checked={values.paymentMethod === method}
                    disabled={disabled}
                    onChange={() => update("paymentMethod", method)}
                    title={paymentOptions[method].title}
                    description={
                      disabled ? "Not available for courier deliveries." : paymentOptions[method].description
                    }
                    icon={paymentOptions[method].icon}
                  />
                );
              })}
            </div>
          </fieldset>
          {fieldErrors.paymentMethod ? (
            <p id="paymentMethod-error" className="mt-2 text-sm font-medium text-red-700">
              {fieldErrors.paymentMethod}
            </p>
          ) : null}
        </Section>

        <Section title="Anything else?">
          <TextAreaField
            id="notes"
            label="Order notes (optional)"
            placeholder="e.g. Please call when you arrive"
            value={values.notes}
            onChange={(event) => update("notes", event.target.value)}
            error={fieldErrors.notes}
            maxLength={1000}
          />
        </Section>
      </div>

      <aside className="lg:sticky lg:top-24">
        <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <h2 className="border-b border-stone-200 px-5 py-4 font-semibold">
            Order summary{" "}
            <span className="font-normal text-ink-soft">
              ({count} item{count === 1 ? "" : "s"})
            </span>
          </h2>
          <ul className="max-h-80 divide-y divide-stone-100 overflow-y-auto">
            {items.map((item) => (
              <li key={item.variantId} className="flex gap-3 px-5 py-3">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                  <ProductImage src={item.imageUrl} productSlug={item.productSlug} alt={item.productName} sizes="56px" />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold">{item.productName}</p>
                  <p className="text-ink-soft">
                    {item.variantLabel} · {item.quantity} × {formatZAR(item.unitPrice)}
                  </p>
                </div>
                <p className="text-sm font-semibold whitespace-nowrap">
                  {formatZAR(item.unitPrice * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-stone-200 px-5 py-4 text-sm">
            <div className="flex justify-between">
              <span>Delivery</span>
              <span className="font-semibold">
                {values.deliveryMethod === "outside_area_quote" ? "Quoted on WhatsApp" : "Free"}
              </span>
            </div>
            <div className="flex items-baseline justify-between text-base">
              <span className="font-semibold">Total</span>
              <span className="text-2xl font-bold">{formatZAR(subtotal)}</span>
            </div>
          </div>
          <div className="border-t border-stone-200 px-5 py-4">
            <Button
              type="submit"
              size="lg"
              fullWidth
              variant={values.paymentMethod === "whatsapp" ? "whatsapp" : "primary"}
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Spinner label="Placing order" /> Placing order…
                </>
              ) : (
                submitLabel
              )}
            </Button>
            <p className="mt-3 text-center text-xs text-ink-soft">
              Prices and stock are confirmed when you place your order.
            </p>
          </div>
        </div>
      </aside>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="mb-4 font-display text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function OptionCard({
  name,
  value,
  checked,
  disabled,
  onChange,
  title,
  description,
  icon,
}: {
  name: string;
  value: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  title: string;
  description: string;
  icon?: ReactNode;
}) {
  const id = `${name}-${value}`;
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
        checked ? "border-spice-700 bg-spice-50 ring-1 ring-spice-700" : "border-stone-300 hover:border-spice-600",
        disabled && "cursor-not-allowed opacity-60 hover:border-stone-300",
      )}
    >
      <input
        id={id}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="mt-1 size-4 shrink-0 accent-spice-700"
      />
      <span className="flex-1">
        <span className="flex items-center gap-2 font-semibold text-ink">
          {icon}
          {title}
        </span>
        <span className="mt-0.5 block text-sm text-ink-soft">{description}</span>
      </span>
    </label>
  );
}
