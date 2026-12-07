import { useId, type ReactNode } from "react";
import { cn } from "./cn";

const SIZES = {
  sm: "gap-2.5 px-3 py-2.5",
  md: "gap-3 p-4",
} as const;

// Selected: spice-50 fill with a spice-700 ring (design system "selected" state).
const STATES = {
  selected: "border-spice-700 bg-spice-50 ring-1 ring-spice-700",
  idle: "border-line-strong bg-white hover:border-spice-700",
  disabled: "cursor-not-allowed border-line bg-white opacity-60",
} as const;

type ChoiceCardProps = {
  id: string;
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** Short text on the right, e.g. a cost. Read as part of the option name. */
  aside?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  size?: keyof typeof SIZES;
};

/**
 * A radio button presented as a selectable card. The whole card is the label,
 * and the card shows the focus ring. Group cards in a <fieldset> with a legend.
 */
export function ChoiceCard({
  id,
  name,
  value,
  checked,
  onChange,
  title,
  description,
  aside,
  icon,
  disabled,
  size = "md",
}: ChoiceCardProps) {
  const titleId = useId();
  const asideId = useId();
  const descriptionId = useId();
  const state = disabled ? "disabled" : checked ? "selected" : "idle";

  return (
    <label
      htmlFor={id}
      className={cn(
        "flex rounded-control border transition-colors",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
        disabled ? "" : "cursor-pointer",
        SIZES[size],
        STATES[state],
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
        aria-labelledby={aside ? `${titleId} ${asideId}` : titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="mt-0.5 size-5 shrink-0 accent-spice-700 focus-visible:outline-none"
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-3">
          {/* Icon sits on the first line when a long title wraps. */}
          <span id={titleId} className="flex items-start gap-2 type-label text-ink">
            {icon}
            <span className="pt-px">{title}</span>
          </span>
          {aside ? (
            <span id={asideId} className="shrink-0 type-secondary font-semibold text-ink">
              {aside}
            </span>
          ) : null}
        </span>
        {description ? (
          <span id={descriptionId} className="mt-0.5 block type-secondary text-ink-soft">
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}
