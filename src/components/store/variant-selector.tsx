"use client";

import { cn } from "@/components/ui/cn";
import { optionLabel, pricePerKg } from "@/lib/storefront";
import { formatZAR, humanizeKey } from "@/lib/format";
import type { CatalogVariant, VariantAttributes } from "@/lib/types";
import { attributeValues, matchesSelection } from "@/lib/variants";

type PillState = "selected" | "available" | "outOfStock" | "otherCombination";

// One complete class set per state, so states never compete for the same property.
// Out of stock is struck through and dashed (not colour alone).
const PILL_STATES: Record<PillState, string> = {
  selected: "border-accent bg-accent text-white ring-1 ring-accent shadow-control",
  available: "border-line-strong bg-white text-ink hover:border-accent hover:text-accent",
  outOfStock: "border-dashed border-line-strong bg-white text-ink-soft line-through decoration-1 hover:border-accent",
  otherCombination: "border-dashed border-line bg-white text-ink-soft hover:border-line-strong hover:text-ink",
};

type VariantSelectorProps = {
  productId: string;
  attributeKeys: string[];
  variants: CatalogVariant[];
  selection: VariantAttributes;
  onSelect: (key: string, value: string) => void;
};

/**
 * One radio group per attribute key (Weight, Flavour, Size, ...), generated
 * from the variants' JSONB attributes. Values that don't combine with the
 * current selection stay clickable and switch to the closest variant.
 */
export function VariantSelector({ productId, attributeKeys, variants, selection, onSelect }: VariantSelectorProps) {
  return (
    <div className="space-y-5">
      {attributeKeys.map((key) => {
        const values = attributeValues(variants, key);
        const groupName = `${productId}-${key}`;
        return (
          <fieldset key={key}>
            <legend className="mb-2 type-label text-ink">
              {humanizeKey(key)}
              {selection[key] ? <span className="font-normal text-ink-soft">: {optionLabel(selection[key])}</span> : null}
            </legend>
            <div className="flex flex-wrap gap-2">
              {values.map((value) => {
                const options = variants.filter(v => v.attributes[key] === value);
                const matches = options.filter(v => matchesSelection(v, selection, key));
                // A plain-only bag remains selectable and priced from any tub flavour.
                const candidates = key === "weight" && options.length === 1 ? options : matches;
                const unit = key === "weight" && candidates.length === 1
                  ? pricePerKg(value, candidates[0].priceZar) : null;
                const combinable = candidates.length > 0;
                const inStock = candidates.some((variant) => variant.stockQuantity > 0);
                const checked = selection[key] === value;
                const state: PillState = checked
                  ? "selected"
                  : !combinable
                    ? "otherCombination"
                    : inStock
                      ? "available"
                      : "outOfStock";
                const id = `${groupName}-${value}`.replace(/[^a-zA-Z0-9_-]/g, "_");

                return (
                  <div key={value}>
                    <input
                      type="radio"
                      id={id}
                      name={groupName}
                      value={value}
                      checked={checked}
                      onChange={() => onSelect(key, value)}
                      className="peer sr-only"
                    />
                    <label
                      htmlFor={id}
                      className={cn(
                        "inline-flex min-h-11 cursor-pointer items-center rounded-control border px-3 text-sm font-semibold transition-colors select-none",
                        "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus",
                        PILL_STATES[state],
                      )}
                    >
                      <span className="text-center">
                        {optionLabel(value)}
                        {key === "weight" && candidates.length === 1 && (
                          <span className="ml-2 font-normal">{formatZAR(candidates[0].priceZar)}</span>
                        )}
                        {unit !== null && <span className="block text-xs font-normal">{formatZAR(unit)}/kg</span>}
                      </span>
                      {state === "outOfStock" ? <span className="sr-only"> (out of stock)</span> : null}
                      {state === "otherCombination" ? <span className="sr-only"> (other options will change)</span> : null}
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
