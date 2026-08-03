import { CheckCircle2, TrendingDown, TrendingUp } from "lucide-react";
import type { SavingsStatus } from "@/lib/savings";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { formatDate, formatEur } from "@/lib/utils";

const TONE: Record<SavingsStatus["state"], string> = {
  REACHED: "COMPLETE",
  CLOSE: "ACTIVE",
  "ON TRACK": "ACTIVE",
  BUILDING: "PENDING",
};

export function SavingsGoal({
  status,
  applicationDate,
}: {
  status: SavingsStatus;
  applicationDate: string | null;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <div>
          <p className="font-mono text-2xl font-bold text-fg-primary tabular-nums">
            {formatEur(status.currentEur)}
          </p>
          <p className="font-mono text-xs text-fg-secondary mt-0.5">
            of {formatEur(status.targetEur)} target
          </p>
        </div>
        <Badge label={status.state} tone={TONE[status.state]} />
      </div>

      <ProgressBar
        progress={status.progress}
        tone={status.state === "REACHED" ? "success" : "accent"}
      />

      <p className="font-mono text-xs text-fg-secondary leading-relaxed">
        {status.state === "REACHED" && (
          <CheckCircle2
            size={12}
            className="inline mr-1.5 -mt-0.5 text-state-success"
            aria-hidden
          />
        )}
        {status.headline}
      </p>

      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-line">
        <div>
          <p className="mono-label">still needed</p>
          <p className="font-mono text-sm text-fg-primary tabular-nums mt-0.5">
            {formatEur(status.remainingEur)}
          </p>
        </div>
        <div>
          <p className="mono-label">projected hit</p>
          <p className="font-mono text-sm text-fg-primary mt-0.5">
            {status.remainingEur === 0
              ? "reached"
              : status.projectedDate
                ? formatDate(status.projectedDate)
                : "—"}
          </p>
        </div>
      </div>

      {status.onSchedule !== null && applicationDate && (
        <div
          className={`flex items-start gap-2 rounded border px-3 py-2 font-mono text-xs ${
            status.onSchedule
              ? "border-state-success/30 bg-state-success/10 text-state-success"
              : "border-state-warning/30 bg-state-warning/10 text-state-warning"
          }`}
        >
          {status.onSchedule ? (
            <TrendingUp size={13} className="mt-0.5 shrink-0" aria-hidden />
          ) : (
            <TrendingDown size={13} className="mt-0.5 shrink-0" aria-hidden />
          )}
          <span>
            {status.onSchedule
              ? `On pace for your visa application date — about ${formatEur(status.paceGapEur ?? 0)} spare by ${formatDate(applicationDate)}.`
              : `Short by about ${formatEur(Math.abs(status.paceGapEur ?? 0))} at the current rate by ${formatDate(applicationDate)}.`}
          </span>
        </div>
      )}
    </div>
  );
}
