/** Formats an amount as South African Rand, e.g. "R 1,200.00". */
export function formatZAR(value: number | string | null | undefined): string {
  const amount = typeof value === "string" ? Number(value) : (value ?? 0);
  const safe = Number.isFinite(amount) ? amount : 0;
  const [whole, cents] = Math.abs(safe).toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${safe < 0 ? "-" : ""}R ${grouped}.${cents}`;
}

const SA_TIME_ZONE = "Africa/Johannesburg";

const dateTimeFormatter = new Intl.DateTimeFormat("en-ZA", {
  timeZone: SA_TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const dateFormatter = new Intl.DateTimeFormat("en-ZA", {
  timeZone: SA_TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** "6 Dec 2026, 14:05" in South African time. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : dateTimeFormatter.format(date);
}

/** "6 Dec 2026" in South African time. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
}
const timeFormatter = new Intl.DateTimeFormat("en-ZA", {
  timeZone: SA_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
/** "14:05" in South African time. */
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : timeFormatter.format(date);
}

/** "flavour" -> "Flavour", "shoe_size" -> "Shoe Size". */
export function humanizeKey(key: string): string {
  return key
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/** Initials for image placeholders, e.g. "Mango Atchar" -> "MA". */
export function initials(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}
