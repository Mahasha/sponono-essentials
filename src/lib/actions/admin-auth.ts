"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

const signInSchema = z.object({
  email: z.email({ message: "Enter a valid email address." }),
  password: z.string().min(1, { message: "Enter your password." }),
});

/** Only allow redirects back into the admin area (no open redirects). */
function safeNextPath(next: string | null | undefined): string {
  if (next && next.startsWith("/admin") && !next.startsWith("//") && !next.includes("\\")) return next;
  return "/admin";
}

/**
 * The sign-in form posts from /admin/login?next=/admin/..., so the target is
 * read from the Referer. This works with and without JavaScript, and the
 * login form can stay in the prerendered static shell.
 */
async function requestedNextPath(): Promise<string | null> {
  const referer = (await headers()).get("referer");
  if (!referer) return null;
  try {
    return new URL(referer).searchParams.get("next");
  } catch {
    return null;
  }
}

export async function signIn(_previous: FormState, formData: FormData): Promise<FormState> {
  const email = typeof formData.get("email") === "string" ? String(formData.get("email")).trim() : "";
  // Echo back the email (never the password) so the form keeps it after an error.
  const values = { email };

  const parsed = signInSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Check your details.", values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    return { status: "error", message: "Incorrect email or password.", values };
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      status: "error",
      message: "This account doesn't have admin access. Ask the store owner to add you to admin_users.",
      values,
    };
  }

  redirect(safeNextPath(await requestedNextPath()));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}
