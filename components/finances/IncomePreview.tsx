"use client";

import type { CountryConfig, UserSettings } from "@/lib/db/schema";
import { budgetTotals, destinationBudget, destinationIncome } from "@/lib/finance";
import { formatEur } from "@/lib/utils";

export function IncomePreview({
  settings,
  config,
}: {
  settings: UserSettings;
  config: CountryConfig | null;
}) {
  const income = destinationIncome(settings, config);
  const budget = budgetTotals(destinationBudget(settings));
  const surplus = income.combinedYear1 - budget.comfortable;

  return (
    <div className="space-y-1">
      <Row label="Gross monthly (converted)" value={formatEur(income.grossEur)} />
      <Row
        label={`${income.taxLabel} — ${Math.round(income.taxRate * 100)}% flat`}
        value={`− ${formatEur(income.tax)}`}
      />
      <Row
        label="Social Security (Year 1 — Tarifa Plana)"
        value={`− ${formatEur(income.socialSecurityYear1)}`}
      />
      <Row label="Wise conversion (~0.6%)" value={`− ${formatEur(income.wiseLoss)}`} />
      <Row label="Net take-home — Year 1" value={formatEur(income.netYear1)} total />
      <Row
        label="Net take-home — Year 2+"
        value={formatEur(income.netYear2)}
        hint={`Social Security rises to ${formatEur(income.socialSecurityYear2)}/mo`}
      />

      {income.partnerIncome > 0 && (
        <Row label="Partner income (estimate)" value={`+ ${formatEur(income.partnerIncome)}`} />
      )}

      <Row label="Combined household — Year 1" value={formatEur(income.combinedYear1)} total />
      <Row
        label={`Surplus vs comfortable budget (${formatEur(budget.comfortable)})`}
        value={`${surplus >= 0 ? "+" : ""}${formatEur(surplus)}`}
        accent={surplus >= 0}
        danger={surplus < 0}
      />
    </div>
  );
}

function Row({
  label,
  value,
  hint,
  total,
  accent,
  danger,
}: {
  label: string;
  value: string;
  hint?: string;
  total?: boolean;
  accent?: boolean;
  danger?: boolean;
}) {
  return (
    <div
      className={`flex items-start justify-between gap-3 py-1.5 ${
        total ? "border-t border-line pt-2 mt-1" : ""
      }`}
    >
      <span className="font-mono text-xs text-fg-secondary min-w-0">
        {label}
        {hint && <span className="block text-fg-tertiary text-[11px] mt-0.5">{hint}</span>}
      </span>
      <span
        className={`font-mono text-sm tabular-nums whitespace-nowrap ${
          danger ? "text-state-danger" : accent ? "text-accent" : "text-fg-primary"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
