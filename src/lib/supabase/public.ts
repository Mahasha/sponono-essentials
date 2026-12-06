import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabaseConfig } from "./env";

// Cookie-less client using the public key. Safe inside `'use cache'`
// functions because it never reads request data; RLS limits it to public
// catalogue data and the customer RPCs.
export function createPublicClient() {
  const { url, key } = getSupabaseConfig();
  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
