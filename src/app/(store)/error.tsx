"use client";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function StoreError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <div className="page-container flex flex-col items-center py-section-wide text-center">
      <p className="type-eyebrow text-spice-700">Something went wrong</p>
      <h1 className="mt-2 type-page text-ink">We couldn&apos;t load this page</h1>
      <p className="mt-3 max-w-md type-body text-ink-soft">Please check your connection and try again.</p>
      <Button size="lg" className="mt-8" onClick={() => retry()}>
        <RotateCcw className="size-5" aria-hidden="true" />
        Try again
      </Button>
      {digest ? <p className="mt-4 type-secondary text-ink-soft">Reference: {digest}</p> : null}
    </div>
  );
}
