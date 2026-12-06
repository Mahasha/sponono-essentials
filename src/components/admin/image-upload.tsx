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
 * for admins by the storage policies) and reports its public URL.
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
    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";

    if (uploadError) {
      setError("Upload failed. Check that you are signed in as an admin and try again.");
      return;
    }
    onChange(supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl);
  }

  const size = compact ? "size-16" : "size-28";

  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-3">
        <div className={cn("relative shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100", size)}>
          {value ? (
            <Image src={value} alt="" fill sizes={compact ? "64px" : "112px"} className="object-cover" />
          ) : (
            <div className="grid h-full place-items-center text-stone-400">
              <ImagePlus className="size-6" aria-hidden="true" />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
            }}
          />
          <label
            htmlFor={inputId}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold hover:bg-stone-50"
          >
            {uploading ? <Spinner label="Uploading" /> : <ImagePlus className="size-4" aria-hidden="true" />}
            {value ? "Replace" : "Upload"}
            <span className="sr-only"> {label}</span>
          </label>
          {value ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Remove
            </button>
          ) : null}
        </div>
      </div>
      {error ? <p className="mt-1.5 text-sm font-medium text-red-700">{error}</p> : null}
    </div>
  );
}
