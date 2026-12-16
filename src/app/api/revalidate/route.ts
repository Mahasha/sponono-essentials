import { revalidateTag } from "next/cache";
import { CATALOG_TAG, SETTINGS_TAG } from "@/lib/cache-tags";

// Supabase Database Webhooks send the bearer header on row changes.
// Never trust a tag, path or row value from the request body.
export function POST(request: Request) {
  const secret = process.env.CATALOG_WEBHOOK_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response(null, { status: 401 });
  }
  revalidateTag(CATALOG_TAG, { expire: 0 });
  revalidateTag(SETTINGS_TAG, { expire: 0 });
  return new Response(null, { status: 204 });
}
