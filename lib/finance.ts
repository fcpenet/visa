// Financial model. Everything derives from userSettings + countryConfig,
// so changing the EUR/local rate recalculates the whole page.

import type { CountryConfig, Roadmap } from "./db/schema";
import { toEur } from "./utils";

// ─── PHILIPPINES / ORIGIN CASH FLOW ──────────────────────────

/** BIR graduated income tax (TRAIN law, 2023 onwards) on annual taxable income. */
export function birAnnualTax(annualTaxable: number): number {
  const brackets: Array<[floor: number, base: number, rate: number]> = [
    [8_000_000, 2_202_500, 0.35],
    [2_000_000, 402_500, 0.3],
    [800_000, 102_500, 0.25],
    [400_000, 22_500, 0.2],
    [250_000, 0, 0.15],
  ];

  for (const [floor, base, rate] of brackets) {
    if (annualTaxable > floor) return base + (annualTaxable - floor) * rate;
  }
  return 0;
}

/** Monthly government contributions for a self-employed filer (SSS + PhilHealth + Pag-IBIG). */
export function governmentContributions(monthlyGross: number): number {
  const sss = Math.min(Math.max(monthlyGross * 0.15, 570), 4_230); // 2026 self-employed bracket
  const philhealth = Math.min(Math.max(monthlyGross * 0.05, 500), 5_000);
  const pagibig = 200;
  return sss + philhealth + pagibig;
}

/** A user-defined monthly obligation. Matches the shape of userObligations rows. */
export type ObligationLine = { label: string; amountLocal: number };

export type CashFlow = {
  base: number;
  nightDiff: number;
  thirteenthMonth: number;
  secondary: number;
  gross: number;
  birTax: number;
  contributions: number;
  condo: number;
  living: number;
  customObligations: number;
  netSavings: number;
  grossEur: number;
  netSavingsEur: number;
};

export function originCashFlow(s: Roadmap, obligations: ObligationLine[] = []): CashFlow {
  const base = s.baseMonthlyLocal;
  const nightDiff = s.hasNightDiff ? base * (s.nightDiffPercent / 100) : 0;
  const thirteenthMonth = s.has13thMonth ? base / 12 : 0;
  const secondary = s.hasSecondaryIncome ? s.secondaryIncomeLocal : 0;
  const gross = base + nightDiff + thirteenthMonth + secondary;

  // OSD: 40% optional standard deduction → 60% of gross is taxable
  const annualTaxable = gross * 12 * 0.6;
  const birTax = birAnnualTax(annualTaxable) / 12;

  const contributions = governmentContributions(gross);
  const condo = s.hasCondoOrMortgage ? s.condoAmortizationLocal : 0;
  const living = s.livingExpensesLocal;
  const customObligations = obligations.reduce((sum, o) => sum + (o.amountLocal || 0), 0);
  const netSavings = gross - birTax - contributions - condo - living - customObligations;

  return {
    base,
    nightDiff,
    thirteenthMonth,
    secondary,
    gross,
    birTax,
    contributions,
    condo,
    living,
    customObligations,
    netSavings,
    grossEur: toEur(gross, s.eurLocalRate),
    netSavingsEur: toEur(netSavings, s.eurLocalRate),
  };
}

// ─── DESTINATION BUDGET ──────────────────────────────────────

export type BudgetLine = { key: string; label: string; lean: number; comfortable: number };

const CITY_RENT: Record<string, [lean: number, comfortable: number]> = {
  Valencia: [750, 1_100],
  Alicante: [650, 950],
  Malaga: [850, 1_250],
  Seville: [700, 1_000],
  Madrid: [1_100, 1_600],
  Barcelona: [1_200, 1_750],
  Lisbon: [1_000, 1_450],
  Porto: [800, 1_200],
};

export function destinationBudget(s: Roadmap): BudgetLine[] {
  const [rentLean, rentComfortable] = CITY_RENT[s.destinationCity] ?? [850, 1_250];
  const couple = s.applicantType !== "single";
  const people = couple ? 2 : 1;

  const lines: BudgetLine[] = [
    { key: "rent", label: "Rent (1BR, unfurnished)", lean: rentLean, comfortable: rentComfortable },
    { key: "utilities", label: "Utilities (water, power, gas)", lean: 90, comfortable: 150 },
    { key: "internet", label: "Fiber internet + mobile", lean: 45, comfortable: 70 },
    { key: "groceries", label: "Groceries", lean: 250 * people, comfortable: 400 * people },
    { key: "transport", label: "Transport (metro/bus pass)", lean: 40 * people, comfortable: 70 * people },
    { key: "health", label: "Private health insurance", lean: 60 * people, comfortable: 95 * people },
    { key: "dining", label: "Dining out + leisure", lean: 120 * people, comfortable: 250 * people },
    { key: "gestor", label: "Gestor / accounting", lean: 25, comfortable: 50 },
    { key: "misc", label: "Misc + buffer", lean: 100, comfortable: 200 },
  ];

  if (s.hasPets) {
    lines.push({
      key: "pets",
      label: `Pet care (${s.petCount || 1} pet${s.petCount === 1 ? "" : "s"})`,
      lean: 40 * Math.max(1, s.petCount),
      comfortable: 80 * Math.max(1, s.petCount),
    });
  }

  return lines;
}

