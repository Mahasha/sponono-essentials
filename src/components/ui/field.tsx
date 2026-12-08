import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

const INPUT_BASE = cn(
  "block rounded-control border border-line-strong bg-white text-ink shadow-control transition-colors",
  "placeholder:text-ink-soft focus:border-spice-700",
  "disabled:cursor-not-allowed disabled:bg-sand disabled:text-ink-soft aria-invalid:border-error",
);

const INPUT_SIZES = {
  // 16px on phones: iOS Safari zooms the page when a smaller field gets focus.
  sm: "px-3 py-1.5 text-base sm:text-sm",
  md: "px-3.5 py-2.5 text-base",
} as const;

const INPUT_WIDTHS = {
  full: "w-full",
  auto: "w-auto",
} as const;

/**
 * Classes for text inputs, textareas and selects. Use the size and width
 * options instead of adding conflicting classes (rule 3 in globals.css).
 * Focus shows the global focus ring plus a Spice Brown border.
 */
export function inputClasses({
  size = "md",
  width = "full",
  className,
}: { size?: keyof typeof INPUT_SIZES; width?: keyof typeof INPUT_WIDTHS; className?: string } = {}) {
  return cn(INPUT_BASE, INPUT_SIZES[size], INPUT_WIDTHS[width], className);
}

/** Default input classes (medium, full width). */
export const inputClass = inputClasses();

export const labelClass = "mb-1.5 block type-label text-ink";

type FieldShellProps = {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
};

function FieldShell({ id, label, hint, error, required, className, children }: FieldShellProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required ? (
          <span className="text-spice-700" aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1.5 type-secondary text-ink-soft">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 type-secondary font-medium text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, hint?: ReactNode, error?: string) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

type CommonProps = {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  className?: string;
};

export function TextField({
  id,
  label,
  hint,
  error,
  className,
  required,
  ...inputProps
}: CommonProps & Omit<ComponentProps<"input">, "id" | "className">) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <input
        id={id}
        name={inputProps.name ?? id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={inputClass}
        {...inputProps}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  id,
  label,
  hint,
  error,
  className,
  required,
  rows = 3,
  ...textareaProps
}: CommonProps & Omit<ComponentProps<"textarea">, "id" | "className">) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <textarea
        id={id}
        name={textareaProps.name ?? id}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={inputClass}
        {...textareaProps}
      />
    </FieldShell>
  );
}

export function SelectField({
  id,
  label,
  hint,
  error,
  className,
  required,
  children,
  ...selectProps
}: CommonProps & Omit<ComponentProps<"select">, "id" | "className">) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <select
        id={id}
        name={selectProps.name ?? id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={inputClass}
        {...selectProps}
      >
        {children}
      </select>
    </FieldShell>
  );
}

const MESSAGE_TONES = {
  error: "border-error-line bg-error-soft text-error",
  success: "border-success-line bg-success-soft text-success",
  info: "border-gold-200 bg-gold-50 text-gold-900",
} as const;

export function FormMessage({ tone, children }: { tone: keyof typeof MESSAGE_TONES; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-control border px-4 py-3 type-secondary", MESSAGE_TONES[tone])}
    >
      {children}
    </div>
  );
}
