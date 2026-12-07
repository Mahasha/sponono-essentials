"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Save, Sparkles, Trash2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { FormMessage, inputClass, labelClass } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { saveVariants } from "@/lib/actions/admin-catalog";
import { humanizeKey } from "@/lib/format";
import type { FieldErrors, VariantAttributes } from "@/lib/types";
import {
  attributeValues,
  buildVariantLabel,
  cartesian,
  normalizeAttributeKey,
  normalizeSku,
  skuPrefix,
  suggestSku,
} from "@/lib/variants";
import { ImageUpload } from "./image-upload";

export type BuilderVariant = {
  id: string;
  sku: string;
  label: string;
  attributes: VariantAttributes;
  priceZar: number;
  lowStockThreshold: number | null;
  imageUrl: string | null;
  isActive: boolean;
  stockQuantity: number;
};

type Row = {
  key: string;
  id?: string;
  attributes: VariantAttributes;
  label: string;
  labelEdited: boolean;
  sku: string;
  skuEdited: boolean;
  price: string;
  lowStockThreshold: string;
  openingStock: string;
  imageUrl: string | null;
  isActive: boolean;
  stockQuantity: number;
};

type Props = {
  productId: string;
  productName: string;
  attributeKeys: string[];
  variants: BuilderVariant[];
  defaultThreshold: number;
};

let rowCounter = 0;
const newRowKey = () => `row-${Date.now()}-${rowCounter++}`;

function toRow(variant: BuilderVariant): Row {
  return {
    key: variant.id,
    id: variant.id,
    attributes: { ...variant.attributes },
    label: variant.label,
    labelEdited: true,
    sku: variant.sku,
    skuEdited: true,
    price: variant.priceZar.toFixed(2),
    lowStockThreshold: variant.lowStockThreshold === null ? "" : String(variant.lowStockThreshold),
    openingStock: "0",
    imageUrl: variant.imageUrl,
    isActive: variant.isActive,
    stockQuantity: variant.stockQuantity,
  };
}

