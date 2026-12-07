import { cn } from "./cn";

/**
 * Horizontal progress bar. `value` is a fraction from 0 to 1, or null when the
 * amount of work is unknown (an animated, indeterminate bar).
 */
export function ProgressBar({ value, label, className }: { value: number | null; label: string; className?: string }) {
  const percent = value === null ? null : Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent ?? undefined}
      className={cn("relative h-2 w-full overflow-hidden rounded-full bg-sand", className)}
    >
      {percent === null ? (
        <div className="progress-indeterminate absolute inset-y-0 w-1/3 rounded-full bg-spice-700" />
      ) : (
        <div
          className="h-full rounded-full bg-spice-700 transition-[width] duration-200 ease-out"
          style={{ width: `${Math.max(percent, 2)}%` }}
        />
      )}
    </div>
  );
}
