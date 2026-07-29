"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { PhaseGroup } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { TaskItem } from "./TaskItem";
import { PhaseProgress } from "./PhaseProgress";

export function PhaseCard({ phase }: { phase: PhaseGroup }) {
  // Completed phases collapse by default so the list stays scannable.
  const [open, setOpen] = useState(phase.status !== "COMPLETE");
  const criticalCount = phase.tasks.filter((t) => t.isCritical && !t.completed).length;

  return (
    <section
      className={cn(
        "terminal-card overflow-hidden",
        phase.status === "COMPLETE" && "opacity-60"
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center gap-3 px-4 py-3 border-b border-line text-left hover:bg-bg-tertiary transition-colors"
      >
        <ChevronDown
          size={16}
          aria-hidden
          className={cn("text-fg-tertiary transition-transform shrink-0", !open && "-rotate-90")}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm text-fg-primary">{phase.phaseLabel}</span>
            <Badge label={phase.status} tone={phase.status} />
            {criticalCount > 0 && (
              <Badge label={`${criticalCount} CRITICAL`} tone="CRITICAL" />
            )}
          </div>
          <div className="mt-1.5">
            <PhaseProgress
              completedCount={phase.completedCount}
              totalCount={phase.totalCount}
              progress={phase.progress}
            />
          </div>
        </div>
        <Link
          href={`/phases/${phase.phaseId}`}
          onClick={(e) => e.stopPropagation()}
          className="font-mono text-xs text-fg-tertiary hover:text-accent transition-colors shrink-0 no-print"
        >
          open →
        </Link>
      </button>

      {open && (
        <ul className="px-4 divide-y divide-line">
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
      )}
    </section>
  );
}
