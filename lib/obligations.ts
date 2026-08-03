// Shared shape + validation for user-defined monthly obligations.

export const MAX_OBLIGATIONS = 20;
export const MAX_LABEL_LENGTH = 60;

export type ObligationInput = { label: string; amountLocal: number };

/**
 * Normalizes one obligation from a request body. Returns null when the row is
 * unusable, so callers can drop blanks rather than persist junk.
 */
export function parseObligation(value: unknown): ObligationInput | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;

  const label = typeof input.label === "string" ? input.label.trim() : "";
  if (!label) return null;

  const raw = input.amountLocal;
  const amountLocal = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(amountLocal) || amountLocal < 0) return null;

  return { label: label.slice(0, MAX_LABEL_LENGTH), amountLocal };
}

export function parseObligationList(value: unknown): ObligationInput[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(parseObligation)
    .filter((o): o is ObligationInput => o !== null)
    .slice(0, MAX_OBLIGATIONS);
}