export function budgetTotals(lines: BudgetLine[]) {
  return lines.reduce(
    (acc, l) => ({ lean: acc.lean + l.lean, comfortable: acc.comfortable + l.comfortable }),
    { lean: 0, comfortable: 0 }
  );
}

// ─── DESTINATION INCOME PREVIEW ──────────────────────────────

const WISE_FEE = 0.006; // ~0.6%
const RETA_YEAR_1 = 88; // Tarifa plana
const RETA_YEAR_2 = 320;

export type IncomePreview = {
  grossEur: number;
  taxRate: number;
  taxLabel: string;
  tax: number;
  socialSecurityYear1: number;
  socialSecurityYear2: number;
  wiseLoss: number;
  netYear1: number;
  netYear2: number;
  partnerIncome: number;
  combinedYear1: number;
};

export function destinationIncome(
  s: Roadmap,
  config: CountryConfig | null
): IncomePreview {
  const flow = originCashFlow(s);
  const grossEur = flow.grossEur;
  const taxRate = config?.taxRegimeRate ?? 0.24;
  const taxLabel = config?.taxRegimeLabel ?? "Flat regime";

  const tax = grossEur * taxRate;
  const wiseLoss = grossEur * WISE_FEE;
  const netYear1 = grossEur - tax - RETA_YEAR_1 - wiseLoss;
  const netYear2 = grossEur - tax - RETA_YEAR_2 - wiseLoss;

  // Conservative partner estimate: Spanish hospitality entry salary
  const partnerIncome = s.applicantType === "single" ? 0 : 1_100;

  return {
    grossEur,
    taxRate,
    taxLabel,
    tax,
    socialSecurityYear1: RETA_YEAR_1,
    socialSecurityYear2: RETA_YEAR_2,
    wiseLoss,
    netYear1,
    netYear2,
    partnerIncome,
    combinedYear1: netYear1 + partnerIncome,
  };
}

// ─── ONE-TIME RELOCATION COSTS ───────────────────────────────

export type CostLine = { key: string; label: string; amountEur: number };

export function oneTimeCosts(s: Roadmap): CostLine[] {
  const couple = s.applicantType !== "single";
  const applicants = couple ? 2 : 1;

  const lines: CostLine[] = [
    { key: "uge-fee", label: `UGE application fee (Tasa 052) × ${applicants}`, amountEur: 85 * applicants },
    { key: "lawyer", label: "Immigration lawyer (LAKBYTE)", amountEur: 1_500 },
    { key: "nbi-apostille", label: `NBI clearance + DFA apostille × ${applicants}`, amountEur: 60 * applicants },
    { key: "translations", label: "Certified Spanish translations", amountEur: 350 },
    { key: "insurance", label: "Spanish health insurance (12 mo prepaid)", amountEur: 780 * applicants },
    { key: "scouting-flights", label: `Application-trip flights × ${applicants}`, amountEur: 900 * applicants },
    { key: "scouting-stay", label: "Application-trip apartment (1 month)", amountEur: 1_000 },
    { key: "move-flights", label: `One-way move flights × ${applicants}`, amountEur: 750 * applicants },
    { key: "deposit", label: "Rental deposit + agency fee (2–3 months)", amountEur: 2_400 },
    { key: "furnishing", label: "Furnishing + household setup", amountEur: 2_000 },
    { key: "buffer", label: "Landing buffer (3 months expenses)", amountEur: 4_500 },
  ];

  if (s.hasPets) {
    const pets = Math.max(1, s.petCount);
    lines.push(
      { key: "pet-medical", label: `Pet medical prep (titer, vaccines, vet) × ${pets}`, amountEur: 280 * pets },
      { key: "pet-agent", label: "PetTransPRO handling + BAI permit", amountEur: 900 },
      { key: "pet-flight", label: `In-cabin pet fees × ${pets}`, amountEur: 200 * pets },
      { key: "pet-gear", label: "IATA carriers + Feliway", amountEur: 180 }
    );
  }

  return lines;
}

export function totalCosts(lines: CostLine[]) {
  return lines.reduce((sum, l) => sum + l.amountEur, 0);
}

// ─── SAVINGS PROJECTION ──────────────────────────────────────

export type ProjectionPoint = { month: string; actualEur: number | null; projectedEur: number };

export function savingsProjection(
  s: Roadmap,
  history: Array<{ month: string; amountEur: number }>,
  targetEur: number,
  months = 24
): { points: ProjectionPoint[]; targetEur: number; hitMonth: string | null } {
  const monthlyEur = toEur(s.monthlySavingsLocal, s.eurLocalRate);
  const historyMap = new Map(history.map((h) => [h.month, h.amountEur]));

  const points: ProjectionPoint[] = [];
  const start = new Date();
  start.setDate(1);

  let running = s.currentSavingsEur || toEur(s.currentSavingsLocal, s.eurLocalRate);
  let hitMonth: string | null = null;

  for (let i = 0; i < months; i++) {
    const d = new Date(start);
    d.setMonth(d.getMonth() + i);
    const month = d.toISOString().slice(0, 7);

    if (i > 0) running += monthlyEur;
    if (!hitMonth && running >= targetEur && targetEur > 0) hitMonth = month;

    points.push({
      month,
      actualEur: historyMap.get(month) ?? (i === 0 ? running : null),
      projectedEur: running,
    });
  }

  return { points, targetEur, hitMonth };
}
