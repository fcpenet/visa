"use client";

import type { CountryConfig } from "@/lib/db/schema";
import { ORIGIN_COUNTRIES, originByCode } from "@/lib/journey";
import { currencySymbol, formatEur, toEur } from "@/lib/utils";
import { NumberField, OptionCard, Toggle } from "../Field";
import { ObligationBuilder } from "../ObligationBuilder";
import type { StepProps } from "../types";

export function Step4Income({ data, update, configs }: StepProps & { configs: CountryConfig[] }) {
  const symbol = currencySymbol(data.localCurrency);
  const config = configs.find(
    (c) =>
      c.originCountry === data.originCountry &&
      c.destinationCountry === data.destinationCountry &&
      c.visaType === data.visaType
  );

  const nightDiff = data.hasNightDiff
    ? data.baseMonthlyLocal * (data.nightDiffPercent / 100)
    : 0;
  const thirteenth = data.has13thMonth ? data.baseMonthlyLocal / 12 : 0;
  const secondary = data.hasSecondaryIncome ? data.secondaryIncomeLocal : 0;
  const grossEur = toEur(data.baseMonthlyLocal + nightDiff + thirteenth + secondary, data.eurLocalRate);

  const threshold =
    data.applicantType === "single" ? config?.incomeSingle ?? 0 : config?.incomeCouple ?? 0;
  const meetsThreshold = threshold > 0 && grossEur >= threshold;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-accent text-sm mb-3">$ origin country</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {ORIGIN_COUNTRIES.map((country) => (
            <OptionCard
              key={country.code}
              label={country.label}
              detail={country.currency}
              selected={data.originCountry === country.code}
              onClick={() =>
                update({
                  originCountry: country.code,
                  localCurrency: country.currency,
                  eurLocalRate: country.eurRate,
                })
              }
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <NumberField
          label="monthly base income"
          prefix={symbol}
          value={data.baseMonthlyLocal}
          onChange={(baseMonthlyLocal) => update({ baseMonthlyLocal })}
        />
        <NumberField
          label={`EUR / ${data.localCurrency} rate`}
          hint={`1 EUR = ${data.eurLocalRate} ${data.localCurrency}`}
          step={0.01}
          value={data.eurLocalRate}
          onChange={(eurLocalRate) => update({ eurLocalRate: eurLocalRate || 1 })}
        />
      </div>

      <div className="space-y-3">
        <p className="font-mono text-accent text-sm">$ additional income</p>

        <Toggle
          label="Night differential"
          checked={data.hasNightDiff}
          onChange={(hasNightDiff) => update({ hasNightDiff })}
        />
        {data.hasNightDiff && (
          <div className="pl-3 border-l-2 border-accent/30">
            <NumberField
              label="night diff %"
              value={data.nightDiffPercent}
              onChange={(nightDiffPercent) => update({ nightDiffPercent })}
            />
          </div>
        )}

        <Toggle
          label="13th month pay"
          hint="Amortized across 12 months in all projections"
          checked={data.has13thMonth}
          onChange={(has13thMonth) => update({ has13thMonth })}
        />

        <Toggle
          label="Secondary income"
          checked={data.hasSecondaryIncome}
          onChange={(hasSecondaryIncome) => update({ hasSecondaryIncome })}
        />
        {data.hasSecondaryIncome && (
          <div className="pl-3 border-l-2 border-accent/30">
            <NumberField
              label="secondary monthly"
              prefix={symbol}
              value={data.secondaryIncomeLocal}
              onChange={(secondaryIncomeLocal) => update({ secondaryIncomeLocal })}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <NumberField
          label="current savings"
          prefix={symbol}
          value={data.currentSavingsLocal}
          onChange={(currentSavingsLocal) => update({ currentSavingsLocal })}
        />
        <NumberField
          label="monthly savings capacity"
          prefix={symbol}
          value={data.monthlySavingsLocal}
          onChange={(monthlySavingsLocal) => update({ monthlySavingsLocal })}
        />
      </div>

      <div className="space-y-3">
        <p className="font-mono text-accent text-sm">$ obligations</p>
        <Toggle
          label="Condo or mortgage amortization"
          checked={data.hasCondoOrMortgage}
          onChange={(hasCondoOrMortgage) => update({ hasCondoOrMortgage })}
        />
        {data.hasCondoOrMortgage && (
          <div className="pl-3 border-l-2 border-accent/30">
            <NumberField
              label="monthly amortization"
              prefix={symbol}
              value={data.condoAmortizationLocal}
              onChange={(condoAmortizationLocal) => update({ condoAmortizationLocal })}
            />
          </div>
        )}
        <NumberField
          label="monthly living expenses"
          prefix={symbol}
          value={data.livingExpensesLocal}
          onChange={(livingExpensesLocal) => update({ livingExpensesLocal })}
        />

        <ObligationBuilder
          obligations={data.obligations}
          symbol={symbol}
          onChange={(obligations) => update({ obligations })}
        />
      </div>

      {threshold > 0 && (
        <div
          className={`border rounded px-3 py-2.5 font-mono text-sm ${
            meetsThreshold
              ? "border-state-success/30 bg-state-success/10 text-state-success"
              : "border-state-warning/30 bg-state-warning/10 text-state-warning"
          }`}
        >
          {meetsThreshold ? "✓" : "!"} gross {formatEur(grossEur)}/mo vs {formatEur(threshold)}/mo
          required for {data.applicantType === "single" ? "a single applicant" : "an applicant + dependent"}
        </div>
      )}
    </div>
  );
}
