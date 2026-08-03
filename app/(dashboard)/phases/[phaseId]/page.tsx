import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getUserTasks, groupTasksByPhase } from "@/lib/tasks";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { TerminalCard } from "@/components/ui/TerminalCard";
import { PrintButton } from "@/components/ui/PrintButton";
import { TaskItem } from "@/components/phases/TaskItem";

export const metadata: Metadata = { title: "phase — visa" };
export const dynamic = "force-dynamic";

export default async function PhaseDetailPage({ params }: { params: { phaseId: string } }) {
  const auth = await requireUser();
  if (!auth?.roadmap) redirect("/onboarding");

  const userTasks = await getUserTasks(auth.roadmap.id, auth.roadmap);
  const phases = groupTasksByPhase(userTasks);
  const phase = phases.find((p) => p.phaseId === params.phaseId);
  if (!phase) notFound();

  const index = phases.findIndex((p) => p.phaseId === phase.phaseId);
  const prev = phases[index - 1];
  const next = phases[index + 1];

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/phases"
          className="no-print inline-flex items-center gap-2 font-mono text-xs text-fg-secondary hover:text-accent transition-colors"
        >
          <ArrowLeft size={13} aria-hidden /> all phases
        </Link>
        <PrintButton />
      </div>

      <header>
        <div className="flex items-center gap-3 flex-wrap mb-2">
          <h1 className="font-mono text-xl text-fg-primary">{phase.phaseLabel}</h1>
          <Badge label={phase.status} tone={phase.status} />
        </div>
        <p className="font-mono text-sm text-fg-secondary mb-3">
          {phase.phaseId} · {phase.completedCount}/{phase.totalCount} tasks complete
        </p>
        <ProgressBar progress={phase.progress} />
      </header>

      <TerminalCard title={`${phase.phaseId}.sh`}>
        <ul className="divide-y divide-line">
          {phase.tasks.map((task) => (
            <TaskItem
              key={task.taskKey}
              taskKey={task.taskKey}
              label={task.label}
              description={task.description}
              category={task.category}
              isCritical={task.isCritical}
              criticalNote={task.criticalNote}
              completed={task.completed}
              notes={task.notes}
            />
          ))}
        </ul>
      </TerminalCard>

      <nav className="flex justify-between gap-3 no-print">
        {prev ? (
          <Link
            href={`/phases/${prev.phaseId}`}
            className="font-mono text-xs text-fg-secondary hover:text-accent transition-colors truncate"
          >
            ← {prev.phaseLabel}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`/phases/${next.phaseId}`}
            className="font-mono text-xs text-fg-secondary hover:text-accent transition-colors truncate text-right"
          >
            {next.phaseLabel} →
          </Link>
        )}
      </nav>
    </div>
  );
}
