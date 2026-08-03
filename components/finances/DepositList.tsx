"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import type { SavingsDeposit } from "@/lib/db/schema";
import { depositSummary } from "@/lib/savings";
import { formatDate, formatEur, formatLocal } from "@/lib/utils";

export function DepositList({
  deposits,
  localCurrency,
}: {
  deposits: SavingsDeposit[];
  localCurrency: string;
}) {
  const [removing, setRemoving] = useState<string | null>(null);
  const router = useRouter();

  const summary = depositSummary(deposits);

  const remove = async (id: string) => {
    setRemoving(id);
    const res = await fetch(`/api/savings/deposits/${id}`, { method: "DELETE" });
    setRemoving(null);
    if (res.ok) router.refresh();
  };

  if (deposits.length === 0) {
    return (
      <p className="font-mono text-xs text-fg-secondary">
        No deposits recorded yet. Each one you add raises your balance and moves the target
        bar.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3 pb-3 border-b border-line">
        <Stat label="deposits" value={String(summary.count)} />
        <Stat label="this month" value={formatLocal(summary.thisMonthLocal, localCurrency)} />
        <Stat label="avg / month" value={formatLocal(summary.averagePerMonthLocal, localCurrency)} />
      </div>

      <ul className="divide-y divide-line">
        {deposits.map((deposit) => (
          <li key={deposit.id} className="flex items-start gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm text-fg-primary tabular-nums">
                + {formatLocal(deposit.amountLocal, localCurrency)}
                <span className="text-fg-tertiary text-xs ml-2">
                  {formatEur(deposit.amountEur)}
                </span>
              </p>
              <p className="font-mono text-xs text-fg-tertiary mt-0.5">
                {formatDate(deposit.occurredOn)}
                {deposit.note && ` · ${deposit.note}`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => remove(deposit.id)}
              disabled={removing === deposit.id}
              aria-label={`Delete deposit of ${formatLocal(deposit.amountLocal, localCurrency)}`}
              className="no-print text-fg-tertiary hover:text-state-danger transition-colors disabled:opacity-40 shrink-0 mt-0.5"
            >
              <Trash2 size={14} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mono-label truncate">{label}</p>
      <p className="font-mono text-sm text-fg-primary tabular-nums mt-0.5">{value}</p>
    </div>
  );
}
