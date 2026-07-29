export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  PHP: "₱",
  USD: "$",
  GBP: "£",
  EUR: "€",
  BRL: "R$",
  AUD: "A$",
  CAD: "C$",
};

export function currencySymbol(code: string) {
  return CURRENCY_SYMBOLS[code] ?? `${code} `;
}

export function formatLocal(amount: number, currency: string) {
  return `${currencySymbol(currency)}${Math.round(amount).toLocaleString("en-US")}`;
}

export function formatEur(amount: number) {
  return `€${Math.round(amount).toLocaleString("en-US")}`;
}

export function toEur(amountLocal: number, eurLocalRate: number) {
  if (!eurLocalRate) return 0;
  return amountLocal / eurLocalRate;
}

/** Whole days from today to an ISO date string. Negative = in the past. */
export function daysUntil(isoDate: string | null | undefined): number | null {
  if (!isoDate) return null;
  const target = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function formatDate(isoDate: string | null | undefined) {
  if (!isoDate) return "—";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function addDays(isoDate: string, days: number) {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addMonths(isoDate: string, months: number) {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

/** `[████████░░] 80%` — the terminal progress bar from the design system. */
export function asciiBar(progress: number, width = 10) {
  const clamped = Math.max(0, Math.min(100, progress));
  const filled = Math.round((clamped / 100) * width);
  return `[${"█".repeat(filled)}${"░".repeat(width - filled)}] ${clamped}%`;
}

export function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}