function parseNumber(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

/**
 * Wrapper that keeps the save message while the builder re-mounts with fresh
 * server data after a save (`version` changes when the product is updated).
 */
export function VariantEditor(props: Props & { version: string }) {
  const [flash, setFlash] = useState<string | null>(null);
  const { version, ...builderProps } = props;
  return (
    <div className="space-y-4">
      {flash ? <FormMessage tone="success">{flash}</FormMessage> : null}
      <VariantBuilder key={version} {...builderProps} onSaved={setFlash} />
    </div>
  );
}

function VariantBuilder({
  productId,
  productName,
  attributeKeys: initialKeys,
  variants: initialVariants,
  defaultThreshold,
  onSaved,
}: Props & { onSaved: (message: string) => void }) {
  const [keys, setKeys] = useState<string[]>(initialKeys);
  const [rows, setRows] = useState<Row[]>(() => initialVariants.map(toRow));
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [newKey, setNewKey] = useState("");
  const [generatorValues, setGeneratorValues] = useState<Record<string, string>>({});
  const [generatorPrice, setGeneratorPrice] = useState("");
  const [generatorStock, setGeneratorStock] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<FieldErrors>({});
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  const prefix = skuPrefix(productName);

  function refreshDerived(row: Row, nextKeys: string[]): Row {
    const values = nextKeys.map((key) => row.attributes[key] ?? "").filter(Boolean);
    return {
      ...row,
      label: row.labelEdited ? row.label : buildVariantLabel(row.attributes, nextKeys) || row.label,
      sku: row.skuEdited ? row.sku : values.length ? suggestSku(prefix, values) : row.sku,
    };
  }

  function change(mutator: (rows: Row[]) => Row[]) {
    setRows(mutator);
    setDirty(true);
  }

  function addAttribute() {
    const key = normalizeAttributeKey(newKey);
    if (!key || keys.includes(key) || keys.length >= 5) {
      setNewKey("");
      return;
    }
    setKeys([...keys, key]);
    setNewKey("");
    setDirty(true);
  }

  function removeAttribute(key: string) {
    const used = rows.some((row) => row.attributes[key]);
    if (used && !window.confirm(`Remove "${humanizeKey(key)}" from all variants?`)) return;
    const nextKeys = keys.filter((entry) => entry !== key);
    setKeys(nextKeys);
    change((current) =>
      current.map((row) => {
        const attributes = { ...row.attributes };
        delete attributes[key];
        return refreshDerived({ ...row, attributes }, nextKeys);
      }),
    );
  }

  function updateRow(rowKey: string, patch: Partial<Row>) {
    change((current) =>
      current.map((row) => {
        if (row.key !== rowKey) return row;
        const next = { ...row, ...patch };
        return patch.attributes ? refreshDerived(next, keys) : next;
      }),
    );
  }

  function blankRow(attributes: VariantAttributes = {}, price = "", stock = "0"): Row {
    return refreshDerived(
      {
        key: newRowKey(),
        attributes,
        label: "",
        labelEdited: false,
        sku: "",
        skuEdited: false,
        price,
        lowStockThreshold: "",
        openingStock: stock,
        imageUrl: null,
        isActive: true,
        stockQuantity: 0,
      },
      keys,
    );
  }

  function addRow() {
    change((current) => [...current, blankRow()]);
  }

  function generate() {
    const lists = keys.map((key) =>
      Array.from(
        new Set(
          (generatorValues[key] ?? "")
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
        ),
      ),
    );
    if (keys.length === 0 || lists.some((list) => list.length === 0)) {
      setError("Enter at least one value for every attribute to generate combinations.");
      return;
    }
    setError(null);
    const existing = new Set(
      rows.map((row) => keys.map((key) => (row.attributes[key] ?? "").toLowerCase()).join("|")),
    );
    const additions = cartesian(lists)
      .filter((combo) => !existing.has(combo.map((value) => value.toLowerCase()).join("|")))
      .map((combo) =>
        blankRow(Object.fromEntries(keys.map((key, index) => [key, combo[index]])), generatorPrice, generatorStock),
      );
    if (additions.length === 0) {
      setError("All of those combinations already exist.");
      return;
    }
    change((current) => [...current, ...additions]);
  }

  function removeRow(row: Row) {
    if (row.id) {
      const message =
        row.stockQuantity > 0
          ? "This variant still has stock. Deactivate it instead, or write the stock off first."
          : "Delete this variant when you save? Variants with order or stock history can't be deleted (deactivate them instead).";
      if (row.stockQuantity > 0) {
        window.alert(message);
        return;
      }
      if (!window.confirm(message)) return;
      setDeletedIds((current) => [...current, row.id!]);
    }
    change((current) => current.filter((entry) => entry.key !== row.key));
  }

  function move(index: number, direction: -1 | 1) {
    change((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function reset() {
    setKeys(initialKeys);
    setRows(initialVariants.map(toRow));
    setDeletedIds([]);
    setRowErrors({});
    setError(null);
    setDirty(false);
  }

  function save() {
    setError(null);
    setRowErrors({});
    startTransition(async () => {
      const result = await saveVariants({
        productId,
        attributeKeys: keys,
        deletedIds,
        variants: rows.map((row) => ({
          id: row.id,
          sku: normalizeSku(row.sku),
          label: row.label,
          attributes: Object.fromEntries(keys.map((key) => [key, (row.attributes[key] ?? "").trim()])),
          priceZar: parseNumber(row.price),
          lowStockThreshold: row.lowStockThreshold.trim() === "" ? null : parseNumber(row.lowStockThreshold),
          openingStock: row.id ? 0 : parseNumber(row.openingStock || "0"),
          imageUrl: row.imageUrl,
          isActive: row.isActive,
        })),
      });

      if (!result.ok) {
        setError(result.error);
        setRowErrors(result.fieldErrors ?? {});
        return;
      }
      const { inserted, updated, deleted } = result.data;
      onSaved(
        `Variants saved: ${updated} updated, ${inserted} added${deleted ? `, ${deleted} deleted` : ""}. The shop is updated.`,
      );
    });
  }

  return (
    <div className="space-y-6">
      {/* Attribute definitions */}
      <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
        <p className={labelClass}>Attributes</p>
        <p className="mb-3 text-sm text-ink-soft">
          The options customers choose between, e.g. Weight + Flavour, or Denomination + Size.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {keys.map((key) => (
            <span
              key={key}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-white pr-1 pl-3 text-sm font-semibold ring-1 ring-stone-300"
            >
              {humanizeKey(key)}
              <button
                type="button"
                onClick={() => removeAttribute(key)}
                className="rounded-full p-1 text-ink-soft hover:bg-red-50 hover:text-red-700"
                aria-label={`Remove attribute ${humanizeKey(key)}`}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </span>
          ))}
          {keys.length < 5 ? (
            <div className="flex items-center gap-2">
              <label htmlFor="new-attribute" className="sr-only">
                New attribute name
              </label>
              <input
                id="new-attribute"
                value={newKey}
                onChange={(event) => setNewKey(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addAttribute();
                  }
                }}
                placeholder="e.g. Size"
                className={cn(inputClass, "h-9 w-36 py-1 text-sm")}
              />
              <Button size="sm" variant="secondary" onClick={addAttribute} disabled={!newKey.trim()}>
                <Plus className="size-4" aria-hidden="true" />
                Add
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Combination generator */}
      {keys.length > 0 ? (
        <details className="rounded-2xl border border-gold-300 bg-gold-50 p-4">
          <summary className="cursor-pointer font-semibold">
            <Sparkles className="mr-1.5 inline size-4 text-gold-800" aria-hidden="true" />
            Quick-add combinations
          </summary>
          <p className="mt-2 text-sm text-ink-soft">
            Enter comma-separated values. Every combination that doesn&apos;t exist yet is added as a new variant.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {keys.map((key) => (
              <div key={key}>
                <label htmlFor={`generate-${key}`} className={labelClass}>
                  {humanizeKey(key)} values
                </label>
                <input
                  id={`generate-${key}`}
                  value={generatorValues[key] ?? ""}
                  onChange={(event) => setGeneratorValues({ ...generatorValues, [key]: event.target.value })}
                  placeholder={attributeValues(rows, key).join(", ") || "e.g. S, M, L"}
                  className={inputClass}
                />
              </div>
            ))}
            <div>
              <label htmlFor="generate-price" className={labelClass}>
                Price for new variants (R)
              </label>
              <input
                id="generate-price"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={generatorPrice}
                onChange={(event) => setGeneratorPrice(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="generate-stock" className={labelClass}>
                Opening stock each
              </label>
              <input
                id="generate-stock"
                type="number"
                inputMode="numeric"
                min={0}
                value={generatorStock}
                onChange={(event) => setGeneratorStock(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <Button variant="gold" className="mt-4" onClick={generate}>
            <Sparkles className="size-4" aria-hidden="true" />
            Generate variants
          </Button>
        </details>
      ) : null}

      {/* Variant rows */}
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-ink-soft">
          No variants yet. Add attributes above, then generate combinations or add variants one by one. A product needs at
          least one active variant to appear in the shop.
        </p>
      ) : (
        <ol className="space-y-3">
          {rows.map((row, index) => {
            const rowError = rowErrors[`row-${index}`];
            return (
              <li
                key={row.key}
                className={cn(
                  "rounded-2xl border bg-white p-4 shadow-sm",
                  rowError ? "border-red-400 ring-1 ring-red-300" : "border-stone-200",
                  !row.isActive && "bg-stone-50",
                )}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-ink-soft">#{index + 1}</span>
                    {row.id ? (
                      <Badge tone="neutral">In stock: {row.stockQuantity}</Badge>
                    ) : (
                      <Badge tone="accent">New</Badge>
                    )}
                    {!row.isActive ? <Badge tone="neutral">Inactive</Badge> : null}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      className="rounded-lg p-2 hover:bg-stone-100 disabled:opacity-30"
                      aria-label={`Move variant ${index + 1} up`}
                    >
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={index === rows.length - 1}
                      className="rounded-lg p-2 hover:bg-stone-100 disabled:opacity-30"
                      aria-label={`Move variant ${index + 1} down`}
                    >
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRow(row)}
                      className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                      aria-label={`Remove variant ${index + 1}`}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {keys.map((key) => (
                    <div key={key}>
                      <label htmlFor={`${row.key}-${key}`} className={labelClass}>
                        {humanizeKey(key)}
                      </label>
                      <input
                        id={`${row.key}-${key}`}
                        list={`values-${key}`}
                        value={row.attributes[key] ?? ""}
                        onChange={(event) =>
                          updateRow(row.key, { attributes: { ...row.attributes, [key]: event.target.value } })
                        }
                        className={inputClass}
                      />
                    </div>
                  ))}
                  <div>
                    <label htmlFor={`${row.key}-label`} className={labelClass}>
                      Label
                    </label>
                    <input
                      id={`${row.key}-label`}
                      value={row.label}
                      onChange={(event) => updateRow(row.key, { label: event.target.value, labelEdited: true })}
                      placeholder="e.g. 1kg - Hot"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${row.key}-sku`} className={labelClass}>
                      SKU
                    </label>
                    <input
                      id={`${row.key}-sku`}
                      value={row.sku}
                      onChange={(event) =>
                        updateRow(row.key, { sku: event.target.value.toUpperCase(), skuEdited: true })
                      }
                      autoCapitalize="characters"
                      className={cn(inputClass, "font-mono text-sm")}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${row.key}-price`} className={labelClass}>
                      Price (R)
                    </label>
                    <input
                      id={`${row.key}-price`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      value={row.price}
                      onChange={(event) => updateRow(row.key, { price: event.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${row.key}-threshold`} className={labelClass}>
                      Low-stock alert
                    </label>
                    <input
                      id={`${row.key}-threshold`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={row.lowStockThreshold}
                      onChange={(event) => updateRow(row.key, { lowStockThreshold: event.target.value })}
                      placeholder={`Default (${defaultThreshold})`}
                      className={inputClass}
                    />
                  </div>
                  {row.id ? (
                    <div>
                      <span className={labelClass}>Stock</span>
                      <p className="flex min-h-11 items-center text-sm text-ink-soft">
                        {row.stockQuantity} units ·{" "}
                        <Link
                          href={`/admin/stock?q=${encodeURIComponent(row.sku)}`}
                          className="ml-1 font-semibold text-spice-800 hover:underline"
                        >
                          Adjust stock
                        </Link>
                      </p>
                    </div>
                  ) : (
                    <div>
                      <label htmlFor={`${row.key}-opening`} className={labelClass}>
                        Opening stock
                      </label>
                      <input
                        id={`${row.key}-opening`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={row.openingStock}
                        onChange={(event) => updateRow(row.key, { openingStock: event.target.value })}
                        className={inputClass}
                      />
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                  <ImageUpload
                    compact
                    label="Variant photo (optional)"
                    value={row.imageUrl}
                    onChange={(url) => updateRow(row.key, { imageUrl: url })}
                    folder={`products/${productId}/variants`}
                  />
                  <label className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={row.isActive}
                      onChange={(event) => updateRow(row.key, { isActive: event.target.checked })}
                      className="size-5 accent-spice-700"
                    />
                    Active (sold in the shop)
                  </label>
                </div>
                {rowError ? <p className="mt-2 text-sm font-medium text-red-700">{rowError}</p> : null}
              </li>
            );
          })}
        </ol>
      )}

      {/* Suggestions for attribute inputs */}
      {keys.map((key) => (
        <datalist key={key} id={`values-${key}`}>
          {attributeValues(rows, key).map((value) => (
            <option key={value} value={value} />
          ))}
        </datalist>
      ))}

      {error ? <FormMessage tone="error">{error}</FormMessage> : null}

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-2 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <Button variant="secondary" onClick={addRow}>
          <Plus className="size-4" aria-hidden="true" />
          Add variant
        </Button>
        <div className="ml-auto flex items-center gap-2">
          {dirty ? (
            <Button variant="ghost" onClick={reset} disabled={pending}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Discard
            </Button>
          ) : null}
          <Button onClick={save} disabled={pending || !dirty}>
            {pending ? <Spinner label="Saving variants" /> : <Save className="size-4" aria-hidden="true" />}
            Save variants
          </Button>
        </div>
      </div>
    </div>
  );
}
