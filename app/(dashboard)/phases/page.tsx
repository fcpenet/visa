import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getUserTasks, groupTasksByPhase, taskStats } from "@/lib/tasks";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PhaseCard } from "@/components/phases/PhaseCard";
import { PrintButton } from "@/components/ui/PrintButton";

export const metadata: Metadata = { title: "phases — visa" };
export const dynamic = "force-dynamic";

export default async function PhasesPage() {
  const auth = await requireUser();
  if (!auth?.settings) redirect("/onboarding");

  const userTasks = await getUserTasks(auth.user.id, auth.settings);
  const phases = groupTasksByPhase(userTasks);
  const stats = taskStats(userTasks);

  return (
    <div className="space-y-6 max-w-4xl">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-mono text-xl text-fg-primary mb-1">
            phases<span className="animate-blink text-accent">_</span>
          </h1>
          <p className="font-mono text-sm text-fg-secondary">
            {stats.completed}/{stats.total} tasks · filtered for your profile
          </p>
        </div>
        <PrintButton />
      </header>

      <ProgressBar progress={stats.progress} />

      {phases.length === 0 ? (
        <p className="font-mono text-sm text-fg-secondary">
          No task templates seeded for {auth.settings.originCountry} →{" "}
          {auth.settings.destinationCountry} ({auth.settings.visaType}). Run{" "}
          <code className="text-accent">npm run db:seed</code>.
        </p>
      ) : (
        <div className="space-y-4">
          {phases.map((phase) => (
            <PhaseCard key={phase.phaseId} phase={phase} />
          ))}
        </div>
      )}
    </div>
  );
}
