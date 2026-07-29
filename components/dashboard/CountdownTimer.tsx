import { formatDate } from "@/lib/utils";

export function CountdownTimer({
  label,
  date,
  daysLeft,
}: {
  label: string;
  date: string | null;
  daysLeft: number | null;
}) {
  const tone =
    daysLeft === null
      ? "text-fg-tertiary"
      : daysLeft < 0
        ? "text-fg-tertiary"
        : daysLeft <= 30
          ? "text-state-warning"
          : "text-accent";

  return (
    <div className="border border-line rounded p-3 bg-bg-tertiary">
      <p className="mono-label">{label}</p>
      <p className={`font-mono text-2xl font-bold tabular-nums mt-1 ${tone}`}>
        {daysLeft === null ? "—" : daysLeft < 0 ? "passed" : `${daysLeft}d`}
      </p>
      <p className="font-mono text-xs text-fg-tertiary mt-0.5">{formatDate(date)}</p>
    </div>
  );
}
