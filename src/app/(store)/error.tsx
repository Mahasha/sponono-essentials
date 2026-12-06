"use client";

import { Button } from "@/components/ui/button";

export default function StoreError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <div className="page-container flex flex-col items-center py-24 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="mt-2 max-w-md text-ink-soft">
        We couldn&apos;t load this page. Please check your connection and try again.
      </p>
      <Button className="mt-8" onClick={() => retry()}>
        Try again
      </Button>
      {digest ? <p className="mt-4 text-xs text-ink-soft">Reference: {digest}</p> : null}
    </div>
  );
}
