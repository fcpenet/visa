import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { countryConfigs } from "@/lib/db/schema";
import { requireUser } from "@/lib/session";
import { currentPhase, getUserTasks, groupTasksByPhase, taskStats } from "@/lib/tasks";
import { getDeadlines, urgentDeadlines } from "@/lib/deadlines";
import { oneTimeCosts, totalCosts } from "@/lib/finance";
import { daysUntil, formatEur } from "@/lib/utils";
import { TerminalCard } from "@/components/ui/TerminalCard";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ProgressRing } from "@/components/dashboard/ProgressRing";
import { CountdownTimer } from "@/components/dashboard/CountdownTimer";
import { QuickStats } from "@/components/dashboard/QuickStats";
import { SavingsTracker } from "@/components/dashboard/SavingsTracker";
import { CriticalAlerts } from "@/components/dashboard/CriticalAlerts";
import { TypingWelcome } from "@/components/dashboard/TypingWelcome";

export const metadata: Metadata = { title: "dashboard — visa" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const auth = await requireUser();
  if (!auth?.settings) redirect("/onboarding");
  const { settings, user } = auth;

  const [userTasks, configRows] = await Promise.all([
    getUserTasks(user.id, settings),
    db
      .select()
      .from(countryConfigs)
      .where(
        and(
          eq(countryConfigs.originCountry, settings.originCountry),
          eq(countryConfigs.destinationCountry, settings.destinationCountry),
          eq(countryConfigs.visaType, settings.visaType)
        )
      )
      .limit(1),
  ]);

  const config = configRows[0] ?? null;
  const phases = groupTasksByPhase(userTasks);
  const stats = taskStats(userTasks);
  const active = currentPhase(phases);
  const deadlines = getDeadlines(settings);
  const alerts = urgentDeadlines(deadlines);
  const targetEur = totalCosts(oneTimeCosts(settings));

  const welcome = `${settings.originCountry} → ${settings.destinationCity}, ${settings.destinationCountry} · ${config?.visaLabel ?? settings.visaType} · ${stats.remaining} tasks remaining`;

  return (
    <div className="space-y-6 max-w-6xl">
      <header>
        <h1 className="font-mono text-xl text-fg-primary mb-1">
          dashboard<span className="animate-blink text-accent">_</span>
        </h1>
        <TypingWelcome text={welcome} />
      </header>

      <QuickStats
        stats={[
          { label: "tasks completed", value: `${stats.completed}/${stats.total}` },
          { label: "critical pending", value: `${stats.criticalPending.length}`, tone: stats.criticalPending.length > 0 ? "warning" : "success" },
          { label: "phases done", value: `${phases.filter((p) => p.status === "COMPLETE").length}/${phases.length}` },
          { label: "one-time budget", value: formatEur(targetEur) },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <TerminalCard title="progress.sh" className="lg:col-span-1">
          <div className="flex flex-col items-center gap-4 py-2">
            <ProgressRing progress={stats.progress} label="complete" />
            {active && (
              <div className="w-full">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-sm text-fg-primary truncate">
                    {active.phaseLabel}
                  </span>
                  <Badge label={active.status} tone={active.status} />
                </div>
                <ProgressBar progress={active.progress} />
                <Link
                  href={`/phases/${active.phaseId}`}
                  className="font-mono text-xs text-accent hover:underline mt-3 inline-block"
                >
                  → open current phase
                </Link>
              </div>
            )}
          </div>
        </TerminalCard>

        <TerminalCard title="countdown.sh" className="lg:col-span-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CountdownTimer
              label="visa application"
              date={settings.visaApplicationDate}
              daysLeft={daysUntil(settings.visaApplicationDate)}
            />
            <CountdownTimer
              label="final move"
              date={settings.finalMoveDate}
              daysLeft={daysUntil(settings.finalMoveDate)}
            />
          </div>

          <div className="mt-4 pt-4 border-t border-line">
            <p className="mono-label mb-3">savings vs one-time relocation costs</p>
            <SavingsTracker
              currentSavingsLocal={settings.currentSavingsLocal}
              monthlySavingsLocal={settings.monthlySavingsLocal}
              eurLocalRate={settings.eurLocalRate}
              localCurrency={settings.localCurrency}
              targetEur={targetEur}
            />
          </div>
        </TerminalCard>
      </div>

      <TerminalCard title="critical_alerts.sh">
        <CriticalAlerts deadlines={alerts} tasks={stats.criticalPending.slice(0, 5)} />
      </TerminalCard>

      <TerminalCard title="phases.sh">
        <ul className="divide-y divide-line">
          {phases.map((phase) => (
            <li key={phase.phaseId}>
              <Link
                href={`/phases/${phase.phaseId}`}
                className="flex items-center gap-3 py-3 group"
              >
                <span className="font-mono text-xs text-fg-tertiary w-16 shrink-0">
                  {phase.phaseId}
                </span>
                <span className="font-mono text-sm text-fg-primary group-hover:text-accent transition-colors flex-1 truncate">
                  {phase.phaseLabel}
                </span>
                <span className="font-mono text-xs text-fg-secondary tabular-nums whitespace-nowrap">
                  {phase.completedCount}/{phase.totalCount}
                </span>
                <Badge label={phase.status} tone={phase.status} />
              </Link>
            </li>
          ))}
        </ul>
      </TerminalCard>
    </div>
  );
}
