import Link from "next/link";
import type { Roadmap } from "@/lib/db/schema";
import { savingsStatus } from "@/lib/savings";
import { formatEur, formatLocal, toEur } from "@/lib/utils";
import { SavingsGoal } from "@/components/finances/SavingsGoal";
import { DepositForm } from "@/components/finances/DepositForm";

export function SavingsTracker({
  settings,
  targetEur,
}: {
  settings: Roadmap;
  targetEur: number;
}) {
  const status = savingsStatus(settings, targetEur);

  return (
    <div className="space-y-4">
      <SavingsGoal status={status} applicationDate={settings.visaApplicationDate} />

      <div className="pt-4 border-t border-line">
        <p className="mono-label mb-3">add deposit</p>
        <DepositForm
          localCurrency={settings.localCurrency}
          eurLocalRate={settings.eurLocalRate}
        />
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="font-mono text-xs text-fg-tertiary">
          saving {formatLocal(settings.monthlySavingsLocal, settings.localCurrency)}/mo ≈{" "}
          {formatEur(toEur(settings.monthlySavingsLocal, settings.eurLocalRate))}/mo
        </p>
        <Link
          href="/finances#deposits"
          className="font-mono text-xs text-accent hover:underline no-print"
        >
          → full ledger
        </Link>
      </div>
    </div>
  );
}
