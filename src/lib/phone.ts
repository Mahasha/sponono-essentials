// South African phone helpers. Mirrors public.normalize_sa_phone() in the
// database so the browser can validate before submitting.

/**
 * Normalises to E.164 (+27XXXXXXXXX). Returns null when the number is not a
 * valid South African number. Accepts 082 123 4567, 0821234567, 27821234567,
 * +27 82 123 4567 and 0027821234567.
 */
export function normalizeSaPhone(input: string | null | undefined): string | null {
  const digits = (input ?? "").replace(/\D/g, "");
  if (/^0027[1-9]\d{8}$/.test(digits)) return `+${digits.slice(2)}`;
  if (/^270[1-9]\d{8}$/.test(digits)) return `+27${digits.slice(3)}`;
  if (/^27[1-9]\d{8}$/.test(digits)) return `+${digits}`;
  if (/^0[1-9]\d{8}$/.test(digits)) return `+27${digits.slice(1)}`;
  return null;
}

/** "+27821234567" -> "+27 82 123 4567". Leaves unknown formats untouched. */
export function formatSaPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  const match = /^\+27(\d{2})(\d{3})(\d{4})$/.exec(e164);
  return match ? `+27 ${match[1]} ${match[2]} ${match[3]}` : e164;
}

/** WhatsApp click-to-chat format: "27821234567" (no plus sign). */
export function toWhatsAppNumber(input: string | null | undefined): string | null {
  const e164 = normalizeSaPhone(input);
  return e164 ? e164.slice(1) : null;
}
