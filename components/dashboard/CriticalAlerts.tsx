import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { Deadline } from "@/lib/deadlines";
import type { UserTask } from "@/lib/tasks";
import { formatDate } from "@/lib/utils";

export function CriticalAlerts({
  deadlines,
  tasks,
}: {
  deadlines: Deadline[];
  tasks: UserTask[];
}) {
  if (deadlines.length === 0 && tasks.length === 0) {
    return (
      <p className="font-mono text-sm text-fg-secondary">
        No critical items pending. <span className="text-accent">✓</span>
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {deadlines.map((d) => (
        <li
          key={d.key}
          className="border-l-2 border-state-warning bg-state-warning/5 rounded-r px-3 py-2"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle size={14} className="text-state-warning mt-0.5 shrink-0" aria-hidden />
            <div className="min-w-0">
              <p className="font-mono text-sm text-fg-primary">{d.label}</p>
              <p className="font-mono text-xs text-fg-secondary mt-0.5">
                {d.daysLeft !== null && d.daysLeft >= 0
                  ? `${d.daysLeft} days left · ${formatDate(d.date)}`
                  : `overdue · ${formatDate(d.date)}`}
              </p>
            </div>
          </div>
        </li>
      ))}

      {tasks.map((t) => (
        <li
          key={t.taskKey}
          className="border-l-2 border-state-warning bg-state-warning/5 rounded-r px-3 py-2"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle size={14} className="text-state-warning mt-0.5 shrink-0" aria-hidden />
            <div className="min-w-0">
              <Link
                href={`/phases/${t.phaseId}`}
                className="font-mono text-sm text-fg-primary hover:text-accent transition-colors"
              >
                {t.label}
              </Link>
              {t.criticalNote && (
                <p className="font-mono text-xs text-state-warning mt-0.5">{t.criticalNote}</p>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
