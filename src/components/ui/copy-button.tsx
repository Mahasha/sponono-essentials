"use client";

import { Check, CircleAlert, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "./cn";

type CopyState = "idle" | "copied" | "failed";

const STATE_TEXT: Record<CopyState, string> = { idle: "Copy", copied: "Copied", failed: "Not copied" };

/** Older browsers and insecure (http) pages have no async clipboard API. */
function legacyCopy(value: string): boolean {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "absolute";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

/**
 * Copies `value` to the clipboard. Shows "Copied" only when the browser
 * confirms the copy; otherwise "Not copied", so the customer knows to copy the
 * text by hand.
 */
export function CopyButton({ value, label, className }: { value: string; label: string; className?: string }) {
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), state === "failed" ? 4000 : 2000);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function copy() {
    let copied = false;
    try {
      await navigator.clipboard.writeText(value);
      copied = true;
    } catch {
      copied = legacyCopy(value);
    }
    setState(copied ? "copied" : "failed");
  }

  const Icon = state === "copied" ? Check : state === "failed" ? CircleAlert : Copy;

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-control border bg-white px-2.5 type-secondary font-semibold whitespace-nowrap shadow-control transition-colors hover:bg-sand",
        state === "failed" ? "border-error-line text-error" : "border-line-strong text-ink",
        className,
      )}
      aria-label={
        state === "copied" ? `${label} copied` : state === "failed" ? `Couldn't copy ${label}` : `Copy ${label}`
      }
    >
      <Icon className={cn("size-4", state === "copied" && "text-success")} aria-hidden="true" />
      <span aria-live="polite">{STATE_TEXT[state]}</span>
    </button>
  );
}
