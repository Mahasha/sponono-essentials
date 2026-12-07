"use client";

import { CheckCircle2, FileText, Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { ProgressBar } from "@/components/ui/progress-bar";
import { attachProofOfPayment } from "@/lib/actions/storefront";
import { uploadProofOfPayment } from "@/lib/supabase/upload-client";

const MAX_BYTES = 10 * 1024 * 1024; // matches the payment-proofs bucket limit
const ACCEPTED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "application/pdf": "pdf",
};

type FileInfo = { fileName: string; size: number };
type UploadState =
  | { status: "idle" }
  | ({ status: "uploading"; progress: number | null } & FileInfo)
  | ({ status: "saving" } & FileInfo)
  | { status: "done"; fileName: string }
  | { status: "error"; message: string };

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Uploads a proof of payment straight to the private `payment-proofs` bucket,
 * with progress. The storage policy only accepts files inside the order's
 * secret token folder; attach_proof_of_payment then links the file to the
 * order. Success is shown only after both steps have worked.
 */
export function ProofOfPaymentUpload({
  orderNumber,
  phone,
  uploadToken,
  alreadyUploaded,
  onUploaded,
}: {
  orderNumber: string;
  phone: string;
  uploadToken: string;
  alreadyUploaded: boolean;
  onUploaded: () => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<UploadState>({ status: "idle" });
  const busy = state.status === "uploading" || state.status === "saving";

  function fail(message: string) {
    setState({ status: "error", message });
  }

  async function handleFile(file: File) {
    // Cleared every time, so choosing the same file again still triggers a change.
    if (inputRef.current) inputRef.current.value = "";

    const extension = ACCEPTED_TYPES[file.type];
    if (!extension) {
      fail("Please choose a photo (JPG, PNG, WEBP, HEIC) or a PDF.");
      return;
    }
    if (file.size > MAX_BYTES) {
      fail("That file is larger than 10 MB. Please choose a smaller file.");
      return;
    }

    const info: FileInfo = { fileName: file.name, size: file.size };
    setState({ status: "uploading", progress: null, ...info });
    const path = `${uploadToken}/${Date.now()}-proof-of-payment.${extension}`;

    let uploadFailed = false;
    try {
      const { error } = await uploadProofOfPayment(path, file, (progress) =>
        setState((current) => (current.status === "uploading" ? { ...current, progress } : current)),
      );
      uploadFailed = Boolean(error);
    } catch {
      uploadFailed = true;
    }
    if (uploadFailed) {
      fail("The upload didn't go through. Please check your connection and try again.");
      return;
    }

    setState({ status: "saving", ...info });
    try {
      const result = await attachProofOfPayment(orderNumber, phone, path);
      if (!result.ok) {
        fail(result.error);
        return;
      }
    } catch {
      fail("We couldn't save your proof of payment because the connection dropped. Please try again.");
      return;
    }

    setState({ status: "done", fileName: file.name });
    onUploaded();
  }

  const received = state.status === "done" || (alreadyUploaded && state.status === "idle");

  return (
    <div className="rounded-control border border-line bg-white p-4">
      <h3 className="type-ui-heading text-ink">
        {received ? "Proof of payment" : alreadyUploaded ? "Upload a different proof of payment" : "Upload your proof of payment"}
      </h3>

      {/* Announces each stage once; the bar itself carries the percentage. */}
      <p className="sr-only" role="status">
        {state.status === "uploading"
          ? `Uploading ${state.fileName}`
          : state.status === "saving"
            ? "Saving to your order"
            : state.status === "done"
              ? "Upload complete."
              : ""}
      </p>

      {received ? (
        <div className="mt-3 rounded-control border border-success-line bg-success-soft px-4 py-3 type-secondary text-success">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
            Proof of payment received
          </p>
          <p className="mt-1 text-ink">
            {state.status === "done" ? (
              <>
                <span className="font-medium break-all">{state.fileName}</span> is attached to your order.{" "}
              </>
            ) : null}
            We&apos;ll confirm your payment shortly.
          </p>
        </div>
      ) : (
        <p className="mt-1 type-secondary text-ink-soft">
          A screenshot or PDF from your banking app: JPG, PNG, WEBP, HEIC or PDF, up to 10 MB.
        </p>
      )}

      {state.status === "uploading" || state.status === "saving" ? (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-3 type-secondary">
            <span className="flex min-w-0 items-center gap-2 font-medium text-ink">
              <FileText className="size-4 shrink-0 text-spice-700" aria-hidden="true" />
              <span className="truncate">{state.fileName}</span>
            </span>
            <span className="shrink-0 text-ink-soft tabular-nums">{formatSize(state.size)}</span>
          </div>
          <ProgressBar
            className="mt-2"
            value={state.status === "saving" ? null : state.progress}
            label={state.status === "saving" ? "Saving to your order" : "Uploading proof of payment"}
          />
          <p className="mt-2 type-secondary text-ink-soft tabular-nums" aria-hidden="true">
            {state.status === "saving"
              ? "Saving to your order…"
              : state.progress === null
                ? "Uploading…"
                : `Uploading… ${Math.round(state.progress * 100)}%`}
          </p>
        </div>
      ) : null}

      {state.status === "error" ? (
        <div className="mt-3">
          <FormMessage tone="error">{state.message}</FormMessage>
        </div>
      ) : null}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />
      {busy ? null : (
        <Button
          variant={received ? "secondary" : "primary"}
          size={received ? "md" : "lg"}
          fullWidth
          className="mt-4"
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="size-5" aria-hidden="true" />
          {received ? "Upload a different file" : state.status === "error" ? "Choose a file again" : "Choose file"}
        </Button>
      )}
    </div>
  );
}
