"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Save, SlidersHorizontal, Sparkles, Trash2, X } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { FormMessage, inputClasses, labelClass } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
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
import { ConfirmDialog } from "./confirm-dialog";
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

type Confirmation = {
  title: string;
  body: ReactNode;
  confirmLabel: string;
  tone: "primary" | "danger";
  onConfirm: () => void;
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

/**
 * Variant builder. Attributes (Weight, Flavour, Size, ...) are defined per
 * product and stored with it; every variant gets a value for each, plus its
 * own label, SKU, price, low-stock alert, photo and active flag.
 */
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
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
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

  function removeAttributeNow(key: string) {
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

  function removeAttribute(key: string) {
    if (!rows.some((row) => row.attributes[key])) {
      removeAttributeNow(key);
      return;
    }
    setConfirmation({
      title: `Remove “${humanizeKey(key)}”?`,
      body: (
        <p>
          The {humanizeKey(key).toLowerCase()} value is removed from every variant, and labels and SKUs that were filled in
          automatically are updated. Nothing is saved until you choose Save variants.
        </p>
      ),
      confirmLabel: "Remove attribute",
      tone: "danger",
      onConfirm: () => removeAttributeNow(key),
    });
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

  function removeRow(row: Row, index: number) {
    if (!row.id) {
      change((current) => current.filter((entry) => entry.key !== row.key));
      return;
    }
    if (row.stockQuantity > 0) {
      setConfirmation({
        title: "This variant still has stock",
        body: (
          <p>
            {row.label || `Variant ${index + 1}`} has {row.stockQuantity} units in stock, so it can&apos;t be deleted. Deactivate
            it instead (it stays in your stock records), or write the stock off in the stock repository first.
          </p>
        ),
        confirmLabel: "Deactivate instead",
        tone: "primary",
        onConfirm: () => updateRow(row.key, { isActive: false }),
      });
      return;
    }
    setConfirmation({
      title: "Delete this variant?",
      body: (
        <>
          <p>
            {row.label || `Variant ${index + 1}`} is removed when you save. Variants with order or stock history can&apos;t be
            deleted; you&apos;ll be told when you save, and can deactivate them instead.
          </p>
        </>
      ),
      confirmLabel: "Delete variant",
      tone: "danger",
      onConfirm: () => {
        setDeletedIds((current) => [...current, row.id!]);
        change((current) => current.filter((entry) => entry.key !== row.key));
      },
    });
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
      try {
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
      } catch {
        setError("We couldn't reach the server, so nothing was saved. Check your connection and try again.");
      }
    });
  }

  const input = (extra?: string) => inputClasses({ className: extra });

  return (
    <div className="space-y-6">
      {/* Attribute definitions */}
      <section aria-labelledby="attributes-heading" className="rounded-card border border-line bg-sand/50 p-4">
        <h3 id="attributes-heading" className="type-label text-ink">
          Attributes
        </h3>
        <p className="mb-3 type-secondary text-ink-soft">
          The options customers choose between, for example Weight and Flavour, or Denomination and Size. Up to 5.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {keys.map((key) => (
            <span
              key={key}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-white pr-1 pl-3 type-secondary font-semibold text-ink ring-1 ring-line-strong"
            >
              {humanizeKey(key)}
              <button
                type="button"
                onClick={() => removeAttribute(key)}
                className="grid size-7 place-items-center rounded-full text-ink-soft hover:bg-error-soft hover:text-error"
                aria-label={`Remove attribute ${humanizeKey(key)}`}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </span>
          ))}
          {keys.length < 5 ? (
            // Fills the row on narrow phones (the field shrinks beside the button); a fixed 9rem field from sm.
            <div className="flex w-full items-center gap-2 sm:w-auto">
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
                className={inputClasses({ size: "sm", className: "min-w-0 sm:w-36" })}
              />
              <Button size="sm" variant="secondary" onClick={addAttribute} disabled={!newKey.trim()}>
                <Plus className="size-4" aria-hidden="true" />
                Add
              </Button>
            </div>
          ) : null}
        </div>
      </section>

      {/* Combination generator */}
      {keys.length > 0 ? (
        <details className="rounded-card border border-gold-300 bg-gold-50 p-4">
          <summary className="flex min-h-9 cursor-pointer items-center gap-2 type-label text-ink">
            <Sparkles className="size-4 text-gold-800" aria-hidden="true" />
            Quick-add combinations
          </summary>
          <p className="mt-2 type-secondary text-ink-soft">
            Enter values separated by commas. Every combination that doesn&apos;t exist yet is added as a new variant.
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
                  className={input()}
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
                className={input()}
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
                className={input()}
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
        <p className="rounded-card border border-dashed border-line-strong bg-white p-8 text-center type-secondary text-ink-soft">
          No variants yet. Add attributes above, then generate combinations or add variants one by one. A product needs at
          least one active variant to appear in the shop.
        </p>
      ) : (
        <ol className="space-y-3" aria-label="Variants">
          {rows.map((row, index) => {
            const rowError = rowErrors[`row-${index}`];
            const title = row.label || buildVariantLabel(row.attributes, keys) || `Variant ${index + 1}`;
            return (
              <li
                key={row.key}
                className={cn(
                  "rounded-card border p-4 shadow-card",
                  rowError ? "border-error ring-1 ring-error-line" : "border-line",
                  row.isActive ? "bg-white" : "bg-sand/50",
                )}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="type-secondary font-bold text-ink-soft">#{index + 1}</span>
                    <span className="type-label text-ink">{title}</span>
                    {row.id ? <Badge tone="neutral">In stock: {row.stockQuantity}</Badge> : <Badge tone="accent">New</Badge>}
                    {!row.isActive ? <Badge tone="neutral">Inactive</Badge> : null}
                  </div>
                  <div className="flex items-center gap-1">
                    <label className="mr-2 inline-flex min-h-9 cursor-pointer items-center gap-2">
                      <Switch checked={row.isActive} onChange={(next) => updateRow(row.key, { isActive: next })} />
                      <span className="type-secondary font-semibold text-ink">
                        Active<span className="sr-only sm:not-sr-only"> (sold in the shop)</span>
                      </span>
                      <span className="sr-only"> for variant {index + 1}</span>
                    </label>
                    <IconButton
                      label={`Move variant ${index + 1} up`}
                      size="sm"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                    >
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`Move variant ${index + 1} down`}
                      size="sm"
                      onClick={() => move(index, 1)}
                      disabled={index === rows.length - 1}
                    >
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </IconButton>
                    <IconButton label={`Remove variant ${index + 1}`} size="sm" variant="danger" onClick={() => removeRow(row, index)}>
                      <Trash2 className="size-4" aria-hidden="true" />
                    </IconButton>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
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
                        className={input()}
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
                      className={input()}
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
                      spellCheck={false}
                      className={input("type-code")}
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
                      className={input()}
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
                      className={input()}
                    />
                  </div>
                  {row.id ? (
                    <div>
                      <span className={labelClass}>Stock</span>
                      <p className="flex min-h-11 flex-wrap items-center gap-x-2 type-secondary text-ink">
                        <span className="font-semibold tabular-nums">{row.stockQuantity} units</span>
                        <Link
                          href={`/admin/stock?q=${encodeURIComponent(row.sku)}`}
                          className="inline-flex items-center gap-1 font-semibold text-spice-700 hover:text-spice-800 hover:underline"
                        >
                          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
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
                        className={input()}
                      />
                    </div>
                  )}
                  <div className="col-span-2 md:col-span-1">
                    <ImageUpload
                      compact
                      label="Variant photo (optional)"
                      value={row.imageUrl}
                      onChange={(url) => updateRow(row.key, { imageUrl: url })}
                      folder={`products/${productId}/variants`}
                    />
                  </div>
                </div>
                {rowError ? <p className="mt-2 type-secondary font-medium text-error">{rowError}</p> : null}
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

      {/* Stays above the phone tab bar (and a host's bottom overlay) while scrolling through variants. */}
      <div className="sticky bottom-[calc(3.75rem+max(env(safe-area-inset-bottom),var(--bottom-overlay-height)))] z-20 flex flex-wrap items-center gap-2 rounded-card border border-line bg-white/95 px-4 py-3 shadow-raised backdrop-blur lg:bottom-[calc(1rem+var(--bottom-overlay-height))]">
        <Button variant="secondary" onClick={addRow}>
          <Plus className="size-4" aria-hidden="true" />
          <span>
            Add<span className="sr-only sm:not-sr-only"> variant</span>
          </span>
        </Button>
        <div className="ml-auto flex items-center gap-2">
          {dirty ? (
            <span className="hidden type-secondary text-ink-soft sm:inline" aria-live="polite">
              Unsaved changes
            </span>
          ) : null}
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

      <ConfirmDialog
        open={confirmation !== null}
        title={confirmation?.title ?? ""}
        confirmLabel={confirmation?.confirmLabel ?? "Confirm"}
        tone={confirmation?.tone ?? "primary"}
        onConfirm={() => {
          confirmation?.onConfirm();
          setConfirmation(null);
        }}
        onCancel={() => setConfirmation(null)}
      >
        {confirmation?.body}
      </ConfirmDialog>
    </div>
  );
}
