import { cn } from "@/lib/utils";

export function ProgressBar({
  progress,
  className,
  tone = "accent",
}: {
  progress: number;
  className?: string;
  tone?: "accent" | "success" | "warning";
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const fill =
    tone === "success" ? "bg-state-success" : tone === "warning" ? "bg-state-warning" : "bg-accent";

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className="flex-1 h-2 bg-bg-tertiary border border-line rounded overflow-hidden"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={cn("h-full transition-all duration-500", fill)} style={{ width: `${clamped}%` }} />
      </div>
      <span className="font-mono text-xs text-fg-secondary tabular-nums w-10 text-right">
        {clamped}%
      </span>
    </div>
  );
}
