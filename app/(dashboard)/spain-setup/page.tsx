import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { requireUser } from "@/lib/session";
import { filterSetupMilestones } from "@/lib/spain-setup";
import { TerminalCard } from "@/components/ui/TerminalCard";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PrintButton } from "@/components/ui/PrintButton";
import { TaskItem } from "@/components/phases/TaskItem";

export const metadata: Metadata = { title: "arrival setup — visa" };
export const dynamic = "force-dynamic";

export default async function SpainSetupPage() {
  const auth = await requireUser();
  if (!auth?.roadmap) redirect("/onboarding");
  const settings = auth.roadmap;

  const completions = await db
    .select({ taskKey: tasks.taskKey, completed: tasks.completed, notes: tasks.notes })
    .from(tasks)
    .where(eq(tasks.roadmapId, settings.id));

  const completionMap = new Map(completions.map((c) => [c.taskKey, c]));
  const milestones = filterSetupMilestones({
    hasPets: settings.hasPets,
    applicantType: settings.applicantType,
  });

  const all = milestones.flatMap((m) => m.items);
  const done = all.filter((i) => completionMap.get(i.taskKey)?.completed).length;
  const progress = all.length === 0 ? 0 : (done / all.length) * 100;

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-mono text-xl text-fg-primary mb-1">
            arrival setup<span className="animate-blink text-accent">_</span>
          </h1>
          <p className="font-mono text-sm text-fg-secondary">
            life after landing in {settings.destinationCity} · {done}/{all.length} complete
          </p>
        </div>
        <PrintButton />
      </header>

      <ProgressBar progress={progress} />

      <div className="space-y-4">
        {milestones.map((milestone) => {
          const total = milestone.items.length;
          const completed = milestone.items.filter(
            (i) => completionMap.get(i.taskKey)?.completed
          ).length;

          return (
            <TerminalCard
              key={milestone.id}
              title={`${milestone.id}.sh`}
              action={
                <span className="font-mono text-xs text-fg-tertiary tabular-nums">
                  {completed}/{total}
                </span>
              }
            >
              <h2 className="font-mono text-sm text-accent mb-2">{milestone.title}</h2>
              <ul className="divide-y divide-line">
                {milestone.items.map((item) => (
                  <TaskItem
                    key={item.taskKey}
                    taskKey={item.taskKey}
                    label={item.label}
                    isCritical={item.critical}
                    completed={completionMap.get(item.taskKey)?.completed ?? false}
                    notes={completionMap.get(item.taskKey)?.notes ?? null}
                    allowNotes={false}
                  />
                ))}
              </ul>
            </TerminalCard>
          );
        })}
      </div>
    </div>
  );
}
