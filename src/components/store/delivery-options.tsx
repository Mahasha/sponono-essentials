"use client";

import { Package, Store, Truck, type LucideIcon } from "lucide-react";
import { ChoiceCard } from "@/components/ui/choice-card";
import { cn } from "@/components/ui/cn";
import { deliveryOptions } from "@/lib/delivery";
import type { DeliveryMethod } from "@/lib/types";

const ICONS: Record<DeliveryMethod, LucideIcon> = {
  free_local_delivery: Truck,
  collection: Store,
  outside_area_quote: Package,
};

/**
 * The three delivery options as radio cards, worded from the store's delivery
 * area. `compact` (cart drawer) only describes the selected option.
 */
export function DeliveryOptions({
  name,
  titles,
  idPrefix,
  area,
  value,
  onChange,
  legend,
  hideLegend = false,
  compact = false,
}: {
  titles?: Partial<Record<DeliveryMethod, string>>;
  name: string;
  /** Radio ids are `${idPrefix}-${method}`; must be unique on the page. */
  idPrefix: string;
  area: string;
  value: DeliveryMethod;
  onChange: (method: DeliveryMethod) => void;
  legend: string;
  hideLegend?: boolean;
  compact?: boolean;
}) {
  return (
    <fieldset>
      <legend className={cn(hideLegend ? "sr-only" : "mb-2 type-label text-ink")}>{legend}</legend>
      <div className={compact ? "space-y-2" : "space-y-3"}>
        {deliveryOptions(area).map((option) => {
          const Icon = ICONS[option.value];
          const checked = value === option.value;
          return (
            <ChoiceCard
              key={option.value}
              id={`${idPrefix}-${option.value}`}
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              title={titles?.[option.value]?.replaceAll("{area}", area) || option.title}
              aside={option.cost}
              description={compact && !checked ? undefined : option.description}
              icon={<Icon className="size-5 shrink-0 text-spice-700" aria-hidden="true" />}
              size={compact ? "sm" : "md"}
            />
          );
        })}
      </div>
    </fieldset>
  );
}
