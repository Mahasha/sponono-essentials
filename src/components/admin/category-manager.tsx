"use client";

import { Save, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormMessage, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useFormAction } from "@/components/ui/use-form-action";
import { deleteCategory, saveCategory } from "@/lib/actions/admin-catalog";
import { slugify } from "@/lib/slug";

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
  productCount: number;
};

export function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  const nextOrder = categories.reduce((max, category) => Math.max(max, category.displayOrder), 0) + 1;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold">Add a category</h2>
        {/* Remounts after each successful add (the list grows), which clears the form. */}
        <CategoryForm key={`new-${categories.length}`} defaultOrder={nextOrder} />
      </section>

      <section aria-labelledby="existing-categories" className="space-y-3">
        <h2 id="existing-categories" className="font-semibold">
          Categories ({categories.length})
        </h2>
        {categories.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-ink-soft">
            No categories yet.
          </p>
        ) : (
          categories.map((category) => (
            <div key={category.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <p className="font-semibold">{category.name}</p>
                <Badge tone={category.isActive ? "success" : "neutral"}>{category.isActive ? "Active" : "Hidden"}</Badge>
                <span className="text-sm text-ink-soft">
                  {category.productCount} product{category.productCount === 1 ? "" : "s"}
                </span>
              </div>
              <CategoryForm category={category} />
            </div>
          ))
        )}
      </section>
    </div>
  );
}

function CategoryForm({ category, defaultOrder = 0 }: { category?: AdminCategory; defaultOrder?: number }) {
  const { state, formProps, pending } = useFormAction(saveCategory);
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const prefix = category ? `category-${category.id}` : "category-new";

  function handleDelete() {
    if (!category) return;
    if (!window.confirm(`Delete the category "${category.name}"? This can't be undone.`)) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteCategory(category.id);
      if (!result.ok) setDeleteError(result.error);
    });
  }

  return (
    <form {...formProps} className="space-y-4" noValidate>
      {category ? <input type="hidden" name="id" value={category.id} /> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextField
          id={`${prefix}-name`}
          name="name"
          label="Name"
          required
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (!slugTouched) setSlug(slugify(event.target.value));
          }}
          error={state.fieldErrors?.name}
        />
        <TextField
          id={`${prefix}-slug`}
          name="slug"
          label="URL slug"
          required
          value={slug}
          onChange={(event) => {
            setSlugTouched(true);
            setSlug(event.target.value);
          }}
          error={state.fieldErrors?.slug}
        />
        <TextField
          id={`${prefix}-description`}
          name="description"
          label="Description"
          defaultValue={category?.description ?? ""}
          error={state.fieldErrors?.description}
          className="lg:col-span-1"
        />
        <TextField
          id={`${prefix}-order`}
          name="displayOrder"
          label="Display order"
          type="number"
          inputMode="numeric"
          min={0}
          defaultValue={category?.displayOrder ?? defaultOrder}
          error={state.fieldErrors?.displayOrder}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={category?.isActive ?? true}
            className="size-5 accent-spice-700"
          />
          Visible in the shop
        </label>
        <div className="flex gap-2">
          {category ? (
            <Button
              variant="ghost"
              onClick={handleDelete}
              disabled={deleting || category.productCount > 0}
              title={category.productCount > 0 ? "Move or remove its products first" : undefined}
              className="text-red-700 hover:bg-red-50"
            >
              {deleting ? <Spinner label="Deleting" /> : <Trash2 className="size-4" aria-hidden="true" />}
              Delete
            </Button>
          ) : null}
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner label="Saving" /> : <Save className="size-4" aria-hidden="true" />}
            {category ? "Save" : "Add category"}
          </Button>
        </div>
      </div>
      {state.status !== "idle" && state.message ? (
        <FormMessage tone={state.status === "success" ? "success" : "error"}>{state.message}</FormMessage>
      ) : null}
      {deleteError ? <FormMessage tone="error">{deleteError}</FormMessage> : null}
    </form>
  );
}
