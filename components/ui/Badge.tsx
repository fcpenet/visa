import { cn } from "@/lib/utils";

const STYLES: Record<string, string> = {
  ACTIVE: "text-accent border-accent/40 bg-accent/10",
  COMPLETE: "text-state-success border-state-success/40 bg-state-success/10",
  PENDING: "text-fg-secondary border-line bg-bg-tertiary",
  LOCKED: "text-fg-tertiary border-line bg-bg-tertiary",
  CRITICAL: "text-state-warning border-state-warning/40 bg-state-warning/10",
  DANGER: "text-state-danger border-state-danger/40 bg-state-danger/10",
};

export function Badge({
  label,
  tone = "PENDING",
  className,
}: {
  label: string;
  tone?: keyof typeof STYLES | string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "font-mono text-[11px] px-2 py-0.5 rounded border whitespace-nowrap",
        STYLES[tone] ?? STYLES.PENDING,
        className
      )}
    >
      [{label}]
    </span>
  );
}
