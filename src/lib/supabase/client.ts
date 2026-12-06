import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { getSupabaseConfig } from "./env";

// Browser client (used for direct-to-Storage uploads). Shares the auth
// session cookies written by the server client, so admin uploads are
// authorised by the storage policies.
export function createClient() {
  const { url, key } = getSupabaseConfig();
  return createBrowserClient<Database>(url, key);
}
