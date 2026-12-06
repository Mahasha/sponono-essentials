"use client";

import { CheckCircle2, Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { attachProofOfPayment } from "@/lib/actions/storefront";
import { createClient } from "@/lib/supabase/client";

const MAX_BYTES = 10 * 1024 * 1024; // matches the payment-proofs bucket limit
const ACCEPTED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "application/pdf": "pdf",
};

type UploadState = { status: "idle" | "uploading" | "done" } | { status: "error"; message: string };

/**
 * Uploads a proof of payment straight to the private `payment-proofs` bucket.
 * The storage policy only accepts files inside the order's secret token
 * folder; attach_proof_of_payment then links the file to the order.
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

  async function handleFile(file: File) {
    const extension = ACCEPTED_TYPES[file.type];
    if (!extension) {
      setState({ status: "error", message: "Please choose a photo (JPG, PNG, WEBP, HEIC) or a PDF." });
      return;
    }
    if (file.size > MAX_BYTES) {
      setState({ status: "error", message: "That file is larger than 10 MB. Please choose a smaller file." });
      return;
    }

    setState({ status: "uploading" });
    const path = `${uploadToken}/${Date.now()}-proof-of-payment.${extension}`;

    const supabase = createClient();
    const { error: uploadError } = await supabase.storage
      .from("payment-proofs")
      .upload(path, file, { contentType: file.type, upsert: false });

    if (uploadError) {
      setState({
        status: "error",
        message: "The upload didn't go through. Please check your connection and try again.",
      });
      return;
    }

    const result = await attachProofOfPayment(orderNumber, phone, path);
    if (!result.ok) {
      setState({ status: "error", message: result.error });
      return;
    }

    setState({ status: "done" });
    if (inputRef.current) inputRef.current.value = "";
    onUploaded();
  }

  if (state.status === "done") {
    return (
      <FormMessage tone="success">
        <span className="flex items-center gap-2 font-semibold">
          <CheckCircle2 className="size-5" aria-hidden="true" />
          Proof of payment received. We&apos;ll confirm your payment shortly.
        </span>
      </FormMessage>
    );
  }

  return (
    <div className="space-y-3">
      <label htmlFor={inputId} className="block text-sm font-semibold">
        {alreadyUploaded ? "Upload a different proof of payment" : "Upload your proof of payment"}
      </label>
      <p className="text-sm text-ink-soft">A screenshot or PDF from your banking app (max 10 MB).</p>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />
      <Button
        variant="gold"
        size="lg"
        fullWidth
        disabled={state.status === "uploading"}
        onClick={() => inputRef.current?.click()}
      >
        {state.status === "uploading" ? (
          <>
            <Spinner label="Uploading" /> Uploading…
          </>
        ) : (
          <>
            <Upload className="size-5" aria-hidden="true" /> Choose file
          </>
        )}
      </Button>
      {state.status === "error" ? <FormMessage tone="error">{state.message}</FormMessage> : null}
    </div>
  );
}
