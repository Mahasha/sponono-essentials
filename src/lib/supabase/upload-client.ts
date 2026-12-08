import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabaseConfig } from "./env";

// Browser-only helper for customer proof-of-payment uploads with progress.
//
// supabase-js still builds the Storage request exactly as before (same bucket,
// path, headers and policies); only the transport changes. fetch() can't
// report upload progress, so this client sends its requests with
// XMLHttpRequest. It never signs in (customers upload as anon, which the
// "Customers can upload proof of payment" policy allows) and uses its own
// auth storage key, so it doesn't clash with the admin browser client.

type ProgressListener = (fraction: number) => void;

let listener: ProgressListener | null = null;
let client: SupabaseClient<Database> | null = null;

function parseHeaders(raw: string): Headers {
  const headers = new Headers();
  for (const line of raw.trim().split(/[\r\n]+/)) {
    const index = line.indexOf(":");
    if (index > 0) headers.append(line.slice(0, index).trim(), line.slice(index + 1).trim());
  }
  return headers;
}

/** A fetch() built on XMLHttpRequest that reports upload progress to the current listener. */
function fetchWithUploadProgress(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  return new Promise((resolve, reject) => {
    const request = input instanceof Request ? input : null;
    const xhr = new XMLHttpRequest();
    xhr.open(init.method ?? request?.method ?? "GET", request ? request.url : String(input));
    new Headers(init.headers ?? request?.headers).forEach((value, key) => xhr.setRequestHeader(key, value));
    xhr.responseType = "arraybuffer";

    const onProgress = listener;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      const noBody = xhr.status === 204 || xhr.status === 205 || xhr.status === 304;
      resolve(
        new Response(noBody ? null : (xhr.response as ArrayBuffer), {
          status: xhr.status,
          statusText: xhr.statusText,
          headers: parseHeaders(xhr.getAllResponseHeaders()),
        }),
      );
    };
    // Same error types fetch() uses, so supabase-js reports them the usual way.
    xhr.onerror = () => reject(new TypeError("Network request failed"));
    xhr.ontimeout = () => reject(new TypeError("Network request timed out"));
    xhr.onabort = () => reject(new DOMException("The request was aborted.", "AbortError"));

    const signal = init.signal ?? request?.signal;
    if (signal) {
      if (signal.aborted) {
        reject(new DOMException("The request was aborted.", "AbortError"));
        return;
      }
      signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }
    xhr.send((init.body ?? null) as XMLHttpRequestBodyInit | null);
  });
}

function getUploadClient(): SupabaseClient<Database> {
  if (!client) {
    const { url, key } = getSupabaseConfig();
    client = createClient<Database>(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "sponono-proof-upload",
      },
      global: { fetch: fetchWithUploadProgress },
    });
  }
  return client;
}

/**
 * Uploads a proof of payment to the private `payment-proofs` bucket, calling
 * `onProgress` with 0..1 as the file is sent. Same options as before: the
 * file's own content type and no overwriting.
 */
export async function uploadProofOfPayment(path: string, file: File, onProgress: ProgressListener) {
  listener = onProgress;
  try {
    return await getUploadClient()
      .storage.from("payment-proofs")
      .upload(path, file, { contentType: file.type, upsert: false });
  } finally {
    listener = null;
  }
}
