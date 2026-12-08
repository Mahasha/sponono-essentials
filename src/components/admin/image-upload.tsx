"use client";

import Image from "next/image";
import { ImagePlus, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/components/ui/cn";
import { Spinner } from "@/components/ui/spinner";
import { createClient } from "@/lib/supabase/client";

const MAX_BYTES = 5 * 1024 * 1024; // matches the product-images bucket limit
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

/**
 * Uploads an image straight to the public `product-images` bucket (allowed
 * for admins by the storage policies) and reports its public URL. The preview
 * uses the same white, uncropped frame as the shop.
 */
export function ImageUpload({
  value,
  onChange,
  folder,
  label,
  compact = false,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  /** Path prefix inside the bucket, e.g. "products/<id>". */
  folder: string;
  label: string;
  compact?: boolean;
}) {
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);
    const extension = EXTENSIONS[file.type];
    if (!extension) {
      setError("Use a JPG, PNG, WEBP, AVIF or GIF image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Images must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    const supabase = createClient();
    const path = `${folder}/${crypto.randomUUID()}.${extension}`;
    let failed = false;
    try {
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      failed = Boolean(uploadError);
    } catch {
      failed = true;
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";

    if (failed) {
      setError("Upload failed. Check that you are signed in as an admin and try again.");
      return;
    }
    onChange(supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl);
  }

  // Compact: an input-height thumbnail, so it lines up with the fields beside it.
  const frame = compact ? "size-11" : "aspect-square w-full max-w-60";

  return (
    <div>
      <span className="mb-1.5 block type-label text-ink">{label}</span>
      <div className={cn("flex", compact ? "items-center gap-2" : "flex-col items-start gap-3")}>
        <div className={cn("relative shrink-0 overflow-hidden rounded-media border border-line bg-white", frame)}>
          {value ? (
            <Image src={value} alt="" fill sizes={compact ? "44px" : "240px"} className="object-contain p-[6%]" />
          ) : (
            <div className="grid h-full place-items-center bg-sand/60 text-ink-soft">
              <ImagePlus className={compact ? "size-5" : "size-10"} aria-hidden="true" />
            </div>
          )}
          {uploading ? (
            <div className="absolute inset-0 grid place-items-center bg-white/70">
              <Spinner className="text-spice-700" label="Uploading" />
            </div>
          ) : null}
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              aria-describedby={hintId}
              className="peer sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(file);
              }}
            />
            <label
              htmlFor={inputId}
              className={cn(
                "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-control border border-line-strong bg-white px-3 type-secondary font-semibold text-ink shadow-control hover:bg-sand",
                // The real (visually hidden) file input sits just before this label.
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus",
                uploading && "pointer-events-none opacity-60",
              )}
            >
              {uploading ? <Spinner label="Uploading" /> : <ImagePlus className="size-4" aria-hidden="true" />}
              {uploading ? "Uploading…" : value ? "Replace" : "Upload photo"}
              <span className="sr-only"> {label}</span>
            </label>
            {value && !uploading ? (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-control px-3 type-secondary font-semibold text-error hover:bg-error-soft"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Remove
                <span className="sr-only"> {label}</span>
              </button>
            ) : null}
          </div>
          {/* Compact rows keep the format hint for screen readers; a wrong file still gets a clear error. */}
          <p id={hintId} className={compact ? "sr-only" : "text-xs text-ink-soft"}>
            JPG, PNG, WEBP, AVIF or GIF, up to 5 MB.
          </p>
        </div>
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 type-secondary font-medium text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
