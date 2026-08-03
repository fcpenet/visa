// Goal proximity — how close the balance is to the target, and whether the
// current pace lands it before the visa application date.

import type { SavingsDeposit, Roadmap } from "./db/schema";
import { daysUntil, toEur } from "./utils";

export type GoalState = "REACHED" | "CLOSE" | "ON TRACK" | "BUILDING";

export type SavingsStatus = {
  currentEur: number;
  targetEur: number;
  remainingEur: number;
  progress: number;
  state: GoalState;
  /** Months of saving left at the current rate, null if the rate is zero. */
  monthsToTarget: number | null;
  projectedDate: string | null;
  /** Against visaApplicationDate: positive = surplus at the deadline. */
  paceGapEur: number | null;
  onSchedule: boolean | null;
  headline: string;
};

const CLOSE_THRESHOLD = 0.8;
const ON_TRACK_THRESHOLD = 0.4;

export function savingsStatus(settings: Roadmap, targetEur: number): SavingsStatus {
  const currentEur = toEur(settings.currentSavingsLocal, settings.eurLocalRate);
  const monthlyEur = toEur(settings.monthlySavingsLocal, settings.eurLocalRate);
  const remainingEur = Math.max(0, targetEur - currentEur);
  const progress = targetEur > 0 ? (currentEur / targetEur) * 100 : 0;

  const state: GoalState =
    targetEur > 0 && currentEur >= targetEur
      ? "REACHED"
      : progress >= CLOSE_THRESHOLD * 100
        ? "CLOSE"
        : progress >= ON_TRACK_THRESHOLD * 100
          ? "ON TRACK"
          : "BUILDING";

  const monthsToTarget =
    remainingEur === 0 ? 0 : monthlyEur > 0 ? Math.ceil(remainingEur / monthlyEur) : null;

  const projectedDate = (() => {
    if (monthsToTarget === null) return null;
    const d = new Date();
    d.setMonth(d.getMonth() + monthsToTarget);
    return d.toISOString().slice(0, 10);
  })();

  // Will the pace cover the target by the application date?
  const daysToApplication = daysUntil(settings.visaApplicationDate);
  const monthsToApplication = daysToApplication === null ? null : daysToApplication / 30.44;
  const paceGapEur =
    monthsToApplication === null
      ? null
      : currentEur + Math.max(0, monthsToApplication) * monthlyEur - targetEur;
  const onSchedule = paceGapEur === null ? null : paceGapEur >= 0;

  return {
    currentEur,
    targetEur,
    remainingEur,
    progress,
    state,
    monthsToTarget,
    projectedDate,
    paceGapEur,
    onSchedule,
    headline: headlineFor(state, remainingEur, monthsToTarget),
  };
}

function headlineFor(state: GoalState, remainingEur: number, monthsToTarget: number | null): string {
  if (state === "REACHED") return "Target covered — one-time relocation costs are funded.";
  if (monthsToTarget === null) {
    return "Set a monthly savings rate to project when you'll reach the target.";
  }
  if (state === "CLOSE") {
    return `Almost there — ${Math.round(remainingEur).toLocaleString("en-US")} EUR to go, about ${monthsToTarget} month${monthsToTarget === 1 ? "" : "s"} at your current rate.`;
  }
  return `${monthsToTarget} month${monthsToTarget === 1 ? "" : "s"} to target at your current rate.`;
}

// ─── LEDGER AGGREGATES ───────────────────────────────────────

export function depositSummary(deposits: SavingsDeposit[]) {
  const totalLocal = deposits.reduce((sum, d) => sum + d.amountLocal, 0);
  const totalEur = deposits.reduce((sum, d) => sum + d.amountEur, 0);

  const month = new Date().toISOString().slice(0, 7);
  const thisMonthLocal = deposits
    .filter((d) => d.occurredOn.startsWith(month))
    .reduce((sum, d) => sum + d.amountLocal, 0);

  const months = new Set(deposits.map((d) => d.occurredOn.slice(0, 7)));
  const averagePerMonthLocal = months.size > 0 ? totalLocal / months.size : 0;

  return {
    count: deposits.length,
    totalLocal,
    totalEur,
    thisMonthLocal,
    averagePerMonthLocal,
    lastDeposit: deposits[0] ?? null,
  };
}
