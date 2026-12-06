import type { VariantAttributes } from "./types";

type WithAttributes = { attributes: VariantAttributes };

/** Normalises an attribute name typed by the owner: "Shoe Size" -> "shoe_size". */
export function normalizeAttributeKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** Coerces the JSONB column into trimmed string pairs. */
export function toVariantAttributes(value: unknown): VariantAttributes {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: VariantAttributes = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (raw === null || raw === undefined) continue;
    const text = String(raw).trim();
    if (text) result[key] = text;
  }
  return result;
}

/**
 * Attribute keys in display order: the product's saved order first, then any
 * other keys found on its variants (JSONB does not preserve key order).
 */
export function resolveAttributeKeys(preferred: string[], variants: WithAttributes[]): string[] {
  const keys: string[] = [];
  for (const key of preferred) {
    if (!keys.includes(key) && variants.some((variant) => key in variant.attributes)) {
      keys.push(key);
    }
  }
  for (const variant of variants) {
    for (const key of Object.keys(variant.attributes)) {
      if (!keys.includes(key)) keys.push(key);
    }
  }
  return keys;
}

/** Distinct values of one attribute, in variant display order. */
export function attributeValues(variants: WithAttributes[], key: string): string[] {
  const values: string[] = [];
  for (const variant of variants) {
    const value = variant.attributes[key];
    if (value && !values.includes(value)) values.push(value);
  }
  return values;
}

/** True when the variant matches every selected value (optionally ignoring one key). */
export function matchesSelection(
  variant: WithAttributes,
  selection: VariantAttributes,
  ignoreKey?: string,
): boolean {
  return Object.entries(selection).every(
    ([key, value]) => key === ignoreKey || variant.attributes[key] === value,
  );
}

export function findVariant<T extends WithAttributes>(
  variants: T[],
  selection: VariantAttributes,
  keys: string[],
): T | undefined {
  return variants.find((variant) => keys.every((key) => variant.attributes[key] === selection[key]));
}

/** "1kg - X Hot + Garlic" from attribute values in key order. */
export function buildVariantLabel(attributes: VariantAttributes, keys: string[]): string {
  return keys
    .map((key) => attributes[key]?.trim())
    .filter(Boolean)
    .join(" - ");
}

/** Short SKU prefix from a product name: "Mango Atchar" -> "MA", "Boots" -> "BOOTS". */
export function skuPrefix(productName: string): string {
  const words = productName
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "SKU";
  if (words.length === 1) return words[0].slice(0, 6);
  return words
    .slice(0, 4)
    .map((word) => word[0])
    .join("");
}

/** Uppercase SKU suggestion, e.g. ("MA", ["1kg", "X Hot + Garlic"]) -> "MA-1KG-X-HOT-GARLIC". */
export function suggestSku(prefix: string, values: string[]): string {
  return [prefix, ...values]
    .map((part) =>
      part
        .toUpperCase()
        .replace(/[^A-Z0-9.]+/g, "-")
        .replace(/^[-.]+|[-.]+$/g, ""),
    )
    .filter(Boolean)
    .join("-")
    .slice(0, 64);
}

export function normalizeSku(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "-");
}

/** All combinations of the given value lists. */
export function cartesian(lists: string[][]): string[][] {
  return lists.reduce<string[][]>(
    (combos, list) => combos.flatMap((combo) => list.map((value) => [...combo, value])),
    [[]],
  );
}
