"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { deleteProduct } from "@/lib/actions/admin-catalog";

export function DeleteProductButton({ productId, productName }: { productId: string; productName: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    if (!window.confirm(`Delete "${productName}" and its variants? This can't be undone.`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteProduct(productId);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="space-y-3">
      <Button variant="danger" onClick={handleDelete} disabled={pending}>
        {pending ? <Spinner label="Deleting" /> : <Trash2 className="size-4" aria-hidden="true" />}
        Delete product
      </Button>
      {error ? <FormMessage tone="error">{error}</FormMessage> : null}
    </div>
  );
}
