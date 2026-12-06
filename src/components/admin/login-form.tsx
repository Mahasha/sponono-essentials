"use client";

import { LogIn } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage, TextField } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { signIn } from "@/lib/actions/admin-auth";
import { initialFormState } from "@/lib/types";

/**
 * Uses the Server Action as the form `action`, so the form also works (as a
 * POST) if it is submitted before JavaScript has loaded. Credentials never
 * end up in the URL.
 */
export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialFormState);

  return (
    <form action={formAction} className="space-y-4">
      <TextField
        id="email"
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        required
        defaultValue={state.values?.email ?? ""}
        key={state.values?.email ?? "email"}
      />
      <TextField
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
      />
      {state.status === "error" && state.message ? <FormMessage tone="error">{state.message}</FormMessage> : null}
      <Button type="submit" size="lg" fullWidth disabled={pending}>
        {pending ? <Spinner label="Signing in" /> : <LogIn className="size-5" aria-hidden="true" />}
        Sign in
      </Button>
    </form>
  );
}
