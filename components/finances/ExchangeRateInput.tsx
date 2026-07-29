"use client";

import { InlineNumber } from "./InlineNumber";

export function ExchangeRateInput({
  localCurrency,
  value,
  defaultRate,
  onChange,
}: {
  localCurrency: string;
  value: number;
  defaultRate?: number;
  onChange: (rate: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <div>
        <p className="mono-label">exchange rate</p>
        <p className="font-mono text-xs text-fg-tertiary mt-0.5">
          every figure on this page recalculates instantly
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="font-mono text-sm text-fg-secondary">1 EUR =</span>
        <InlineNumber
          value={value}
          step={0.01}
          onCommit={(rate) => onChange(rate > 0 ? rate : value)}
          width="w-24"
        />
        <span className="font-mono text-sm text-fg-secondary">{localCurrency}</span>
        {defaultRate !== undefined && defaultRate !== value && (
          <button
            type="button"
            onClick={() => onChange(defaultRate)}
            className="font-mono text-xs text-fg-tertiary hover:text-accent transition-colors"
          >
            reset
          </button>
        )}
      </div>
    </div>
  );
}
