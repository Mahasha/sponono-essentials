"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { initialFormState, type FormState } from "@/lib/types";

type FormAction = (previous: FormState, formData: FormData) => Promise<FormState>;

/**
 * useActionState for admin forms that must keep their values when the server
 * returns validation errors.
 *
 * Spread the result onto the <form>: `action` makes the form POST to the
 * Server Action even before hydration, while `onSubmit` (once hydrated)
 * dispatches it manually, which skips React's automatic form reset.
 */
export function useFormAction(action: FormAction) {
  const [state, dispatch, pending] = useActionState(action, initialFormState);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  return { state, pending, formProps: { action: dispatch, onSubmit } };
}
