"use client";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <Card padding="lg" className="mx-auto max-w-xl">
      <div className="flex flex-col items-center text-center">
        <span className="grid size-12 place-items-center rounded-full bg-error-soft text-error ring-1 ring-error-line">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 type-section text-ink">This page could not be loaded</h1>
        <p className="mt-2 type-secondary text-ink-soft">
          Check your connection and try again. If it keeps happening, check the server logs
          {digest ? ` for reference ${digest}` : ""}.
        </p>
        <Button className="mt-6" onClick={() => retry()}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Try again
        </Button>
      </div>
    </Card>
  );
}
