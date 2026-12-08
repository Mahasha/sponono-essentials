"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteProduct } from "@/lib/actions/admin-catalog";
import { ConfirmDialog } from "./confirm-dialog";

export function DeleteProductButton({ productId, productName }: { productId: string; productName: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      try {
        // On success the action redirects to the product list.
        const result = await deleteProduct(productId);
        if (result && !result.ok) setError(result.error);
      } catch (thrown) {
        // Next.js navigation (the redirect) carries a digest; let it through.
        if (typeof thrown === "object" && thrown && "digest" in thrown) throw thrown;
        setError("Couldn't reach the server, so nothing was deleted. Try again.");
      }
    });
  }

  return (
    <>
      <Button
        variant="danger"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        <Trash2 className="size-4" aria-hidden="true" />
        Delete product
      </Button>
      <ConfirmDialog
        open={open}
        title={`Delete ${productName}?`}
        confirmLabel="Delete product"
        tone="danger"
        pending={pending}
        error={error}
        onConfirm={handleDelete}
        onCancel={() => setOpen(false)}
      >
        <p>This deletes the product and all its variants. It can&apos;t be undone.</p>
        <p className="type-secondary text-ink-soft">
          Products with orders or stock history can&apos;t be deleted. Hide them from the shop instead.
        </p>
      </ConfirmDialog>
    </>
  );
}
