"use client";

import { Pencil, Plus, Save, Tags, Trash2, X } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormMessage, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { useFormAction } from "@/components/ui/use-form-action";
import { deleteCategory, saveCategory } from "@/lib/actions/admin-catalog";
import { slugify } from "@/lib/slug";
import { initialFormState } from "@/lib/types";
import { EmptyState } from "./admin-ui";
import { ConfirmDialog } from "./confirm-dialog";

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
      <section aria-labelledby="add-category-heading" className="rounded-card border border-line bg-white shadow-card">
        <div className="flex items-center gap-2 border-b border-line px-5 py-4">
          <Plus className="size-5 text-spice-700" aria-hidden="true" />
          <h2 id="add-category-heading" className="type-ui-heading text-ink">
            Add a category
          </h2>
        </div>
        <div className="p-5">
          {/* Remounts after each successful add (the list grows), which clears the form. */}
          <CategoryForm key={`new-${categories.length}`} defaultOrder={nextOrder} />
        </div>
      </section>

      <section aria-labelledby="existing-categories" className="space-y-3">
        <h2 id="existing-categories" className="type-ui-heading text-ink">
          Categories ({categories.length})
        </h2>
        {categories.length === 0 ? (
          <EmptyState icon={<Tags className="size-6" aria-hidden="true" />} title="No categories yet" description="Add one above to start adding products." />
        ) : (
          <ul className="space-y-3">
            {categories.map((category) => (
              <CategoryRow key={category.id} category={category} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CategoryRow({ category }: { category: AdminCategory }) {
  const [editing, setEditing] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [active, setOptimisticActive] = useOptimistic(category.isActive);

  // Saves the category as it is, with only "visible" changed (same action as the edit form).
  function toggle(next: boolean) {
    setToggleError(null);
    const formData = new FormData();
    formData.set("id", category.id);
    formData.set("name", category.name);
    formData.set("slug", category.slug);
    formData.set("description", category.description ?? "");
    formData.set("displayOrder", String(category.displayOrder));
    if (next) formData.set("isActive", "on");
    startTransition(async () => {
      setOptimisticActive(next);
      try {
        const result = await saveCategory(initialFormState, formData);
        if (result.status === "error") setToggleError(result.message ?? "The category could not be saved.");
      } catch {
        setToggleError("Couldn't reach the server. Try again.");
      }
    });
  }

  return (
    <li className="rounded-card border border-line bg-white shadow-card">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="type-label text-ink">{category.name}</p>
            <Badge tone={active ? "success" : "neutral"}>{active ? "Visible" : "Hidden"}</Badge>
          </div>
          <p className="mt-0.5 type-secondary text-ink-soft">
            <span className="font-mono">/{category.slug}</span> · {category.productCount} product
            {category.productCount === 1 ? "" : "s"} · position {category.displayOrder}
          </p>
          {category.description ? <p className="mt-1 type-secondary text-ink">{category.description}</p> : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control px-1">
            <Switch checked={active} onChange={toggle} disabled={pending} />
            <span className="type-secondary font-semibold text-ink">Visible in the shop</span>
            <span className="sr-only"> ({category.name})</span>
          </label>
          <Button size="sm" variant="secondary" onClick={() => setEditing((value) => !value)} aria-expanded={editing}>
            {editing ? <X className="size-4" aria-hidden="true" /> : <Pencil className="size-4" aria-hidden="true" />}
            {editing ? "Close" : "Edit"}
            <span className="sr-only"> {category.name}</span>
          </Button>
        </div>
      </div>
      {toggleError ? (
        <div className="px-4 pb-4 sm:px-5">
          <FormMessage tone="error">{toggleError}</FormMessage>
        </div>
      ) : null}
      {editing ? (
        <div className="border-t border-line p-4 sm:p-5">
          <CategoryForm category={category} />
        </div>
      ) : null}
    </li>
  );
}

function CategoryForm({ category, defaultOrder = 0 }: { category?: AdminCategory; defaultOrder?: number }) {
  const { state, formProps, pending } = useFormAction(saveCategory);
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const prefix = category ? `category-${category.id}` : "category-new";

  function handleDelete() {
    if (!category) return;
    setDeleteError(null);
    startDelete(async () => {
      try {
        const result = await deleteCategory(category.id);
        if (!result.ok) setDeleteError(result.error);
        else setConfirmDelete(false);
      } catch {
        setDeleteError("Couldn't reach the server, so nothing was deleted. Try again.");
      }
    });
  }

  return (
    <form {...formProps} className="space-y-4" noValidate>
      {category ? <input type="hidden" name="id" value={category.id} /> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_8rem]">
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
        />
        <TextField
          id={`${prefix}-order`}
          name="displayOrder"
          label="Position"
          type="number"
          inputMode="numeric"
          min={0}
          defaultValue={category?.displayOrder ?? defaultOrder}
          error={state.fieldErrors?.displayOrder}
          hint="Lower comes first."
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5">
          <Switch name="isActive" defaultChecked={category?.isActive ?? true} />
          <span className="type-label text-ink">Visible in the shop</span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {category ? (
            category.productCount > 0 ? (
              <span className="type-secondary text-ink-soft">Move or remove its products before deleting.</span>
            ) : (
              <Button
                variant="danger"
                onClick={() => {
                  setDeleteError(null);
                  setConfirmDelete(true);
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Delete
              </Button>
            )
          ) : null}
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner label="Saving" /> : <Save className="size-4" aria-hidden="true" />}
            {category ? "Save changes" : "Add category"}
          </Button>
        </div>
      </div>
      {state.status !== "idle" && state.message ? (
        <FormMessage tone={state.status === "success" ? "success" : "error"}>{state.message}</FormMessage>
      ) : null}
      {category ? (
        <ConfirmDialog
          open={confirmDelete}
          title={`Delete ${category.name}?`}
          confirmLabel="Delete category"
          tone="danger"
          pending={deleting}
          error={deleteError}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        >
          <p>The category is removed from the shop and the admin. This can&apos;t be undone.</p>
        </ConfirmDialog>
      ) : null}
    </form>
  );
}
