import type { FieldErrors } from "./types";

const GENERIC_MESSAGE = "Something went wrong. Please try again.";

type DatabaseError = { code?: string; message?: string } | null | undefined;

/**
 * Converts a Supabase/PostgREST error into text that is safe to show users.
 * Messages raised by our SQL functions (SQLSTATE P0001) are written for
 * customers and admins, so they pass through; everything else is generic.
 */
export function toUserMessage(error: DatabaseError, fallback = GENERIC_MESSAGE): string {
  if (!error) return fallback;
  switch (error.code) {
    case "P0001":
      return error.message || fallback;
    case "23505":
      return "That value is already in use. Please choose a different one.";
    case "23503":
      return "This record is still linked to other data, so it can't be removed.";
    case "23514":
      return "Some values are not valid. Please check the form and try again.";
    case "42501":
      return "You don't have permission to do that.";
    case "PGRST116":
      return "The record could not be found.";
    default:
      return fallback;
  }
}

/** First validation message per top-level field. */
export function toFieldErrors(issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "form";
    fieldErrors[key] ??= issue.message;
  }
  return fieldErrors;
}
