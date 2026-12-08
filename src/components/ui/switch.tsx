"use client";

/**
 * On/off switch: a native checkbox with role="switch", so it works in forms
 * (submits "on" when checked) and with the keyboard. Put it in a <label> with
 * visible text, or pass `label` when there is none.
 */
export function Switch({
  checked,
  defaultChecked,
  onChange,
  name,
  id,
  label,
  describedBy,
  disabled = false,
}: {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (next: boolean) => void;
  name?: string;
  id?: string;
  /** Accessible name when there is no surrounding label text. */
  label?: string;
  /** Id of a hint that explains the switch. */
  describedBy?: string;
  disabled?: boolean;
}) {
  return (
    <span className="relative inline-flex h-6 w-11 shrink-0">
      <input
        id={id}
        name={name}
        type="checkbox"
        role="switch"
        checked={checked}
        defaultChecked={defaultChecked}
        onChange={onChange ? (event) => onChange(event.target.checked) : undefined}
        disabled={disabled}
        aria-label={label}
        aria-describedby={describedBy}
        className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none rounded-full disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full bg-line-strong transition-colors peer-checked:bg-success peer-disabled:opacity-60"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-control transition-transform peer-checked:translate-x-5 peer-disabled:opacity-80"
      />
    </span>
  );
}
