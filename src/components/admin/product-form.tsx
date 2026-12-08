"use client";

import Link from "next/link";
import { Save } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { useFormAction } from "@/components/ui/use-form-action";
import { saveProduct } from "@/lib/actions/admin-catalog";
import { slugify } from "@/lib/slug";
import { ImageUpload } from "./image-upload";

export type ProductFormValues = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string | null;
  baseImageUrl: string | null;
  isActive: boolean;
};

export function ProductForm({
  product,
  categories,
}: {
  product?: ProductFormValues;
  categories: Array<{ id: string; name: string }>;
}) {
  const { state, formProps, pending } = useFormAction(saveProduct);
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [imageUrl, setImageUrl] = useState<string | null>(product?.baseImageUrl ?? null);

  if (categories.length === 0) {
    return (
      <FormMessage tone="info">
        Create a category first.{" "}
        <Link href="/admin/categories" className="font-semibold underline">
          Go to categories
        </Link>
      </FormMessage>
    );
  }

  return (
    <form {...formProps} className="space-y-6" noValidate>
      {product ? <input type="hidden" name="id" value={product.id} /> : null}
      <input type="hidden" name="baseImageUrl" value={imageUrl ?? ""} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              id="product-name"
              name="name"
              label="Product name"
              required
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (!slugTouched) setSlug(slugify(event.target.value));
              }}
              error={state.fieldErrors?.name}
            />
            <TextField
              id="product-slug"
              name="slug"
              label="URL slug"
              required
              value={slug}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(event.target.value);
              }}
              hint={slug ? `Shop link: /products/${slug}` : "Lowercase letters, numbers and dashes."}
              error={state.fieldErrors?.slug}
            />
          </div>
          <SelectField
            id="product-category"
            name="categoryId"
            label="Category"
            required
            defaultValue={product?.categoryId ?? categories[0]?.id}
            error={state.fieldErrors?.categoryId}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </SelectField>
          <TextAreaField
            id="product-description"
            name="description"
            label="Description"
            rows={5}
            defaultValue={product?.description ?? ""}
            error={state.fieldErrors?.description}
            hint="Shown on the product page under “About this product”."
          />
        </div>

        <div className="space-y-5">
          <ImageUpload
            label="Main product photo"
            value={imageUrl}
            onChange={setImageUrl}
            folder={`products/${product?.id ?? "new"}`}
          />
          {state.fieldErrors?.baseImageUrl ? (
            <p className="type-secondary font-medium text-error">{state.fieldErrors.baseImageUrl}</p>
          ) : null}
          <div className="rounded-control border border-line bg-sand/50 p-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <Switch name="isActive" defaultChecked={product?.isActive ?? true} />
              <span className="type-label text-ink">Visible in the shop</span>
            </label>
            <p className="type-secondary text-ink-soft">
              Hidden products stay in the admin with their stock and history, but customers can&apos;t see or order them.
            </p>
          </div>
        </div>
      </div>

      {state.status !== "idle" && state.message ? (
        <FormMessage tone={state.status === "success" ? "success" : "error"}>{state.message}</FormMessage>
      ) : null}

      <div className="flex justify-end border-t border-line pt-4">
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner label="Saving" /> : <Save className="size-4" aria-hidden="true" />}
          {product ? "Save product details" : "Create product"}
        </Button>
      </div>
    </form>
  );
}
