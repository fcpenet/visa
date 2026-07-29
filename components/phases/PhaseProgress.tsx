import { asciiBar } from "@/lib/utils";

export function PhaseProgress({
  completedCount,
  totalCount,
  progress,
}: {
  completedCount: number;
  totalCount: number;
  progress: number;
}) {
  return (
    <div className="flex items-center gap-3 font-mono text-xs text-fg-secondary">
      <span className="text-accent tracking-tighter">{asciiBar(progress)}</span>
      <span className="tabular-nums">
        {completedCount}/{totalCount} tasks
      </span>
    </div>
  );
}
