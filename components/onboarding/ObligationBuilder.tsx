"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { MAX_OBLIGATIONS } from "@/lib/obligations";

type Obligation = { label: string; amountLocal: number };

/** Collects any other recurring monthly commitments during onboarding. */
export function ObligationBuilder({
  obligations,
  symbol,
  onChange,
}: {
  obligations: Obligation[];
  symbol: string;
  onChange: (obligations: Obligation[]) => void;
}) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");

  const parsed = Number(amount);
  const canAdd =
    label.trim().length > 0 &&
    amount !== "" &&
    Number.isFinite(parsed) &&
    parsed >= 0 &&
    obligations.length < MAX_OBLIGATIONS;

  const add = () => {
    if (!canAdd) return;
    onChange([...obligations, { label: label.trim(), amountLocal: parsed }]);
    setLabel("");
    setAmount("");
  };

  return (
    <div className="space-y-2">
      <span className="font-mono text-accent text-sm block">$ other obligations</span>
      <p className="font-mono text-xs text-fg-tertiary">
        Anything else you pay every month — car loan, tuition, family support, insurance.
      </p>

      {obligations.length > 0 && (
        <ul className="border border-line rounded divide-y divide-line">
          {obligations.map((obligation, i) => (
            <li
              key={`${obligation.label}-${i}`}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <span className="font-mono text-sm text-fg-primary min-w-0 truncate">
                {obligation.label}
              </span>
              <span className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-sm text-fg-secondary tabular-nums">
                  {symbol}
                  {obligation.amountLocal.toLocaleString("en-US")}
                </span>
                <button
                  type="button"
                  onClick={() => onChange(obligations.filter((_, n) => n !== i))}
                  aria-label={`Remove ${obligation.label}`}
                  className="text-fg-tertiary hover:text-state-danger transition-colors"
                >
                  <Trash2 size={13} aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {obligations.length < MAX_OBLIGATIONS && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            maxLength={60}
            placeholder="Car loan"
            aria-label="Obligation name"
            className="flex-1 min-w-0 px-3 py-2"
          />
          <div className="flex items-center shrink-0">
            <span className="font-mono text-fg-secondary text-sm bg-bg-tertiary border border-r-0 border-line rounded-l px-2 py-2">
              {symbol}
            </span>
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
              placeholder="0"
              aria-label="Obligation amount"
              className="w-28 px-2 py-2 rounded-l-none text-right tabular-nums"
            />
          </div>
          <button
            type="button"
            onClick={add}
            disabled={!canAdd}
            aria-label="Add obligation"
            className="shrink-0 flex items-center gap-1 px-3 py-2 border border-line rounded font-mono text-xs text-fg-secondary hover:border-accent hover:text-accent transition-colors disabled:opacity-40 disabled:hover:border-line disabled:hover:text-fg-secondary"
          >
            <Plus size={13} aria-hidden />
            add
          </button>
        </div>
      )}
    </div>
  );
}
