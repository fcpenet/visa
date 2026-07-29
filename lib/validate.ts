// Field whitelists — request bodies are never spread straight into the DB.

import type { NewUserSettings } from "./db/schema";

const BOOLEAN_FIELDS = [
  "hasPets",
  "isContractor",
  "hasNightDiff",
  "has13thMonth",
  "hasSecondaryIncome",
  "hasCondoOrMortgage",
] as const;

const NUMBER_FIELDS = [
  "petCount",
  "petWeightKg",
  "currentSavingsLocal",
  "currentSavingsEur",
  "monthlySavingsLocal",
  "eurLocalRate",
  "baseMonthlyLocal",
  "nightDiffPercent",
  "secondaryIncomeLocal",
  "condoAmortizationLocal",
  "livingExpensesLocal",
  "currentPhase",
] as const;

const STRING_FIELDS = [
  "originCountry",
  "destinationCountry",
  "destinationCity",
  "visaType",
  "applicantType",
  "localCurrency",
  "visaApplicationDate",
  "finalMoveDate",
] as const;

type SettingsPatch = Partial<Omit<NewUserSettings, "id" | "userId">>;

/** Keeps only known settings columns, coerced to the right type. */
export function pickSettings(body: unknown): SettingsPatch {
  if (!body || typeof body !== "object") return {};
  const input = body as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const key of STRING_FIELDS) {
    const value = input[key];
    if (typeof value === "string" && value.length <= 100) out[key] = value;
    else if (value === null) out[key] = null;
  }

  for (const key of NUMBER_FIELDS) {
    const value = input[key];
    if (typeof value === "number" && Number.isFinite(value)) out[key] = value;
    else if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
      out[key] = Number(value);
    }
  }

  for (const key of BOOLEAN_FIELDS) {
    const value = input[key];
    if (typeof value === "boolean") out[key] = value;
  }

  return out as SettingsPatch;
}

const APPLICANT_TYPES = new Set(["single", "couple", "family"]);

/** Rejects values that would break downstream task filtering or math. */
export function validateSettings(patch: SettingsPatch): string | null {
  if (patch.applicantType && !APPLICANT_TYPES.has(patch.applicantType)) {
    return "applicantType must be single, couple, or family";
  }
  if (patch.eurLocalRate !== undefined && patch.eurLocalRate !== null && patch.eurLocalRate <= 0) {
    return "eurLocalRate must be greater than 0";
  }
  if (patch.petCount !== undefined && patch.petCount !== null && patch.petCount < 0) {
    return "petCount cannot be negative";
  }
  for (const key of ["visaApplicationDate", "finalMoveDate"] as const) {
    const value = patch[key];
    if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${key} must be YYYY-MM-DD`;
  }
  return null;
}
