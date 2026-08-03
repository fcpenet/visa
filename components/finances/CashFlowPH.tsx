"use client";

import type { Roadmap, UserObligation } from "@/lib/db/schema";
import { originCashFlow } from "@/lib/finance";
import { currencySymbol, formatEur, formatLocal } from "@/lib/utils";
import { InlineNumber } from "./InlineNumber";
import { ObligationRows } from "./ObligationRows";

export function CashFlowPH({
  settings,
  obligations,
  onChange,
  onObligationsChange,
}: {
  settings: Roadmap;
  obligations: UserObligation[];
  onChange: (patch: Partial<Roadmap>) => void;
  onObligationsChange: (obligations: UserObligation[]) => void;
}) {
  const flow = originCashFlow(settings, obligations);
  const symbol = currencySymbol(settings.localCurrency);

  return (
    <div className="space-y-1">
      <Row label="Base monthly income">
        <InlineNumber
          prefix={symbol}
          value={settings.baseMonthlyLocal}
          onCommit={(baseMonthlyLocal) => onChange({ baseMonthlyLocal })}
        />
      </Row>

      {settings.hasNightDiff && (
        <Row label={`Night differential (${settings.nightDiffPercent}%)`} sign="+">
          <Value amount={flow.nightDiff} currency={settings.localCurrency} />
        </Row>
      )}

      {settings.has13thMonth && (
        <Row label="13th month (amortized)" sign="+">
          <Value amount={flow.thirteenthMonth} currency={settings.localCurrency} />
        </Row>
      )}

      {settings.hasSecondaryIncome && (
        <Row label="Secondary income" sign="+">
          <InlineNumber
            prefix={symbol}
            value={settings.secondaryIncomeLocal}
            onCommit={(secondaryIncomeLocal) => onChange({ secondaryIncomeLocal })}
          />
        </Row>
      )}

      <Row label="Gross monthly" total>
        <Value amount={flow.gross} currency={settings.localCurrency} />
      </Row>

      <Row label="BIR tax (with 40% OSD)" sign="−">
        <Value amount={flow.birTax} currency={settings.localCurrency} />
      </Row>

      <Row label="Government contributions (SSS · PhilHealth · Pag-IBIG)" sign="−">
        <Value amount={flow.contributions} currency={settings.localCurrency} />
      </Row>

      {settings.hasCondoOrMortgage && (
        <Row label="Condo / mortgage amortization" sign="−">
          <InlineNumber
            prefix={symbol}
            value={settings.condoAmortizationLocal}
            onCommit={(condoAmortizationLocal) => onChange({ condoAmortizationLocal })}
          />
        </Row>
      )}

      <Row label="Living expenses" sign="−">
        <InlineNumber
          prefix={symbol}
          value={settings.livingExpensesLocal}
          onCommit={(livingExpensesLocal) => onChange({ livingExpensesLocal })}
        />
      </Row>

      <ObligationRows
        obligations={obligations}
        localCurrency={settings.localCurrency}
        onChanged={onObligationsChange}
      />

      <Row label="Net savings capacity" total accent>
        <span className="font-mono text-sm text-accent tabular-nums">
          {formatLocal(flow.netSavings, settings.localCurrency)}
        </span>
      </Row>

      <p className="font-mono text-xs text-fg-tertiary pt-2">
        ≈ {formatEur(flow.netSavingsEur)}/mo at 1 EUR = {settings.eurLocalRate}{" "}
        {settings.localCurrency}
      </p>
    </div>
  );
}

function Row({
  label,
  children,
  sign,
  total,
  accent,
}: {
  label: string;
  children: React.ReactNode;
  sign?: string;
  total?: boolean;
  accent?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 py-1.5 ${
        total ? "border-t border-line pt-2 mt-1" : ""
      }`}
    >
      <span
        className={`font-mono text-xs ${
          accent ? "text-accent" : total ? "text-fg-primary" : "text-fg-secondary"
        }`}
      >
        {sign && <span className="text-fg-tertiary mr-1">{sign}</span>}
        {label}
      </span>
      {children}
    </div>
  );
}

function Value({ amount, currency }: { amount: number; currency: string }) {
  return (
    <span className="font-mono text-sm text-fg-primary tabular-nums">
      {formatLocal(amount, currency)}
    </span>
  );
}
