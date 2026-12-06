"use client";

import Link from "next/link";
import { Save } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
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
    <form {...formProps} className="space-y-5" noValidate>
      {product ? <input type="hidden" name="id" value={product.id} /> : null}
      <input type="hidden" name="baseImageUrl" value={imageUrl ?? ""} />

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
          hint={slug ? `Shop link: /products/${slug}` : undefined}
          error={state.fieldErrors?.slug}
        />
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
        <div className="flex items-end">
          <label className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={product?.isActive ?? true}
              className="size-5 accent-spice-700"
            />
            Visible in the shop
          </label>
        </div>
      </div>

      <TextAreaField
        id="product-description"
        name="description"
        label="Description"
        rows={4}
        defaultValue={product?.description ?? ""}
        error={state.fieldErrors?.description}
      />

      <ImageUpload
        label="Main product photo"
        value={imageUrl}
        onChange={setImageUrl}
        folder={`products/${product?.id ?? "new"}`}
      />
      {state.fieldErrors?.baseImageUrl ? (
        <p className="text-sm font-medium text-red-700">{state.fieldErrors.baseImageUrl}</p>
      ) : null}

      {state.status !== "idle" && state.message ? (
        <FormMessage tone={state.status === "success" ? "success" : "error"}>{state.message}</FormMessage>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? <Spinner label="Saving" /> : <Save className="size-4" aria-hidden="true" />}
        {product ? "Save product details" : "Create product"}
      </Button>
    </form>
  );
}
