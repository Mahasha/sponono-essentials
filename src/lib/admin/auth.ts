import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AdminSession = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  email: string | null;
};

/**
 * The signed-in admin for this request, or null. Verifies the JWT
 * (getClaims) and checks the admin_users allow-list through is_admin().
 */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  // The Supabase auth client checks token expiry with Date.now(). io() keeps
  // that (and everything per-admin) out of prerenders; it resolves
  // immediately during real requests and inside Server Actions.
  await io();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || isAdmin !== true) return null;

  return {
    supabase,
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
  };
});

/** For admin pages: redirects to the login page when not an admin. */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

/** For admin Server Actions: callers return an error result when null. */
export async function getAdminForAction(): Promise<AdminSession | null> {
  return getAdminSession();
}

export const NOT_AUTHORISED = "Your session has expired or you are not an admin. Please sign in again.";
