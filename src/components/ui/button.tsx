import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

type Variant = "buy" | "primary" | "gold" | "secondary" | "ghost" | "danger" | "whatsapp";
type Size = "sm" | "md" | "lg";

// Colour and border only (rule 4 in globals.css): sizes and base never set these.
const VARIANTS: Record<Variant, string> = {
  buy: "border border-on-action bg-action text-on-action shadow-control hover:shadow-none active:shadow-none",
  primary: "border border-transparent bg-accent text-white shadow-control hover:underline active:underline",
  gold: "border border-transparent bg-gold-400 text-ink shadow-control hover:bg-gold-300 active:bg-gold-500",
  secondary: "border border-line-strong bg-white text-ink shadow-control hover:bg-sand active:bg-line",
  ghost: "border border-transparent text-ink hover:bg-sand active:bg-line",
  // Outlined on purpose: a solid red button reads like a Spice Brown primary action.
  danger: "border border-error-line bg-white text-error shadow-control hover:border-error hover:bg-error-soft active:bg-error-soft",
  whatsapp: "border border-transparent bg-whatsapp text-white shadow-control hover:bg-whatsapp-hover",
};

// Height, padding and type only.
const SIZES: Record<Size, string> = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-4 text-sm sm:text-base",
  lg: "min-h-12 px-5 text-base",
};

const BASE = cn(
  "inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors",
  "disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60",
);

type StyleProps = { variant?: Variant; size?: Size; fullWidth?: boolean };

/** Button classes for elements that can't use <Button> (e.g. external links). */
export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth,
  className,
}: StyleProps & { className?: string } = {}) {
  return cn(BASE, VARIANTS[variant], SIZES[size], fullWidth && "w-full", className);
}

export function Button({
  variant,
  size,
  fullWidth,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & StyleProps) {
  return <button type={type} className={buttonClasses({ variant, size, fullWidth, className })} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  fullWidth,
  className,
  ...props
}: ComponentProps<typeof Link> & StyleProps) {
  return <Link className={buttonClasses({ variant, size, fullWidth, className })} {...props} />;
}

const ICON_SIZES: Record<"sm" | "md", string> = {
  // 36px for dense rows; 44px (the recommended touch target) everywhere else.
  sm: "size-9",
  md: "size-11",
};

/**
 * Icon-only button. `label` is required: it becomes the accessible name.
 * Icons inside should be aria-hidden.
 */
export function IconButton({
  label,
  variant = "ghost",
  size = "md",
  className,
  type = "button",
  children,
  ...props
}: Omit<ComponentProps<"button">, "aria-label" | "children"> & {
  label: string;
  variant?: "ghost" | "secondary" | "danger";
  size?: "sm" | "md";
  children: ReactNode;
}) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(BASE, VARIANTS[variant], ICON_SIZES[size], "shrink-0", className)}
      {...props}
    >
      {children}
    </button>
  );
}
