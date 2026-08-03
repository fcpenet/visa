"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CountryConfig,
  Roadmap,
  SavingsDeposit,
  UserObligation,
} from "@/lib/db/schema";
import { oneTimeCosts, savingsProjection, totalCosts } from "@/lib/finance";
import { savingsStatus } from "@/lib/savings";
import { TerminalCard } from "@/components/ui/TerminalCard";
import { CashFlowPH } from "./CashFlowPH";
import { DepositForm } from "./DepositForm";
import { DepositList } from "./DepositList";
import { ExchangeRateInput } from "./ExchangeRateInput";
import { IncomePreview } from "./IncomePreview";
import { OneTimeCosts } from "./OneTimeCosts";
import { SavingsGoal } from "./SavingsGoal";
import { SpainBudget } from "./SpainBudget";
import { SavingsChart } from "./SavingsChart";

export function FinancesPanel({
  initialSettings,
  config,
  history,
  deposits,
  initialObligations,
  defaultRate,
}: {
  initialSettings: Roadmap;
  config: CountryConfig | null;
  history: Array<{ month: string; amountEur: number }>;
  deposits: SavingsDeposit[];
  initialObligations: UserObligation[];
  defaultRate: number;
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [obligations, setObligations] = useState(initialObligations);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [targetEur, setTargetEur] = useState(() => totalCosts(oneTimeCosts(initialSettings)));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Edits apply to the UI immediately and are debounced to the API.
  const update = (patch: Partial<Roadmap>) => {
    setSettings((s) => ({ ...s, ...patch }));
    setStatus("saving");

    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      setStatus(res.ok ? "saved" : "error");
    }, 600);
  };

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const projection = savingsProjection(settings, history, targetEur);
  // Recomputed as the one-time cost lines are edited, so the goal reflects the
  // target you are actually planning against.
  const goal = savingsStatus(settings, targetEur);

  const milestones = [
    settings.visaApplicationDate && {
      month: settings.visaApplicationDate.slice(0, 7),
      label: "visa",
    },
    settings.finalMoveDate && { month: settings.finalMoveDate.slice(0, 7), label: "move" },
  ].filter(Boolean) as Array<{ month: string; label: string }>;

  const handleTotal = useCallback((total: number) => setTargetEur(total), []);

  return (
    <div className="space-y-6">
      <TerminalCard
        title="exchange_rate.sh"
        action={
          <span
            className={`font-mono text-xs ${
              status === "error" ? "text-state-danger" : "text-fg-tertiary"
            }`}
          >
            {status === "saving"
              ? "saving..."
              : status === "saved"
                ? "✓ saved"
                : status === "error"
                  ? "✗ save failed"
                  : ""}
          </span>
        }
      >
        <ExchangeRateInput
          localCurrency={settings.localCurrency}
          value={settings.eurLocalRate}
          defaultRate={defaultRate}
          onChange={(eurLocalRate) => update({ eurLocalRate })}
        />
      </TerminalCard>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <TerminalCard title={`${settings.originCountry.toLowerCase()}_cash_flow.sh`}>
          <CashFlowPH
            settings={settings}
            obligations={obligations}
            onChange={update}
            onObligationsChange={setObligations}
          />
        </TerminalCard>

        <TerminalCard title={`${settings.destinationCity.toLowerCase()}_budget.sh`}>
          <SpainBudget settings={settings} />
        </TerminalCard>

        <TerminalCard title="income_preview.sh">
          <IncomePreview settings={settings} config={config} />
        </TerminalCard>

        <TerminalCard title="one_time_costs.sh">
          <OneTimeCosts settings={settings} onTotalChange={handleTotal} />
        </TerminalCard>
      </div>

      <div id="deposits" className="grid grid-cols-1 xl:grid-cols-2 gap-6 scroll-mt-6">
        <TerminalCard title="savings_goal.sh">
          <SavingsGoal status={goal} applicationDate={settings.visaApplicationDate} />
          <div className="mt-4 pt-4 border-t border-line">
            <p className="mono-label mb-3">add deposit</p>
            <DepositForm
              localCurrency={settings.localCurrency}
              eurLocalRate={settings.eurLocalRate}
              onAdded={(amountLocal) =>
                setSettings((s) => ({
                  ...s,
                  currentSavingsLocal: s.currentSavingsLocal + amountLocal,
                }))
              }
            />
          </div>
        </TerminalCard>

        <TerminalCard title="deposit_ledger.sh">
          <DepositList deposits={deposits} localCurrency={settings.localCurrency} />
        </TerminalCard>
      </div>

      <TerminalCard title="savings_projection.sh">
        <SavingsChart
          points={projection.points}
          targetEur={projection.targetEur}
          hitMonth={projection.hitMonth}
          milestones={milestones}
        />
      </TerminalCard>
    </div>
  );
}
